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
    <main className="mx-auto max-w-xl space-y-4 px-4 py-12">
      <h1 className="text-2xl font-bold text-zinc-50">ยกเลิกรับอีเมล</h1>
      <Suspense fallback={null}>
        <Content searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Content({ searchParams }: Pick<PageProps<"/unsubscribe">, "searchParams">) {
  const params = await searchParams;
  const token = typeof params.token === "string" ? params.token : "";

  if (params.done) {
    return (
      <p className="text-zinc-300">
        ยกเลิกเรียบร้อย จะไม่ได้รับอีเมลแจ้งเตือนอีก เปิดกลับได้ที่หน้า{" "}
        <Link href="/settings" className="underline">
          ตั้งค่าแจ้งเตือน
        </Link>
      </p>
    );
  }
  if (params.invalid || !token) {
    return (
      <p className="text-zinc-300">
        ลิงก์ไม่ถูกต้องหรือบัญชีถูกลบไปแล้ว จัดการการแจ้งเตือนได้ที่หน้า{" "}
        <Link href="/settings" className="underline">
          ตั้งค่าแจ้งเตือน
        </Link>
      </p>
    );
  }
  return (
    <form action={unsubscribe} className="space-y-4">
      <input type="hidden" name="token" value={token} />
      <p className="text-zinc-300">กดยืนยันเพื่อหยุดรับอีเมลแจ้งเตือนเกมฟรี</p>
      <button type="submit" className="rounded-md bg-zinc-100 px-4 py-2 font-medium text-zinc-900 hover:bg-white">
        ยืนยัน ยกเลิกรับอีเมล
      </button>
    </form>
  );
}
