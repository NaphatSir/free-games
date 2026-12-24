"use client"; // error boundary ต้องเป็น Client Component

import Link from "next/link";
import { useEffect } from "react";
import { AlertIcon } from "@/components/icons";

interface Props {
  error: unknown;
  retry: () => void;
}

// หน้าไหน render ไม่สำเร็จ (เช่น ต่อฐานข้อมูลไม่ได้) แสดงหน้านี้แทน — header / footer ของ layout ยังอยู่
export default function ErrorPage({ error, retry }: Props) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  // error จาก Server Component: production ไม่ส่งข้อความจริงมา มีแต่รหัสไว้เทียบกับ log ฝั่ง server
  const digest =
    error instanceof Error && "digest" in error && typeof error.digest === "string" ? error.digest : null;

  return (
    <main className="mx-auto max-w-3xl px-4 py-12 sm:py-16">
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-white/[0.1] bg-zinc-900/30 px-6 py-14 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-800/80 text-amber-300 ring-1 ring-white/10">
          <AlertIcon className="h-6 w-6" strokeWidth={1.8} />
        </span>
        <h1 className="text-lg font-bold text-zinc-50">โหลดหน้านี้ไม่สำเร็จ</h1>
        <p className="max-w-md text-sm text-zinc-400">
          อาจเป็นปัญหาชั่วคราวของระบบ ลองโหลดใหม่อีกครั้ง ถ้ายังไม่ได้ให้กลับมาเปิดใหม่ในอีกสักครู่
        </p>
        <div className="mt-2 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={() => retry()}
            className="cursor-pointer rounded-xl bg-gradient-to-r from-emerald-500 to-green-400 px-4 py-2 text-sm font-bold text-zinc-950 transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            ลองใหม่
          </button>
          <Link
            href="/"
            className="rounded-xl border border-white/15 bg-zinc-900 px-4 py-2 text-sm font-medium text-zinc-100 transition hover:border-emerald-400/50 hover:text-emerald-300"
          >
            กลับหน้าแรก
          </Link>
        </div>
        {digest && <p className="mt-2 text-[11px] text-zinc-600">รหัสอ้างอิง: {digest}</p>}
      </div>
    </main>
  );
}
