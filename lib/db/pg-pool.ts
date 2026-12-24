// pool ของ node-postgres สำหรับ Neon บน Vercel — แยกจาก lib/db/index.ts เพื่อให้ test ได้ (tests/pg-pool.test.ts)
//
// ทำไมต้องมีมากกว่า `new Pool()`: Vercel "พัก" (suspend) function instance เมื่อไม่มี request ระหว่างนั้น timer ไม่เดิน
// connection ที่ว่างอยู่ใน pool จึงไม่ถูกปิดตาม idleTimeoutMillis และฝั่ง Neon ตัดทิ้งไปเอง พอ instance ตื่นมาเจอ 3 ปัญหา
//   1. connection ที่ตายแล้วส่ง event `error` ขึ้นมาที่ pool — ถ้าไม่มีใครรับ Node ถือเป็น uncaught exception แล้ว process ล้มทั้งตัว
//   2. request แรกหยิบ connection ที่ตายแล้วไปใช้ → "Connection terminated unexpectedly"
//   3. การเปิด connection ใหม่หลุดกลางทาง → "Client network socket disconnected before secure TLS connection was established"
import { attachDatabasePool } from "@vercel/functions/db-connections";
import { Pool, type PoolClient } from "pg";
import { withExplicitSslMode } from "./connection-string.mjs";

/** เปิด connection ไม่สำเร็จแบบชั่วคราว → ลองใหม่กี่ครั้ง / เว้นกี่ ms */
const CONNECT_RETRIES = 1;
const CONNECT_RETRY_DELAY_MS = 250;

const TRANSIENT_CODES = new Set([
  "ECONNRESET",
  "ECONNREFUSED",
  "ETIMEDOUT",
  "EPIPE",
  "EAI_AGAIN", // DNS ตอบไม่ทัน
  "57P03", // Postgres: cannot_connect_now (ฐานข้อมูลกำลังเริ่มทำงาน)
]);
const TRANSIENT_MESSAGES = [
  "Connection terminated unexpectedly",
  "Connection terminated due to connection timeout",
];

/**
 * true = เปิด connection ไม่สำเร็จเพราะเครือข่าย/ฐานข้อมูลยังไม่พร้อม ลองใหม่แล้วมีโอกาสผ่าน
 * (รหัสผ่านผิด, ไม่มีฐานข้อมูล, pool ถูกปิด ฯลฯ ลองใหม่ก็ไม่หาย → false)
 */
export function isTransientConnectError(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  const code = (err as NodeJS.ErrnoException).code;
  if (typeof code === "string" && TRANSIENT_CODES.has(code)) return true;
  return TRANSIENT_MESSAGES.some((message) => err.message.includes(message));
}

type ConnectCallback = (err: Error | undefined, client: PoolClient | undefined, done: PoolClient["release"]) => void;

export interface ConnectRetryOptions {
  retries?: number;
  delayMs?: number;
  log?: (message: string) => void;
}

/**
 * ให้ `pool.connect()` ลองใหม่เมื่อเปิด connection ไม่สำเร็จแบบชั่วคราว (`pool.query()` เรียก `connect` ข้างใน จึงได้ผลด้วย)
 *
 * ลองใหม่เฉพาะขั้น "ขอ connection" เท่านั้น — ตอนนั้นยังไม่มีคำสั่ง SQL ถูกส่งออกไป จึงไม่มีทางทำให้ insert/update ซ้ำ
 * query ที่ล้มหลังได้ connection แล้ว **ไม่** ลองใหม่ที่นี่ เพราะไม่รู้ว่าฝั่งฐานข้อมูลทำไปแล้วหรือยัง
 */
export function retryTransientConnect(pool: Pool, options: ConnectRetryOptions = {}): void {
  const { retries = CONNECT_RETRIES, delayMs = CONNECT_RETRY_DELAY_MS, log = console.warn } = options;
  const connect = pool.connect.bind(pool) as () => Promise<PoolClient>;

  async function connectWithRetry(): Promise<PoolClient> {
    for (let attempt = 0; ; attempt++) {
      try {
        return await connect();
      } catch (err) {
        if (attempt >= retries || !isTransientConnectError(err)) throw err;
        log(`[db] เชื่อมต่อฐานข้อมูลไม่สำเร็จ (${(err as Error).message}) — ลองใหม่`);
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
    }
  }

  // pg-pool รับได้ทั้งแบบ promise และ callback (pool.query ใช้แบบ callback) — คงทั้งสองแบบไว้
  pool.connect = ((callback?: ConnectCallback) => {
    const result = connectWithRetry();
    if (!callback) return result;
    result.then(
      (client) => callback(undefined, client, client.release),
      (err: Error) => callback(err, undefined, () => {}),
    );
  }) as Pool["connect"];
}

export interface PgPoolOptions {
  /**
   * true = ให้ Vercel รอจน connection ที่ว่างถูกปิดก่อนพัก instance (`attachDatabasePool`)
   * ค่าเริ่มต้น: เปิดเมื่อรันบน Vercel และไม่ใช่ตอน build
   */
  attachToVercel?: boolean;
  log?: (message: string) => void;
}

export function createPgPool(connectionString: string, options: PgPoolOptions = {}): Pool {
  const {
    attachToVercel = Boolean(process.env.VERCEL) && process.env.NEXT_PHASE !== "phase-production-build",
    log = console.warn,
  } = options;

  const pool = new Pool({
    connectionString: withExplicitSslMode(connectionString),
    max: 3,
    idleTimeoutMillis: 10_000,
  });

  // (1) connection ที่ว่างอยู่หลุด: pg-pool เอาออกจาก pool ให้แล้ว เหลือแค่ต้องมีคนรับ event ไม่ให้ process ล้ม
  pool.on("error", (err) => {
    log(`[db] connection ที่ว่างอยู่หลุด (${err.message}) — เอาออกจาก pool แล้ว`);
  });

  // (3) ต้องครอบ connect ก่อน attachDatabasePool เพราะตัวนั้นครอบ connect ซ้อนอีกชั้นเพื่อจำว่า connection เป็นของ request ไหน
  retryTransientConnect(pool, { log });

  // (2) Vercel จะไม่พัก instance จนกว่า idleTimeoutMillis ผ่านไปหลัง connection ถูกคืน → ไม่มี connection ค้างข้ามช่วงพัก
  if (attachToVercel) attachDatabasePool(pool);

  return pool;
}
