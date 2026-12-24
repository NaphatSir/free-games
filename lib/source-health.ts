// สถานะของแหล่งข้อมูล — ใช้เตือนบนหน้าแรกเมื่อแหล่งไหนดึงไม่สำเร็จติดกันหลายรอบ
// (รอบเช็กไม่ทำให้ของ expired เมื่อดึงไม่สำเร็จ → รายการบนหน้าเว็บอาจค้างโดยไม่มีใครรู้)
import type { SourceName } from "@/lib/sources/types";

export const SOURCE_LABELS: Record<SourceName, string> = {
  epic: "Epic Games Store",
  gamerpower: "GamerPower",
};

const HOUR_MS = 60 * 60 * 1000;

/**
 * รอบเช็กห่างกัน 6 ชม. (Vercel อาจเรียกช้ากว่าเวลานัดได้อีกหลายนาที)
 * → พลาด 1 รอบ ห่างจากครั้งที่สำเร็จ 12 ชม.กว่า ๆ ยังไม่เตือน / เกิน 13 ชม. = พลาดติดกันอย่างน้อย 2 รอบ
 */
export const SOURCE_STALE_AFTER_MS = 13 * HOUR_MS;

export interface SourceHealth {
  source: SourceName;
  label: string;
  /** ISO string — null = ยังไม่เคยดึงสำเร็จ */
  lastSuccessAt: string | null;
  /** จัดรูปแบบไว้แล้วบน server (เวลาไทย) */
  lastSuccessText: string | null;
}

export function isKnownSource(source: string): source is SourceName {
  return Object.hasOwn(SOURCE_LABELS, source);
}

/** แหล่งที่ข้อมูลอาจไม่เป็นปัจจุบัน: ยังไม่เคยดึงสำเร็จ หรือสำเร็จครั้งล่าสุดนานเกิน SOURCE_STALE_AFTER_MS */
export function staleSources(sources: readonly SourceHealth[], now: number): SourceHealth[] {
  return sources.filter(
    (s) => s.lastSuccessAt === null || now - Date.parse(s.lastSuccessAt) > SOURCE_STALE_AFTER_MS,
  );
}
