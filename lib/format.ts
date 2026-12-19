// จัดรูปแบบข้อความที่ใช้ทั้งหน้าเว็บและอีเมล

const dateTimeFmt = new Intl.DateTimeFormat("th-TH", {
  timeZone: "Asia/Bangkok",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

// GamerPower ไม่บอก timezone → แสดงแค่วันที่ตามที่เขาเขียนไว้ (อ่านแบบ UTC จะได้วันที่ตรงกับต้นทาง)
const dateOnlyFmt = new Intl.DateTimeFormat("th-TH", {
  timeZone: "UTC",
  day: "numeric",
  month: "short",
  year: "numeric",
});

/** วันหมดเขต: ข้อมูลจาก Epic แม่นยำถึงนาที (เวลาไทย) / จาก GamerPower แสดงแค่วันที่ */
export function formatDeadline(date: Date | null, sources: readonly string[]): string | null {
  if (!date) return null;
  return sources.includes("epic") ? `${dateTimeFmt.format(date)} น.` : dateOnlyFmt.format(date);
}

export function formatStart(date: Date | null): string | null {
  return date ? `${dateTimeFmt.format(date)} น.` : null;
}

const MINUTE_MS = 60_000;
const DAY_MS = 24 * 60 * MINUTE_MS;
const BANGKOK_OFFSET_MS = 7 * 60 * MINUTE_MS;

function gamerPowerRemainingDays(endMs: number, now: number): number {
  return Math.floor(endMs / DAY_MS) - Math.floor((now + BANGKOK_OFFSET_MS) / DAY_MS);
}

/** ของ Epic ที่เลยเวลาหมดแล้ว (รอบเช็กยังไม่มาเก็บ) — วันหมดของ GamerPower ไม่แม่นพอที่จะซ่อน */
export function hasEnded(endsAt: string | null, sources: readonly string[], now: number): boolean {
  return endsAt !== null && sources.includes("epic") && Date.parse(endsAt) <= now;
}

/** ใกล้หมดเขต: Epic เหลือไม่ถึง 24 ชม. หรือ GamerPower เป็น "วันสุดท้าย" */
export function isEndingSoon(endsAt: string | null, sources: readonly string[], now: number): boolean {
  if (endsAt === null) return false;
  const end = Date.parse(endsAt);
  if (!sources.includes("epic")) {
    return gamerPowerRemainingDays(end, now) === 0;
  }
  return end > now && end - now < DAY_MS;
}

/** เวลาที่เหลือ (ms) สำหรับเรียงลำดับ "ใกล้หมดเขตก่อน" — ไม่รู้หรือหมดแล้วไปท้ายสุด */
export function remainingSortMs(endsAt: string | null, sources: readonly string[], now: number): number {
  if (endsAt === null) return Number.POSITIVE_INFINITY;
  const end = Date.parse(endsAt);
  if (!sources.includes("epic")) {
    const days = gamerPowerRemainingDays(end, now);
    if (days < 0) return Number.POSITIVE_INFINITY;
    return days === 0 ? DAY_MS - 1 : (days + 1) * DAY_MS;
  }
  return end > now ? end - now : Number.POSITIVE_INFINITY;
}

/** เวลาที่เหลือ: Epic ละเอียดถึงนาที / GamerPower นับเป็นวันตามวันที่ไทย — null = ไม่รู้หรือหมดแล้ว */
export function formatRemaining(
  endsAt: string | null,
  sources: readonly string[],
  now: number,
): string | null {
  if (endsAt === null) return null;
  const end = Date.parse(endsAt);

  if (!sources.includes("epic")) {
    const days = gamerPowerRemainingDays(end, now);
    if (days < 0) return null;
    return days === 0 ? "วันสุดท้าย" : `เหลือ ${days} วัน`;
  }

  if (end <= now) return null;
  const total = Math.floor((end - now) / MINUTE_MS);
  const days = Math.floor(total / (24 * 60));
  const hours = Math.floor((total % (24 * 60)) / 60);
  const minutes = total % 60;
  if (days > 0) return `เหลือ ${days} วัน${hours > 0 ? ` ${hours} ชม.` : ""}`;
  if (hours > 0) return `เหลือ ${hours} ชม.${minutes > 0 ? ` ${minutes} นาที` : ""}`;
  return minutes > 0 ? `เหลือ ${minutes} นาที` : "เหลือไม่ถึง 1 นาที";
}
