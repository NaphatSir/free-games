// ราคาเดิมตามสกุลเงินที่เลือก: แปลงข้อความราคา + ดึงเรต (ไม่ต่อเน็ต — ใช้ fetch ปลอม)
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  convertWorth,
  FALLBACK_RATES,
  isCurrency,
  sumWorth,
  worthInUsd,
  type CurrencyCode,
  type Rates,
} from "@/lib/currency";
import { getUsdRates } from "@/lib/exchange-rate";

const RATES: Rates = { THB: 34.2, USD: 1, EUR: 0.93423, GBP: 0.78146, JPY: 161.5, SGD: 1.3017 };

describe("convertWorth", () => {
  it.each<[string | null, CurrencyCode, string | null, boolean]>([
    // จาก USD (GamerPower)
    ["$39.99", "THB", "฿1,368", true],
    ["$4.99", "THB", "฿171", true],
    ["$1,299.99", "THB", "฿44,460", true],
    ["$19.99", "EUR", "€18.68", true],
    ["$19.99", "GBP", "£15.62", true],
    ["$19.99", "JPY", "¥3,228", true],
    ["$19.99", "SGD", "S$26.02", true],
    ["$19.99", "USD", "$19.99", false], // ราคาจริงจากต้นทาง ไม่ใช่ค่าประมาณ
    // จากเงินบาท (Epic) — เลือกบาทอยู่แล้วห้ามแปลงซ้ำ
    ["฿1,299.00", "THB", "฿1,299.00", false],
    ["THB 342.00", "THB", "THB 342.00", false],
    ["฿342.00", "USD", "$10.00", true],
    ["THB 342.00", "EUR", "€9.34", true],
    // รูปแบบที่ไม่รู้จัก → แสดงตามเดิม
    ["5 coins", "EUR", "5 coins", false],
  ])("%s → %s = %s", (worth, currency, text, approx) => {
    expect(convertWorth(worth, currency, RATES)).toEqual({ text, approx });
  });

  it.each([null, "", "$0.00", "฿0.00"])("ไม่มีราคา (%s) → null ทุกสกุล", (worth) => {
    expect(convertWorth(worth, "THB", RATES)).toBeNull();
    expect(convertWorth(worth, "USD", RATES)).toBeNull();
  });
});

describe("worthInUsd & sumWorth", () => {
  it("แปลงราคาเป็น USD เพื่อเรียงลำดับ", () => {
    expect(worthInUsd("$20.00", RATES)).toBeCloseTo(20);
    expect(worthInUsd("฿342.00", RATES)).toBeCloseTo(10);
    expect(worthInUsd("5 coins", RATES)).toBeNull();
    expect(worthInUsd(null, RATES)).toBeNull();
  });

  it("รวมมูลค่าหลายสกุลเป็นสกุลที่เลือก", () => {
    expect(sumWorth(["$10.00", "฿342.00", null, "5 coins"], "THB", RATES)).toEqual({
      text: "฿684",
      approx: true,
    });
    expect(sumWorth(["฿500", "THB 250"], "THB", RATES)).toEqual({
      text: "฿750",
      approx: false,
    });
    expect(sumWorth(["$10.00", "$5.50"], "USD", RATES)).toEqual({
      text: "$15.50",
      approx: false,
    });
    expect(sumWorth([null, "$0.00", "5 coins"], "THB", RATES)).toBeNull();
  });
});

describe("isCurrency", () => {
  it("รับเฉพาะสกุลที่มีให้เลือก (ค่าใน localStorage อาจเป็นอะไรก็ได้)", () => {
    expect(isCurrency("THB")).toBe(true);
    for (const bad of ["thb", "XXX", "toString", "", null]) expect(isCurrency(bad)).toBe(false);
  });
});

describe("getUsdRates", () => {
  const fetchMock = vi.fn();
  const { USD: _usd, ...live } = RATES;

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("ดึงเรตได้ → ใช้เรตนั้น และ cache รายวัน", async () => {
    fetchMock.mockResolvedValue(Response.json({ base: "USD", rates: live }));
    expect(await getUsdRates()).toEqual(RATES);
    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.frankfurter.dev/v1/latest?base=USD&symbols=THB,EUR,GBP,JPY,SGD",
      expect.objectContaining({ next: { revalidate: 86400 }, signal: expect.any(AbortSignal) }),
    );
  });

  it("ต่อไม่ได้ / HTTP error → ใช้เรตสำรองทุกสกุล ไม่ throw", async () => {
    fetchMock.mockRejectedValueOnce(new Error("timeout"));
    expect(await getUsdRates()).toEqual(FALLBACK_RATES);
    fetchMock.mockResolvedValueOnce(new Response("ล่ม", { status: 503 }));
    expect(await getUsdRates()).toEqual(FALLBACK_RATES);
  });

  it.each([{ rates: {} }, {}, null])("ตอบ 200 แต่ไม่มีเรต %j → ใช้เรตสำรอง", async (body) => {
    fetchMock.mockResolvedValue(Response.json(body));
    expect(await getUsdRates()).toEqual(FALLBACK_RATES);
  });

  it.each([0, "34.2", null, 3400])("เรตผิดปกติแค่สกุลเดียว (%j) → ใช้เรตสำรองเฉพาะสกุลนั้น", async (bad) => {
    fetchMock.mockResolvedValue(Response.json({ rates: { ...live, THB: bad } }));
    expect(await getUsdRates()).toEqual({ ...RATES, THB: FALLBACK_RATES.THB });
  });
});
