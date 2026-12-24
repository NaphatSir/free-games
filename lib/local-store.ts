"use client";

// ค่าที่จำไว้ใน localStorage ของเบราว์เซอร์ (ไม่ส่งขึ้น server) ในรูปที่ useSyncExternalStore ใช้ได้
// ตอน render บน server และตอน hydrate ได้ค่า fallback เสมอ → HTML ตรงกัน แล้วค่อยเปลี่ยนเป็นค่าที่จำไว้
import { useSyncExternalStore } from "react";

export interface LocalStore<T> {
  subscribe(notify: () => void): () => void;
  get(): T;
  set(next: T): void;
  getServerSnapshot(): T;
}

interface Options<T> {
  key: string;
  fallback: T;
  /** ต้องไม่ throw — ค่าที่อ่านไม่ได้ให้คืน fallback */
  decode(raw: string | null): T;
  encode(value: T): string;
}

export function createLocalStore<T>({ key, fallback, decode, encode }: Options<T>): LocalStore<T> {
  const listeners = new Set<() => void>();
  let loaded = false;
  let current = fallback;

  function notifyAll() {
    listeners.forEach((notify) => notify());
  }

  /** เปลี่ยนจากแท็บอื่น → แท็บนี้เปลี่ยนตาม (key เป็น null เมื่อล้าง storage ทั้งหมด) */
  function onStorage(event: StorageEvent) {
    if (event.key !== key && event.key !== null) return;
    loaded = false;
    notifyAll();
  }

  return {
    subscribe(notify) {
      if (listeners.size === 0) window.addEventListener("storage", onStorage);
      listeners.add(notify);
      return () => {
        listeners.delete(notify);
        if (listeners.size === 0) {
          window.removeEventListener("storage", onStorage);
          loaded = false; // ระหว่างที่ไม่มีใครฟัง แท็บอื่นอาจเปลี่ยนค่า → อ่านใหม่รอบหน้า
        }
      };
    },
    // ต้องคืนค่าเดิม (อ้างอิงเดิม) จนกว่าค่าจะเปลี่ยนจริง ไม่งั้น React render วนไม่จบ
    get() {
      if (!loaded) {
        let raw: string | null = null;
        try {
          raw = localStorage.getItem(key);
        } catch {
          // เบราว์เซอร์ปิด storage ไว้ → ใช้ค่าเริ่มต้น
        }
        current = decode(raw);
        loaded = true;
      }
      return current;
    },
    set(next) {
      current = next;
      loaded = true;
      try {
        localStorage.setItem(key, encode(next));
      } catch {
        // จำข้ามครั้งไม่ได้ แต่ยังเปลี่ยนในหน้านี้ได้
      }
      notifyAll();
    },
    getServerSnapshot: () => fallback,
  };
}

export function useLocalStore<T>(store: LocalStore<T>): T {
  return useSyncExternalStore(store.subscribe, store.get, store.getServerSnapshot);
}
