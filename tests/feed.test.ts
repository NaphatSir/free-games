import { describe, expect, it } from "vitest";
import { FALLBACK_RATES } from "@/lib/currency";
import { escapeXml, renderFeed, type FeedItem } from "@/lib/feed";

const siteUrl = "https://example.test";

function feedItem(overrides: Partial<FeedItem> = {}): FeedItem {
  return {
    id: 7,
    store: "steam",
    type: "game",
    title: "Portal",
    description: "A puzzle game.",
    worth: "$9.99",
    url: "https://store.steampowered.com/app/400/Portal/",
    endsAt: new Date("2026-12-31T00:00:00Z"),
    sources: ["gamerpower"],
    publishedAt: new Date("2026-12-24T05:05:00Z"),
    ...overrides,
  };
}

const render = (items: FeedItem[]) => renderFeed({ items, rates: FALLBACK_RATES, siteUrl });

describe("escapeXml", () => {
  it("แทนอักขระพิเศษของ XML และตัดตัวอักษรควบคุมที่ XML ไม่รับ", () => {
    expect(escapeXml(`<a href="x">Tom & 'Jerry'</a>`)).toBe(
      "&lt;a href=&quot;x&quot;&gt;Tom &amp; &apos;Jerry&apos;&lt;/a&gt;",
    );
    expect(escapeXml("a\u0000b\u0008c\u000Bd\ne\tf")).toBe("abcd\ne\tf");
    expect(escapeXml("เกมฟรี 🎮")).toBe("เกมฟรี 🎮");
  });
});

describe("renderFeed", () => {
  it("ไม่มีรายการ → ยังเป็น RSS ที่ถูกต้อง (มี channel ไม่มี item)", () => {
    const xml = render([]);
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"')).toBe(true);
    expect(xml).toContain("<link>https://example.test/</link>");
    expect(xml).toContain('<atom:link href="https://example.test/feed.xml" rel="self" type="application/rss+xml"/>');
    expect(xml).not.toContain("<item>");
    expect(xml).not.toContain("<lastBuildDate>");
    expect(xml.trimEnd().endsWith("</rss>")).toBe(true);
  });

  it("แต่ละรายการมีลิงก์ไปรับเกม ร้าน ราคาเดิม วันหมดเขต และเวลาเผยแพร่", () => {
    const xml = render([feedItem()]);
    expect(xml).toContain("<title>Portal (Steam)</title>");
    expect(xml).toContain("<link>https://store.steampowered.com/app/400/Portal/</link>");
    expect(xml).toContain('<guid isPermaLink="false">https://example.test/#giveaway-7</guid>');
    expect(xml).toContain("<pubDate>Thu, 24 Dec 2026 05:05:00 GMT</pubDate>");
    expect(xml).toContain("<category>Steam</category>");
    expect(xml).toMatch(
      /<description>FULL GAME แจกฟรีบน Steam · ราคาเดิม ≈?฿[\d,.]+ · รับได้ถึง 31 ธ\.ค\. 2569\n\nA puzzle game\.<\/description>/,
    );
  });

  it("ข้อมูลจากต้นทางถูก escape — ชื่อเกมแปลก ๆ ทำให้ XML พังไม่ได้", () => {
    const xml = render([
      feedItem({
        title: "Tom & Jerry <Deluxe> ]]>",
        description: "</description><script>alert(1)</script>",
        url: "https://example.com/?a=1&b=2",
      }),
    ]);
    expect(xml).toContain("<title>Tom &amp; Jerry &lt;Deluxe&gt; ]]&gt; (Steam)</title>");
    expect(xml).toContain("<link>https://example.com/?a=1&amp;b=2</link>");
    expect(xml).not.toContain("<script>");
    expect(xml.match(/<\/description>/g)).toHaveLength(2); // channel + item เท่านั้น
  });

  it("ไม่มีราคา / วันหมดเขต / คำอธิบาย → ไม่มีช่องว่างค้าง และ lastBuildDate = รายการใหม่สุด", () => {
    const xml = render([
      feedItem({ id: 1, worth: null, endsAt: null, description: null }),
      feedItem({ id: 2, store: "unknown-store", publishedAt: new Date("2026-12-25T00:00:00Z") }),
    ]);
    expect(xml).toContain("<description>FULL GAME แจกฟรีบน Steam</description>");
    expect(xml).toContain("<title>Portal (unknown-store)</title>");
    expect(xml).toContain("<lastBuildDate>Fri, 25 Dec 2026 00:00:00 GMT</lastBuildDate>");
    expect(xml.match(/<item>/g)).toHaveLength(2);
  });
});
