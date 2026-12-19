// สกุลเงินที่เลือกแสดงราคาเดิมได้ + การแปลงราคา (ใช้ได้ทั้ง server และ client)

export const CURRENCIES = {
  THB: { symbol: "฿", decimals: 0, name: "บาท" },
  USD: { symbol: "$", decimals: 2, name: "ดอลลาร์สหรัฐ" },
  EUR: { symbol: "€", decimals: 2, name: "ยูโร" },
  GBP: { symbol: "£", decimals: 2, name: "ปอนด์" },
  JPY: { symbol: "¥", decimals: 0, name: "เยน" },
  SGD: { symbol: "S$", decimals: 2, name: "ดอลลาร์สิงคโปร์" },
} as const;

export type CurrencyCode = keyof typeof CURRENCIES;
/** 1 USD เท่ากับเท่าไรในแต่ละสกุล */
export type Rates = Record<CurrencyCode, number>;

export const CURRENCY_CODES = Object.keys(CURRENCIES) as CurrencyCode[];
export const DEFAULT_CURRENCY: CurrencyCode = "THB";

/** ใช้เมื่อดึงเรตไม่สำเร็จ (ประมาณจากเรตเดือน ธ.ค. 2026) */
export const FALLBACK_RATES: Rates = { THB: 34, USD: 1, EUR: 0.93, GBP: 0.78, JPY: 161, SGD: 1.3 };

export function isCurrency(value: unknown): value is CurrencyCode {
  return typeof value === "string" && Object.hasOwn(CURRENCIES, value);
}

export interface Price {
  text: string;
  /** แปลงจากสกุลอื่น → แสดง ≈ นำหน้า */
  approx: boolean;
}

function parseWorth(worth: string | null): { source: CurrencyCode; amount: number } | null {
  if (!worth) return null;
  const match = worth.match(/^(\$|฿|THB)\s*([\d,]+(?:\.\d+)?)$/);
  if (!match) return null;
  const source: CurrencyCode = match[1] === "$" ? "USD" : "THB";
  const amount = Number(match[2].replaceAll(",", ""));
  if (!(amount > 0)) return null;
  return { source, amount };
}

function formatAmount(amount: number, currency: CurrencyCode): string {
  const { symbol, decimals } = CURRENCIES[currency];
  const text = amount.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return `${symbol}${text}`;
}

/**
 * ราคาเดิมในสกุลที่เลือก: "$39.99" → { text: "฿1,368", approx: true }
 * ต้นทางมีแค่ USD (GamerPower) กับเงินบาท (Epic) — สกุลตรงกันอยู่แล้วหรือรูปแบบที่ไม่รู้จัก แสดงตามเดิม
 */
export function convertWorth(worth: string | null, currency: CurrencyCode, rates: Rates): Price | null {
  if (!worth) return null;
  const match = worth.match(/^(\$|฿|THB)\s*([\d,]+(?:\.\d+)?)$/);
  if (!match) return { text: worth, approx: false };

  const parsed = parseWorth(worth);
  if (!parsed) return null;
  if (parsed.source === currency) return { text: worth, approx: false };

  const converted = (parsed.amount / rates[parsed.source]) * rates[currency];
  return { text: formatAmount(converted, currency), approx: true };
}

/** แปลงราคาเดิมเป็นตัวเลข USD เพื่อใช้เรียงลำดับราคาจากมากไปน้อย */
export function worthInUsd(worth: string | null, rates: Rates): number | null {
  const parsed = parseWorth(worth);
  if (!parsed) return null;
  return parsed.amount / rates[parsed.source];
}

/** รวมมูลค่าราคาเดิมของหลายรายการในสกุลที่เลือก (คืน null ถ้าไม่มีราคาเลย) */
export function sumWorth(
  worths: readonly (string | null)[],
  currency: CurrencyCode,
  rates: Rates,
): Price | null {
  let total = 0;
  let approx = false;

  for (const worth of worths) {
    const parsed = parseWorth(worth);
    if (!parsed) continue;
    if (parsed.source === currency) {
      total += parsed.amount;
    } else {
      total += (parsed.amount / rates[parsed.source]) * rates[currency];
      approx = true;
    }
  }

  if (!(total > 0)) return null;
  return { text: formatAmount(total, currency), approx };
}
