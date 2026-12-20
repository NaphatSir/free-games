// lock ของโฟลเดอร์ PGlite (ฐานข้อมูลตอน dev)
// PGlite เปิดโฟลเดอร์เดียวกันซ้อนกันได้โดยไม่ error (Postgres ใน WASM มี pid 42 เสมอ เลยเช็ก postmaster.pid ไม่ได้)
// แล้วข้อมูลพังเงียบ ๆ: แถวหาย / checkpoint record โดนเขียนทับ → เปิดครั้งหน้าไม่ขึ้น ("PGlite failed to initialize properly")
// → ให้มีเจ้าของได้ process เดียว: ไฟล์ lock เก็บ pid ของเจ้าของ ถ้า process นั้นตายไปแล้ว (เช่นโดน kill) ถือว่า lock ว่าง
import { closeSync, openSync, readFileSync, unlinkSync, writeSync } from "node:fs";

function isAlive(pid: number): boolean {
  try {
    process.kill(pid, 0); // signal 0 = แค่เช็กว่ามี process นี้อยู่
    return true;
  } catch (err) {
    return (err as NodeJS.ErrnoException).code === "EPERM"; // มีอยู่แต่ไม่มีสิทธิ์ส่ง signal
  }
}

function readHolderPid(lockPath: string): number | null {
  try {
    const pid = (JSON.parse(readFileSync(lockPath, "utf8")) as { pid?: unknown }).pid;
    return typeof pid === "number" && Number.isInteger(pid) && pid > 0 ? pid : null;
  } catch {
    return null; // ไม่มีไฟล์ / ไฟล์เสีย
  }
}

/**
 * จอง lock ให้ process `pid` — true = ได้เป็นเจ้าของ (ใช้โฟลเดอร์ได้)
 * false = process อื่นที่ยังทำงานอยู่ถือ lock ไว้
 * lock ของ pid ตัวเองถือว่าเป็นของเรา (เรียกซ้ำได้ / pid ซ้ำกับ process เก่าที่ตายไปแล้ว)
 */
export function acquirePgliteLock(lockPath: string, pid: number = process.pid): boolean {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const fd = openSync(lockPath, "wx"); // สร้างใหม่เท่านั้น — atomic ข้าม process
      try {
        writeSync(fd, JSON.stringify({ pid, createdAt: new Date().toISOString() }));
      } finally {
        closeSync(fd);
      }
      return true;
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== "EEXIST") throw err;
    }

    const holder = readHolderPid(lockPath);
    if (holder === pid) return true;
    if (holder !== null && isAlive(holder)) return false;
    // lock ค้างจาก process ที่ตายไปแล้ว หรือไฟล์เสีย → ลบแล้วลองจองใหม่
    try {
      unlinkSync(lockPath);
    } catch {
      // process อื่นลบไปก่อนแล้ว — ลองรอบถัดไป
    }
  }
  return false;
}

/** คืน lock เฉพาะเมื่อ `pid` เป็นเจ้าของ */
export function releasePgliteLock(lockPath: string, pid: number = process.pid): void {
  if (readHolderPid(lockPath) !== pid) return;
  try {
    unlinkSync(lockPath);
  } catch {
    // ไม่มีไฟล์แล้ว
  }
}

/** pid ที่ถือ lock อยู่ (ไว้บอกใน log) */
export function pgliteLockHolder(lockPath: string): number | null {
  return readHolderPid(lockPath);
}
