import type { GiveawayType, StoreKey } from "@/lib/stores";

export type SourceName = "epic" | "gamerpower";

/** ของแจก 1 ชิ้นในรูปแบบกลาง (หลังแปลงจากแต่ละแหล่งแล้ว) */
export interface SourceItem {
  source: SourceName;
  sourceId: string;
  store: StoreKey;
  type: GiveawayType;
  title: string;
  description: string | null;
  /** ราคาเดิมตามต้นทาง เช่น "$6.99" — แปลงสกุลเงินตอนแสดงผล (convertWorth) */
  worth: string | null;
  image: string | null;
  /** ลิงก์ไปหน้ารับเกม */
  url: string;
  /** ขั้นตอนรับเกม (ภาษาอังกฤษจาก GamerPower) */
  instructions: string | null;
  startsAt: Date | null;
  endsAt: Date | null;
  status: "active" | "upcoming";
}

/** ผลการดึงข้อมูล 1 แหล่ง: สำเร็จ (อาจไม่มีของเลยก็ได้) หรือพัง */
export type SourceResult =
  | { source: SourceName; ok: true; items: SourceItem[] }
  | { source: SourceName; ok: false; error: string };

export const FETCH_TIMEOUT_MS = 15_000;

export async function fetchJson(url: string): Promise<unknown> {
  const res = await fetch(url, {
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    headers: { accept: "application/json", "user-agent": "free-games-notifier/1.0" },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} จาก ${new URL(url).host}`);
  return res.json();
}

export function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}
