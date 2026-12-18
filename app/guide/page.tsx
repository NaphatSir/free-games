import type { Metadata } from "next";
import { STORES } from "@/lib/stores";

export const metadata: Metadata = { title: "วิธีรับเกมแต่ละร้าน — เกมฟรี" };

export default function GuidePage() {
  return (
    <main className="mx-auto max-w-3xl space-y-10 px-4 py-8">
      <section className="space-y-3">
        <h1 className="text-3xl font-bold text-zinc-50">วิธีรับเกมแต่ละร้าน</h1>
        <p className="text-zinc-400">
          ทุกร้านใช้หลักเดียวกัน: สมัครบัญชีฟรี → กดรับเกมเข้าคลังในเว็บของร้าน → ลงเกมผ่านโปรแกรมของร้าน
          เกมที่กดรับแล้วจะอยู่ในบัญชีตลอด ถึงจะยังไม่ได้ลงก็ตาม
        </p>
        <p className="text-zinc-400">
          ถ้าไม่อยากเปิดหลายโปรแกรม{" "}
          <a href="https://playnite.link" className="underline" target="_blank" rel="noopener noreferrer">
            Playnite
          </a>{" "}
          (ฟรี) และ{" "}
          <a href="https://www.gog.com/galaxy" className="underline" target="_blank" rel="noopener noreferrer">
            GOG Galaxy
          </a>{" "}
          รวมคลังเกมทุกร้าน รวมทั้ง Steam และ Epic ไว้ในหน้าเดียวได้
        </p>
      </section>

      {STORES.map((store) => (
        <section key={store.key} id={store.key} className="scroll-mt-20 space-y-3 rounded-lg border border-zinc-800 p-5">
          <div className="flex items-center gap-3">
            <span className={`rounded px-2 py-0.5 text-sm font-medium ${store.badge}`}>{store.name}</span>
            <span className="text-sm text-zinc-500">ลงเกมด้วย {store.client}</span>
          </div>
          <ol className="list-decimal space-y-1 pl-5 text-zinc-300">
            {store.claimSteps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          <p className="text-zinc-400">{store.installNote}</p>
          <a
            href={store.signupUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block text-sm text-sky-300 underline"
          >
            สมัคร / login {store.name}
          </a>
        </section>
      ))}

      <section className="space-y-2 rounded-lg border border-zinc-800 p-5">
        <h2 className="text-lg font-bold text-zinc-50">ได้มาเป็น Steam key</h2>
        <p className="text-zinc-300">
          เว็บแจกบางที่ (เช่น IndieGala, Fanatical) ให้เป็นโค้ด เปิด Steam → เมนู &quot;เพิ่มเกม&quot; มุมซ้ายล่าง
          → &quot;เปิดใช้งานผลิตภัณฑ์บน Steam&quot; → ใส่โค้ด เกมจะเข้า Library ของ Steam ทันที
        </p>
      </section>
    </main>
  );
}
