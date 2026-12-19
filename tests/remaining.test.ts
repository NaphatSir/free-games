// เวลาที่เหลือบนการ์ด: Epic รู้ถึงนาที / GamerPower รู้แค่วันที่
import { describe, expect, it } from "vitest";
import { formatRemaining, hasEnded, isEndingSoon, remainingSortMs } from "@/lib/format";

const NOW = Date.parse("2026-12-20T05:00:00Z"); // 12:00 เวลาไทย
const inMinutes = (minutes: number) => new Date(NOW + minutes * 60_000).toISOString();

describe("formatRemaining (Epic)", () => {
  it.each([
    [3 * 24 * 60 + 4 * 60 + 30, "เหลือ 3 วัน 4 ชม."],
    [24 * 60, "เหลือ 1 วัน"],
    [11 * 60, "เหลือ 11 ชม."],
    [11 * 60 - 1, "เหลือ 10 ชม. 59 นาที"],
    [45, "เหลือ 45 นาที"],
    [0.5, "เหลือไม่ถึง 1 นาที"],
    [0, null],
    [-60, null],
  ])("อีก %s นาที → %s", (minutes, expected) => {
    expect(formatRemaining(inMinutes(minutes), ["epic", "gamerpower"], NOW)).toBe(expected);
  });
});

describe("formatRemaining (GamerPower นับเป็นวันตามเวลาไทย)", () => {
  it.each([
    ["2026-12-23T23:59:00Z", "เหลือ 3 วัน"],
    ["2026-12-21T23:59:00Z", "เหลือ 1 วัน"],
    ["2026-12-20T23:59:00Z", "วันสุดท้าย"],
    ["2026-12-19T23:59:00Z", null],
  ])("%s → %s", (endsAt, expected) => {
    expect(formatRemaining(endsAt, ["gamerpower"], NOW)).toBe(expected);
  });

  it("หลังเที่ยงคืนเวลาไทยนับเป็นวันใหม่ แม้ UTC ยังเป็นวันเดิม", () => {
    const now = Date.parse("2026-12-20T17:30:00Z"); // 00:30 ของวันที่ 21 เวลาไทย
    expect(formatRemaining("2026-12-21T23:59:00Z", ["gamerpower"], now)).toBe("วันสุดท้าย");
  });
});

it("ไม่มีวันหมด → ไม่แสดง", () => {
  expect(formatRemaining(null, ["epic"], NOW)).toBeNull();
});

describe("hasEnded", () => {
  it("ซ่อนเฉพาะของ Epic ที่เลยเวลา — วันหมดของ GamerPower เชื่อไม่ได้พอ", () => {
    expect(hasEnded(inMinutes(0), ["epic"], NOW)).toBe(true);
    expect(hasEnded(inMinutes(1), ["epic"], NOW)).toBe(false);
    expect(hasEnded(inMinutes(-9999), ["gamerpower"], NOW)).toBe(false);
    expect(hasEnded(null, ["epic"], NOW)).toBe(false);
  });
});

describe("isEndingSoon", () => {
  it("Epic เหลือต่ำกว่า 24 ชม. หรือ GamerPower เป็นวันสุดท้าย → true", () => {
    expect(isEndingSoon(inMinutes(23 * 60 + 59), ["epic"], NOW)).toBe(true);
    expect(isEndingSoon(inMinutes(24 * 60), ["epic"], NOW)).toBe(false);
    expect(isEndingSoon(inMinutes(0), ["epic"], NOW)).toBe(false);
    expect(isEndingSoon("2026-12-20T23:59:00Z", ["gamerpower"], NOW)).toBe(true);
    expect(isEndingSoon("2026-12-21T23:59:00Z", ["gamerpower"], NOW)).toBe(false);
    expect(isEndingSoon(null, ["epic"], NOW)).toBe(false);
  });
});

describe("remainingSortMs", () => {
  it("เรียงใกล้หมดเขตก่อน และรายการที่ไม่มีวันหมดหรือหมดแล้วไปท้ายสุด", () => {
    const epic2h = remainingSortMs(inMinutes(120), ["epic"], NOW);
    const gpLastDay = remainingSortMs("2026-12-20T23:59:00Z", ["gamerpower"], NOW);
    const epic2d = remainingSortMs(inMinutes(48 * 60), ["epic"], NOW);
    const gp3d = remainingSortMs("2026-12-23T23:59:00Z", ["gamerpower"], NOW);
    const unknown = remainingSortMs(null, ["gamerpower"], NOW);
    const staleGp = remainingSortMs("2026-12-19T23:59:00Z", ["gamerpower"], NOW);

    expect(epic2h).toBeLessThan(gpLastDay);
    expect(gpLastDay).toBeLessThan(epic2d);
    expect(epic2d).toBeLessThan(gp3d);
    expect(gp3d).toBeLessThan(unknown);
    expect(staleGp).toBe(Number.POSITIVE_INFINITY);
  });
});
