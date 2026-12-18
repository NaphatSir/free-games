import type { Metadata } from "next";
import { Noto_Sans_Thai } from "next/font/google";
import Link from "next/link";
import { Suspense } from "react";
import { UserMenu } from "@/components/user-menu";
import "./globals.css";

const thai = Noto_Sans_Thai({
  variable: "--font-thai",
  subsets: ["thai", "latin"],
  weight: ["400", "500", "700"],
});

export const metadata: Metadata = {
  title: "เกมฟรี — รวมเกมแจกฟรี Steam, Epic, GOG และอื่น ๆ",
  description: "รวมเกม PC และ DLC ที่แจกฟรีจากร้านเกมหลัก พร้อมแจ้งเตือนทางอีเมลเมื่อมีของใหม่",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="th" className={`${thai.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <header className="border-b border-zinc-800 bg-zinc-950/80 backdrop-blur">
          <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3">
            <Link href="/" className="text-lg font-bold text-zinc-50">
              🎮 เกมฟรี
            </Link>
            <nav className="flex gap-4 text-sm text-zinc-400">
              <Link href="/guide" className="hover:text-zinc-100">
                วิธีรับเกม
              </Link>
              <Link href="/settings" className="hover:text-zinc-100">
                ตั้งค่าแจ้งเตือน
              </Link>
            </nav>
            <div className="ml-auto">
              <Suspense fallback={<div className="h-9 w-24" />}>
                <UserMenu />
              </Suspense>
            </div>
          </div>
        </header>

        <div className="flex-1">{children}</div>

        <footer className="border-t border-zinc-800 py-6 text-center text-xs text-zinc-500">
          <p>
            ข้อมูลจาก{" "}
            <a href="https://www.gamerpower.com" className="underline hover:text-zinc-300">
              GamerPower
            </a>{" "}
            และ{" "}
            <a href="https://store.epicgames.com/free-games" className="underline hover:text-zinc-300">
              Epic Games Store
            </a>{" "}
            · อัปเดตทุกชั่วโมง ·{" "}
            <Link href="/privacy" className="underline hover:text-zinc-300">
              ความเป็นส่วนตัว
            </Link>
          </p>
          <p className="mt-1">เว็บนี้ไม่ได้เกี่ยวข้องกับร้านเกมใด ๆ และไม่เคยขอรหัสผ่านบัญชีเกมของคุณ</p>
        </footer>
      </body>
    </html>
  );
}
