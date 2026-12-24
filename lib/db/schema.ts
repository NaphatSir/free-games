import { sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

const tz = { withTimezone: true } as const;

// ---------- ตารางของ Better Auth (ชื่อ field ต้องตรงกับที่ Better Auth ใช้) ----------

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: timestamp("created_at", tz).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", tz).notNull().defaultNow(),
});

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at", tz).notNull(),
    token: text("token").notNull().unique(),
    createdAt: timestamp("created_at", tz).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", tz).notNull().defaultNow(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (t) => [index("session_user_id_idx").on(t.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", tz),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", tz),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at", tz).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", tz).notNull().defaultNow(),
  },
  (t) => [index("account_user_id_idx").on(t.userId)],
);

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at", tz).notNull(),
  createdAt: timestamp("created_at", tz).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", tz).notNull().defaultNow(),
});

// ---------- ของแจก ----------

export const giveaways = pgTable(
  "giveaways",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    /** `${store}:${titleKey}` — ชิ้นเดียวกันจากหลายแหล่งใช้ key เดียวกัน */
    key: text("key").notNull(),
    store: text("store").notNull(),
    type: text("type").notNull(),
    title: text("title").notNull(),
    description: text("description"),
    worth: text("worth"),
    image: text("image"),
    url: text("url").notNull(),
    instructions: text("instructions"),
    /** แหล่งที่รายงานของชิ้นนี้ล่าสุด เช่น {epic,gamerpower} */
    sources: text("sources").array().notNull(),
    startsAt: timestamp("starts_at", tz),
    endsAt: timestamp("ends_at", tz),
    /** active | upcoming | expired */
    status: text("status").notNull(),
    firstSeenAt: timestamp("first_seen_at", tz).notNull().defaultNow(),
    /** เวลาที่เริ่มรับได้ (ตามที่ระบบเห็น) — ใช้ตัดสินว่าจะส่งเมลให้ใคร / epoch = มีอยู่ก่อนเริ่มติดตาม */
    activeSince: timestamp("active_since", tz),
    lastSeenAt: timestamp("last_seen_at", tz).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", tz).notNull().defaultNow(),
  },
  (t) => [
    // ห้ามมีของ key เดียวกันที่ยังไม่หมดอายุซ้ำกัน (กัน 2 รอบเช็กที่รันพร้อมกัน insert ซ้ำ)
    uniqueIndex("giveaways_live_key_idx").on(t.key).where(sql`${t.status} <> 'expired'`),
    index("giveaways_status_idx").on(t.status),
  ],
);

/** สถานะของแต่ละแหล่งข้อมูล — แหล่งที่ยังไม่เคยดึงสำเร็จ รอบแรกจะเก็บข้อมูลเฉย ๆ ไม่ส่งเมล */
export const sourceStatus = pgTable("source_status", {
  source: text("source").primaryKey(),
  firstSuccessAt: timestamp("first_success_at", tz),
  lastSuccessAt: timestamp("last_success_at", tz),
  lastErrorAt: timestamp("last_error_at", tz),
  lastError: text("last_error"),
  itemCount: integer("item_count").notNull().default(0),
});

// ---------- ค่าตั้งของผู้ใช้ + การแจ้งเตือน ----------

export const userPrefs = pgTable("user_prefs", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  stores: text("stores").array().notNull(),
  types: text("types").array().notNull(),
  emailEnabled: boolean("email_enabled").notNull().default(true),
  /** เวลาที่เปิดรับเมลครั้งล่าสุด — ส่งเฉพาะของที่เริ่มรับได้หลังเวลานี้ (ไม่ส่งของเก่าย้อนหลัง) */
  notifySince: timestamp("notify_since", tz).notNull().defaultNow(),
  unsubscribeToken: text("unsubscribe_token").notNull().unique(),
  updatedAt: timestamp("updated_at", tz).notNull().defaultNow(),
});

export const notifications = pgTable(
  "notifications",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    giveawayId: integer("giveaway_id")
      .notNull()
      .references(() => giveaways.id, { onDelete: "cascade" }),
    /** pending = จองไว้กำลังส่ง / sent = ส่งแล้ว / skipped = ของหมดไปก่อนได้ส่ง */
    status: text("status").notNull(),
    claimedAt: timestamp("claimed_at", tz).notNull().defaultNow(),
    sentAt: timestamp("sent_at", tz),
  },
  (t) => [primaryKey({ columns: [t.userId, t.giveawayId] })],
);

export type GiveawayRow = typeof giveaways.$inferSelect;
export type UserPrefsRow = typeof userPrefs.$inferSelect;
