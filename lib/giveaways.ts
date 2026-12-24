// ข้อมูลของแจกสำหรับหน้าเว็บ (อ่านจาก DB ที่ cron อัปเดตทุก 6 ชั่วโมง ไม่ยิง API ทุกครั้งที่มีคนเปิดหน้า)
import "server-only";
import { asc, desc, eq, inArray } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/lib/db";
import { giveaways, sourceStatus, type GiveawayRow } from "@/lib/db/schema";
import type { Rates } from "@/lib/currency";
import { getUsdRates } from "@/lib/exchange-rate";
import type { FeedItem } from "@/lib/feed";
import { formatDeadline, formatStart } from "@/lib/format";
import { isKnownSource, SOURCE_LABELS, type SourceHealth } from "@/lib/source-health";
import type { GiveawayType, StoreKey } from "@/lib/stores";

export const GIVEAWAYS_TAG = "giveaways";

/** ข้อมูลที่ส่งให้หน้าเว็บ (วันที่เป็น ISO string เพราะต้องส่งข้าม Server → Client Component) */
export interface GiveawayView {
  id: number;
  store: StoreKey;
  type: GiveawayType;
  title: string;
  /** ราคาดิบจากต้นทาง — แปลงตามสกุลเงินที่เลือกตอนแสดงผล (convertWorth) */
  worth: string | null;
  image: string | null;
  url: string;
  instructions: string | null;
  sources: string[];
  /** จัดรูปแบบไว้แล้วบน server (กันข้อความวันที่ไม่ตรงกันตอน hydrate) */
  startText: string | null;
  deadlineText: string | null;
  /** ISO string — ใช้คำนวณเวลาที่เหลือบนการ์ด */
  endsAt: string | null;
  status: "active" | "upcoming";
}

export interface GiveawayListing {
  active: GiveawayView[];
  upcoming: GiveawayView[];
  /** เรตสำหรับแปลงราคาเดิม */
  rates: Rates;
  /** เวลาที่ดึงข้อมูลสำเร็จล่าสุด (เวลาไทย) */
  updatedText: string | null;
  /** สถานะของแต่ละแหล่งข้อมูล — หน้าเว็บเตือนเมื่อแหล่งไหนดึงไม่สำเร็จติดกันหลายรอบ (staleSources) */
  sources: SourceHealth[];
}

export async function getGiveawayListing(): Promise<GiveawayListing> {
  "use cache";
  cacheLife("hours");
  cacheTag(GIVEAWAYS_TAG);

  const [rows, sources, rates] = await Promise.all([
    db
      .select()
      .from(giveaways)
      .where(inArray(giveaways.status, ["active", "upcoming"]))
      .orderBy(desc(giveaways.activeSince), asc(giveaways.title)),
    db
      .select({ source: sourceStatus.source, lastSuccessAt: sourceStatus.lastSuccessAt })
      .from(sourceStatus)
      .orderBy(asc(sourceStatus.source)),
    getUsdRates(),
  ]);

  const lastSuccess = Math.max(0, ...sources.map((s) => s.lastSuccessAt?.getTime() ?? 0));

  return {
    active: rows.filter((r) => r.status === "active").map(toView),
    // ของที่กำลังจะมาเรียงตามเวลาเริ่ม
    upcoming: rows
      .filter((r) => r.status === "upcoming")
      .sort((a, b) => (a.startsAt?.getTime() ?? 0) - (b.startsAt?.getTime() ?? 0))
      .map(toView),
    rates,
    updatedText: lastSuccess ? formatStart(new Date(lastSuccess)) : null,
    // แหล่งที่เลิกใช้แล้ว (เหลือแต่แถวในตาราง) ไม่นับ
    sources: sources.flatMap((s) =>
      isKnownSource(s.source)
        ? [
            {
              source: s.source,
              label: SOURCE_LABELS[s.source],
              lastSuccessAt: s.lastSuccessAt?.toISOString() ?? null,
              lastSuccessText: formatStart(s.lastSuccessAt),
            },
          ]
        : [],
    ),
  };
}

/** RSS แสดงรายการล่าสุดไม่เกินเท่านี้ */
const FEED_LIMIT = 60;

/** ของที่กำลังแจกสำหรับ RSS (/feed.xml) — ใหม่สุดก่อน */
export async function getFeedData(): Promise<{ items: FeedItem[]; rates: Rates }> {
  "use cache";
  cacheLife("hours");
  cacheTag(GIVEAWAYS_TAG);

  const [rows, rates] = await Promise.all([
    db
      .select({
        id: giveaways.id,
        store: giveaways.store,
        type: giveaways.type,
        title: giveaways.title,
        description: giveaways.description,
        worth: giveaways.worth,
        url: giveaways.url,
        endsAt: giveaways.endsAt,
        sources: giveaways.sources,
        activeSince: giveaways.activeSince,
        firstSeenAt: giveaways.firstSeenAt,
      })
      .from(giveaways)
      .where(eq(giveaways.status, "active")),
    getUsdRates(),
  ]);

  const items = rows
    .map(({ activeSince, firstSeenAt, ...item }) => ({
      ...item,
      // ของที่มีอยู่ก่อนเริ่มติดตาม activeSince เป็น epoch → ใช้เวลาที่ระบบเห็นครั้งแรกแทน
      publishedAt: activeSince && activeSince.getTime() > 0 ? activeSince : firstSeenAt,
    }))
    .sort((a, b) => b.publishedAt.getTime() - a.publishedAt.getTime() || a.title.localeCompare(b.title))
    .slice(0, FEED_LIMIT);

  return { items, rates };
}

/** เลือกเฉพาะช่องที่การ์ดใช้ — ช่องอื่น (เช่น description) ไม่ส่งไปให้เบราว์เซอร์ */
function toView(r: GiveawayRow): GiveawayView {
  return {
    id: r.id,
    store: r.store as StoreKey,
    type: r.type as GiveawayType,
    title: r.title,
    worth: r.worth,
    image: r.image,
    url: r.url,
    instructions: r.instructions,
    sources: r.sources,
    startText: formatStart(r.startsAt),
    deadlineText: formatDeadline(r.endsAt, r.sources),
    endsAt: r.endsAt?.toISOString() ?? null,
    status: r.status as "active" | "upcoming",
  };
}
