"use client";

// เครื่องหมาย "รับแล้ว" และตัวเลือกซ่อนของที่รับแล้ว — จำใน localStorage ของเบราว์เซอร์เท่านั้น ไม่ส่งขึ้น server
import { decodeClaimed, encodeClaimed, NO_CLAIMED, toggleClaimedId } from "@/lib/claimed";
import { createLocalStore, useLocalStore } from "@/lib/local-store";

const claimedStore = createLocalStore<ReadonlySet<number>>({
  key: "claimed",
  fallback: NO_CLAIMED,
  decode: decodeClaimed,
  encode: encodeClaimed,
});

const hideStore = createLocalStore<boolean>({
  key: "hideClaimed",
  fallback: false,
  decode: (raw) => raw === "1",
  encode: (hide) => (hide ? "1" : "0"),
});

/** id ของแจกที่ผู้ใช้ติ๊กว่ารับแล้ว */
export function useClaimed(): ReadonlySet<number> {
  return useLocalStore(claimedStore);
}

export function toggleClaimed(id: number): void {
  claimedStore.set(toggleClaimedId(claimedStore.get(), id));
}

export function useHideClaimed(): boolean {
  return useLocalStore(hideStore);
}

export function setHideClaimed(hide: boolean): void {
  hideStore.set(hide);
}
