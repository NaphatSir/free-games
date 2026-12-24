// GamerPower API (ฟรี ไม่ต้องมี key) — https://www.gamerpower.com/api-read
// เงื่อนไขการใช้: ต้องให้เครดิต GamerPower บนหน้าเว็บ (อยู่ใน footer)
import { storeFromPlatforms, type GiveawayType } from "@/lib/stores";
import { errorMessage, fetchJson, type SourceItem, type SourceResult } from "./types";

export const GAMERPOWER_URL =
  "https://www.gamerpower.com/api/filter?platform=pc&type=game.loot";

interface GamerPowerGiveaway {
  id: number;
  title: string;
  worth: string;
  image: string;
  thumbnail?: string;
  description: string;
  instructions: string;
  open_giveaway_url: string;
  published_date: string;
  type: string;
  platforms: string;
  end_date: string;
  status: string;
}

const STORE_SUFFIX =
  /\s*\((?:epic games|epic|steam|gog|itch\.?io|ubisoft(?: connect)?|ea|origin|battle\.net|indiegala|stove|pc)\)$/i;

/** "Courier of the Dead (Epic Games) Giveaway" → "Courier of the Dead" */
export function cleanTitle(raw: string): string {
  let title = raw.trim();
  for (;;) {
    const next = title
      .replace(/\s+giveaway$/i, "")
      .replace(STORE_SUFFIX, "")
      .replace(/\s+(?:steam|epic games|gog)$/i, "")
      .replace(/\s+key$/i, "")
      .trim();
    if (next === title || next === "") return title;
    title = next;
  }
}

/** เวลาใน GamerPower ไม่ระบุ timezone → ถือเป็น UTC (หน้าเว็บแสดงแค่วันที่) */
function parseDate(value: string | undefined): Date | null {
  if (!value || value === "N/A") return null;
  const date = new Date(value.replace(" ", "T") + "Z");
  return Number.isNaN(date.getTime()) ? null : date;
}

function mapType(type: string): GiveawayType | null {
  const t = type.toLowerCase();
  if (t === "game") return "game";
  if (t === "dlc" || t === "loot") return "loot";
  return null;
}

function httpUrl(value: unknown): string | null {
  return typeof value === "string" && /^https?:\/\//i.test(value) ? value : null;
}

function cleanText(value: string | undefined): string | null {
  if (!value) return null;
  const text = value.replace(/<br\s*\/?>/gi, "\n").replace(/\r\n/g, "\n").trim();
  return text || null;
}

/**
 * แปลงคำตอบของ GamerPower
 * - ไม่เจอของเลย GamerPower ตอบ {"status":0,...} (ไม่ใช่ array) → นับเป็น "ไม่มีของ" ไม่ใช่ error
 * - รูปแบบอื่นที่ไม่รู้จัก → throw
 * - รายการที่ช่องหลักหาย/ผิดชนิด → ข้ามเฉพาะชิ้นนั้น แต่ถ้าอ่านไม่ได้เลยทั้งชุด (รูปแบบ API เปลี่ยน) → throw
 *   เพราะถ้าคืนลิสต์ว่าง รอบเช็กจะเข้าใจว่า "ไม่มีของ" แล้วทำให้ของทุกชิ้นหมดอายุ
 */
export function normalizeGamerPower(data: unknown): SourceItem[] {
  if (!Array.isArray(data)) {
    if (data && typeof data === "object" && (data as { status?: unknown }).status === 0) {
      return [];
    }
    throw new Error("GamerPower ตอบกลับในรูปแบบที่ไม่รู้จัก");
  }
  const items: SourceItem[] = [];
  let malformed = 0;
  for (const raw of data as (Partial<GamerPowerGiveaway> | null)[]) {
    const url = httpUrl(raw?.open_giveaway_url);
    if (
      !raw ||
      typeof raw.id !== "number" ||
      typeof raw.platforms !== "string" ||
      typeof raw.title !== "string" ||
      !url
    ) {
      malformed++;
      continue;
    }
    if (raw.status && raw.status.toLowerCase() !== "active") continue;
    const store = storeFromPlatforms(raw.platforms);
    const type = mapType(raw.type ?? "");
    if (!store || !type) continue;
    const worth = raw.worth && raw.worth !== "N/A" ? raw.worth : null;
    items.push({
      source: "gamerpower",
      sourceId: String(raw.id),
      store,
      type,
      title: cleanTitle(raw.title),
      description: cleanText(raw.description),
      worth,
      image: httpUrl(raw.image) ?? httpUrl(raw.thumbnail),
      url,
      instructions: cleanText(raw.instructions),
      startsAt: parseDate(raw.published_date),
      endsAt: parseDate(raw.end_date),
      status: "active",
    });
  }
  if (malformed > 0 && malformed === data.length) throw new Error("GamerPower ตอบกลับในรูปแบบที่ไม่รู้จัก");
  return items;
}

export async function fetchGamerPower(): Promise<SourceResult> {
  try {
    const data = await fetchJson(GAMERPOWER_URL);
    return { source: "gamerpower", ok: true, items: normalizeGamerPower(data) };
  } catch (err) {
    return { source: "gamerpower", ok: false, error: errorMessage(err) };
  }
}
