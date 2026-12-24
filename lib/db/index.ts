// เชื่อมฐานข้อมูล
// - มี DATABASE_URL (Neon / Postgres) → ใช้ node-postgres
// - ไม่มี (เครื่องตัวเองตอนพัฒนา) → ใช้ PGlite (Postgres ในไฟล์ .data/pglite) ไม่ต้องลงอะไรเพิ่ม
import "server-only";
import type { PgDatabase } from "drizzle-orm/pg-core";
import * as schema from "./schema";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type DB = PgDatabase<any, typeof schema>;

/**
 * true = `next build` ในเครื่องที่ไม่มี DATABASE_URL → `db` เป็น pool เปล่าที่ไม่เชื่อมต่อ ห้าม query
 * (โค้ดที่ทำงานตอน build ได้ เช่น metadata ของหน้าแรก ต้องเช็กค่านี้ก่อนอ่านฐานข้อมูล)
 */
export const isBuildPlaceholderDb =
  !process.env.DATABASE_URL && !process.env.VERCEL && process.env.NEXT_PHASE === "phase-production-build";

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
  if (isBuildPlaceholderDb) {
    // ตอน build ไม่มีหน้าไหน query จริง (หน้าที่ใช้ DB อ่านตอนมีคนเปิดเท่านั้น)
    // และ build ใช้หลาย worker พร้อมกัน → ไม่เปิด PGlite (ไฟล์เดียวกันเปิดซ้อนกันไม่ได้)
    const { Pool } = await import("pg");
    const { drizzle } = await import("drizzle-orm/node-postgres");
    return drizzle({ client: new Pool({ max: 1 }), schema }) as unknown as DB;
  }
  const { mkdirSync } = await import("node:fs");
  const { isMainThread } = await import("node:worker_threads");
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  const { acquirePgliteLock, pgliteLockHolder, releasePgliteLock } = await import("./pglite-lock");
  const dir = process.env.PGLITE_DIR ?? "./.data/pglite";
  const lockPath = `${dir.replace(/[\\/]+$/, "")}.lock`;

  // เปิดโฟลเดอร์พร้อมกันหลายตัวแล้วข้อมูลพัง (ดู ./pglite-lock.ts) → ใช้โฟลเดอร์ได้เฉพาะ main thread ของ process ที่ได้ lock
  // next dev รันโค้ดแอปซ้ำใน worker thread ของตัวเองด้วย (dev validation worker — globalThis แยก)
  // และอาจเปิด process ช่วย ('use cache' probe) → ตัวที่ไม่ได้เป็นเจ้าของใช้ PGlite ในหน่วยความจำ (ตารางว่าง) แทน
  let owner = false;
  if (isMainThread) {
    mkdirSync(dir, { recursive: true });
    owner = acquirePgliteLock(lockPath);
    if (owner) {
      process.once("exit", () => releasePgliteLock(lockPath));
    } else {
      console.warn(
        `[db] ${dir} ถูกเปิดอยู่โดย process ${pgliteLockHolder(lockPath)} (dev server อีกตัว หรือ process ช่วยของ Next)` +
          ` — ใช้ฐานข้อมูลชั่วคราวในหน่วยความจำแทน ข้อมูลจะไม่ถูกบันทึก (ถ้าไม่มี process นั้นแล้ว ให้ลบ ${lockPath})`,
      );
    }
  }
  const client = owner ? new PGlite(dir) : new PGlite();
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
