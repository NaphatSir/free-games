"use client";

import { useMemo, useState } from "react";
import { GiveawayCard } from "@/components/giveaway-card";
import type { GiveawayListing } from "@/lib/giveaways";
import { STORES, TYPE_LABELS, type GiveawayType, type StoreKey } from "@/lib/stores";

type TypeFilter = "all" | GiveawayType;

export function GiveawayBrowser({ listing }: { listing: GiveawayListing }) {
  const [stores, setStores] = useState<Set<StoreKey>>(new Set());
  const [type, setType] = useState<TypeFilter>("game");

  const counts = useMemo(() => {
    const byStore = new Map<StoreKey, number>();
    for (const item of listing.active) {
      if (type !== "all" && item.type !== type) continue;
      byStore.set(item.store, (byStore.get(item.store) ?? 0) + 1);
    }
    return byStore;
  }, [listing.active, type]);

  const visible = listing.active.filter(
    (item) => (type === "all" || item.type === type) && (stores.size === 0 || stores.has(item.store)),
  );

  function toggleStore(key: StoreKey) {
    setStores((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  const chip = (active: boolean) =>
    `rounded-full border px-3 py-1 text-sm transition ${
      active
        ? "border-zinc-100 bg-zinc-100 text-zinc-900"
        : "border-zinc-700 text-zinc-300 hover:border-zinc-500"
    }`;

  return (
    <div className="space-y-10">
      <section className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          {(["game", "loot", "all"] as const).map((t) => (
            <button key={t} type="button" className={chip(type === t)} onClick={() => setType(t)}>
              {t === "all" ? "ทั้งหมด" : TYPE_LABELS[t]}
            </button>
          ))}
          <span className="mx-1 h-5 w-px bg-zinc-700" />
          <button type="button" className={chip(stores.size === 0)} onClick={() => setStores(new Set())}>
            ทุกร้าน
          </button>
          {STORES.map((s) => (
            <button key={s.key} type="button" className={chip(stores.has(s.key))} onClick={() => toggleStore(s.key)}>
              {s.name}
              <span className="ml-1 text-xs opacity-60">{counts.get(s.key) ?? 0}</span>
            </button>
          ))}
        </div>

        {visible.length === 0 ? (
          <p className="rounded-lg border border-dashed border-zinc-800 p-8 text-center text-zinc-400">
            ตอนนี้ยังไม่มีของแจกตามที่เลือก ลองเลือกร้านหรือประเภทอื่นดู
          </p>
        ) : (
          <div className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map((item) => (
              <GiveawayCard key={item.id} item={item} />
            ))}
          </div>
        )}
      </section>

      {listing.upcoming.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-zinc-50">Epic กำลังจะแจก</h2>
          <div className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {listing.upcoming.map((item) => (
              <GiveawayCard key={item.id} item={item} />
            ))}
          </div>
        </section>
      )}

      {listing.updatedText && (
        <p className="text-xs text-zinc-500">ข้อมูลอัปเดตล่าสุด {listing.updatedText}</p>
      )}
    </div>
  );
}
