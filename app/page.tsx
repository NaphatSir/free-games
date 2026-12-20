import type { Metadata, ResolvingMetadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { CurrencyPicker } from "@/components/currency-picker";
import { GiveawayBrowser } from "@/components/giveaway-browser";
import { getGiveawayListing } from "@/lib/giveaways";
import { buildPageMetadata, DEFAULT_DESCRIPTION, DEFAULT_TITLE, SITE_NAME } from "@/lib/metadata";
import { getOgSummary } from "@/lib/og-summary";

export async function generateMetadata(
  _props: PageProps<"/">,
  parent: ResolvingMetadata,
): Promise<Metadata> {
  await connection();
  const summary = await getOgSummary();

  const title =
    summary.activeCount > 0
      ? `${SITE_NAME} — ตอนนี้มีแจกฟรี ${summary.activeCount} รายการ${summary.worthText ? ` (ประหยัด ${summary.worthText})` : ""} เก็บถาวรเลย`
      : DEFAULT_TITLE;

  const description =
    summary.activeCount > 0 && summary.activeStoreText
      ? `อัปเดตสดจาก 7 ร้านเกม PC: ${summary.activeStoreText} กดรับเก็บเข้าคลังฟรีก่อนหมดเวลา พร้อมแจ้งเตือนทางอีเมล`
      : DEFAULT_DESCRIPTION;

  return buildPageMetadata({ title, description, path: "/", parent });
}

export default function Home() {
  return (
    <main className="mx-auto max-w-6xl space-y-8 px-4 py-6 sm:py-10">
      <section className="relative z-20 rounded-3xl border border-white/[0.08] bg-zinc-900/45 p-6 shadow-2xl shadow-black/40 backdrop-blur-sm sm:p-8">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-3xl">
          <div className="absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-emerald-400/45 to-transparent" />
          <div className="hero-grid absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_80%)]" />
          <div className="absolute -top-24 right-0 h-56 w-56 rounded-full bg-emerald-500/15 blur-3xl" />
        </div>

        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-3.5">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
              </span>
              อัปเดตอัตโนมัติทุก 6 ชั่วโมง · 7 ร้านเกม PC
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-zinc-50 sm:text-4xl">
              เกมแจกฟรี{" "}
              <span className="bg-gradient-to-r from-emerald-400 via-green-300 to-teal-300 bg-clip-text text-transparent">
                เก็บถาวรตอนนี้
              </span>
            </h1>

            <p className="max-w-2xl text-sm leading-relaxed text-zinc-400 sm:text-base">
              รวมเกม PC และ DLC ที่แจกฟรีจาก Steam, Epic, GOG, itch.io, Ubisoft, EA และ Battle.net
              เข้าสู่ระบบด้วย Gmail เพื่อรับแจ้งเตือนทันทีเมื่อมีของใหม่ในร้านที่คุณเลือก
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 lg:shrink-0">
            <CurrencyPicker />
            <Link
              href="/settings"
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-xs font-semibold text-emerald-300 transition hover:border-emerald-400/50 hover:bg-emerald-500/20 hover:text-emerald-200"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden="true">
                <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M13.73 21a2 2 0 0 1-3.46 0" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              ตั้งแจ้งเตือนอีเมล
            </Link>
          </div>
        </div>
      </section>

      <Suspense fallback={<ListingSkeleton />}>
        <Listing />
      </Suspense>
    </main>
  );
}

async function Listing() {
  await connection(); // อ่าน DB ตอนมีคนเปิดหน้า (ไม่ต้องต่อ DB ตอน build)
  const listing = await getGiveawayListing();
  if (listing.active.length === 0 && listing.upcoming.length === 0 && !listing.updatedText) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-white/[0.1] bg-zinc-900/30 px-6 py-14 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-800/80 text-emerald-400 ring-1 ring-white/10">
          <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden="true">
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v5l3 2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <p className="font-medium text-zinc-200">ยังไม่มีข้อมูลเกมฟรีในระบบ</p>
        <p className="max-w-md text-sm text-zinc-400">
          ระบบจะดึงรายการเกมฟรีรอบแรกโดยอัตโนมัติภายใน 6 ชั่วโมง ลองกลับมาเปิดดูอีกครั้งเร็ว ๆ นี้
        </p>
      </div>
    );
  }
  // อ่านเวลาครั้งเดียวบน server (หลัง connection()) แล้วส่งต่อ → HTML ตรงกันตอน hydrate
  // eslint-disable-next-line react-hooks/purity
  return <GiveawayBrowser listing={listing} serverNow={Date.now()} />;
}

function ListingSkeleton() {
  return (
    <div className="space-y-6">
      <div className="h-28 animate-pulse rounded-2xl border border-white/[0.06] bg-zinc-900/60" />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="overflow-hidden rounded-2xl border border-white/[0.06] bg-zinc-900/60">
            <div className="aspect-[16/9] animate-pulse bg-zinc-800/80" />
            <div className="space-y-3 p-4">
              <div className="h-5 w-3/4 animate-pulse rounded bg-zinc-800" />
              <div className="h-4 w-1/3 animate-pulse rounded bg-zinc-800/80" />
              <div className="h-10 w-full animate-pulse rounded-xl bg-zinc-800/70" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
