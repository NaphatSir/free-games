// login จำลอง (app/api/dev/login) — ด่านเดียวที่ตัดสินว่าเปิดใช้ได้ไหม
// ต้องครบทั้ง 3 ข้อ: รันด้วย `next dev`, ตั้ง DEV_LOGIN=1 เอง, และไม่ได้อยู่บน Vercel
export function isDevLoginEnabled(env: Record<string, string | undefined> = process.env): boolean {
  return env.NODE_ENV === "development" && env.DEV_LOGIN === "1" && !env.VERCEL;
}
