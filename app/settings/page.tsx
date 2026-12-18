import type { Metadata } from "next";
import { Suspense } from "react";
import { SignInButton } from "@/components/auth-buttons";
import { getCurrentUser } from "@/lib/auth";
import { getPrefs } from "@/lib/prefs";
import { isGiveawayType, isStoreKey } from "@/lib/stores";
import { SettingsForm } from "./settings-form";

export const metadata: Metadata = { title: "ตั้งค่าแจ้งเตือน — เกมฟรี" };

export default function SettingsPage({ searchParams }: PageProps<"/settings">) {
  return (
    <main className="mx-auto max-w-3xl space-y-6 px-4 py-8">
      <h1 className="text-3xl font-bold text-zinc-50">ตั้งค่าแจ้งเตือน</h1>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-lg bg-zinc-900" />}>
        <SettingsContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function SettingsContent({ searchParams }: Pick<PageProps<"/settings">, "searchParams">) {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <div className="space-y-4 rounded-lg border border-zinc-800 p-6">
        <p className="text-zinc-300">
          เข้าสู่ระบบด้วยบัญชี Gmail เพื่อเลือกร้านที่อยากได้แจ้งเตือน เว็บนี้เก็บแค่อีเมล ชื่อ
          และรูปโปรไฟล์จาก Google ไม่เคยขอรหัสผ่านบัญชีเกมใด ๆ
        </p>
        <SignInButton />
      </div>
    );
  }

  const [prefs, params] = await Promise.all([getPrefs(user.id), searchParams]);
  return (
    <div className="space-y-6">
      {params.welcome && (
        <div className="rounded-lg border border-green-800 bg-green-950/50 p-4 text-green-200">
          ยินดีต้อนรับ! ตอนนี้ตั้งไว้ให้แจ้งเตือนเกมเต็มของ Steam กับ Epic ก่อน เลือกร้านอื่นเพิ่มได้ด้านล่าง
          แล้วกด &quot;บันทึก&quot;
        </div>
      )}
      <SettingsForm
        email={user.email}
        stores={prefs.stores.filter(isStoreKey)}
        types={prefs.types.filter(isGiveawayType)}
        emailEnabled={prefs.emailEnabled}
      />
    </div>
  );
}
