import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { cleanTitle, normalizeGamerPower } from "@/lib/sources/gamerpower";
import { normalizeEpic } from "@/lib/sources/epic";
import { mergeSourceResults } from "@/lib/sources/merge";
import { storeFromPlatforms, STORE_KEYS } from "@/lib/stores";

const gamerpowerFixture = JSON.parse(readFileSync("tests/fixtures/gamerpower.json", "utf-8"));
const epicFixture = JSON.parse(readFileSync("tests/fixtures/epic.json", "utf-8"));

describe("storeFromPlatforms", () => {
  it.each([
    ["PC, Steam", "steam"],
    ["PC, Epic Games Store", "epic"],
    ["PC, Itch.io, DRM-Free", "itch"],
    ["PC, Itch.io", "itch"],
    ["PC, GOG", "gog"],
    ["PC, Ubisoft", "ubisoft"],
    ["PC, EA Origin", "ea"],
    ["PC, Battle.net", "battlenet"],
    ["PC, Steam, Playstation 5", "steam"],
  ])("%s → %s", (platforms, store) => {
    expect(storeFromPlatforms(platforms)).toBe(store);
  });

  it.each([
    ["PC"], // โค้ดไอเทมที่ไม่บอกร้าน (Alienware Arena / SteelSeries)
    ["PC, DRM-Free"], // IndieGala
    ["PC, Playstation 4, Xbox One"],
    ["Android, iOS"], // ไม่มี PC
    ["Playstation 5, Steam"], // ไม่มี PC
  ])("%s → ตัดทิ้ง", (platforms) => {
    expect(storeFromPlatforms(platforms)).toBeNull();
  });
});

describe("cleanTitle", () => {
  it.each([
    ["Courier of the Dead (Epic Games) Giveaway", "Courier of the Dead"],
    ["Skull and Bones Deluxe Edition (Epic Games) Giveaway", "Skull and Bones Deluxe Edition"],
    ["Will Glow the Wisp (itchio) Giveaway", "Will Glow the Wisp"],
    ["Some Game (2025) Giveaway", "Some Game (2025)"],
    ["MOLOKAUST (itch.io) Giveaway", "MOLOKAUST"],
    ["3on3 FreeStyle: 10th Anniversary Memory Pack Steam Giveaway", "3on3 FreeStyle: 10th Anniversary Memory Pack"],
    ["Dominion Synergy Gift Pack Key Giveaway", "Dominion Synergy Gift Pack"],
  ])("%s → %s", (raw, clean) => {
    expect(cleanTitle(raw)).toBe(clean);
  });
});

describe("normalizeGamerPower (ข้อมูลจริง)", () => {
  const items = normalizeGamerPower(gamerpowerFixture);
  const rawPlatforms = (gamerpowerFixture as { platforms: string }[]).map((g) => g.platforms);

  it("ทุกรายการแปลงเป็น 1 ใน 7 ร้านได้", () => {
    expect(items.length).toBeGreaterThan(0);
    for (const item of items) expect(STORE_KEYS).toContain(item.store);
  });

  it("ตัดรายการที่ไม่มีร้าน และร้านนอกลิสต์ (IndieGala / Stove)", () => {
    const dropped = rawPlatforms.filter((p) => storeFromPlatforms(p) === null).length;
    expect(dropped).toBeGreaterThan(0);
    expect(items.length).toBe(rawPlatforms.length - dropped);
    expect(items.some((i) => /indiegala|stove/i.test(i.title))).toBe(false);
  });

  it("แปลงประเภท Game → game และ DLC → loot", () => {
    expect(new Set(items.map((i) => i.type))).toEqual(new Set(["game", "loot"]));
  });

  it("end_date = N/A → ไม่มีวันหมด", () => {
    const noEnd = (gamerpowerFixture as { id: number; end_date: string }[]).find((g) => g.end_date === "N/A");
    const item = items.find((i) => i.sourceId === String(noEnd?.id));
    if (item) expect(item.endsAt).toBeNull();
  });

  it('ตอบ {"status":0} (ไม่มีของเลย) → ได้ลิสต์ว่าง ไม่ใช่ error', () => {
    expect(
      normalizeGamerPower({ status: 0, status_message: "No active giveaways available at the moment" }),
    ).toEqual([]);
  });

  it("รูปแบบที่ไม่รู้จัก → error", () => {
    expect(() => normalizeGamerPower({ foo: 1 })).toThrow();
    expect(() => normalizeGamerPower("oops")).toThrow();
  });

  const good = {
    id: 1,
    title: "Good Game (Steam) Giveaway",
    platforms: "PC, Steam",
    type: "Game",
    status: "Active",
    open_giveaway_url: "https://www.gamerpower.com/open/good-game",
  };

  it("รายการที่ช่องหลักหาย / ลิงก์ไม่ใช่ http → ข้ามเฉพาะชิ้นนั้น รายการอื่นยังได้", () => {
    const items = normalizeGamerPower([
      good,
      null,
      { ...good, id: 2, title: undefined },
      { ...good, id: 3, open_giveaway_url: "javascript:alert(1)" },
      { ...good, id: 4, image: "data:text/html,x", thumbnail: "https://img.example/t.jpg" },
    ]);
    expect(items.map((i) => i.sourceId)).toEqual(["1", "4"]);
    expect(items[0].title).toBe("Good Game");
    expect(items[1].image).toBe("https://img.example/t.jpg");
  });

  it("อ่านไม่ได้เลยทั้งชุด (รูปแบบ API เปลี่ยน) → error ไม่ใช่ลิสต์ว่าง (กันของทั้งหมดถูกทำให้หมดอายุ)", () => {
    expect(() => normalizeGamerPower([{ ...good, title: undefined }, { foo: 1 }])).toThrow();
    // ทุกชิ้นอ่านได้แต่ไม่ใช่ร้านที่ติดตาม = ไม่มีของจริง ๆ
    expect(normalizeGamerPower([{ ...good, platforms: "Android" }])).toEqual([]);
  });
});

describe("normalizeEpic (ข้อมูลจริง)", () => {
  const items = normalizeEpic(epicFixture);

  it("เกมที่แจกอยู่ = active พร้อมเวลาหมดและลิงก์หน้าเกม", () => {
    const skull = items.find((i) => i.title === "Skull and Bones Deluxe Edition");
    expect(skull?.status).toBe("active");
    expect(skull?.endsAt?.toISOString()).toBe("2026-12-17T16:00:00.000Z");
    expect(skull?.url).toBe("https://store.epicgames.com/en-US/p/skull-and-bones--deluxe-edition");
  });

  it("Mystery Game ที่ยังไม่เปิด = upcoming ไม่ใช่ของแจกที่รับได้ / slug \"[]\" → ลิงก์หน้า free games", () => {
    const mystery = items.find((i) => i.title.startsWith("Mystery Game"));
    expect(mystery?.status).toBe("upcoming");
    expect(mystery?.url).toBe("https://store.epicgames.com/en-US/free-games");
  });

  it("ราคา 0 แต่ไม่มีโปรโมชันแจกฟรี → ไม่นับ", () => {
    const clone = structuredClone(epicFixture);
    for (const el of clone.data.Catalog.searchStore.elements) el.promotions = null;
    expect(normalizeEpic(clone)).toEqual([]);
  });

  it("อ่านไม่ได้เลยทั้งชุด (รูปแบบ API เปลี่ยน) → error ไม่ใช่ลิสต์ว่าง", () => {
    const wrap = (elements: unknown[]) => ({ data: { Catalog: { searchStore: { elements } } } });
    expect(() => normalizeEpic(wrap([{ name: "renamed field" }, null]))).toThrow();
    expect(normalizeEpic(wrap([]))).toEqual([]);
  });

  it("ส่วนลดไม่ใช่ 100% → ไม่นับ", () => {
    const clone = structuredClone(epicFixture);
    for (const el of clone.data.Catalog.searchStore.elements) {
      for (const g of el.promotions?.promotionalOffers ?? []) {
        for (const o of g.promotionalOffers) o.discountSetting.discountPercentage = 50;
      }
      if (el.promotions) el.promotions.upcomingPromotionalOffers = [];
    }
    expect(normalizeEpic(clone)).toEqual([]);
  });
});

describe("mergeSourceResults", () => {
  it("เกม Epic ชิ้นเดียวกันจาก 2 แหล่ง → เหลือ 1 รายการ ใช้เวลาจาก Epic + ราคา/ขั้นตอนจาก GamerPower", () => {
    const merged = mergeSourceResults([
      { source: "gamerpower", ok: true, items: normalizeGamerPower(gamerpowerFixture) },
      { source: "epic", ok: true, items: normalizeEpic(epicFixture) },
    ]);
    const skulls = merged.filter((m) => m.title.startsWith("Skull and Bones"));
    expect(skulls).toHaveLength(1);
    const [skull] = skulls;
    expect(skull.sources).toEqual(["epic", "gamerpower"]);
    expect(skull.endsAt?.toISOString()).toBe("2026-12-17T16:00:00.000Z");
    expect(skull.worth).toBe("$39.99");
    expect(skull.instructions).toMatch(/Epic/);
    // เกม Epic ที่ GamerPower มีแต่ endpoint ของ Epic ไม่มี ต้องยังอยู่
    expect(merged.some((m) => m.store === "epic" && m.title === "Courier of the Dead")).toBe(true);
  });

  it("แหล่งที่พังถูกข้าม", () => {
    const merged = mergeSourceResults([
      { source: "gamerpower", ok: false, error: "timeout" },
      { source: "epic", ok: true, items: normalizeEpic(epicFixture) },
    ]);
    expect(merged.every((m) => m.sources.includes("epic"))).toBe(true);
  });
});
