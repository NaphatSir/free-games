import type { Metadata } from "next";
import Link from "next/link";
import { SearchIcon } from "@/components/icons";

export const metadata: Metadata = { title: "ไม่พบหน้านี้ — เกมฟรี" };

export default function NotFound() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-12 sm:py-16">
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-white/[0.1] bg-zinc-900/30 px-6 py-14 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-800/80 text-zinc-400 ring-1 ring-white/10">
          <SearchIcon className="h-6 w-6" strokeWidth={1.8} />
        </span>
        <p className="text-xs font-semibold tracking-widest text-emerald-400">404</p>
        <h1 className="text-lg font-bold text-zinc-50">ไม่พบหน้านี้</h1>
        <p className="max-w-md text-sm text-zinc-400">ลิงก์อาจพิมพ์ผิดหรือหน้านี้ถูกย้ายไปแล้ว</p>
        <div className="mt-2 flex flex-wrap items-center justify-center gap-2.5">
          <Link
            href="/"
            className="rounded-xl bg-gradient-to-r from-emerald-500 to-green-400 px-4 py-2 text-sm font-bold text-zinc-950 transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            ดูเกมที่กำลังแจกฟรี
          </Link>
          <Link
            href="/guide"
            className="rounded-xl border border-white/15 bg-zinc-900 px-4 py-2 text-sm font-medium text-zinc-100 transition hover:border-emerald-400/50 hover:text-emerald-300"
          >
            วิธีรับเกม
          </Link>
        </div>
      </div>
    </main>
  );
}
