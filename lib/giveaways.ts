// ข้อมูลของแจกสำหรับหน้าเว็บ (อ่านจาก DB ที่ cron อัปเดตทุกชั่วโมง ไม่ยิง API ทุกครั้งที่มีคนเปิดหน้า)
import "server-only";
import { asc, desc, inArray } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/lib/db";
import { giveaways, sourceStatus } from "@/lib/db/schema";
import { formatDeadline, formatStart } from "@/lib/format";
import type { GiveawayType, StoreKey } from "@/lib/stores";

export const GIVEAWAYS_TAG = "giveaways";

/** ข้อมูลที่ส่งให้หน้าเว็บ (วันที่เป็น ISO string เพราะต้องส่งข้าม Server → Client Component) */
export interface GiveawayView {
  id: number;
  store: StoreKey;
  type: GiveawayType;
  title: string;
  description: string | null;
  worth: string | null;
  image: string | null;
  url: string;
  instructions: string | null;
  sources: string[];
  /** จัดรูปแบบไว้แล้วบน server (กันข้อความวันที่ไม่ตรงกันตอน hydrate) */
  startText: string | null;
  deadlineText: string | null;
  status: "active" | "upcoming";
}

export interface GiveawayListing {
  active: GiveawayView[];
  upcoming: GiveawayView[];
  /** เวลาที่ดึงข้อมูลสำเร็จล่าสุด (เวลาไทย) */
  updatedText: string | null;
}

export async function getGiveawayListing(): Promise<GiveawayListing> {
  "use cache";
  cacheLife("hours");
  cacheTag(GIVEAWAYS_TAG);

  const rows = await db
    .select()
    .from(giveaways)
    .where(inArray(giveaways.status, ["active", "upcoming"]))
    .orderBy(desc(giveaways.activeSince), asc(giveaways.title));
  const sources = await db.select().from(sourceStatus);

  const views: GiveawayView[] = rows.map((r) => ({
    id: r.id,
    store: r.store as StoreKey,
    type: r.type as GiveawayType,
    title: r.title,
    description: r.description,
    worth: r.worth,
    image: r.image,
    url: r.url,
    instructions: r.instructions,
    sources: r.sources,
    startText: formatStart(r.startsAt),
    deadlineText: formatDeadline(r.endsAt, r.sources),
    status: r.status as "active" | "upcoming",
  }));

  const lastSuccess = sources
    .map((s) => s.lastSuccessAt?.getTime() ?? 0)
    .reduce((a, b) => Math.max(a, b), 0);

  return {
    active: views.filter((v) => v.status === "active"),
    // ของที่กำลังจะมาเรียงตามเวลาเริ่ม
    upcoming: rows
      .filter((r) => r.status === "upcoming")
      .sort((a, b) => (a.startsAt?.getTime() ?? 0) - (b.startsAt?.getTime() ?? 0))
      .map((r) => views.find((v) => v.id === r.id)!),
    updatedText: lastSuccess ? formatStart(new Date(lastSuccess)) : null,
  };
}
