// ใช้ร่วมกันระหว่างแอป (lib/db/pg-pool.ts) กับ scripts/migrate.mjs — จึงเป็น .mjs ธรรมดาที่ Node รันได้ตรง ๆ

const ALIASED_SSL_MODE = /([?&]sslmode=)(?:prefer|require|verify-ca)(?=&|#|$)/g;
const LIBPQ_COMPAT = /[?&]uselibpqcompat=true(?=&|#|$)/;

/**
 * เปลี่ยน `sslmode=prefer|require|verify-ca` ใน connection string เป็น `sslmode=verify-full`
 *
 * pg 8 ถือว่า 3 ค่านี้ "เท่ากับ" verify-full อยู่แล้ว (ตรวจใบรับรอง + ชื่อ host) แต่พิมพ์ SECURITY WARNING ทุกครั้งที่ process เริ่ม
 * เพราะ pg 9 จะเปลี่ยนไปใช้ความหมายแบบ libpq ซึ่งหละหลวมกว่า (`require` = ไม่ตรวจใบรับรอง)
 * → ระบุ verify-full ตรง ๆ: พฤติกรรมวันนี้เหมือนเดิมทุกอย่าง คำเตือนหาย และอัปเกรด pg แล้วความปลอดภัยไม่ลดลงเงียบ ๆ
 * (Neon ใส่ `sslmode=require` มาใน DATABASE_URL และ Vercel integration เป็นคนจัดการค่านั้น จึงแก้ที่โค้ด)
 *
 * ไม่แตะ: `disable` / `no-verify` (คนตั้งตั้งใจ), ไม่มี sslmode (Postgres ในเครื่อง),
 * และเมื่อมี `uselibpqcompat=true` (คนตั้งเลือกความหมายแบบ libpq เอง)
 *
 * @param {string} connectionString
 * @returns {string}
 */
export function withExplicitSslMode(connectionString) {
  if (LIBPQ_COMPAT.test(connectionString)) return connectionString;
  return connectionString.replace(ALIASED_SSL_MODE, "$1verify-full");
}
