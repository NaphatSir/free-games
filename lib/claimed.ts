// เครื่องหมาย "รับแล้ว" บนการ์ด — เก็บ id ของแจกใน localStorage ของเบราว์เซอร์เท่านั้น ไม่ส่งขึ้น server
// (ส่วนที่แตะ localStorage อยู่ใน lib/use-claimed.ts — ไฟล์นี้เป็น logic ล้วน ทดสอบได้)

/** เก็บล่าสุดไม่เกินเท่านี้ — ของที่หมดไปแล้วค่อย ๆ ถูกดันออกเอง ไม่ต้องมีขั้นตอนล้าง */
export const MAX_CLAIMED = 500;

export const NO_CLAIMED: ReadonlySet<number> = new Set();

/** ค่าที่อ่านไม่ได้ (ถูกแก้มือ / รูปแบบเก่า) = ยังไม่ได้ติ๊กอะไร */
export function decodeClaimed(raw: string | null): ReadonlySet<number> {
  if (!raw) return NO_CLAIMED;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return NO_CLAIMED;
    const ids = parsed.filter((value): value is number => Number.isSafeInteger(value) && value > 0);
    return ids.length > 0 ? new Set(ids.slice(-MAX_CLAIMED)) : NO_CLAIMED;
  } catch {
    return NO_CLAIMED;
  }
}

export function encodeClaimed(ids: ReadonlySet<number>): string {
  return JSON.stringify([...ids]);
}

/** สลับเครื่องหมายของ id — คืนชุดใหม่เสมอ (ไม่แก้ชุดเดิม) และตัดรายการเก่าสุดเมื่อเกิน MAX_CLAIMED */
export function toggleClaimedId(ids: ReadonlySet<number>, id: number): ReadonlySet<number> {
  const next = new Set(ids);
  if (!next.delete(id)) next.add(id);
  for (const oldest of next) {
    if (next.size <= MAX_CLAIMED) break;
    next.delete(oldest);
  }
  return next;
}
