"use client"; // error boundary ต้องเป็น Client Component

import { useEffect } from "react";
import "./globals.css";

interface Props {
  error: unknown;
  retry: () => void;
}

// ใช้เมื่อ root layout เองพัง (เช่น ส่วนเมนูผู้ใช้อ่าน session ไม่ได้) — แทนที่ทั้งหน้า จึงต้องมี <html> / <body> เอง
// ลิงก์ใช้ <a> ธรรมดา: โหลดหน้าใหม่ทั้งหน้าเพื่อออกจากสถานะที่พัง
export default function GlobalError({ error, retry }: Props) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="th" className="h-full antialiased">
      <body className="flex min-h-full flex-col items-center justify-center px-4 font-sans">
        <title>เกิดข้อผิดพลาด — เกมฟรี</title>
        <div className="flex max-w-md flex-col items-center gap-3 text-center">
          <h1 className="text-lg font-bold text-zinc-50">เว็บมีปัญหาชั่วคราว</h1>
          <p className="text-sm text-zinc-400">ลองโหลดใหม่อีกครั้ง ถ้ายังไม่ได้ให้กลับมาเปิดใหม่ในอีกสักครู่</p>
          <div className="mt-2 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => retry()}
              className="cursor-pointer rounded-xl bg-emerald-500 px-4 py-2 text-sm font-bold text-zinc-950 transition hover:brightness-110"
            >
              ลองใหม่
            </button>
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a
              href="/"
              className="rounded-xl border border-white/15 bg-zinc-900 px-4 py-2 text-sm font-medium text-zinc-100 transition hover:border-emerald-400/50"
            >
              กลับหน้าแรก
            </a>
          </div>
        </div>
      </body>
    </html>
  );
}
