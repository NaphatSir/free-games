"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { GiveawayCard } from "@/components/giveaway-card";
import { AlertIcon, CalendarIcon, CheckIcon, CloseIcon, SearchIcon, SortIcon } from "@/components/icons";
import { sumWorth, worthInUsd } from "@/lib/currency";
import {
  DEFAULT_FILTERS,
  parseFilters,
  toggleStore,
  TYPE_FILTERS,
  withFilters,
  type Filters,
  type SortMode,
} from "@/lib/filters";
import { hasEnded, remainingSortMs } from "@/lib/format";
import type { GiveawayListing } from "@/lib/giveaways";
import { staleSources } from "@/lib/source-health";
import { STORES, TYPE_LABELS, type StoreKey } from "@/lib/stores";
import { setHideClaimed, toggleClaimed, useClaimed, useHideClaimed } from "@/lib/use-claimed";
import { useCurrency } from "@/lib/use-currency";
import { useNow } from "@/lib/use-now";

/** การ์ดแถวบนสุด (3 คอลัมน์) โหลดรูปทันที — ที่เหลือโหลดเมื่อเลื่อนมาถึง */
const EAGER_IMAGE_COUNT = 3;
/** รอให้หยุดพิมพ์/กดก่อนค่อยเขียน URL — เบราว์เซอร์จำกัดจำนวนครั้งที่เรียก history API ได้ */
const URL_SYNC_DELAY_MS = 250;

interface Props {
  listing: GiveawayListing;
  /** เวลาบน server ตอน render */
  serverNow: number;
}

export function GiveawayBrowser({ listing, serverNow }: Props) {
  // ตัวกรองเริ่มจาก query string (ลิงก์ที่แชร์ / รีเฟรช) แล้วอยู่ใน state — URL เป็นเงาของ state
  const urlSearch = useSearchParams().toString();
  const [filters, setFilters] = useState<Filters>(() => parseFilters(new URLSearchParams(urlSearch)));
  const { type, stores, sort, query } = filters;
  const currency = useCurrency();
  const claimed = useClaimed();
  const hideClaimed = useHideClaimed();
  const now = useNow(serverNow);

  // เขียนตัวกรองลง URL ด้วย replaceState: ไม่เพิ่มประวัติ ไม่โหลดหน้าใหม่
  // urlSearch อยู่ใน deps → URL ถูกเปลี่ยนจากที่อื่น (เช่น กดเมนู "เกมฟรี") ก็เขียนกลับให้ตรงกับที่แสดงอยู่
  useEffect(() => {
    const timer = setTimeout(() => {
      const next = withFilters(window.location.search, filters);
      if (next === window.location.search.slice(1)) return;
      try {
        window.history.replaceState(
          null,
          "",
          `${window.location.pathname}${next ? `?${next}` : ""}${window.location.hash}`,
        );
      } catch {
        // เบราว์เซอร์ปฏิเสธเมื่อเรียกถี่เกิน — รอบถัดไปค่อยเขียนใหม่
      }
    }, URL_SYNC_DELAY_MS);
    return () => clearTimeout(timer);
  }, [filters, urlSearch]);

  const stale = useMemo(() => staleSources(listing.sources, now), [listing.sources, now]);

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

  const matching = useMemo(
    () =>
      ongoing.filter(
        (item) =>
          (type === "all" || item.type === type) &&
          (stores.length === 0 || stores.includes(item.store)) &&
          (!normalizedQuery || item.title.toLowerCase().includes(normalizedQuery)),
      ),
    [normalizedQuery, ongoing, stores, type],
  );

  const claimedCount = useMemo(
    () => matching.reduce((count, item) => count + (claimed.has(item.id) ? 1 : 0), 0),
    [claimed, matching],
  );

  const visible = useMemo(() => {
    const shown = hideClaimed ? matching.filter((item) => !claimed.has(item.id)) : matching;

    if (sort === "newest") return shown;

    return [...shown].sort((a, b) => {
      if (sort === "ending-soon") {
        return remainingSortMs(a.endsAt, a.sources, now) - remainingSortMs(b.endsAt, b.sources, now);
      }
      const priceA = worthInUsd(a.worth, listing.rates) ?? -1;
      const priceB = worthInUsd(b.worth, listing.rates) ?? -1;
      return priceB - priceA;
    });
  }, [claimed, hideClaimed, listing.rates, matching, now, sort]);

  const totalWorth = useMemo(
    () =>
      sumWorth(
        visible.map((item) => item.worth),
        currency,
        listing.rates,
      ),
    [currency, listing.rates, visible],
  );

  function update(patch: Partial<Filters>) {
    setFilters((prev) => ({ ...prev, ...patch }));
  }

  function selectStore(key: StoreKey) {
    setFilters((prev) => ({ ...prev, stores: toggleStore(prev.stores, key) }));
  }

  function resetFilters() {
    setFilters({ ...DEFAULT_FILTERS, type: "all" });
    setHideClaimed(false);
  }

  const hasCustomFilter =
    stores.length > 0 || normalizedQuery.length > 0 || sort !== DEFAULT_FILTERS.sort || hideClaimed;

  return (
    <div className="space-y-12">
      <section className="space-y-5">
        {stale.length > 0 && (
          <div
            role="status"
            className="flex items-start gap-3 rounded-2xl border border-amber-400/25 bg-amber-500/[0.08] px-4 py-3 text-amber-100"
          >
            <AlertIcon className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" strokeWidth={1.8} />
            <div className="space-y-1 text-xs leading-relaxed text-amber-200/85">
              <p className="text-sm font-semibold text-amber-100">ข้อมูลบางแหล่งอาจไม่เป็นปัจจุบัน</p>
              <ul>
                {stale.map((s) => (
                  <li key={s.source}>
                    <span className="font-medium text-amber-100">{s.label}</span>
                    {s.lastSuccessText ? ` — ดึงสำเร็จล่าสุด ${s.lastSuccessText}` : " — ยังดึงข้อมูลไม่สำเร็จ"}
                  </li>
                ))}
              </ul>
              <p>ของจากแหล่งนี้อาจหมดเขตไปแล้วหรือยังไม่ครบ ระบบจะลองดึงใหม่ในรอบถัดไป</p>
            </div>
          </div>
        )}

        <div className="space-y-3.5 rounded-2xl border border-white/[0.08] bg-zinc-900/55 p-3.5 shadow-lg shadow-black/20 backdrop-blur-sm sm:p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex w-full items-center gap-1 rounded-xl border border-white/[0.07] bg-zinc-950/80 p-1 sm:inline-flex sm:w-fit">
              {TYPE_FILTERS.map((t) => {
                const active = type === t;
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => update({ type: t })}
                    aria-pressed={active}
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
              <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <input
                type="search"
                value={query}
                onChange={(e) => update({ query: e.target.value })}
                placeholder="ค้นหาชื่อเกมหรือ DLC…"
                aria-label="ค้นหาชื่อเกมหรือ DLC"
                className="w-full rounded-xl border border-white/[0.08] bg-zinc-950/80 py-2 pl-9 pr-8 text-sm text-zinc-100 placeholder:text-zinc-500 transition focus:border-emerald-400/50 focus:outline-none focus:ring-2 focus:ring-emerald-400/20"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => update({ query: "" })}
                  aria-label="ล้างคำค้นหา"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer rounded-md p-0.5 text-zinc-400 hover:bg-white/10 hover:text-zinc-100"
                >
                  <CloseIcon className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-white/[0.06] pt-3">
            <button
              type="button"
              onClick={() => update({ stores: [] })}
              aria-pressed={stores.length === 0}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition ${
                stores.length === 0
                  ? "border-zinc-100 bg-zinc-100 text-zinc-950 shadow-sm"
                  : "border-white/[0.1] bg-zinc-950/60 text-zinc-300 hover:border-white/25 hover:text-white"
              }`}
            >
              ทุกร้าน
            </button>
            {STORES.map((s) => {
              const count = counts.get(s.key) ?? 0;
              const active = stores.includes(s.key);
              return (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => selectStore(s.key)}
                  aria-pressed={active}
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
            {(claimedCount > 0 || hideClaimed) && (
              <button
                type="button"
                onClick={() => setHideClaimed(!hideClaimed)}
                aria-pressed={hideClaimed}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-medium transition ${
                  hideClaimed
                    ? "border-emerald-400/50 bg-emerald-500/15 text-emerald-200"
                    : "border-white/[0.1] bg-zinc-950/60 text-zinc-300 hover:border-white/25 hover:text-white"
                }`}
              >
                <CheckIcon className="h-3 w-3" strokeWidth={3} />
                ซ่อนที่รับแล้ว
                <span className="tabular-nums opacity-70">{claimedCount}</span>
              </button>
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
            <SortIcon className="h-3.5 w-3.5 text-zinc-400" />
            <span>เรียงตาม</span>
            <select
              value={sort}
              aria-label="เรียงลำดับรายการ"
              onChange={(event) => update({ sort: event.target.value as SortMode })}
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
              <SearchIcon className="h-6 w-6" strokeWidth={1.8} />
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
            {visible.map((item, index) => (
              <GiveawayCard
                key={item.id}
                item={item}
                currency={currency}
                rates={listing.rates}
                now={now}
                priority={index < EAGER_IMAGE_COUNT}
                claimed={claimed.has(item.id)}
                onToggleClaimed={() => toggleClaimed(item.id)}
              />
            ))}
          </div>
        )}
      </section>

      {listing.upcoming.length > 0 && (
        <section className="space-y-5">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-sky-400/25 bg-sky-500/10 text-sky-300">
              <CalendarIcon className="h-5 w-5" strokeWidth={1.8} />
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
