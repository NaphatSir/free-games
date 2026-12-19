"use client";

import { useMemo, useState } from "react";
import { GiveawayCard } from "@/components/giveaway-card";
import { sumWorth, worthInUsd } from "@/lib/currency";
import { hasEnded, remainingSortMs } from "@/lib/format";
import type { GiveawayListing } from "@/lib/giveaways";
import { STORES, TYPE_LABELS, type GiveawayType, type StoreKey } from "@/lib/stores";
import { useCurrency } from "@/lib/use-currency";
import { useNow } from "@/lib/use-now";

type TypeFilter = "all" | GiveawayType;
type SortMode = "newest" | "ending-soon" | "price-desc";

interface Props {
  listing: GiveawayListing;
  /** เวลาบน server ตอน render */
  serverNow: number;
}

export function GiveawayBrowser({ listing, serverNow }: Props) {
  const [stores, setStores] = useState<Set<StoreKey>>(new Set());
  const [type, setType] = useState<TypeFilter>("game");
  const [sort, setSort] = useState<SortMode>("newest");
  const [query, setQuery] = useState("");
  const currency = useCurrency();
  const now = useNow(serverNow);

  // เกม Epic ที่หมดเวลาระหว่างรอบเช็ก → ซ่อนทันที (กดไปก็รับไม่ได้แล้ว)
  const ongoing = useMemo(
    () => listing.active.filter((item) => !hasEnded(item.endsAt, item.sources, now)),
    [listing.active, now],
  );

  const typeCounts = useMemo(() => {
    let game = 0;
    let loot = 0;
    for (const item of ongoing) {
      if (item.type === "game") game += 1;
      else loot += 1;
    }
    return { game, loot, all: ongoing.length };
  }, [ongoing]);

  const counts = useMemo(() => {
    const byStore = new Map<StoreKey, number>();
    for (const item of ongoing) {
      if (type !== "all" && item.type !== type) continue;
      byStore.set(item.store, (byStore.get(item.store) ?? 0) + 1);
    }
    return byStore;
  }, [ongoing, type]);

  const normalizedQuery = query.trim().toLowerCase();

  const visible = useMemo(() => {
    const filtered = ongoing.filter(
      (item) =>
        (type === "all" || item.type === type) &&
        (stores.size === 0 || stores.has(item.store)) &&
        (!normalizedQuery || item.title.toLowerCase().includes(normalizedQuery)),
    );

    if (sort === "newest") return filtered;

    return [...filtered].sort((a, b) => {
      if (sort === "ending-soon") {
        return remainingSortMs(a.endsAt, a.sources, now) - remainingSortMs(b.endsAt, b.sources, now);
      }
      const priceA = worthInUsd(a.worth, listing.rates) ?? -1;
      const priceB = worthInUsd(b.worth, listing.rates) ?? -1;
      return priceB - priceA;
    });
  }, [listing.rates, normalizedQuery, now, ongoing, sort, stores, type]);

  const totalWorth = useMemo(
    () =>
      sumWorth(
        visible.map((item) => item.worth),
        currency,
        listing.rates,
      ),
    [currency, listing.rates, visible],
  );

  function toggleStore(key: StoreKey) {
    setStores((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  function resetFilters() {
    setStores(new Set());
    setType("all");
    setSort("newest");
    setQuery("");
  }

  const hasCustomFilter = stores.size > 0 || normalizedQuery.length > 0 || sort !== "newest";

  return (
    <div className="space-y-12">
      <section className="space-y-5">
        <div className="space-y-3.5 rounded-2xl border border-white/[0.08] bg-zinc-900/55 p-3.5 shadow-lg shadow-black/20 backdrop-blur-sm sm:p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex w-full items-center gap-1 rounded-xl border border-white/[0.07] bg-zinc-950/80 p-1 sm:inline-flex sm:w-fit">
              {(["game", "loot", "all"] as const).map((t) => {
                const active = type === t;
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setType(t)}
                    className={`inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-medium transition sm:flex-none sm:px-3 sm:text-sm ${
                      active
                        ? "bg-emerald-500 text-zinc-950 shadow-sm shadow-emerald-500/25"
                        : "text-zinc-400 hover:text-zinc-100"
                    }`}
                  >
                    <span>{t === "all" ? "ALL" : TYPE_LABELS[t]}</span>
                    <span
                      className={`rounded-md px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${
                        active ? "bg-zinc-950/15 text-zinc-950" : "bg-white/[0.06] text-zinc-400"
                      }`}
                    >
                      {typeCounts[t]}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="relative w-full sm:max-w-xs">
              <svg
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                aria-hidden="true"
              >
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" strokeLinecap="round" />
              </svg>
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="ค้นหาชื่อเกมหรือ DLC…"
                aria-label="ค้นหาชื่อเกมหรือ DLC"
                className="w-full rounded-xl border border-white/[0.08] bg-zinc-950/80 py-2 pl-9 pr-8 text-sm text-zinc-100 placeholder:text-zinc-500 transition focus:border-emerald-400/50 focus:outline-none focus:ring-2 focus:ring-emerald-400/20"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="ล้างคำค้นหา"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer rounded-md p-0.5 text-zinc-400 hover:bg-white/10 hover:text-zinc-100"
                >
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                    <path d="M18 6 6 18M6 6l12 12" strokeLinecap="round" />
                  </svg>
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-white/[0.06] pt-3">
            <button
              type="button"
              onClick={() => setStores(new Set())}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition ${
                stores.size === 0
                  ? "border-zinc-100 bg-zinc-100 text-zinc-950 shadow-sm"
                  : "border-white/[0.1] bg-zinc-950/60 text-zinc-300 hover:border-white/25 hover:text-white"
              }`}
            >
              ทุกร้าน
            </button>
            {STORES.map((s) => {
              const count = counts.get(s.key) ?? 0;
              const active = stores.has(s.key);
              return (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => toggleStore(s.key)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition ${
                    active
                      ? "border-emerald-400/60 bg-emerald-500/15 text-emerald-200 ring-1 ring-emerald-400/25"
                      : count === 0
                        ? "border-white/[0.06] bg-zinc-950/35 text-zinc-500 hover:border-white/15 hover:text-zinc-300"
                        : "border-white/[0.1] bg-zinc-950/60 text-zinc-300 hover:border-white/25 hover:text-white"
                  }`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${s.dot} ${count === 0 && !active ? "opacity-40" : ""}`} />
                  <span>{s.name}</span>
                  <span className={`tabular-nums ${active ? "text-emerald-300" : "opacity-60"}`}>{count}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-400">
          <div className="flex flex-wrap items-center gap-2.5">
            <p>
              แสดง <span className="font-semibold text-zinc-100 tabular-nums">{visible.length}</span> รายการ
              {type !== "all" ? ` (${TYPE_LABELS[type]})` : ""}
            </p>
            {totalWorth && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 font-medium text-emerald-300 tabular-nums">
                <span className="text-emerald-400/80">มูลค่ารวม</span>
                <strong className="font-bold">
                  {totalWorth.approx && "≈ "}
                  {totalWorth.text}
                </strong>
              </span>
            )}
            {hasCustomFilter && (
              <button
                type="button"
                onClick={resetFilters}
                className="cursor-pointer font-medium text-emerald-400 transition hover:text-emerald-300"
              >
                ล้างตัวกรอง
              </button>
            )}
          </div>

          <label className="inline-flex items-center gap-2 rounded-xl border border-white/[0.08] bg-zinc-900/70 px-2.5 py-1.5 text-xs text-zinc-400 transition hover:border-white/20">
            <svg className="h-3.5 w-3.5 text-zinc-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
              <path d="M3 6h18M6 12h12M10 18h4" strokeLinecap="round" />
            </svg>
            <span>เรียงตาม</span>
            <select
              value={sort}
              aria-label="เรียงลำดับรายการ"
              onChange={(event) => setSort(event.target.value as SortMode)}
              className="cursor-pointer bg-transparent font-medium text-zinc-100 focus:outline-none"
            >
              <option value="newest" className="bg-zinc-900 text-zinc-100">
                ใหม่ล่าสุด
              </option>
              <option value="ending-soon" className="bg-zinc-900 text-zinc-100">
                ใกล้หมดเขตก่อน
              </option>
              <option value="price-desc" className="bg-zinc-900 text-zinc-100">
                ราคาเดิมสูงสุด
              </option>
            </select>
          </label>
        </div>

        {visible.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-white/[0.1] bg-zinc-900/30 px-6 py-14 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-800/80 text-zinc-400 ring-1 ring-white/10">
              <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" strokeLinecap="round" />
              </svg>
            </span>
            <p className="font-medium text-zinc-200">ไม่พบของแจกตามเงื่อนไขที่เลือก</p>
            <p className="text-sm text-zinc-400">ลองเลือกร้านอื่น เปลี่ยนประเภท หรือดูของแจกทั้งหมด</p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-1 cursor-pointer rounded-xl border border-white/15 bg-zinc-900 px-4 py-2 text-sm font-medium text-zinc-100 transition hover:border-emerald-400/50 hover:text-emerald-300"
            >
              แสดงทั้งหมด
            </button>
          </div>
        ) : (
          <div className="grid items-start gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map((item) => (
              <GiveawayCard key={item.id} item={item} currency={currency} rates={listing.rates} now={now} />
            ))}
          </div>
        )}
      </section>

      {listing.upcoming.length > 0 && (
        <section className="space-y-5">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-sky-400/25 bg-sky-500/10 text-sky-300">
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden="true">
                <rect x="3" y="4" width="18" height="18" rx="3" />
                <path d="M16 2v4M8 2v4M3 10h18" strokeLinecap="round" />
              </svg>
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-zinc-50">Epic กำลังจะแจก</h2>
                <span className="rounded-full border border-sky-400/25 bg-sky-500/10 px-2 py-0.5 text-xs font-semibold text-sky-300 tabular-nums">
                  {listing.upcoming.length}
                </span>
              </div>
              <p className="text-xs text-zinc-400">เกมฟรีรอบถัดไปบน Epic Games Store — เตรียมตัวรับได้เลย</p>
            </div>
          </div>

          <div className="grid items-start gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {listing.upcoming.map((item) => (
              <GiveawayCard key={item.id} item={item} currency={currency} rates={listing.rates} now={now} />
            ))}
          </div>
        </section>
      )}

      {listing.updatedText && (
        <div className="flex items-center justify-between border-t border-white/[0.06] pt-5 text-xs text-zinc-500">
          <span className="inline-flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400/80" />
            ข้อมูลอัปเดตล่าสุด {listing.updatedText}
          </span>
        </div>
      )}
    </div>
  );
}
