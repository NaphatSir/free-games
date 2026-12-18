import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "ความเป็นส่วนตัว — เกมฟรี" };

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-3xl space-y-6 px-4 py-8 text-zinc-300">
      <h1 className="text-3xl font-bold text-zinc-50">ความเป็นส่วนตัว</h1>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-zinc-50">เก็บข้อมูลอะไรบ้าง</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>อีเมล ชื่อ และรูปโปรไฟล์ จากบัญชี Google ที่ใช้เข้าสู่ระบบ</li>
          <li>ค่าที่คุณตั้งไว้: ร้านและประเภทที่อยากได้แจ้งเตือน และเปิด/ปิดอีเมล</li>
          <li>ประวัติว่าส่งแจ้งเตือนเกมไหนให้คุณไปแล้ว (กันส่งซ้ำ)</li>
          <li>ข้อมูล session สำหรับการเข้าสู่ระบบ (IP และชนิดเบราว์เซอร์)</li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-zinc-50">ไม่เก็บอะไร</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>ไม่ขอและไม่เก็บรหัสผ่านของ Google, Steam, Epic หรือร้านเกมใด ๆ</li>
          <li>ไม่เก็บ token สำหรับเรียกใช้บริการ Google (ใช้ Google แค่ยืนยันตัวตน)</li>
          <li>ไม่ขาย ไม่แชร์ข้อมูลให้ใคร และไม่มีโฆษณา</li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-zinc-50">ใช้ข้อมูลทำอะไร</h2>
        <p>ใช้ส่งอีเมลแจ้งเตือนเกมฟรีตามที่คุณเลือกเท่านั้น</p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-zinc-50">ยกเลิกและลบข้อมูล</h2>
        <p>
          ทุกอีเมลมีลิงก์ยกเลิกรับอีเมล และลบบัญชีพร้อมข้อมูลทั้งหมดได้ที่หน้า{" "}
          <Link href="/settings" className="underline">
            ตั้งค่าแจ้งเตือน
          </Link>{" "}
          ข้อมูลจะถูกลบทันทีและกู้คืนไม่ได้
        </p>
      </section>
    </main>
  );
}
