// รอบเช็กของแจก 1 รอบ (cron เรียกทุก 6 ชั่วโมง): ดึงข้อมูล → บันทึก → หาของใหม่ → ส่งเมล
// แยกจาก route handler และรับ db / mailer เข้ามา เพื่อให้ test ได้โดยไม่ต้องมี Neon หรือ Gmail จริง
import { and, eq, gt, inArray, lt, ne, sql } from "drizzle-orm";
import type { Rates } from "@/lib/currency";
import type { DB } from "@/lib/db";
import { giveaways, notifications, sourceStatus, user, userPrefs } from "@/lib/db/schema";
import type { GiveawayRow } from "@/lib/db/schema";
import { renderDigest } from "@/lib/email-template";
import { mergeSourceResults, type MergedItem } from "@/lib/sources/merge";
import type { SourceName, SourceResult } from "@/lib/sources/types";

export interface MailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
  headers?: Record<string, string>;
}

export interface Mailer {
  send(message: MailMessage): Promise<void>;
}

export interface CheckDeps {
  db: DB;
  fetchSources: () => Promise<SourceResult[]>;
  mailer: Mailer;
  siteUrl: string;
  /** เรตสำหรับราคาในเมล */
  rates: Rates;
  now?: () => Date;
  log?: (message: string) => void;
}

export interface CheckReport {
  sources: { source: SourceName; ok: boolean; items: number; seeded: boolean; error?: string }[];
  inserted: number;
  updated: number;
  expired: number;
  emailsSent: number;
  emailsFailed: number;
}

/** ของที่มีอยู่ก่อนแหล่งข้อมูลนั้นเริ่มถูกติดตาม — ไม่ส่งเมล */
export const EPOCH = new Date(0);
/**
 * วันหมดของ GamerPower ไม่บอก timezone และบางรายการค้างวันเก่า (เช่นปี 2020) ทั้งที่ยัง Active
 * → ของจาก GamerPower ดูจาก "ยังอยู่ใน feed ไหม" เป็นหลัก ใช้วันหมด (+1 วัน) เฉพาะตอน GamerPower ดึงไม่สำเร็จ
 */
const GAMERPOWER_END_GRACE_MS = 24 * 60 * 60 * 1000;
/** ของที่เพิ่งหมดไปไม่เกิน 7 วันแล้วกลับมาใน feed → ใช้แถวเดิม (ไม่นับเป็นของใหม่) */
const REACTIVATE_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;
/** การแจ้งเตือนที่จองไว้ (pending) แต่ส่งไม่สำเร็จ → รอบถัดไปที่ผ่านไปเกินเวลานี้ส่งใหม่ */
export const PENDING_RETRY_MS = 30 * 60 * 1000;
/** ลบของที่หมดไปนานแล้ว */
const DELETE_EXPIRED_AFTER_MS = 90 * 24 * 60 * 60 * 1000;

function isPastEnd(endsAt: Date | null, sources: readonly string[], now: Date): boolean {
  if (!endsAt) return false;
  const grace = sources.includes("epic") ? 0 : GAMERPOWER_END_GRACE_MS;
  return endsAt.getTime() + grace <= now.getTime();
}

function itemColumns(item: MergedItem, now: Date) {
  const fromEpic = item.sources.includes("epic");
  return {
    // วันหมดของ GamerPower ที่เลยไปแล้วแต่ยังอยู่ใน feed = ข้อมูลค้าง → ไม่แสดง
    endsAt: !fromEpic && item.endsAt && item.endsAt <= now ? null : item.endsAt,
    store: item.store,
    type: item.type,
    title: item.title,
    description: item.description,
    worth: item.worth,
    image: item.image,
    url: item.url,
    instructions: item.instructions,
    sources: item.sources,
    startsAt: item.startsAt,
  };
}

export async function runCheck(deps: CheckDeps): Promise<CheckReport> {
  const { db, mailer, siteUrl, rates } = deps;
  const log = deps.log ?? ((m: string) => console.log(`[check] ${m}`));
  const now = (deps.now ?? (() => new Date()))();

  // 1) ดึงข้อมูล — แหล่งไหนพังจะได้ ok:false แล้วถูกข้ามในรอบนี้
  const results = await deps.fetchSources();
  const okSources = new Set(results.filter((r) => r.ok).map((r) => r.source));
  for (const r of results) {
    if (!r.ok) log(`ดึง ${r.source} ไม่สำเร็จ ข้ามรอบนี้: ${r.error}`);
  }

  // แหล่งที่ยังไม่เคยดึงสำเร็จ → รอบนี้เก็บข้อมูลอย่างเดียว ไม่ส่งเมล (กันเมลรัวตอนเริ่มระบบ)
  const statusRows = await db.select().from(sourceStatus);
  const everSucceeded = new Set(
    statusRows.filter((s) => s.firstSuccessAt !== null).map((s) => s.source),
  );
  const seedingSources = new Set([...okSources].filter((s) => !everSucceeded.has(s)));

  // 2) รวมของจากทุกแหล่ง แล้วบันทึกลงตาราง giveaways
  const merged = mergeSourceResults(results);
  const live = await db.select().from(giveaways).where(ne(giveaways.status, "expired"));
  const recentlyExpired = await db
    .select()
    .from(giveaways)
    .where(
      and(
        eq(giveaways.status, "expired"),
        gt(giveaways.updatedAt, new Date(now.getTime() - REACTIVATE_WINDOW_MS)),
      ),
    );
  const liveByKey = new Map(live.map((row) => [row.key, row]));
  const expiredByKey = new Map<string, GiveawayRow>();
  for (const row of recentlyExpired) {
    const prev = expiredByKey.get(row.key);
    if (!prev || prev.updatedAt < row.updatedAt) expiredByKey.set(row.key, row);
  }

  let inserted = 0;
  let updated = 0;
  let expired = 0;
  const seenKeys = new Set<string>();

  for (const item of merged) {
    seenKeys.add(item.key);
    // อยู่ใน feed = ยังรับได้ ยกเว้น Epic ที่เวลาหมดแม่นยำ
    const status =
      item.sources.includes("epic") && isPastEnd(item.endsAt, item.sources, now) ? "expired" : item.status;
    const seeding = item.sources.every((s) => seedingSources.has(s));
    const becameActiveAt = seeding ? EPOCH : now;
    const existing = liveByKey.get(item.key) ?? expiredByKey.get(item.key);

    try {
      if (existing) {
        await db
          .update(giveaways)
          .set({
            ...itemColumns(item, now),
            status,
            activeSince: existing.activeSince ?? (status === "active" ? becameActiveAt : null),
            lastSeenAt: now,
            updatedAt: now,
          })
          .where(eq(giveaways.id, existing.id));
        updated++;
        if (status === "expired" && existing.status !== "expired") expired++;
      } else if (status !== "expired") {
        const rows = await db
          .insert(giveaways)
          .values({
            ...itemColumns(item, now),
            key: item.key,
            status,
            firstSeenAt: now,
            activeSince: status === "active" ? becameActiveAt : null,
            lastSeenAt: now,
            updatedAt: now,
          })
          .onConflictDoNothing() // อีกรอบที่รันพร้อมกัน insert ไปแล้ว
          .returning({ id: giveaways.id });
        inserted += rows.length;
      }
    } catch (err) {
      log(`บันทึก "${item.title}" ไม่สำเร็จ: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  // 3) ของที่หายไปจาก feed: หมดอายุเฉพาะเมื่อทุกแหล่งที่เคยรายงานมัน "ดึงสำเร็จ" ในรอบนี้
  //    (แหล่งพัง ≠ ของหมด) และของที่เลยวันหมดแล้ว
  for (const row of live) {
    if (seenKeys.has(row.key)) continue;
    const allSourcesOk = row.sources.every((s) => okSources.has(s as SourceName));
    if (allSourcesOk || isPastEnd(row.endsAt, row.sources, now)) {
      await db
        .update(giveaways)
        .set({ status: "expired", updatedAt: now })
        .where(eq(giveaways.id, row.id));
      expired++;
    }
  }

  await db
    .delete(giveaways)
    .where(
      and(
        eq(giveaways.status, "expired"),
        lt(giveaways.updatedAt, new Date(now.getTime() - DELETE_EXPIRED_AFTER_MS)),
      ),
    );

  // บันทึกสถานะแหล่งข้อมูล (ทำหลังบันทึกของแล้ว — ถ้าพังกลางทาง รอบหน้ายังนับเป็นรอบแรกอยู่)
  for (const r of results) {
    if (r.ok) {
      await db
        .insert(sourceStatus)
        .values({
          source: r.source,
          firstSuccessAt: now,
          lastSuccessAt: now,
          itemCount: r.items.length,
        })
        .onConflictDoUpdate({
          target: sourceStatus.source,
          set: {
            firstSuccessAt: sql`coalesce(${sourceStatus.firstSuccessAt}, excluded.first_success_at)`,
            lastSuccessAt: now,
            itemCount: r.items.length,
          },
        });
    } else {
      await db
        .insert(sourceStatus)
        .values({ source: r.source, lastErrorAt: now, lastError: r.error })
        .onConflictDoUpdate({
          target: sourceStatus.source,
          set: { lastErrorAt: now, lastError: r.error },
        });
    }
  }

  // 4) ส่งเมล
  const { sent, failed } = await notifyUsers({ db, mailer, siteUrl, rates, now, log });

  return {
    sources: results.map((r) => ({
      source: r.source,
      ok: r.ok,
      items: r.ok ? r.items.length : 0,
      seeded: seedingSources.has(r.source),
      ...(r.ok ? {} : { error: r.error }),
    })),
    inserted,
    updated,
    expired,
    emailsSent: sent,
    emailsFailed: failed,
  };
}

async function notifyUsers({
  db,
  mailer,
  siteUrl,
  rates,
  now,
  log,
}: {
  db: DB;
  mailer: Mailer;
  siteUrl: string;
  rates: Rates;
  now: Date;
  log: (message: string) => void;
}): Promise<{ sent: number; failed: number }> {
  const recipients = await db
    .select({
      userId: userPrefs.userId,
      email: user.email,
      stores: userPrefs.stores,
      types: userPrefs.types,
      notifySince: userPrefs.notifySince,
      unsubscribeToken: userPrefs.unsubscribeToken,
    })
    .from(userPrefs)
    .innerJoin(user, eq(user.id, userPrefs.userId))
    .where(eq(userPrefs.emailEnabled, true));

  let sent = 0;
  let failed = 0;

  for (const r of recipients) {
    if (r.stores.length === 0 || r.types.length === 0) continue;

    // ของที่เริ่มรับได้หลังผู้ใช้เปิดรับเมล + ตรงร้าน/ประเภทที่เลือก
    const candidates = await db
      .select({ id: giveaways.id })
      .from(giveaways)
      .where(
        and(
          eq(giveaways.status, "active"),
          inArray(giveaways.store, r.stores),
          inArray(giveaways.type, r.types),
          gt(giveaways.activeSince, r.notifySince),
        ),
      );

    // จองก่อนส่ง: ON CONFLICT DO NOTHING → ส่งเฉพาะแถวที่รอบนี้จองได้จริง (กัน 2 รอบส่งซ้ำ)
    const claimed =
      candidates.length === 0
        ? []
        : await db
            .insert(notifications)
            .values(
              candidates.map((c) => ({
                userId: r.userId,
                giveawayId: c.id,
                status: "pending",
                claimedAt: now,
              })),
            )
            .onConflictDoNothing()
            .returning({ giveawayId: notifications.giveawayId });

    // ที่เคยจองแต่ส่งไม่สำเร็จ และค้างนานพอแล้ว → จองใหม่แล้วส่งอีกครั้ง
    const retried = await db
      .update(notifications)
      .set({ claimedAt: now })
      .where(
        and(
          eq(notifications.userId, r.userId),
          eq(notifications.status, "pending"),
          lt(notifications.claimedAt, new Date(now.getTime() - PENDING_RETRY_MS)),
        ),
      )
      .returning({ giveawayId: notifications.giveawayId });

    const ids = [...new Set([...claimed, ...retried].map((c) => c.giveawayId))];
    if (ids.length === 0) continue;

    const rows = await db.select().from(giveaways).where(inArray(giveaways.id, ids));
    const toSend = rows.filter((g) => g.status === "active");
    const gone = rows.filter((g) => g.status !== "active").map((g) => g.id);
    if (gone.length > 0) {
      // หมดไปก่อนได้ส่ง → ไม่ต้องส่งแล้ว
      await db
        .update(notifications)
        .set({ status: "skipped" })
        .where(and(eq(notifications.userId, r.userId), inArray(notifications.giveawayId, gone)));
    }
    if (toSend.length === 0) continue;

    toSend.sort((a, b) => (a.type === b.type ? a.title.localeCompare(b.title) : a.type === "game" ? -1 : 1));
    const email = renderDigest({
      items: toSend,
      rates,
      siteUrl,
      unsubscribeUrl: `${siteUrl}/unsubscribe?token=${encodeURIComponent(r.unsubscribeToken)}`,
    });

    try {
      await mailer.send({
        to: r.email,
        ...email,
        headers: {
          "List-Unsubscribe": `<${siteUrl}/api/unsubscribe?token=${encodeURIComponent(r.unsubscribeToken)}>`,
          "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
        },
      });
      await db
        .update(notifications)
        .set({ status: "sent", sentAt: now })
        .where(
          and(
            eq(notifications.userId, r.userId),
            inArray(
              notifications.giveawayId,
              toSend.map((g) => g.id),
            ),
          ),
        );
      sent++;
    } catch (err) {
      // คงเป็น pending ไว้ → รอบถัดไป (หลัง PENDING_RETRY_MS) ส่งใหม่
      failed++;
      log(`ส่งเมลถึงผู้ใช้ ${r.userId} ไม่สำเร็จ: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  return { sent, failed };
}
