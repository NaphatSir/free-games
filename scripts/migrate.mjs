// รัน migration (โฟลเดอร์ drizzle/) กับฐานข้อมูลใน DATABASE_URL
// - ถูกเรียกก่อน next build (Vercel build จะอัปเดตตารางเองทุกครั้งที่ deploy)
// - ไม่มี DATABASE_URL (dev ในเครื่องใช้ PGlite) → ข้าม เพราะ PGlite รัน migration เองตอนเปิดแอป
import { config } from "dotenv";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import pg from "pg";
import { withExplicitSslMode } from "../lib/db/connection-string.mjs";

config({ path: ".env.local", quiet: true });

const url = process.env.DATABASE_URL;
if (!url) {
  if (process.env.VERCEL) {
    console.error("[migrate] ยังไม่ได้ตั้งค่า DATABASE_URL บน Vercel");
    process.exit(1);
  }
  console.log("[migrate] ไม่มี DATABASE_URL — ข้าม (ตอน dev ใช้ PGlite)");
  process.exit(0);
}

const pool = new pg.Pool({ connectionString: withExplicitSslMode(url), max: 1 });
try {
  await migrate(drizzle({ client: pool }), { migrationsFolder: "./drizzle" });
  console.log("[migrate] อัปเดตตารางเรียบร้อย");
} finally {
  await pool.end();
}
