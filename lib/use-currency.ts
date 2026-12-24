"use client";

// สกุลเงินที่เลือกไว้ — จำใน localStorage ของเบราว์เซอร์เท่านั้น ไม่ส่งขึ้น server
import { DEFAULT_CURRENCY, isCurrency, type CurrencyCode } from "@/lib/currency";
import { createLocalStore, useLocalStore } from "@/lib/local-store";

const store = createLocalStore<CurrencyCode>({
  key: "currency",
  fallback: DEFAULT_CURRENCY,
  decode: (raw) => (isCurrency(raw) ? raw : DEFAULT_CURRENCY),
  encode: (code) => code,
});

export function setCurrency(next: CurrencyCode): void {
  store.set(next);
}

export function useCurrency(): CurrencyCode {
  return useLocalStore(store);
}
