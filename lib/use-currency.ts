"use client";

// สกุลเงินที่เลือกไว้ — จำใน localStorage ของเบราว์เซอร์เท่านั้น ไม่ส่งขึ้น server
import { useSyncExternalStore } from "react";
import { DEFAULT_CURRENCY, isCurrency, type CurrencyCode } from "@/lib/currency";

const STORAGE_KEY = "currency";
const listeners = new Set<() => void>();
/** null = ยังไม่ได้อ่านจาก localStorage */
let current: CurrencyCode | null = null;

function getSnapshot(): CurrencyCode {
  if (current === null) {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem(STORAGE_KEY);
    } catch {
      // เบราว์เซอร์ปิด storage ไว้ → ใช้ค่าเริ่มต้น
    }
    current = isCurrency(saved) ? saved : DEFAULT_CURRENCY;
  }
  return current;
}

/** เปลี่ยนจากแท็บอื่น → แท็บนี้เปลี่ยนตาม (key เป็น null เมื่อล้าง storage ทั้งหมด) */
function onStorage(event: StorageEvent) {
  if (event.key !== STORAGE_KEY && event.key !== null) return;
  current = null;
  listeners.forEach((notify) => notify());
}

function subscribe(notify: () => void): () => void {
  if (listeners.size === 0) window.addEventListener("storage", onStorage);
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
    if (listeners.size === 0) {
      window.removeEventListener("storage", onStorage);
      current = null; // ระหว่างที่ไม่มีใครฟัง แท็บอื่นอาจเปลี่ยนค่า → อ่านใหม่รอบหน้า
    }
  };
}

export function setCurrency(next: CurrencyCode): void {
  current = next;
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // จำข้ามครั้งไม่ได้ แต่ยังเปลี่ยนในหน้านี้ได้
  }
  listeners.forEach((notify) => notify());
}

export function useCurrency(): CurrencyCode {
  return useSyncExternalStore(subscribe, getSnapshot, () => DEFAULT_CURRENCY);
}
