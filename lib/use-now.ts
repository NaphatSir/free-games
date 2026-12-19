"use client";

import { useEffect, useState } from "react";

const TICK_MS = 30_000;

/** เวลาปัจจุบันที่เดินเอง — เริ่มจากเวลาของ server เพื่อให้ HTML ตรงกันตอน hydrate */
export function useNow(serverNow: number): number {
  const [now, setNow] = useState(serverNow);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0); // หน้าอาจมาจาก cache ของเบราว์เซอร์ → ปรับให้ตรงทันที
    const timer = setInterval(tick, TICK_MS);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, []);
  return now;
}
