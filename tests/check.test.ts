// ทดสอบรอบเช็กกับ Postgres จริง (PGlite ในหน่วยความจำ) + mailer ปลอม
import { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeEach, describe, expect, it } from "vitest";
import { MAIL_CONCURRENCY, runCheck, PENDING_RETRY_MS, type MailMessage } from "@/lib/check";
import { FALLBACK_RATES } from "@/lib/currency";
import type { DB } from "@/lib/db";
import * as schema from "@/lib/db/schema";
import type { SourceItem, SourceName, SourceResult } from "@/lib/sources/types";
import type { GiveawayType, StoreKey } from "@/lib/stores";

const HOUR = 60 * 60 * 1000;
const T0 = new Date("2026-12-20T00:00:00Z");
const at = (hours: number) => new Date(T0.getTime() + hours * HOUR);

let db: DB;
let sent: MailMessage[];
let mailFails: boolean;
/** หน่วงการส่งแต่ละฉบับ (ms) — ใช้ดูว่าส่งพร้อมกันกี่ฉบับ */
let mailDelayMs: number;
let sending: number;
let peakSending: number;
let onSaved: (() => void | Promise<void>) | undefined;

const mailer = {
  async send(message: MailMessage) {
    if (mailFails) throw new Error("SMTP ล่ม");
    peakSending = Math.max(peakSending, ++sending);
    try {
      if (mailDelayMs > 0) await new Promise((resolve) => setTimeout(resolve, mailDelayMs));
      sent.push(message);
    } finally {
      sending--;
    }
  },
};

beforeEach(async () => {
  const client = new PGlite();
  const pg = drizzle({ client, schema });
  await migrate(pg, { migrationsFolder: "./drizzle" });
  db = pg as unknown as DB;
  sent = [];
  mailFails = false;
  mailDelayMs = 0;
  sending = 0;
  peakSending = 0;
  onSaved = undefined;
});

function item(
  title: string,
  opts: Partial<SourceItem> & { store?: StoreKey; type?: GiveawayType } = {},
): SourceItem {
  return {
    source: "gamerpower",
    sourceId: title,
    store: "steam",
    type: "game",
    title,
    description: null,
    worth: "$9.99",
    image: null,
    url: `https://example.com/${encodeURIComponent(title)}`,
    instructions: null,
    startsAt: null,
    endsAt: new Date("2027-06-01T00:00:00Z"),
    status: "active",
    ...opts,
  };
}

const ok = (source: SourceName, items: SourceItem[]): SourceResult => ({
  source,
  ok: true,
  items: items.map((i) => ({ ...i, source })),
});
const failed = (source: SourceName): SourceResult => ({ source, ok: false, error: "HTTP 503" });

function check(now: Date, results: SourceResult[]) {
  return runCheck({
    db,
    fetchSources: async () => results,
    mailer,
    siteUrl: "https://free.example",
    rates: { ...FALLBACK_RATES, THB: 34.2 },
    now: () => now,
    log: () => {},
    onSaved: () => onSaved?.(),
  });
}

async function addUser(
  id: string,
  opts: { stores?: StoreKey[]; types?: GiveawayType[]; notifySince?: Date; emailEnabled?: boolean } = {},
) {
  await db.insert(schema.user).values({ id, name: id, email: `${id}@gmail.com` });
  await db.insert(schema.userPrefs).values({
    userId: id,
    stores: opts.stores ?? ["steam", "epic"],
    types: opts.types ?? ["game"],
    emailEnabled: opts.emailEnabled ?? true,
    notifySince: opts.notifySince ?? at(-24),
    unsubscribeToken: `token-${id}`,
  });
}

const mailsTo = (id: string) => sent.filter((m) => m.to === `${id}@gmail.com`);

describe("runCheck", () => {
  it("แหล่งที่ดึงสำเร็จครั้งแรก → เก็บข้อมูลอย่างเดียว ไม่ส่งเมล", async () => {
    await addUser("a");
    const report = await check(at(0), [ok("gamerpower", [item("Old 1"), item("Old 2")]), ok("epic", [])]);
    expect(report.inserted).toBe(2);
    expect(report.sources.every((s) => s.seeded)).toBe(true);
    expect(sent).toHaveLength(0);

    await check(at(1), [ok("gamerpower", [item("Old 1"), item("Old 2")]), ok("epic", [])]);
    expect(sent).toHaveLength(0);
  });

  it("ราคาในเมลเป็นเงินบาท แต่ DB เก็บราคาดิบจากต้นทาง", async () => {
    await addUser("a");
    await check(at(0), [ok("gamerpower", []), ok("epic", [])]);
    await check(at(1), [ok("gamerpower", [item("New")]), ok("epic", [])]);

    expect(sent).toHaveLength(1);
    expect(sent[0].html).toContain("≈<s>฿342</s>");
    expect(sent[0].text).toContain("ราคาเดิม ≈฿342");
    expect(sent[0].html + sent[0].text).not.toContain("$9.99");
    const [row] = await db.select().from(schema.giveaways);
    expect(row.worth).toBe("$9.99");
  });

  it("เจอของใหม่ → ส่ง 1 ฉบับ / รันซ้ำ → ไม่ส่งอีก", async () => {
    await addUser("a");
    await check(at(0), [ok("gamerpower", [item("Old")]), ok("epic", [])]);

    await check(at(1), [ok("gamerpower", [item("Old"), item("New A"), item("New B")]), ok("epic", [])]);
    expect(mailsTo("a")).toHaveLength(1);
    expect(mailsTo("a")[0].subject).toContain("2 รายการ");
    expect(mailsTo("a")[0].text).toContain("New A");
    expect(mailsTo("a")[0].text).not.toContain("Old");
    expect(mailsTo("a")[0].headers?.["List-Unsubscribe"]).toContain("token-a");

    await check(at(2), [ok("gamerpower", [item("Old"), item("New A"), item("New B")]), ok("epic", [])]);
    expect(mailsTo("a")).toHaveLength(1);
  });

  it("ส่งเฉพาะร้านและประเภทที่ผู้ใช้เลือก", async () => {
    await addUser("steamGames", { stores: ["steam"], types: ["game"] });
    await addUser("everything", { stores: ["steam", "gog"], types: ["game", "loot"] });
    await check(at(0), [ok("gamerpower", []), ok("epic", [])]);

    await check(at(1), [
      ok("gamerpower", [
        item("Steam Game"),
        item("Steam DLC", { type: "loot" }),
        item("GOG Game", { store: "gog" }),
      ]),
      ok("epic", []),
    ]);
    expect(mailsTo("steamGames")).toHaveLength(1);
    expect(mailsTo("steamGames")[0].text).toContain("Steam Game");
    expect(mailsTo("steamGames")[0].text).not.toContain("Steam DLC");
    expect(mailsTo("steamGames")[0].text).not.toContain("GOG Game");
    expect(mailsTo("everything")[0].text).toContain("Steam DLC");
    expect(mailsTo("everything")[0].text).toContain("GOG Game");
  });

  it("ผู้ใช้ที่ปิดรับเมล → ไม่ได้เมล", async () => {
    await addUser("off", { emailEnabled: false });
    await check(at(0), [ok("gamerpower", []), ok("epic", [])]);
    await check(at(1), [ok("gamerpower", [item("New")]), ok("epic", [])]);
    expect(sent).toHaveLength(0);
  });

  it("ผู้ใช้ที่สมัครทีหลัง ไม่ได้เมลของที่มีอยู่ก่อนแล้ว", async () => {
    await check(at(0), [ok("gamerpower", []), ok("epic", [])]);
    await check(at(1), [ok("gamerpower", [item("Before signup")]), ok("epic", [])]);
    await addUser("late", { notifySince: at(2) });

    await check(at(3), [ok("gamerpower", [item("Before signup"), item("After signup")]), ok("epic", [])]);
    expect(mailsTo("late")).toHaveLength(1);
    expect(mailsTo("late")[0].text).toContain("After signup");
    expect(mailsTo("late")[0].text).not.toContain("Before signup");
  });

  it("Epic ที่ยังไม่เปิด (upcoming / Mystery Game) ไม่ส่งเมล — ส่งตอนเริ่มแจกจริง", async () => {
    await addUser("a");
    await check(at(0), [ok("gamerpower", []), ok("epic", [])]);

    const mystery = item("Mystery Game 2", { store: "epic", status: "upcoming" });
    await check(at(1), [ok("gamerpower", []), ok("epic", [mystery])]);
    expect(sent).toHaveLength(0);

    await check(at(2), [ok("gamerpower", []), ok("epic", [{ ...mystery, status: "active" }])]);
    expect(mailsTo("a")).toHaveLength(1);
  });

  it("GamerPower พัง → ไม่มีรายการไหนถูกเปลี่ยนเป็น expired / พอกลับมาไม่ส่งเมลซ้ำ", async () => {
    await addUser("a");
    await check(at(0), [ok("gamerpower", [item("Kept")]), ok("epic", [])]);

    const report = await check(at(1), [failed("gamerpower"), ok("epic", [])]);
    expect(report.expired).toBe(0);
    const [row] = await db.select().from(schema.giveaways).where(eq(schema.giveaways.title, "Kept"));
    expect(row.status).toBe("active");

    await check(at(2), [ok("gamerpower", [item("Kept")]), ok("epic", [])]);
    expect(sent).toHaveLength(0);
    const statusRows = await db.select().from(schema.sourceStatus);
    expect(statusRows.find((s) => s.source === "gamerpower")?.lastError).toBe("HTTP 503");
  });

  it('GamerPower ตอบว่าไม่มีของ ({"status":0} → ลิสต์ว่าง) → ของที่หายไปจาก feed หมดอายุ', async () => {
    await check(at(0), [ok("gamerpower", [item("Gone")]), ok("epic", [])]);
    const report = await check(at(1), [ok("gamerpower", []), ok("epic", [])]);
    expect(report.expired).toBe(1);
  });

  it("Epic เลยเวลาหมด → expired ทันที", async () => {
    const epicItem = item("Epic Weekly", { store: "epic", endsAt: at(5) });
    await check(at(0), [ok("gamerpower", []), ok("epic", [epicItem])]);
    await check(at(6), [ok("gamerpower", []), ok("epic", [epicItem])]);
    const [row] = await db.select().from(schema.giveaways);
    expect(row.status).toBe("expired");
  });

  it("GamerPower: วันหมดค้าง (เลยไปแล้วแต่ยังอยู่ใน feed) → ยังรับได้ ไม่แสดงวันหมด", async () => {
    await addUser("a");
    await check(at(0), [ok("gamerpower", []), ok("epic", [])]);
    const stale = item("Stale End Date", { endsAt: new Date("2020-12-30T00:00:00Z") });
    await check(at(1), [ok("gamerpower", [stale]), ok("epic", [])]);
    const [row] = await db.select().from(schema.giveaways);
    expect(row.status).toBe("active");
    expect(row.endsAt).toBeNull();
    expect(mailsTo("a")).toHaveLength(1);
  });

  it("GamerPower ดึงไม่สำเร็จนานจนเลยวันหมด (+1 วัน) → expired", async () => {
    const gpItem = item("GP Item", { endsAt: at(5) });
    await check(at(0), [ok("gamerpower", [gpItem]), ok("epic", [])]);
    await check(at(10), [failed("gamerpower"), ok("epic", [])]);
    expect((await db.select().from(schema.giveaways))[0].status).toBe("active");
    await check(at(30), [failed("gamerpower"), ok("epic", [])]);
    expect((await db.select().from(schema.giveaways))[0].status).toBe("expired");
  });

  it("เกมเดียวกันจาก Epic และ GamerPower → เก็บแถวเดียว ส่งเมลฉบับเดียว", async () => {
    await addUser("a");
    await check(at(0), [ok("gamerpower", []), ok("epic", [])]);
    const same = item("Skull and Bones", { store: "epic" });
    await check(at(1), [ok("gamerpower", [same]), ok("epic", [same])]);

    const rows = await db.select().from(schema.giveaways);
    expect(rows).toHaveLength(1);
    expect(rows[0].sources.sort()).toEqual(["epic", "gamerpower"]);
    expect(mailsTo("a")).toHaveLength(1);
  });

  it("2 รอบรันพร้อมกัน → ส่งเมลฉบับเดียว และไม่มีแถวซ้ำ", async () => {
    await addUser("a");
    await check(at(0), [ok("gamerpower", []), ok("epic", [])]);

    const results = [ok("gamerpower", [item("Race")]), ok("epic", [])];
    await Promise.all([check(at(1), results), check(at(1), results)]);
    expect(mailsTo("a")).toHaveLength(1);
    const rows = await db.select().from(schema.giveaways);
    expect(rows.filter((r) => r.title === "Race")).toHaveLength(1);
  });

  it("ส่งเมลไม่สำเร็จ → รอบถัดไปที่เกิน 30 นาทีส่งใหม่", async () => {
    await addUser("a");
    await check(at(0), [ok("gamerpower", []), ok("epic", [])]);
    const results = [ok("gamerpower", [item("Retry me")]), ok("epic", [])];

    mailFails = true;
    const first = await check(at(1), results);
    expect(first.emailsFailed).toBe(1);

    mailFails = false;
    await check(new Date(at(1).getTime() + PENDING_RETRY_MS / 2), results);
    expect(sent).toHaveLength(0); // ยังไม่ครบเวลา (กันซ้อนกับรอบที่อาจกำลังส่งอยู่)

    const retry = await check(new Date(at(1).getTime() + PENDING_RETRY_MS + 1000), results);
    expect(retry.emailsSent).toBe(1);
    expect(mailsTo("a")[0].text).toContain("Retry me");

    await check(at(3), results);
    expect(mailsTo("a")).toHaveLength(1);
  });

  it("ผู้รับหลายคน → ส่งพร้อมกันไม่เกิน MAIL_CONCURRENCY และทุกคนได้ 1 ฉบับ", async () => {
    const ids = ["u1", "u2", "u3", "u4", "u5", "u6", "u7"];
    for (const id of ids) await addUser(id);
    await check(at(0), [ok("gamerpower", []), ok("epic", [])]);

    mailDelayMs = 25;
    const report = await check(at(1), [ok("gamerpower", [item("For everyone")]), ok("epic", [])]);
    expect(report.emailsSent).toBe(ids.length);
    for (const id of ids) expect(mailsTo(id)).toHaveLength(1);
    expect(peakSending).toBeGreaterThan(1);
    expect(peakSending).toBeLessThanOrEqual(MAIL_CONCURRENCY);
  });

  it("ส่งถึงคนหนึ่งไม่สำเร็จ → คนอื่นยังได้เมล", async () => {
    await addUser("bad");
    await addUser("good");
    await check(at(0), [ok("gamerpower", []), ok("epic", [])]);

    const original = mailer.send;
    mailer.send = async (message) => {
      if (message.to.startsWith("bad@")) throw new Error("mailbox เต็ม");
      return original(message);
    };
    try {
      const report = await check(at(1), [ok("gamerpower", [item("New")]), ok("epic", [])]);
      expect(report.emailsSent).toBe(1);
      expect(report.emailsFailed).toBe(1);
      expect(mailsTo("good")).toHaveLength(1);
    } finally {
      mailer.send = original;
    }
  });

  it("onSaved ถูกเรียกหลังบันทึกข้อมูล ก่อนส่งเมล — และถ้ามัน throw ก็ยังส่งเมลต่อ", async () => {
    await addUser("a");
    await check(at(0), [ok("gamerpower", []), ok("epic", [])]);

    let seen: { rows: number; mails: number } | undefined;
    onSaved = async () => {
      seen = { rows: (await db.select().from(schema.giveaways)).length, mails: sent.length };
      throw new Error("revalidate ล่ม");
    };
    await check(at(1), [ok("gamerpower", [item("New")]), ok("epic", [])]);
    expect(seen).toEqual({ rows: 1, mails: 0 });
    expect(mailsTo("a")).toHaveLength(1);
  });

  it("ลบ session / verification ที่หมดอายุ — ที่ยังไม่หมดอายุอยู่ครบ", async () => {
    await addUser("a");
    const base = { userId: "a", createdAt: at(-48), updatedAt: at(-48) };
    await db.insert(schema.session).values([
      { ...base, id: "old", token: "t-old", expiresAt: at(-1) },
      { ...base, id: "live", token: "t-live", expiresAt: at(24) },
    ]);
    await db.insert(schema.verification).values([
      { id: "v-old", identifier: "x", value: "1", expiresAt: at(-1) },
      { id: "v-live", identifier: "y", value: "2", expiresAt: at(24) },
    ]);

    await check(at(0), [ok("gamerpower", []), ok("epic", [])]);
    expect((await db.select().from(schema.session)).map((s) => s.id)).toEqual(["live"]);
    expect((await db.select().from(schema.verification)).map((v) => v.id)).toEqual(["v-live"]);
  });

  it("ของที่หมดไปก่อนส่งสำเร็จ → ไม่ส่งตอน retry", async () => {
    await addUser("a");
    await check(at(0), [ok("gamerpower", []), ok("epic", [])]);
    mailFails = true;
    await check(at(1), [ok("gamerpower", [item("Short lived")]), ok("epic", [])]);
    mailFails = false;
    await check(at(2), [ok("gamerpower", []), ok("epic", [])]);
    expect(sent).toHaveLength(0);
  });
});
