import type { Metadata } from "next";
import { Noto_Sans_Thai } from "next/font/google";
import Link from "next/link";
import { Suspense } from "react";
import { RssIcon } from "@/components/icons";
import { NavLinks } from "@/components/nav-links";
import { UserMenu } from "@/components/user-menu";
import { FEED_PATH, FEED_TITLE } from "@/lib/feed";
import { DEFAULT_DESCRIPTION, DEFAULT_TITLE, SITE_NAME } from "@/lib/metadata";
import { getSiteUrl } from "@/lib/site";
import "./globals.css";

const thai = Noto_Sans_Thai({
  variable: "--font-thai",
  subsets: ["thai", "latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: DEFAULT_TITLE,
  description: DEFAULT_DESCRIPTION,
  // ให้โปรแกรมอ่าน feed หา RSS เจอเองจากทุกหน้า
  alternates: {
    types: { "application/rss+xml": [{ url: FEED_PATH, title: FEED_TITLE }] },
  },
  icons: {
    icon: [
      { url: "/logo-120x120.png", sizes: "120x120", type: "image/png" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/logo.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    type: "website",
    locale: "th_TH",
    url: "/",
    siteName: SITE_NAME,
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="th" className={`${thai.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans selection:bg-emerald-500/30 selection:text-emerald-100">
        <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#07080a]/80 backdrop-blur-xl">
          <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 sm:gap-5">
            <Link
              href="/"
              className="group flex shrink-0 items-center gap-2.5 text-base font-bold tracking-tight text-zinc-50"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logo-120x120.png"
                alt=""
                width={32}
                height={32}
                className="h-8 w-8 rounded-lg ring-1 ring-emerald-400/30 shadow-sm shadow-emerald-500/20 transition group-hover:ring-emerald-400/60"
              />
              <span className="hidden sm:inline">
                เกม<span className="text-emerald-400">ฟรี</span>
              </span>
            </Link>

            <div className="hidden h-5 w-px bg-white/[0.08] sm:block" />

            <NavLinks />

            <div className="ml-auto shrink-0">
              <Suspense fallback={<div className="h-9 w-24 animate-pulse rounded-lg bg-zinc-900" />}>
                <UserMenu />
              </Suspense>
            </div>
          </div>
        </header>

        <div className="flex-1">{children}</div>

        <footer className="mt-16 border-t border-white/[0.07] bg-zinc-950/60">
          <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-xs text-zinc-500 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-semibold text-zinc-300">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/logo-120x120.png" alt="" width={20} height={20} className="h-5 w-5 rounded" />
                <span>เกมฟรี</span>
                <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-400 ring-1 ring-emerald-500/20">
                  อัปเดตทุก 6 ชั่วโมง
                </span>
              </div>
              <p>เว็บนี้ไม่ได้เกี่ยวข้องกับร้านเกมใด ๆ และไม่เคยขอรหัสผ่านบัญชีเกมของคุณ</p>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-zinc-400">
              <a
                href="https://www.gamerpower.com"
                target="_blank"
                rel="noopener noreferrer"
                className="transition hover:text-zinc-100"
              >
                GamerPower
              </a>
              <span className="text-zinc-700">·</span>
              <a
                href="https://store.epicgames.com/free-games"
                target="_blank"
                rel="noopener noreferrer"
                className="transition hover:text-zinc-100"
              >
                Epic Games Store
              </a>
              <span className="text-zinc-700">·</span>
              <Link href="/guide" className="transition hover:text-zinc-100">
                วิธีรับเกม
              </Link>
              <span className="text-zinc-700">·</span>
              <Link href="/privacy" className="transition hover:text-zinc-100">
                ความเป็นส่วนตัว
              </Link>
              <span className="text-zinc-700">·</span>
              {/* ไฟล์ XML ไม่ใช่หน้าเว็บ → ใช้ <a> ธรรมดา (Link จะพยายาม prefetch เป็นหน้า) */}
              <a href={FEED_PATH} className="inline-flex items-center gap-1 transition hover:text-zinc-100">
                <RssIcon className="h-3.5 w-3.5" />
                RSS
              </a>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
