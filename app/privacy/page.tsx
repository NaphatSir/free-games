import type { Metadata, ResolvingMetadata } from "next";
import Link from "next/link";
import { buildPageMetadata } from "@/lib/metadata";

export function generateMetadata(
  _props: PageProps<"/privacy">,
  parent: ResolvingMetadata,
): Promise<Metadata> {
  return buildPageMetadata({
    title: "ความเป็นส่วนตัว — เกมฟรี",
    description: "สรุปข้อมูลทั้งหมดที่เว็บเกมฟรีเก็บและไม่เก็บ แบบสั้นและตรงไปตรงมา โปร่งใส ไม่มีโฆษณา ไม่ขายข้อมูล",
    path: "/privacy",
    parent,
  });
}

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:py-10 text-zinc-300">
      <div className="space-y-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
          โปร่งใส · ไม่มีโฆษณา · ไม่ขายข้อมูล
        </span>
        <h1 className="text-3xl font-bold tracking-tight text-zinc-50">ความเป็นส่วนตัว</h1>
        <p className="text-sm text-zinc-400">สรุปข้อมูลทั้งหมดที่เว็บเกมฟรีเก็บและไม่เก็บ แบบสั้นและตรงไปตรงมา</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <section className="space-y-3 rounded-2xl border border-white/[0.08] bg-zinc-900/55 p-5">
          <h2 className="flex items-center gap-2 text-base font-bold text-zinc-50">
            <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-sky-500/15 text-xs text-sky-300 ring-1 ring-sky-400/25">
              i
            </span>
            เก็บข้อมูลอะไรบ้าง
          </h2>
          <ul className="space-y-2 text-sm text-zinc-300">
            <li className="flex gap-2">
              <span className="text-sky-400">•</span>
              <span>อีเมล ชื่อ และรูปโปรไฟล์ จากบัญชี Google ที่ใช้เข้าสู่ระบบ</span>
            </li>
            <li className="flex gap-2">
              <span className="text-sky-400">•</span>
              <span>ค่าที่คุณตั้งไว้: ร้านและประเภทที่อยากได้แจ้งเตือน และเปิด/ปิดอีเมล</span>
            </li>
            <li className="flex gap-2">
              <span className="text-sky-400">•</span>
              <span>ประวัติว่าส่งแจ้งเตือนเกมไหนให้คุณไปแล้ว (กันส่งซ้ำ)</span>
            </li>
            <li className="flex gap-2">
              <span className="text-sky-400">•</span>
              <span>ข้อมูล session สำหรับการเข้าสู่ระบบ (IP และชนิดเบราว์เซอร์)</span>
            </li>
          </ul>
        </section>

        <section className="space-y-3 rounded-2xl border border-emerald-500/20 bg-emerald-500/[0.05] p-5">
          <h2 className="flex items-center gap-2 text-base font-bold text-zinc-50">
            <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-emerald-500/15 text-xs text-emerald-300 ring-1 ring-emerald-400/25">
              ✓
            </span>
            ไม่เก็บอะไร
          </h2>
          <ul className="space-y-2 text-sm text-zinc-300">
            <li className="flex gap-2">
              <span className="text-emerald-400">•</span>
              <span>ไม่ขอและไม่เก็บรหัสผ่านของ Google, Steam, Epic หรือร้านเกมใด ๆ</span>
            </li>
            <li className="flex gap-2">
              <span className="text-emerald-400">•</span>
              <span>ไม่เก็บ token สำหรับเรียกใช้บริการ Google (ใช้ Google แค่ยืนยันตัวตน)</span>
            </li>
            <li className="flex gap-2">
              <span className="text-emerald-400">•</span>
              <span>ไม่ขาย ไม่แชร์ข้อมูลให้ใคร และไม่มีโฆษณา</span>
            </li>
          </ul>
        </section>
      </div>

      <section className="space-y-2 rounded-2xl border border-white/[0.08] bg-zinc-900/55 p-5">
        <h2 className="text-base font-bold text-zinc-50">เก็บไว้ในเบราว์เซอร์ของคุณเท่านั้น</h2>
        <p className="text-sm leading-relaxed text-zinc-300">
          สกุลเงินที่เลือก เครื่องหมาย “รับแล้ว” บนการ์ดเกม และตัวเลือกซ่อนเกมที่รับแล้ว ถูกจำไว้ในเบราว์เซอร์เครื่องนี้
          (localStorage) ไม่ถูกส่งมาที่เว็บ ใช้ได้โดยไม่ต้องเข้าสู่ระบบ และหายไปเมื่อล้างข้อมูลเว็บไซต์ของเบราว์เซอร์
        </p>
      </section>

      <section className="space-y-2 rounded-2xl border border-white/[0.08] bg-zinc-900/55 p-5">
        <h2 className="text-base font-bold text-zinc-50">ใช้ข้อมูลทำอะไร</h2>
        <p className="text-sm leading-relaxed text-zinc-300">ใช้ส่งอีเมลแจ้งเตือนเกมฟรีตามที่คุณเลือกเท่านั้น</p>
      </section>

      <section className="space-y-2 rounded-2xl border border-white/[0.08] bg-zinc-900/55 p-5">
        <h2 className="text-base font-bold text-zinc-50">ยกเลิกและลบข้อมูล</h2>
        <p className="text-sm leading-relaxed text-zinc-300">
          ทุกอีเมลมีลิงก์ยกเลิกรับอีเมล และลบบัญชีพร้อมข้อมูลทั้งหมดได้ที่หน้า{" "}
          <Link href="/settings" className="font-medium text-emerald-300 underline underline-offset-2 hover:text-emerald-200">
            ตั้งค่าแจ้งเตือน
          </Link>{" "}
          ข้อมูลจะถูกลบทันทีและกู้คืนไม่ได้
        </p>
      </section>
    </main>
  );
}
