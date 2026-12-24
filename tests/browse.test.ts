// logic ของหน้าแรกที่ไม่ขึ้นกับ React: ตัวกรอง ↔ URL, เครื่องหมาย "รับแล้ว", สถานะแหล่งข้อมูล
import { describe, expect, it } from "vitest";
import { decodeClaimed, encodeClaimed, MAX_CLAIMED, NO_CLAIMED, toggleClaimedId } from "@/lib/claimed";
import { DEFAULT_FILTERS, parseFilters, toggleStore, withFilters, type Filters } from "@/lib/filters";
import { SOURCE_STALE_AFTER_MS, staleSources, type SourceHealth } from "@/lib/source-health";

const parse = (search: string) => parseFilters(new URLSearchParams(search));

describe("ตัวกรอง ↔ query string", () => {
  it("ไม่มีพารามิเตอร์ = ค่าเริ่มต้น และค่าเริ่มต้นไม่ถูกเขียนลง URL", () => {
    expect(parse("")).toEqual(DEFAULT_FILTERS);
    expect(withFilters("", DEFAULT_FILTERS)).toBe("");
  });

  it("เขียนแล้วอ่านกลับได้ค่าเดิม", () => {
    const filters: Filters = { type: "all", stores: ["steam", "gog"], sort: "ending-soon", query: "เกม & DLC" };
    const search = withFilters("", filters);
    expect(search).toBe("type=all&store=steam&store=gog&sort=ending-soon&q=%E0%B9%80%E0%B8%81%E0%B8%A1+%26+DLC");
    expect(parse(search)).toEqual(filters);
  });

  it("ค่าที่ไม่รู้จักใช้ค่าเริ่มต้น และร้านเรียงตามลำดับของเว็บเสมอ", () => {
    expect(parse("type=hack&sort=random&store=nope")).toEqual(DEFAULT_FILTERS);
    expect(parse("store=GOG&store=steam&store=steam").stores).toEqual(["steam", "gog"]);
  });

  it("คำค้นยาวเกินถูกตัด และช่องว่างหัวท้ายไม่ถูกเขียนลง URL", () => {
    expect(parse(`q=${"a".repeat(500)}`).query).toHaveLength(80);
    expect(withFilters("", { ...DEFAULT_FILTERS, query: "  portal " })).toBe("q=portal");
    expect(withFilters("", { ...DEFAULT_FILTERS, query: "   " })).toBe("");
  });

  it("พารามิเตอร์อื่นที่ไม่เกี่ยวกับตัวกรองคงไว้ และตัวกรองเก่าถูกแทนที่", () => {
    const search = withFilters("utm_source=line&type=loot&store=epic&q=old", { ...DEFAULT_FILTERS, stores: ["steam"] });
    expect(search).toBe("utm_source=line&store=steam");
  });

  it("toggleStore เพิ่ม/เอาออกทีละร้าน โดยไม่แก้ลิสต์เดิม", () => {
    const before = ["epic"] as const;
    expect(toggleStore(before, "steam")).toEqual(["steam", "epic"]);
    expect(toggleStore(before, "epic")).toEqual([]);
    expect(before).toEqual(["epic"]);
  });
});

describe("เครื่องหมายรับแล้ว", () => {
  it("ค่าที่อ่านไม่ได้ = ยังไม่ได้ติ๊กอะไร", () => {
    for (const raw of [null, "", "not json", "{}", '"1"', "[]", '["a", null, -1, 1.5]']) {
      expect(decodeClaimed(raw)).toBe(NO_CLAIMED);
    }
  });

  it("เก็บแล้วอ่านกลับได้ชุดเดิม — ทิ้งค่าที่ไม่ใช่ id", () => {
    expect([...decodeClaimed(encodeClaimed(new Set([3, 1, 2])))]).toEqual([3, 1, 2]);
    expect([...decodeClaimed('[5, "x", 0, 7, 7]')]).toEqual([5, 7]);
  });

  it("สลับเครื่องหมายได้ และไม่แก้ชุดเดิม", () => {
    const before = new Set([1, 2]);
    expect([...toggleClaimedId(before, 3)]).toEqual([1, 2, 3]);
    expect([...toggleClaimedId(before, 1)]).toEqual([2]);
    expect([...before]).toEqual([1, 2]);
  });

  it("เกิน MAX_CLAIMED → ตัดรายการเก่าสุดออก", () => {
    const full = new Set(Array.from({ length: MAX_CLAIMED }, (_, i) => i + 1));
    const next = toggleClaimedId(full, MAX_CLAIMED + 1);
    expect(next.size).toBe(MAX_CLAIMED);
    expect(next.has(1)).toBe(false);
    expect(next.has(MAX_CLAIMED + 1)).toBe(true);

    const tooMany = JSON.stringify(Array.from({ length: MAX_CLAIMED + 10 }, (_, i) => i + 1));
    expect(decodeClaimed(tooMany).size).toBe(MAX_CLAIMED);
  });
});

describe("สถานะแหล่งข้อมูล", () => {
  const now = Date.parse("2026-12-24T12:00:00Z");
  const source = (name: SourceHealth["source"], hoursAgo: number | null): SourceHealth => ({
    source: name,
    label: name,
    lastSuccessAt: hoursAgo === null ? null : new Date(now - hoursAgo * 3_600_000).toISOString(),
    lastSuccessText: null,
  });

  it("พลาด 1 รอบ (ห่างไม่เกิน 13 ชม.) ยังไม่เตือน", () => {
    expect(staleSources([source("epic", 0.1), source("gamerpower", 12.9)], now)).toEqual([]);
    expect(SOURCE_STALE_AFTER_MS).toBe(13 * 3_600_000);
  });

  it("พลาดติดกันหลายรอบ หรือยังไม่เคยดึงสำเร็จ → เตือนเฉพาะแหล่งนั้น", () => {
    const stale = staleSources([source("epic", 2), source("gamerpower", 13.1)], now);
    expect(stale.map((s) => s.source)).toEqual(["gamerpower"]);
    expect(staleSources([source("epic", null)], now).map((s) => s.source)).toEqual(["epic"]);
  });
});
