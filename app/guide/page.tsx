import type { Metadata, ResolvingMetadata } from "next";
import { ArrowUpRightIcon, InfoIcon, KeyIcon } from "@/components/icons";
import { buildPageMetadata } from "@/lib/metadata";
import { STORE_COUNT, STORE_LIST_TEXT, STORES } from "@/lib/stores";

export function generateMetadata(
  _props: PageProps<"/guide">,
  parent: ResolvingMetadata,
): Promise<Metadata> {
  return buildPageMetadata({
    title: "วิธีรับเกมแต่ละร้าน — เกมฟรี",
    description: `คู่มือสมัครบัญชีและกดรับเกมแจกฟรีเก็บถาวรจาก ${STORE_COUNT} ร้านเกม PC: ${STORE_LIST_TEXT}`,
    path: "/guide",
    parent,
  });
}

export default function GuidePage() {
  return (
    <main className="mx-auto max-w-4xl space-y-8 px-4 py-8 sm:py-10">
      <section className="space-y-4 rounded-3xl border border-white/[0.08] bg-zinc-900/45 p-6 sm:p-8">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
          {`คู่มือผู้เริ่มต้น · ${STORE_COUNT} ร้านเกม PC`}
        </span>
        <h1 className="text-3xl font-bold tracking-tight text-zinc-50">วิธีรับเกมแต่ละร้าน</h1>
        <p className="leading-relaxed text-zinc-400">
          ทุกร้านใช้หลักเดียวกัน: สมัครบัญชีฟรี → กดรับเกมเข้าคลังในเว็บของร้าน → ลงเกมผ่านโปรแกรมของร้าน
          เกมที่กดรับแล้วจะอยู่ในบัญชีตลอด ถึงจะยังไม่ได้ลงก็ตาม
        </p>

        <div className="flex flex-wrap gap-2 pt-1">
          {STORES.map((store) => (
            <a
              key={store.key}
              href={`#${store.key}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.1] bg-zinc-950/70 px-3 py-1 text-xs font-medium text-zinc-300 transition hover:border-emerald-400/40 hover:text-white"
            >
              <span className={`h-1.5 w-1.5 rounded-full ${store.dot}`} />
              {store.name}
            </a>
          ))}
        </div>
      </section>

      <div className="flex items-start gap-3.5 rounded-2xl border border-sky-400/20 bg-sky-500/[0.07] p-4 text-sm text-zinc-300">
        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-500/15 text-sky-300 ring-1 ring-sky-400/25">
          <InfoIcon className="h-4 w-4" />
        </span>
        <p className="leading-relaxed">
          <strong className="font-semibold text-zinc-100">ทิปส์รวมคลังเกม:</strong> ถ้าไม่อยากเปิดหลายโปรแกรม{" "}
          <a
            href="https://playnite.link"
            className="font-medium text-sky-300 underline decoration-sky-400/40 underline-offset-2 hover:text-sky-200"
            target="_blank"
            rel="noopener noreferrer"
          >
            Playnite
          </a>{" "}
          (ฟรี) และ{" "}
          <a
            href="https://www.gog.com/galaxy"
            className="font-medium text-sky-300 underline decoration-sky-400/40 underline-offset-2 hover:text-sky-200"
            target="_blank"
            rel="noopener noreferrer"
          >
            GOG Galaxy
          </a>{" "}
          ช่วยรวมคลังเกมทุกร้าน (ทั้ง Steam, Epic, GOG และอื่น ๆ) ไว้ในหน้าเดียวได้
        </p>
      </div>

      <div className="grid gap-5">
        {STORES.map((store) => (
          <section
            key={store.key}
            id={store.key}
            className="scroll-mt-24 space-y-4 rounded-2xl border border-white/[0.08] bg-zinc-900/55 p-5 transition hover:border-white/[0.15] sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <span className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-sm font-semibold ${store.badge}`}>
                  <span className={`h-2 w-2 rounded-full ${store.dot}`} />
                  {store.name}
                </span>
                <span className="text-xs text-zinc-400">ลงเกมด้วย {store.client}</span>
              </div>

              <a
                href={store.signupUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.1] bg-zinc-950/70 px-3 py-1.5 text-xs font-semibold text-zinc-200 transition hover:border-emerald-400/40 hover:text-emerald-300"
              >
                <span>สมัคร / Login {store.name}</span>
                <ArrowUpRightIcon className="h-3.5 w-3.5" />
              </a>
            </div>

            <ol className="space-y-2 text-sm text-zinc-200">
              {store.claimSteps.map((step, idx) => (
                <li key={step} className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-xs font-bold text-emerald-300 ring-1 ring-emerald-500/25">
                    {idx + 1}
                  </span>
                  <span className="leading-relaxed">{step}</span>
                </li>
              ))}
            </ol>

            <p className="rounded-xl border border-white/[0.06] bg-zinc-950/60 px-3.5 py-2.5 text-sm leading-relaxed text-zinc-400">
              {store.installNote}
            </p>
          </section>
        ))}
      </div>

      <section className="space-y-2.5 rounded-2xl border border-emerald-500/20 bg-emerald-500/[0.06] p-5 sm:p-6">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/25">
            <KeyIcon className="h-4 w-4" />
          </span>
          <h2 className="text-lg font-bold text-zinc-50">กรณีได้มาเป็น Steam key</h2>
        </div>
        <p className="text-sm leading-relaxed text-zinc-300">
          เว็บแจกบางที่ (เช่น IndieGala, Fanatical) จะให้เป็นโค้ด ให้เปิดโปรแกรม Steam → เมนู{" "}
          <span className="font-medium text-zinc-100">&quot;เพิ่มเกม&quot;</span> มุมซ้ายล่าง →{" "}
          <span className="font-medium text-zinc-100">&quot;เปิดใช้งานผลิตภัณฑ์บน Steam&quot;</span> → ใส่โค้ด
          เกมจะเข้า Library ของ Steam ทันที
        </p>
      </section>
    </main>
  );
}
