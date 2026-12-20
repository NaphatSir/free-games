"use client";

import Link from "next/link";
import { useActionState, useState, type ReactNode } from "react";
import { STORES, TYPE_LABELS, type GiveawayType, type StoreKey } from "@/lib/stores";
import { deleteAccount, saveSettings, sendTestEmail, type ActionState } from "./actions";

interface Props {
  email: string;
  stores: StoreKey[];
  types: GiveawayType[];
  emailEnabled: boolean;
  /** อีเมลผู้ส่ง (GMAIL_USER) — null เมื่อยังไม่ได้ตั้ง */
  senderEmail: string | null;
}

function Step({ n, children }: { n: number; children: ReactNode }) {
  return (
    <li className="flex items-start gap-2.5">
      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-[11px] font-bold text-emerald-300">
        {n}
      </span>
      <span>{children}</span>
    </li>
  );
}

function SpamHelp({ senderEmail }: { senderEmail: string | null }) {
  const [copied, setCopied] = useState(false);

  async function copySender() {
    if (!senderEmail) return;
    try {
      await navigator.clipboard.writeText(senderEmail);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // เบราว์เซอร์ไม่ให้คัดลอก → ผู้ใช้ลากเลือกข้อความเองได้ (select-all)
    }
  }

  return (
    <section className="space-y-4 rounded-2xl border border-white/[0.08] bg-zinc-900/55 p-5 sm:p-6">
      <div className="space-y-1">
        <h2 className="text-base font-bold text-zinc-50">เมลเข้าจดหมายขยะ?</h2>
        <p className="text-xs text-zinc-400">ทำครั้งเดียวใน Gmail ของคุณ เมลแจ้งเตือนครั้งต่อไปจะเข้ากล่องจดหมายปกติ</p>
      </div>

      {senderEmail && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-white/[0.08] bg-zinc-950/60 px-3.5 py-2.5 text-sm">
          <span className="text-zinc-400">อีเมลผู้ส่ง</span>
          <span className="select-all break-all font-medium text-zinc-100">{senderEmail}</span>
          <button
            type="button"
            onClick={copySender}
            className="ml-auto cursor-pointer rounded-lg border border-white/15 px-2.5 py-1 text-xs font-medium text-zinc-300 transition hover:border-emerald-400/40 hover:text-emerald-300"
          >
            {copied ? "คัดลอกแล้ว" : "คัดลอก"}
          </button>
        </div>
      )}

      <ol className="space-y-2.5 text-sm leading-relaxed text-zinc-300">
        <Step n={1}>
          เปิดเมลในโฟลเดอร์ <b className="text-zinc-100">จดหมายขยะ</b> แล้วกด{" "}
          <b className="text-zinc-100">&quot;รายงานว่าไม่ใช่สแปม&quot;</b>
        </Step>
        <Step n={2}>
          เพิ่มผู้ส่งเป็นรายชื่อติดต่อ: ชี้ที่ชื่อผู้ส่งในเมล แล้วกด{" "}
          <b className="text-zinc-100">&quot;เพิ่มไปยังรายชื่อติดต่อ&quot;</b> — Gmail แทบไม่ส่งเมลจากรายชื่อติดต่อเข้าขยะ
        </Step>
        <Step n={3}>
          ชัวร์ที่สุด (ทำใน Gmail บนคอมพิวเตอร์ แอปมือถือทำไม่ได้): กดไอคอน{" "}
          <b className="text-zinc-100">ตัวเลือกการค้นหา</b> ท้ายช่องค้นหา → ช่อง <b className="text-zinc-100">&quot;จาก&quot;</b>{" "}
          ใส่อีเมลผู้ส่ง{senderEmail ? " (กด \"คัดลอก\" ด้านบน)" : ""} → <b className="text-zinc-100">&quot;สร้างตัวกรอง&quot;</b> → ติ๊ก{" "}
          <b className="text-zinc-100">&quot;ไม่ต้องส่งไปยังจดหมายขยะ&quot;</b>{" "}
          <span className="text-zinc-500">(Never send it to Spam)</span> → กด{" "}
          <b className="text-zinc-100">&quot;สร้างตัวกรอง&quot;</b>
        </Step>
      </ol>
    </section>
  );
}

function Message({ state }: { state: ActionState | null }) {
  if (!state) return null;
  return (
    <p
      role="status"
      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ${
        state.ok
          ? "border border-emerald-500/25 bg-emerald-500/10 text-emerald-300"
          : "border border-red-500/25 bg-red-500/10 text-red-300"
      }`}
    >
      {state.message}
    </p>
  );
}

export function SettingsForm({ email, stores, types, emailEnabled, senderEmail }: Props) {
  const [saveState, saveAction, saving] = useActionState(saveSettings, null);
  const [testState, testAction, testing] = useActionState(sendTestEmail, null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <div className="space-y-6">
      <form action={saveAction} className="space-y-6">
        <section className="space-y-3 rounded-2xl border border-white/[0.08] bg-zinc-900/55 p-5 sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <h2 className="text-base font-bold text-zinc-50">อีเมลแจ้งเตือน</h2>
              <p className="text-sm text-zinc-400">
                ส่งไปที่ <span className="font-medium text-zinc-100">{email}</span> ทันทีเมื่อมีของแจกใหม่
              </p>
            </div>
            <label className="relative inline-flex shrink-0 cursor-pointer items-center">
              <input
                type="checkbox"
                name="emailEnabled"
                defaultChecked={emailEnabled}
                aria-label="เปิดรับอีเมลแจ้งเตือน"
                className="peer sr-only"
              />
              <span className="h-7 w-12 rounded-full bg-zinc-800 ring-1 ring-white/10 transition after:absolute after:left-1 after:top-1 after:h-5 after:w-5 after:rounded-full after:bg-zinc-300 after:transition peer-checked:bg-emerald-500 peer-checked:after:translate-x-5 peer-checked:after:bg-zinc-950 peer-focus-visible:ring-2 peer-focus-visible:ring-emerald-400" />
            </label>
          </div>
          <p className="text-xs text-zinc-500">
            เจอหลายชิ้นในรอบเดียวกันจะรวมเป็นอีเมลเดียว และไม่ส่งชิ้นเดิมซ้ำ
          </p>
        </section>

        <section className="space-y-4 rounded-2xl border border-white/[0.08] bg-zinc-900/55 p-5 sm:p-6">
          <div className="space-y-1">
            <h2 className="text-base font-bold text-zinc-50">ร้านที่อยากได้แจ้งเตือน</h2>
            <p className="text-xs text-zinc-400">เลือกได้มากกว่าร้านเดียว — จะแจ้งเตือนเฉพาะร้านที่ติ๊กไว้</p>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {STORES.map((store) => (
              <label
                key={store.key}
                className="flex cursor-pointer items-start gap-3 rounded-xl border border-white/[0.08] bg-zinc-950/50 p-3.5 transition hover:border-white/20 has-[:checked]:border-emerald-400/50 has-[:checked]:bg-emerald-500/[0.07]"
              >
                <input
                  type="checkbox"
                  name="stores"
                  value={store.key}
                  defaultChecked={stores.includes(store.key)}
                  className="mt-0.5 h-4 w-4 cursor-pointer rounded accent-emerald-500"
                />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2 font-medium text-zinc-100">
                    <span className={`h-2 w-2 rounded-full ${store.dot}`} />
                    {store.name}
                  </span>
                  <span className="mt-0.5 block text-xs text-zinc-500">
                    ลงเกมด้วย {store.client} ·{" "}
                    <Link
                      href={`/guide#${store.key}`}
                      className="text-zinc-400 underline decoration-zinc-600 underline-offset-2 hover:text-zinc-200"
                      target="_blank"
                    >
                      วิธีรับ
                    </Link>
                  </span>
                </span>
              </label>
            ))}
          </div>
        </section>

        <section className="space-y-4 rounded-2xl border border-white/[0.08] bg-zinc-900/55 p-5 sm:p-6">
          <div className="space-y-1">
            <h2 className="text-base font-bold text-zinc-50">ประเภทของแจก</h2>
            <p className="text-xs text-zinc-400">
              DLC/ITEM มีประมาณ 80% ของของแจกทั้งหมด ถ้าติ๊กไว้จะได้อีเมลบ่อยขึ้นมาก
            </p>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {(Object.keys(TYPE_LABELS) as GiveawayType[]).map((t) => (
              <label
                key={t}
                className="flex cursor-pointer items-center gap-3 rounded-xl border border-white/[0.08] bg-zinc-950/50 px-4 py-3 text-sm font-medium text-zinc-100 transition hover:border-white/20 has-[:checked]:border-emerald-400/50 has-[:checked]:bg-emerald-500/[0.07]"
              >
                <input
                  type="checkbox"
                  name="types"
                  value={t}
                  defaultChecked={types.includes(t)}
                  className="h-4 w-4 cursor-pointer rounded accent-emerald-500"
                />
                <span>{TYPE_LABELS[t]}</span>
              </label>
            ))}
          </div>
        </section>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={saving}
            className="cursor-pointer rounded-xl bg-gradient-to-r from-emerald-500 to-green-400 px-6 py-2.5 text-sm font-bold text-zinc-950 shadow-md shadow-emerald-500/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? "กำลังบันทึก…" : "บันทึกการตั้งค่า"}
          </button>
          <Message state={saveState} />
        </div>
      </form>

      <section className="space-y-3 rounded-2xl border border-white/[0.08] bg-zinc-900/55 p-5 sm:p-6">
        <h2 className="text-base font-bold text-zinc-50">ทดสอบอีเมล</h2>
        <p className="text-sm leading-relaxed text-zinc-400">
          ส่งอีเมลตัวอย่างพร้อมเกมฟรีที่มีตอนนี้ ถ้าไม่เห็นในกล่องจดหมาย ลองดูในจดหมายขยะ
          แล้วทำตามวิธีด้านล่างครั้งเดียว
        </p>
        <form action={testAction} className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="submit"
            disabled={testing}
            className="cursor-pointer rounded-xl border border-white/15 bg-zinc-950/70 px-4 py-2 text-sm font-medium text-zinc-100 transition hover:border-emerald-400/40 hover:text-emerald-300 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {testing ? "กำลังส่ง…" : "ส่งเมลทดสอบ"}
          </button>
          <Message state={testState} />
        </form>
      </section>

      <SpamHelp senderEmail={senderEmail} />

      <section className="space-y-3 rounded-2xl border border-red-500/20 bg-red-950/15 p-5 sm:p-6">
        <h2 className="text-base font-bold text-red-300">ลบบัญชี</h2>
        <p className="text-sm leading-relaxed text-zinc-400">
          ลบอีเมล ชื่อ ค่าที่ตั้งไว้ และประวัติการแจ้งเตือนของคุณทั้งหมดทันทีและกู้คืนไม่ได้
        </p>
        {confirmDelete ? (
          <form action={deleteAccount} className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="submit"
              className="cursor-pointer rounded-xl bg-red-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-red-500"
            >
              ยืนยัน ลบบัญชีถาวร
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="cursor-pointer rounded-xl px-3 py-2 text-sm text-zinc-400 transition hover:bg-white/[0.06] hover:text-zinc-200"
            >
              ยกเลิก
            </button>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="cursor-pointer rounded-xl border border-red-500/35 bg-red-500/10 px-4 py-2 text-sm font-medium text-red-300 transition hover:border-red-400/60 hover:bg-red-500/20"
          >
            ลบบัญชี
          </button>
        )}
      </section>
    </div>
  );
}
