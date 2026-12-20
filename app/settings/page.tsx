import type { Metadata } from "next";
import { Suspense } from "react";
import { SignInButton } from "@/components/auth-buttons";
import { getCurrentUser } from "@/lib/auth";
import { getSenderAddress } from "@/lib/mail";
import { getPrefs } from "@/lib/prefs";
import { isGiveawayType, isStoreKey } from "@/lib/stores";
import { SettingsForm } from "./settings-form";

export const metadata: Metadata = { title: "ตั้งค่าแจ้งเตือน — เกมฟรี" };

export default function SettingsPage({ searchParams }: PageProps<"/settings">) {
  return (
    <main className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:py-10">
      <div className="space-y-1.5">
        <h1 className="text-3xl font-bold tracking-tight text-zinc-50">ตั้งค่าแจ้งเตือน</h1>
        <p className="text-sm text-zinc-400">เลือกร้านเกมและประเภทของแจกที่อยากให้ระบบส่งอีเมลแจ้งเตือนทันที</p>
      </div>

      <Suspense
        fallback={
          <div className="space-y-4">
            <div className="h-28 animate-pulse rounded-2xl border border-white/[0.06] bg-zinc-900/60" />
            <div className="h-64 animate-pulse rounded-2xl border border-white/[0.06] bg-zinc-900/60" />
          </div>
        }
      >
        <SettingsContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function SettingsContent({ searchParams }: Pick<PageProps<"/settings">, "searchParams">) {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <div className="space-y-5 rounded-3xl border border-white/[0.08] bg-zinc-900/55 p-6 sm:p-8">
        <div className="flex items-start gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/25">
            <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden="true">
              <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M13.73 21a2 2 0 0 1-3.46 0" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <div className="space-y-2">
            <h2 className="text-lg font-bold text-zinc-50">รับอีเมลทันทีเมื่อมีเกมแจกฟรีใหม่</h2>
            <p className="text-sm leading-relaxed text-zinc-300">
              เข้าสู่ระบบด้วยบัญชี Gmail เพื่อเลือกร้านที่อยากได้แจ้งเตือน เว็บนี้เก็บแค่อีเมล ชื่อ
              และรูปโปรไฟล์จาก Google ไม่เคยขอรหัสผ่านบัญชีเกมใด ๆ
            </p>
          </div>
        </div>

        <ul className="grid gap-2 text-xs text-zinc-400 sm:grid-cols-3">
          <li className="rounded-xl border border-white/[0.06] bg-zinc-950/60 p-3">เลือกเฉพาะร้านที่เล่นได้</li>
          <li className="rounded-xl border border-white/[0.06] bg-zinc-950/60 p-3">รวมหลายชิ้นเป็นอีเมลเดียว</li>
          <li className="rounded-xl border border-white/[0.06] bg-zinc-950/60 p-3">ยกเลิกหรือลบบัญชีได้ทุกเมื่อ</li>
        </ul>

        <div>
          <SignInButton />
        </div>
      </div>
    );
  }

  const [prefs, params] = await Promise.all([getPrefs(user.id), searchParams]);
  return (
    <div className="space-y-6">
      {params.welcome && (
        <div className="flex items-start gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-200">
          <svg className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
            <circle cx="12" cy="12" r="9" />
            <path d="m9 12 2 2 4-4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <p className="leading-relaxed">
            ยินดีต้อนรับ! ตอนนี้ตั้งไว้ให้แจ้งเตือน FULL GAME ของ Steam กับ Epic ก่อน เลือกร้านอื่นเพิ่มได้ด้านล่าง
            แล้วกด &quot;บันทึก&quot;
          </p>
        </div>
      )}
      <SettingsForm
        email={user.email}
        stores={prefs.stores.filter(isStoreKey)}
        types={prefs.types.filter(isGiveawayType)}
        emailEnabled={prefs.emailEnabled}
        senderEmail={getSenderAddress()}
      />
    </div>
  );
}
