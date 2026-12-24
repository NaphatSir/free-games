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

interface ParsedWorth {
  source: CurrencyCode;
  amount: number;
}

/** ต้นทางมีแค่ USD (GamerPower: "$39.99") กับเงินบาท (Epic: "฿1,299.00" / "THB 342.00") */
const WORTH_PATTERN = /^(\$|฿|THB)\s*([\d,]+(?:\.\d+)?)$/;

/** null = รูปแบบที่ไม่รู้จัก — ราคา 0 ยังได้ค่ากลับมา (ให้ผู้เรียกแยก "ไม่มีราคา" กับ "อ่านไม่ออก" ได้) */
function parseWorth(worth: string | null): ParsedWorth | null {
  const match = worth?.match(WORTH_PATTERN);
  if (!match) return null;
  return { source: match[1] === "$" ? "USD" : "THB", amount: Number(match[2].replaceAll(",", "")) };
}

/** เฉพาะราคาที่อ่านออกและมากกว่า 0 */
function parsePrice(worth: string | null): ParsedWorth | null {
  const parsed = parseWorth(worth);
  return parsed && parsed.amount > 0 ? parsed : null;
}

function convertAmount({ source, amount }: ParsedWorth, currency: CurrencyCode, rates: Rates): number {
  return (amount / rates[source]) * rates[currency];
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
 * สกุลตรงกันอยู่แล้วหรือรูปแบบที่ไม่รู้จัก แสดงตามเดิม / ราคา 0 = ไม่มีราคา (null)
 */
export function convertWorth(worth: string | null, currency: CurrencyCode, rates: Rates): Price | null {
  if (!worth) return null;
  const parsed = parseWorth(worth);
  if (!parsed) return { text: worth, approx: false };
  if (!(parsed.amount > 0)) return null;
  if (parsed.source === currency) return { text: worth, approx: false };
  return { text: formatAmount(convertAmount(parsed, currency, rates), currency), approx: true };
}

/** แปลงราคาเดิมเป็นตัวเลข USD เพื่อใช้เรียงลำดับราคาจากมากไปน้อย */
export function worthInUsd(worth: string | null, rates: Rates): number | null {
  const parsed = parsePrice(worth);
  return parsed ? parsed.amount / rates[parsed.source] : null;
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
    const parsed = parsePrice(worth);
    if (!parsed) continue;
    if (parsed.source === currency) {
      total += parsed.amount;
    } else {
      total += convertAmount(parsed, currency, rates);
      approx = true;
    }
  }

  if (!(total > 0)) return null;
  return { text: formatAmount(total, currency), approx };
}
