// เรตแลกเปลี่ยนสำหรับแสดงราคาเดิม (Frankfurter: ฟรี ไม่ต้องมี key)
import "server-only";
import { CURRENCY_CODES, FALLBACK_RATES, type Rates } from "@/lib/currency";
import { errorMessage } from "@/lib/sources/types";

const SYMBOLS = CURRENCY_CODES.filter((code) => code !== "USD");
const RATE_URL = `https://api.frankfurter.dev/v1/latest?base=USD&symbols=${SYMBOLS.join(",")}`;
const ONE_DAY_S = 24 * 60 * 60;
const TIMEOUT_MS = 5_000;

/** ห่างจากเรตสำรองเกิน 2 เท่า = ข้อมูลผิดปกติ */
function isPlausible(rate: unknown, fallback: number): rate is number {
  return typeof rate === "number" && rate >= fallback / 2 && rate <= fallback * 2;
}

/** ไม่ throw เด็ดขาด — เรตดึงไม่ได้ต้องไม่ทำให้รอบเช็กหรือหน้าเว็บพัง */
export async function getUsdRates(): Promise<Rates> {
  const rates: Rates = { ...FALLBACK_RATES };
  try {
    // ใช้ cache ของ fetch แทน 'use cache' เพราะบน Vercel อยู่ข้าม instance (ไม่ต้องดึงเรตใหม่บ่อย ๆ)
    const res = await fetch(RATE_URL, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
      next: { revalidate: ONE_DAY_S },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as { rates?: Record<string, unknown> } | null;
    for (const code of SYMBOLS) {
      const rate = data?.rates?.[code];
      if (isPlausible(rate, FALLBACK_RATES[code])) rates[code] = rate;
      else console.warn(`[rate] เรต ${code} ผิดปกติ ใช้ ${FALLBACK_RATES[code]} แทน`);
    }
  } catch (err) {
    console.warn(`[rate] ดึงเรตไม่สำเร็จ ใช้เรตสำรองแทน: ${errorMessage(err)}`);
  }
  return rates;
}
