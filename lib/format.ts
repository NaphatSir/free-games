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
