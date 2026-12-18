// ค่าตั้งของผู้ใช้ (ร้าน / ประเภท / เปิด-ปิดอีเมล)
import "server-only";
import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { userPrefs, type UserPrefsRow } from "@/lib/db/schema";
import {
  DEFAULT_STORES,
  DEFAULT_TYPES,
  isGiveawayType,
  isStoreKey,
  type GiveawayType,
  type StoreKey,
} from "@/lib/stores";

export function newUnsubscribeToken(): string {
  return randomBytes(24).toString("base64url");
}

export async function createPrefsIfMissing(userId: string): Promise<void> {
  await db
    .insert(userPrefs)
    .values({
      userId,
      stores: DEFAULT_STORES,
      types: DEFAULT_TYPES,
      emailEnabled: true,
      notifySince: new Date(),
      unsubscribeToken: newUnsubscribeToken(),
    })
    .onConflictDoNothing();
}

export async function getPrefs(userId: string): Promise<UserPrefsRow> {
  const [row] = await db.select().from(userPrefs).where(eq(userPrefs.userId, userId));
  if (row) return row;
  await createPrefsIfMissing(userId);
  const [created] = await db.select().from(userPrefs).where(eq(userPrefs.userId, userId));
  return created;
}

export interface PrefsInput {
  stores: StoreKey[];
  types: GiveawayType[];
  emailEnabled: boolean;
}

export function parsePrefsForm(form: FormData): PrefsInput {
  const stores = [...new Set(form.getAll("stores").map(String))].filter(isStoreKey);
  const types = [...new Set(form.getAll("types").map(String))].filter(isGiveawayType);
  return { stores, types, emailEnabled: form.get("emailEnabled") === "on" };
}

export async function savePrefs(userId: string, input: PrefsInput): Promise<void> {
  const current = await getPrefs(userId);
  const now = new Date();
  await db
    .update(userPrefs)
    .set({
      stores: input.stores,
      types: input.types,
      emailEnabled: input.emailEnabled,
      // เพิ่งเปิดรับเมลกลับมา → ไม่ส่งของเก่าย้อนหลัง
      notifySince: input.emailEnabled && !current.emailEnabled ? now : current.notifySince,
      updatedAt: now,
    })
    .where(eq(userPrefs.userId, userId));
}

/** ยกเลิกรับเมลด้วย token จากลิงก์ในอีเมล (ไม่ต้อง login) — คืน true ถ้าเจอ token */
export async function unsubscribeByToken(token: string): Promise<boolean> {
  if (!token) return false;
  const rows = await db
    .update(userPrefs)
    .set({ emailEnabled: false, updatedAt: new Date() })
    .where(eq(userPrefs.unsubscribeToken, token))
    .returning({ userId: userPrefs.userId });
  return rows.length > 0;
}
