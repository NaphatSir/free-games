// lock ของโฟลเดอร์ PGlite — กัน dev server / worker หลายตัวเปิดโฟลเดอร์เดียวกันจนข้อมูลพัง
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { acquirePgliteLock, pgliteLockHolder, releasePgliteLock } from "@/lib/db/pglite-lock";

let dir: string;
let lockPath: string;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "pglite-lock-"));
  lockPath = join(dir, "pglite.lock");
});

afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
});

/** pid ของ process ที่จบไปแล้วแน่ ๆ */
function deadPid(): number {
  const pid = spawnSync(process.execPath, ["-e", ""]).pid;
  if (!pid) throw new Error("spawn ไม่สำเร็จ");
  return pid;
}

describe("acquirePgliteLock", () => {
  it("ยังไม่มีใครถือ → ได้ lock และบันทึก pid ตัวเอง", () => {
    expect(acquirePgliteLock(lockPath)).toBe(true);
    expect(pgliteLockHolder(lockPath)).toBe(process.pid);
  });

  it("ถือ lock อยู่แล้ว เรียกซ้ำได้", () => {
    expect(acquirePgliteLock(lockPath)).toBe(true);
    expect(acquirePgliteLock(lockPath)).toBe(true);
  });

  it("process อื่นที่ยังทำงานอยู่ถือ lock → ไม่ได้ และไม่แตะไฟล์ของเขา", () => {
    // process แม่ของ test (vitest) ยังทำงานอยู่ตลอดการทดสอบ
    expect(acquirePgliteLock(lockPath, process.ppid)).toBe(true);
    expect(acquirePgliteLock(lockPath)).toBe(false);
    expect(pgliteLockHolder(lockPath)).toBe(process.ppid);
  });

  it("lock ค้างจาก process ที่ตายไปแล้ว (เช่นโดน kill) → ยึดคืนได้", () => {
    writeFileSync(lockPath, JSON.stringify({ pid: deadPid() }));
    expect(acquirePgliteLock(lockPath)).toBe(true);
    expect(pgliteLockHolder(lockPath)).toBe(process.pid);
  });

  it("ไฟล์ lock เสีย → ยึดคืนได้", () => {
    writeFileSync(lockPath, "not json");
    expect(acquirePgliteLock(lockPath)).toBe(true);
    expect(pgliteLockHolder(lockPath)).toBe(process.pid);
  });
});

describe("releasePgliteLock", () => {
  it("ลบเฉพาะ lock ของตัวเอง", () => {
    expect(acquirePgliteLock(lockPath, process.ppid)).toBe(true);
    releasePgliteLock(lockPath);
    expect(existsSync(lockPath)).toBe(true);
    expect(JSON.parse(readFileSync(lockPath, "utf8")).pid).toBe(process.ppid);

    rmSync(lockPath);
    expect(acquirePgliteLock(lockPath)).toBe(true);
    releasePgliteLock(lockPath);
    expect(existsSync(lockPath)).toBe(false);
  });

  it("ไม่มีไฟล์ lock → ไม่ error", () => {
    expect(() => releasePgliteLock(lockPath)).not.toThrow();
  });
});
