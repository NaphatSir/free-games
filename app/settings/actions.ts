"use server";

import { and, desc, eq, inArray } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth, getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { giveaways, user as userTable } from "@/lib/db/schema";
import { renderDigest } from "@/lib/email-template";
import { getUsdRates } from "@/lib/exchange-rate";
import { getMailer } from "@/lib/mail";
import { getPrefs, parsePrefsForm, savePrefs } from "@/lib/prefs";
import { getSiteUrl } from "@/lib/site";

export interface ActionState {
  ok: boolean;
  message: string;
}

export async function saveSettings(_prev: ActionState | null, form: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "หมดเวลาเข้าสู่ระบบ กรุณาเข้าสู่ระบบใหม่" };

  const input = parsePrefsForm(form);
  if (input.emailEnabled && (input.stores.length === 0 || input.types.length === 0)) {
    return { ok: false, message: "ถ้าเปิดรับอีเมล ต้องเลือกอย่างน้อย 1 ร้าน และ 1 ประเภท" };
  }
  await savePrefs(user.id, input);
  return {
    ok: true,
    message: input.emailEnabled ? "บันทึกแล้ว จะส่งอีเมลเมื่อมีของใหม่ตามที่เลือก" : "บันทึกแล้ว ปิดการแจ้งเตือนทางอีเมล",
  };
}

// กันกดส่งเมลทดสอบรัว (Gmail จำกัดจำนวนเมลต่อวัน)
const lastTestEmail = new Map<string, number>();
const TEST_EMAIL_COOLDOWN_MS = 60_000;

export async function sendTestEmail(_prev: ActionState | null): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "หมดเวลาเข้าสู่ระบบ กรุณาเข้าสู่ระบบใหม่" };

  const last = lastTestEmail.get(user.id) ?? 0;
  if (Date.now() - last < TEST_EMAIL_COOLDOWN_MS) {
    return { ok: false, message: "เพิ่งส่งไป รอสักครู่แล้วลองใหม่" };
  }
  lastTestEmail.set(user.id, Date.now());

  const prefs = await getPrefs(user.id);
  let items = await db
    .select()
    .from(giveaways)
    .where(
      and(
        eq(giveaways.status, "active"),
        inArray(giveaways.store, prefs.stores.length ? prefs.stores : ["steam", "epic"]),
      ),
    )
    .orderBy(desc(giveaways.activeSince))
    .limit(3);
  if (items.length === 0) {
    items = await db.select().from(giveaways).where(eq(giveaways.status, "active")).limit(3);
  }
  if (items.length === 0) {
    return { ok: false, message: "ยังไม่มีข้อมูลเกมในระบบ รอให้ระบบดึงข้อมูลรอบแรกก่อน" };
  }

  const siteUrl = getSiteUrl();
  const email = renderDigest({
    items,
    rates: await getUsdRates(),
    siteUrl,
    unsubscribeUrl: `${siteUrl}/unsubscribe?token=${encodeURIComponent(prefs.unsubscribeToken)}`,
  });
  try {
    await getMailer().send({
      to: user.email,
      ...email,
      subject: `[ทดสอบ] ${email.subject}`,
      headers: {
        "List-Unsubscribe": `<${siteUrl}/api/unsubscribe?token=${encodeURIComponent(prefs.unsubscribeToken)}>`,
        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
      },
    });
  } catch (err) {
    console.error("[settings] ส่งเมลทดสอบไม่สำเร็จ", err);
    return { ok: false, message: "ส่งเมลไม่สำเร็จ ลองใหม่ภายหลัง" };
  }
  return { ok: true, message: `ส่งเมลทดสอบไปที่ ${user.email} แล้ว (ถ้าไม่เห็น ลองดูในจดหมายขยะ)` };
}

export async function deleteAccount(): Promise<void> {
  const user = await getCurrentUser();
  if (!user) redirect("/");
  // ออกจากระบบก่อน (ลบ cookie) แล้วค่อยลบข้อมูล — ตาราง session / account / user_prefs / notifications ลบตามด้วย cascade
  await auth.api.signOut({ headers: await headers() });
  await db.delete(userTable).where(eq(userTable.id, user.id));
  redirect("/");
}
