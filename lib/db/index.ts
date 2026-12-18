// เชื่อมฐานข้อมูล
// - มี DATABASE_URL (Neon / Postgres) → ใช้ node-postgres
// - ไม่มี (เครื่องตัวเองตอนพัฒนา) → ใช้ PGlite (Postgres ในไฟล์ .data/pglite) ไม่ต้องลงอะไรเพิ่ม
import "server-only";
import type { PgDatabase } from "drizzle-orm/pg-core";
import * as schema from "./schema";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type DB = PgDatabase<any, typeof schema>;

async function createDb(): Promise<DB> {
  const url = process.env.DATABASE_URL;
  if (url) {
    const { Pool } = await import("pg");
    const { drizzle } = await import("drizzle-orm/node-postgres");
    const pool = new Pool({ connectionString: url, max: 3, idleTimeoutMillis: 10_000 });
    return drizzle({ client: pool, schema }) as unknown as DB;
  }
  if (process.env.VERCEL) {
    throw new Error("ยังไม่ได้ตั้งค่า DATABASE_URL บน Vercel");
  }
  if (process.env.NEXT_PHASE === "phase-production-build") {
    // ตอน build ไม่มีหน้าไหน query จริง (หน้าที่ใช้ DB อ่านตอนมีคนเปิดเท่านั้น)
    // และ build ใช้หลาย worker พร้อมกัน → ไม่เปิด PGlite (ไฟล์เดียวกันเปิดซ้อนกันไม่ได้)
    const { Pool } = await import("pg");
    const { drizzle } = await import("drizzle-orm/node-postgres");
    return drizzle({ client: new Pool({ max: 1 }), schema }) as unknown as DB;
  }
  const { mkdirSync } = await import("node:fs");
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  const dir = process.env.PGLITE_DIR ?? "./.data/pglite";
  mkdirSync(dir, { recursive: true });
  const client = new PGlite(dir);
  const db = drizzle({ client, schema });
  await migrate(db, { migrationsFolder: "./drizzle" });
  return db as unknown as DB;
}

// เก็บไว้ใน globalThis กัน hot reload ตอน dev สร้างการเชื่อมต่อซ้ำ
const globalForDb = globalThis as unknown as { __freeGamesDb?: Promise<DB> };
globalForDb.__freeGamesDb ??= createDb().catch((err) => {
  globalForDb.__freeGamesDb = undefined; // ให้ครั้งหน้าลองเชื่อมใหม่
  throw err;
});

export const db: DB = await globalForDb.__freeGamesDb;
export { schema };
