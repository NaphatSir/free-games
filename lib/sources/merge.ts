// รวมของแจกจากทุกแหล่งให้เหลือชิ้นละ 1 รายการ
// เกม Epic ชิ้นเดียวกันอาจมาทั้งจาก Epic เองและจาก GamerPower → จับคู่ด้วย ร้าน + ชื่อเกม
// - Epic ให้เวลาเริ่ม/หมด, ลิงก์, สถานะ (active/upcoming) ที่แม่นยำกว่า
// - GamerPower ให้ราคาเดิมและขั้นตอนรับเกม
import { titleKey } from "@/lib/stores";
import type { SourceItem, SourceName, SourceResult } from "./types";

export interface MergedItem extends Omit<SourceItem, "source" | "sourceId"> {
  /** `${store}:${titleKey}` — ตัวระบุของแจก 1 ชิ้นข้ามทุกแหล่ง */
  key: string;
  sources: SourceName[];
}

/** แหล่งที่อยู่ก่อนชนะ (ใช้ค่าของแหล่งนั้นก่อน) */
const PRIORITY: SourceName[] = ["epic", "gamerpower"];

export function itemKey(item: Pick<SourceItem, "store" | "title">): string {
  return `${item.store}:${titleKey(item.title)}`;
}

export function mergeSourceResults(results: SourceResult[]): MergedItem[] {
  const ordered = [...results].sort(
    (a, b) => PRIORITY.indexOf(a.source) - PRIORITY.indexOf(b.source),
  );
  const merged = new Map<string, MergedItem>();

  for (const result of ordered) {
    if (!result.ok) continue;
    for (const item of result.items) {
      const key = itemKey(item);
      const existing = merged.get(key);
      if (!existing) {
        const { source, sourceId: _sourceId, ...rest } = item;
        merged.set(key, { ...rest, key, sources: [source] });
        continue;
      }
      if (!existing.sources.includes(item.source)) existing.sources.push(item.source);
      // เติมเฉพาะช่องที่แหล่งก่อนหน้ายังไม่มี
      existing.worth ??= item.worth;
      existing.instructions ??= item.instructions;
      existing.description ??= item.description;
      existing.image ??= item.image;
      existing.startsAt ??= item.startsAt;
      existing.endsAt ??= item.endsAt;
    }
  }
  return [...merged.values()];
}
