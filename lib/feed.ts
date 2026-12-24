// RSS 2.0 ของรายการที่กำลังแจก — สำหรับคนที่อยากติดตามผ่านโปรแกรมอ่าน feed แทนอีเมล (ไม่ต้อง login)
import { convertWorth, DEFAULT_CURRENCY, type Rates } from "@/lib/currency";
import { formatDeadline } from "@/lib/format";
import { DEFAULT_DESCRIPTION, SITE_NAME } from "@/lib/metadata";
import { getStore, TYPE_LABELS, type GiveawayType } from "@/lib/stores";

export const FEED_PATH = "/feed.xml";
export const FEED_TITLE = `${SITE_NAME} — เกม PC และ DLC แจกฟรี`;

export interface FeedItem {
  id: number;
  store: string;
  type: string;
  title: string;
  description: string | null;
  worth: string | null;
  url: string;
  endsAt: Date | null;
  sources: string[];
  /** เวลาที่ระบบเริ่มเห็นว่ารับได้ */
  publishedAt: Date;
}

interface FeedInput {
  items: readonly FeedItem[];
  rates: Rates;
  siteUrl: string;
}

// ตัวอักษรควบคุมที่ XML 1.0 ไม่รับ (ยกเว้น tab / ขึ้นบรรทัดใหม่) — มีตัวเดียวทั้งไฟล์ก็อ่านไม่ได้
const INVALID_XML_CHARS = /[^\x09\x0A\x0D\x20-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu;

export function escapeXml(value: string): string {
  return value
    .replace(INVALID_XML_CHARS, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function tag(name: string, value: string): string {
  return `<${name}>${escapeXml(value)}</${name}>`;
}

function renderItem(item: FeedItem, { rates, siteUrl }: FeedInput): string {
  const store = getStore(item.store)?.name ?? item.store;
  const typeLabel = TYPE_LABELS[item.type as GiveawayType] ?? item.type;
  const price = convertWorth(item.worth, DEFAULT_CURRENCY, rates);
  const deadline = formatDeadline(item.endsAt, item.sources);

  const summary = [
    `${typeLabel} แจกฟรีบน ${store}`,
    price ? `ราคาเดิม ${price.approx ? "≈" : ""}${price.text}` : null,
    deadline ? `รับได้ถึง ${deadline}` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return [
    "<item>",
    tag("title", `${item.title} (${store})`),
    tag("link", item.url),
    // id ของแถวไม่ถูกใช้ซ้ำ → ของที่กลับมาแจกรอบใหม่เป็นรายการใหม่ใน feed
    `<guid isPermaLink="false">${escapeXml(`${siteUrl}/#giveaway-${item.id}`)}</guid>`,
    tag("pubDate", item.publishedAt.toUTCString()),
    tag("category", store),
    tag("description", item.description ? `${summary}\n\n${item.description}` : summary),
    "</item>",
  ].join("\n");
}

export function renderFeed(input: FeedInput): string {
  const { items, siteUrl } = input;
  const newest = items.reduce((max, item) => Math.max(max, item.publishedAt.getTime()), 0);

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    "<channel>",
    tag("title", FEED_TITLE),
    tag("link", `${siteUrl}/`),
    tag("description", DEFAULT_DESCRIPTION),
    tag("language", "th"),
    newest > 0 ? tag("lastBuildDate", new Date(newest).toUTCString()) : null,
    `<atom:link href="${escapeXml(`${siteUrl}${FEED_PATH}`)}" rel="self" type="application/rss+xml"/>`,
    ...items.map((item) => renderItem(item, input)),
    "</channel>",
    "</rss>",
    "",
  ]
    .filter((line) => line !== null)
    .join("\n");
}
