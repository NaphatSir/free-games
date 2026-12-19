import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { unsubscribeByToken } from "@/lib/prefs";

export const metadata: Metadata = { title: "ยกเลิกรับอีเมล — เกมฟรี", robots: { index: false } };

// ลิงก์ในอีเมลพามาหน้านี้ก่อน แล้วต้องกดปุ่มยืนยัน
// (กันโปรแกรมสแกนลิงก์ในอีเมลกดยกเลิกให้เอง — ส่วนปุ่มยกเลิกของ Gmail ใช้ POST /api/unsubscribe)
async function unsubscribe(form: FormData) {
  "use server";
  const ok = await unsubscribeByToken(String(form.get("token") ?? ""));
  redirect(ok ? "/unsubscribe?done=1" : "/unsubscribe?invalid=1");
}

export default function UnsubscribePage({ searchParams }: PageProps<"/unsubscribe">) {
  return (
    <main className="mx-auto max-w-lg px-4 py-14">
      <div className="space-y-4 rounded-3xl border border-white/[0.08] bg-zinc-900/55 p-6 sm:p-8">
        <h1 className="text-2xl font-bold tracking-tight text-zinc-50">ยกเลิกรับอีเมล</h1>
        <Suspense fallback={<div className="h-20 animate-pulse rounded-xl bg-zinc-800/60" />}>
          <Content searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function Content({ searchParams }: Pick<PageProps<"/unsubscribe">, "searchParams">) {
  const params = await searchParams;
  const token = typeof params.token === "string" ? params.token : "";

  if (params.done) {
    return (
      <div className="space-y-3 text-sm leading-relaxed text-zinc-300">
        <p className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3.5 text-emerald-200">
          ยกเลิกเรียบร้อย จะไม่ได้รับอีเมลแจ้งเตือนอีก
        </p>
        <p>
          สามารถเปิดรับอีเมลกลับได้ทุกเมื่อที่หน้า{" "}
          <Link href="/settings" className="font-medium text-emerald-300 underline underline-offset-2 hover:text-emerald-200">
            ตั้งค่าแจ้งเตือน
          </Link>
        </p>
      </div>
    );
  }
  if (params.invalid || !token) {
    return (
      <p className="text-sm leading-relaxed text-zinc-300">
        ลิงก์ไม่ถูกต้องหรือบัญชีถูกลบไปแล้ว จัดการการแจ้งเตือนได้ที่หน้า{" "}
        <Link href="/settings" className="font-medium text-emerald-300 underline underline-offset-2 hover:text-emerald-200">
          ตั้งค่าแจ้งเตือน
        </Link>
      </p>
    );
  }
  return (
    <form action={unsubscribe} className="space-y-4">
      <input type="hidden" name="token" value={token} />
      <p className="text-sm leading-relaxed text-zinc-300">กดยืนยันด้านล่างเพื่อหยุดรับอีเมลแจ้งเตือนเกมฟรี</p>
      <button
        type="submit"
        className="cursor-pointer rounded-xl bg-zinc-100 px-5 py-2.5 text-sm font-semibold text-zinc-900 transition hover:bg-white"
      >
        ยืนยัน ยกเลิกรับอีเมล
      </button>
    </form>
  );
}
