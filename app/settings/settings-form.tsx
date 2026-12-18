"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { STORES, TYPE_LABELS, type GiveawayType, type StoreKey } from "@/lib/stores";
import { deleteAccount, saveSettings, sendTestEmail, type ActionState } from "./actions";

interface Props {
  email: string;
  stores: StoreKey[];
  types: GiveawayType[];
  emailEnabled: boolean;
}

function Message({ state }: { state: ActionState | null }) {
  if (!state) return null;
  return (
    <p role="status" className={`text-sm ${state.ok ? "text-green-400" : "text-red-400"}`}>
      {state.message}
    </p>
  );
}

export function SettingsForm({ email, stores, types, emailEnabled }: Props) {
  const [saveState, saveAction, saving] = useActionState(saveSettings, null);
  const [testState, testAction, testing] = useActionState(sendTestEmail, null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <div className="space-y-10">
      <form action={saveAction} className="space-y-8">
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-zinc-50">อีเมลแจ้งเตือน</h2>
          <label className="flex items-center gap-3">
            <input
              type="checkbox"
              name="emailEnabled"
              defaultChecked={emailEnabled}
              className="h-5 w-5 accent-green-500"
            />
            <span>
              ส่งอีเมลไปที่ <b className="text-zinc-50">{email}</b> ทันทีเมื่อมีของแจกใหม่
            </span>
          </label>
          <p className="text-sm text-zinc-500">
            เจอหลายชิ้นในรอบเดียวกันจะรวมเป็นอีเมลเดียว และไม่ส่งชิ้นเดิมซ้ำ
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-bold text-zinc-50">ร้านที่อยากได้แจ้งเตือน</h2>
          <div className="grid gap-2 sm:grid-cols-2">
            {STORES.map((store) => (
              <label
                key={store.key}
                className="flex items-start gap-3 rounded-md border border-zinc-800 p-3 hover:border-zinc-600"
              >
                <input
                  type="checkbox"
                  name="stores"
                  value={store.key}
                  defaultChecked={stores.includes(store.key)}
                  className="mt-1 h-5 w-5 accent-green-500"
                />
                <span>
                  <span className="font-medium text-zinc-100">{store.name}</span>
                  <span className="block text-xs text-zinc-500">
                    ลงเกมด้วย {store.client} ·{" "}
                    <Link href={`/guide#${store.key}`} className="underline" target="_blank">
                      วิธีรับ
                    </Link>
                  </span>
                </span>
              </label>
            ))}
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-bold text-zinc-50">ประเภท</h2>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(TYPE_LABELS) as GiveawayType[]).map((t) => (
              <label key={t} className="flex items-center gap-3 rounded-md border border-zinc-800 px-3 py-2">
                <input
                  type="checkbox"
                  name="types"
                  value={t}
                  defaultChecked={types.includes(t)}
                  className="h-5 w-5 accent-green-500"
                />
                {TYPE_LABELS[t]}
              </label>
            ))}
          </div>
          <p className="text-sm text-zinc-500">
            DLC / ไอเทม มีประมาณ 80% ของของแจกทั้งหมด ถ้าติ๊กไว้จะได้อีเมลบ่อยขึ้นมาก
          </p>
        </section>

        <div className="flex items-center gap-4">
          <button
            type="submit"
            disabled={saving}
            className="rounded-md bg-green-500 px-5 py-2 font-bold text-green-950 hover:bg-green-400 disabled:opacity-60"
          >
            {saving ? "กำลังบันทึก…" : "บันทึก"}
          </button>
          <Message state={saveState} />
        </div>
      </form>

      <section className="space-y-3 border-t border-zinc-800 pt-8">
        <h2 className="text-lg font-bold text-zinc-50">ทดสอบอีเมล</h2>
        <p className="text-sm text-zinc-400">
          ส่งอีเมลตัวอย่างพร้อมเกมฟรีที่มีตอนนี้ ครั้งแรกถ้าเมลตกถังสแปม ให้กด &quot;ไม่ใช่สแปม&quot;
          ครั้งต่อไปจะเข้ากล่องจดหมายปกติ
        </p>
        <form action={testAction} className="flex items-center gap-4">
          <button
            type="submit"
            disabled={testing}
            className="rounded-md border border-zinc-600 px-4 py-2 text-sm hover:border-zinc-400 disabled:opacity-60"
          >
            {testing ? "กำลังส่ง…" : "ส่งเมลทดสอบ"}
          </button>
          <Message state={testState} />
        </form>
      </section>

      <section className="space-y-3 border-t border-zinc-800 pt-8">
        <h2 className="text-lg font-bold text-red-300">ลบบัญชี</h2>
        <p className="text-sm text-zinc-400">
          ลบอีเมล ชื่อ ค่าที่ตั้งไว้ และประวัติการแจ้งเตือนของคุณทั้งหมด กู้คืนไม่ได้
        </p>
        {confirmDelete ? (
          <form action={deleteAccount} className="flex items-center gap-3">
            <button
              type="submit"
              className="rounded-md bg-red-600 px-4 py-2 text-sm font-bold text-white hover:bg-red-500"
            >
              ยืนยัน ลบบัญชีถาวร
            </button>
            <button type="button" onClick={() => setConfirmDelete(false)} className="text-sm text-zinc-400">
              ยกเลิก
            </button>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="rounded-md border border-red-800 px-4 py-2 text-sm text-red-300 hover:border-red-600"
          >
            ลบบัญชี
          </button>
        )}
      </section>
    </div>
  );
}
