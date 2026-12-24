// pool ของ node-postgres (Neon บน Vercel): connection หลุดต้องไม่ทำให้ process ล้ม / หน้าเว็บ error
import { createServer, type Server } from "node:net";
import { Client, type Pool, type PoolClient } from "pg";
import { afterEach, describe, expect, it, vi } from "vitest";
import { withExplicitSslMode } from "@/lib/db/connection-string.mjs";
import { createPgPool, isTransientConnectError, retryTransientConnect } from "@/lib/db/pg-pool";

describe("withExplicitSslMode", () => {
  it.each(["prefer", "require", "verify-ca"])("sslmode=%s → verify-full", (mode) => {
    expect(withExplicitSslMode(`postgres://u:p@host/db?sslmode=${mode}`)).toBe("postgres://u:p@host/db?sslmode=verify-full");
  });

  it("แก้เฉพาะ sslmode ส่วนอื่นของ connection string เหมือนเดิมทุกตัวอักษร", () => {
    expect(
      withExplicitSslMode("postgresql://neondb_owner:p%40ss%2Fw0rd@ep-x-pooler.aws.neon.tech/neondb?channel_binding=require&sslmode=require&application_name=web"),
    ).toBe("postgresql://neondb_owner:p%40ss%2Fw0rd@ep-x-pooler.aws.neon.tech/neondb?channel_binding=require&sslmode=verify-full&application_name=web");
  });

  it.each([
    ["verify-full อยู่แล้ว", "postgres://u:p@host/db?sslmode=verify-full"],
    ["ปิด SSL (ตั้งใจ)", "postgres://u:p@host/db?sslmode=disable"],
    ["ไม่ตรวจใบรับรอง (ตั้งใจ)", "postgres://u:p@host/db?sslmode=no-verify"],
    ["ไม่มี sslmode (Postgres ในเครื่อง)", "postgres://u:p@localhost:5432/db"],
    ["เลือกความหมายแบบ libpq เอง", "postgres://u:p@host/db?uselibpqcompat=true&sslmode=require"],
    ["ค่าอื่นที่ลงท้ายคล้ายกัน", "postgres://u:p@host/db?sslmode=required&xsslmode=require"],
  ])("%s → ไม่แตะ", (_label, url) => {
    expect(withExplicitSslMode(url)).toBe(url);
  });

  it("pg ไม่เตือนแล้ว และยังตรวจใบรับรองเต็มรูปแบบเหมือนเดิม", () => {
    const emitWarning = vi.spyOn(process, "emitWarning").mockImplementation(() => {});
    try {
      const neonUrl = "postgres://u:p@host.example/db?sslmode=require";
      const ssl = (url: string) => (new Client({ connectionString: url }) as unknown as { connectionParameters: { ssl: unknown } }).connectionParameters.ssl;

      const fixed = ssl(withExplicitSslMode(neonUrl));
      expect(emitWarning).not.toHaveBeenCalled();

      // ตัวควบคุม: ค่าเดิมจาก Neon ทำให้ pg เตือนจริง และได้ค่า ssl เดียวกัน (= พฤติกรรมไม่เปลี่ยน)
      const original = ssl(neonUrl);
      expect(emitWarning).toHaveBeenCalledTimes(1);
      expect(String(emitWarning.mock.calls[0][0])).toContain("SECURITY WARNING");
      expect(fixed).toEqual(original);
      expect(fixed).toEqual({}); // {} = ใช้ค่าเริ่มต้นของ TLS: rejectUnauthorized + ตรวจชื่อ host
    } finally {
      emitWarning.mockRestore();
    }
  });
});

describe("isTransientConnectError", () => {
  const withCode = (message: string, code: string) => Object.assign(new Error(message), { code });

  it.each([
    ["TLS หลุดก่อนเชื่อมเสร็จ (ที่เจอบน production)", withCode("Client network socket disconnected before secure TLS connection was established", "ECONNRESET")],
    ["connection ถูกตัด (ที่เจอบน production)", new Error("Connection terminated unexpectedly")],
    ["เชื่อมไม่ทันเวลา", new Error("Connection terminated due to connection timeout")],
    ["ปลายทางไม่รับ", withCode("connect ECONNREFUSED 127.0.0.1:5432", "ECONNREFUSED")],
    ["DNS ตอบไม่ทัน", withCode("getaddrinfo EAI_AGAIN host", "EAI_AGAIN")],
    ["ฐานข้อมูลกำลังเริ่มทำงาน", withCode("the database system is starting up", "57P03")],
  ])("%s → ลองใหม่", (_label, err) => {
    expect(isTransientConnectError(err)).toBe(true);
  });

  it.each([
    ["รหัสผ่านผิด", withCode('password authentication failed for user "u"', "28P01")],
    ["ไม่มีฐานข้อมูลนี้", withCode('database "x" does not exist', "3D000")],
    ["connection เต็ม", withCode("sorry, too many clients already", "53300")],
    ["ชื่อ host ผิด", withCode("getaddrinfo ENOTFOUND nope.invalid", "ENOTFOUND")],
    ["pool ถูกปิดแล้ว", new Error("Cannot use a pool after calling end on the pool")],
    ["ไม่ใช่ Error", "ECONNRESET"],
  ])("%s → ไม่ลองใหม่", (_label, err) => {
    expect(isTransientConnectError(err)).toBe(false);
  });
});

describe("retryTransientConnect", () => {
  const client = { release: () => {} } as unknown as PoolClient;
  const reset = () => Object.assign(new Error("socket hang up"), { code: "ECONNRESET" });

  /** pool ปลอมที่ `connect` ให้ผลตามลำดับใน `results` */
  function fakePool(results: (PoolClient | Error)[]) {
    const connect = vi.fn(async () => {
      const next = results.shift();
      if (next === undefined) throw new Error("เรียก connect เกินที่เตรียมไว้");
      if (next instanceof Error) throw next;
      return next;
    });
    const pool = { connect } as unknown as Pool;
    const log = vi.fn();
    retryTransientConnect(pool, { delayMs: 0, log });
    return { pool, connect, log };
  }

  it("หลุดชั่วคราวครั้งแรก → ลองใหม่แล้วได้ connection", async () => {
    const { pool, connect, log } = fakePool([reset(), client]);
    await expect(pool.connect()).resolves.toBe(client);
    expect(connect).toHaveBeenCalledTimes(2);
    expect(log).toHaveBeenCalledTimes(1);
  });

  it("สำเร็จตั้งแต่ครั้งแรก → ไม่ลองซ้ำ ไม่ log", async () => {
    const { pool, connect, log } = fakePool([client]);
    await expect(pool.connect()).resolves.toBe(client);
    expect(connect).toHaveBeenCalledTimes(1);
    expect(log).not.toHaveBeenCalled();
  });

  it("หลุดซ้ำอีก → เลิก แล้วส่ง error ตัวล่าสุดออกไป (ไม่วนไม่จบ)", async () => {
    const last = reset();
    const { pool, connect } = fakePool([reset(), last, client]);
    await expect(pool.connect()).rejects.toBe(last);
    expect(connect).toHaveBeenCalledTimes(2);
  });

  it("error ที่ลองใหม่ก็ไม่หาย (รหัสผ่านผิด) → ไม่ลองใหม่", async () => {
    const denied = Object.assign(new Error("password authentication failed"), { code: "28P01" });
    const { pool, connect } = fakePool([denied, client]);
    await expect(pool.connect()).rejects.toBe(denied);
    expect(connect).toHaveBeenCalledTimes(1);
  });

  it("แบบ callback (ที่ pool.query ใช้) → ลองใหม่เหมือนกัน และได้ client + release", async () => {
    const { pool, connect } = fakePool([reset(), client]);
    const result = await new Promise<unknown[]>((resolve) => pool.connect((...args) => resolve(args)));
    expect(result).toEqual([undefined, client, client.release]);
    expect(connect).toHaveBeenCalledTimes(2);
  });

  it("แบบ callback → ล้มจริงได้ error ใน callback", async () => {
    const last = reset();
    const { pool } = fakePool([reset(), last]);
    const [err, got] = await new Promise<unknown[]>((resolve) => pool.connect((...args) => resolve(args)));
    expect(err).toBe(last);
    expect(got).toBeUndefined();
  });
});

describe("createPgPool", () => {
  let server: Server | undefined;
  let pool: Pool | undefined;

  afterEach(async () => {
    await pool?.end().catch(() => {});
    await new Promise<void>((resolve) => (server ? server.close(() => resolve()) : resolve()));
    server = pool = undefined;
  });

  /** server ที่รับ connection แล้วตัดทิ้งทันที (เหมือน connection ไป Neon หลุดกลางทาง) */
  async function droppingServer() {
    let connections = 0;
    server = createServer((socket) => {
      connections++;
      socket.destroy();
    });
    await new Promise<void>((resolve) => server!.listen(0, "127.0.0.1", resolve));
    const { port } = server.address() as { port: number };
    return { url: `postgres://u:p@127.0.0.1:${port}/db`, connections: () => connections };
  }

  it("connection ที่ว่างอยู่หลุด → log แล้วไปต่อ process ไม่ล้ม", () => {
    const log = vi.fn();
    pool = createPgPool("postgres://u:p@127.0.0.1:1/db", { attachToVercel: false, log });
    // ไม่มีตัวรับ event → EventEmitter.emit("error") จะ throw (= uncaught exception บน production)
    expect(() => pool!.emit("error", new Error("Connection terminated unexpectedly"), {} as PoolClient)).not.toThrow();
    expect(log).toHaveBeenCalledTimes(1);
    expect(log.mock.calls[0][0]).toContain("Connection terminated unexpectedly");
  });

  it("attachToVercel → attachDatabasePool รู้จัก pool ของ pg (ฟัง event release) และไม่ทำอะไรนอก Vercel", async () => {
    const { url, connections } = await droppingServer();
    const log = vi.fn();
    pool = createPgPool(url, { attachToVercel: true, log });
    expect(pool.listenerCount("release")).toBe(1);

    // ครอบ connect 2 ชั้น (retry + ของ Vercel) แล้ว pool.query ยังลองใหม่ 1 ครั้งและคืน error จริงของ pg
    const err = await pool.query("select 1").then(
      () => null,
      (e: unknown) => e,
    );
    expect(err).toBeInstanceOf(Error);
    expect(isTransientConnectError(err)).toBe(true);
    expect(connections()).toBe(2);
    expect(log).toHaveBeenCalledTimes(1);
  });

  it("ไม่ attach (ในเครื่อง / ตอน build) → ไม่มีตัวฟัง release", () => {
    pool = createPgPool("postgres://u:p@127.0.0.1:1/db", { attachToVercel: false, log: () => {} });
    expect(pool.listenerCount("release")).toBe(0);
  });
});
