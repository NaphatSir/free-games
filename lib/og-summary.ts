import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { DEFAULT_CURRENCY, sumWorth } from "@/lib/currency";
import { isBuildPlaceholderDb } from "@/lib/db";
import { hasEnded } from "@/lib/format";
import { getGiveawayListing, GIVEAWAYS_TAG } from "@/lib/giveaways";
import { STORES, type StoreKey } from "@/lib/stores";

export interface StoreCount {
  key: StoreKey;
  shortName: string;
  color: string;
  count: number;
}

export interface OgSummary {
  activeCount: number;
  worthText: string | null;
  stores: StoreCount[];
  activeStoreText: string | null;
}

function storeCounts(counts: ReadonlyMap<StoreKey, number> = new Map()): StoreCount[] {
  return STORES.map(({ key, shortName, color }) => ({ key, shortName, color, count: counts.get(key) ?? 0 }));
}

/** ยังไม่มีของแจก / อ่านข้อมูลไม่ได้ → รูปและ metadata ใช้ข้อความตั้งต้น */
function emptySummary(): OgSummary {
  return { activeCount: 0, worthText: null, stores: storeCounts(), activeStoreText: null };
}

/**
 * สรุปสำหรับ title / description ของหน้าแรกและรูป OG
 *
 * เป็น 'use cache' (ไม่อ่าน request) เพื่อให้ metadata ของหน้าแรกอยู่ใน static shell ได้
 * → icon และ og:* อยู่ใน <head> ตั้งแต่ไบต์แรกสำหรับทุก User-Agent โดยไม่ต้องรอฐานข้อมูล
 * cron เรียก revalidateTag(GIVEAWAYS_TAG) หลังรอบเช็ก → ตัวเลขใน title ตามทัน
 */
export async function getOgSummary(): Promise<OgSummary> {
  "use cache";
  cacheTag(GIVEAWAYS_TAG);
  const summary = await loadSummary();
  // อ่านไม่ได้ → จำข้อความตั้งต้นไว้แค่ช่วงสั้น ๆ แล้วลองใหม่
  if (summary) cacheLife("hours");
  else cacheLife("minutes");
  return summary ?? emptySummary();
}

/** null = อ่านข้อมูลไม่ได้ */
async function loadSummary(): Promise<OgSummary | null> {
  if (isBuildPlaceholderDb) return null;
  try {
    const listing = await getGiveawayListing();
    const now = Date.now();
    const active = listing.active.filter((g) => !hasEnded(g.endsAt, g.sources, now));

    if (active.length === 0) return emptySummary();

    const counts = new Map<StoreKey, number>();
    for (const g of active) {
      counts.set(g.store, (counts.get(g.store) ?? 0) + 1);
    }

    const stores = storeCounts(counts);

    const worth = sumWorth(
      active.map((g) => g.worth),
      DEFAULT_CURRENCY,
      listing.rates,
    );

    const activeStoreText =
      stores
        .filter((s) => s.count > 0)
        .sort((a, b) => b.count - a.count)
        .map((s) => `${s.shortName} (${s.count})`)
        .join(", ") || null;

    return {
      activeCount: active.length,
      worthText: worth ? `${worth.text}+` : null,
      stores,
      activeStoreText,
    };
  } catch (err) {
    console.warn("[og] อ่านสรุปของแจกไม่สำเร็จ ใช้ข้อความตั้งต้นแทน:", err);
    return null;
  }
}
