// รายชื่อร้านที่ติดตาม + กฎแปลง platform string ของ GamerPower + คู่มือภาษาไทย
// จะเพิ่ม/ตัดร้าน แก้ที่ไฟล์นี้ที่เดียว (หน้าเว็บ, หน้าตั้งค่า, ตัวกรอง, อีเมล อ่านจากที่นี่ทั้งหมด)

export type StoreKey =
  | "steam"
  | "epic"
  | "gog"
  | "itch"
  | "ubisoft"
  | "ea"
  | "battlenet";

export type GiveawayType = "game" | "loot";

export interface Store {
  key: StoreKey;
  name: string;
  /** ชื่อสั้น — ใช้ในข้อความสรุปและรูป Open Graph */
  shortName: string;
  /** ตรงกับชื่อ platform ตัวหนึ่งใน platform string ของ GamerPower เช่น "Epic Games Store" */
  match: RegExp;
  /** สีป้ายร้าน (Tailwind class) */
  badge: string;
  /** จุดสีประจำร้าน (Tailwind class) */
  dot: string;
  /** สีเดียวกับ dot แบบ hex — สำหรับที่ที่ใช้ Tailwind class ไม่ได้ (รูป Open Graph) */
  color: string;
  /** โปรแกรมที่ใช้ลงเกม */
  client: string;
  signupUrl: string;
  /** ขั้นตอนรับเกม (ภาษาไทย) */
  claimSteps: string[];
  /** ลงเกม/เล่นยังไง (ภาษาไทย) */
  installNote: string;
}

export const STORES: readonly Store[] = [
  {
    key: "steam",
    name: "Steam",
    shortName: "Steam",
    match: /^steam$/i,
    badge: "bg-sky-950/85 text-sky-200 border border-sky-400/35",
    dot: "bg-sky-400",
    color: "#38bdf8",
    client: "Steam",
    signupUrl: "https://store.steampowered.com/join",
    claimSteps: [
      "กดปุ่ม \"ไปรับเกม\" แล้ว login Steam",
      "ถ้าเป็นหน้าเกมใน Steam: กด \"Add to Account\" (หรือ \"Download\" สำหรับ DLC ฟรี)",
      "ถ้าได้เป็นโค้ด (Steam key): เปิด Steam → เพิ่มเกม → เปิดใช้งานผลิตภัณฑ์บน Steam → ใส่โค้ด",
    ],
    installNote: "เกมจะอยู่ใน Library ของ Steam ลงและเล่นผ่าน Steam ตามปกติ / DLC ต้องมีเกมหลักก่อน",
  },
  {
    key: "epic",
    name: "Epic Games Store",
    shortName: "Epic",
    match: /^epic games( store)?$/i,
    badge: "bg-zinc-900/85 text-zinc-100 border border-white/25",
    dot: "bg-zinc-200",
    color: "#e4e4e7",
    client: "Epic Games Launcher",
    signupUrl: "https://store.epicgames.com/",
    claimSteps: [
      "กดปุ่ม \"ไปรับเกม\" แล้ว login บัญชี Epic",
      "กด \"Get\" แล้วกด \"Place Order\" (ราคา 0 บาท)",
    ],
    installNote: "เกมเข้า Library ทันที ลงและเล่นผ่าน Epic Games Launcher / Epic เปลี่ยนเกมฟรีทุกวันพฤหัส 23:00 น. เวลาไทย",
  },
  {
    key: "gog",
    name: "GOG",
    shortName: "GOG",
    match: /^gog(\.com)?$/i,
    badge: "bg-purple-950/85 text-purple-200 border border-purple-400/35",
    dot: "bg-purple-400",
    color: "#c084fc",
    client: "GOG Galaxy (หรือโหลดไฟล์ติดตั้งตรง)",
    signupUrl: "https://www.gog.com/",
    claimSteps: [
      "สมัคร/login บัญชี GOG (ฟรี)",
      "กดปุ่ม \"ไปรับเกม\" แล้วกดรับในหน้าแจก (มักเป็นแบนเนอร์บนหน้าแรกของ GOG)",
    ],
    installNote: "เกม GOG ไม่มี DRM: ลงผ่าน GOG Galaxy หรือโหลดตัวติดตั้งจากหน้า Library ไปเล่นได้เลยโดยไม่ต้องเปิดโปรแกรม",
  },
  {
    key: "itch",
    name: "itch.io",
    shortName: "itch.io",
    match: /^itch\.?io$/i,
    badge: "bg-rose-950/85 text-rose-200 border border-rose-400/35",
    dot: "bg-rose-400",
    color: "#fb7185",
    client: "itch app (หรือโหลดไฟล์ตรง)",
    signupUrl: "https://itch.io/register",
    claimSteps: [
      "สมัคร/login บัญชี itch.io (ฟรี)",
      "กดปุ่ม \"ไปรับเกม\" แล้วกด \"Download or claim\" → \"claim\" เพื่อเก็บเข้าบัญชี",
    ],
    installNote: "ส่วนใหญ่เป็นไฟล์ zip หรือตัวติดตั้ง โหลดไปเล่นได้เลย หรือใช้ itch app จัดการให้",
  },
  {
    key: "ubisoft",
    name: "Ubisoft Connect",
    shortName: "Ubisoft",
    match: /^ubisoft( connect)?$|^uplay$/i,
    badge: "bg-blue-950/85 text-blue-200 border border-blue-400/35",
    dot: "bg-blue-400",
    color: "#60a5fa",
    client: "Ubisoft Connect",
    signupUrl: "https://store.ubisoft.com/",
    claimSteps: [
      "สมัคร/login บัญชี Ubisoft (ฟรี)",
      "กดปุ่ม \"ไปรับเกม\" แล้วกดรับในหน้าเกม",
    ],
    installNote: "ต้องลงโปรแกรม Ubisoft Connect แล้วโหลดเกมจาก Library ในโปรแกรม",
  },
  {
    key: "ea",
    name: "EA app",
    shortName: "EA",
    match: /^(ea( app)?|ea origin|origin)$/i,
    badge: "bg-orange-950/85 text-orange-200 border border-orange-400/35",
    dot: "bg-orange-400",
    color: "#fb923c",
    client: "EA app",
    signupUrl: "https://www.ea.com/",
    claimSteps: [
      "สมัคร/login บัญชี EA (ฟรี)",
      "กดปุ่ม \"ไปรับเกม\" แล้วกดรับในหน้าเกม",
    ],
    installNote: "ต้องลงโปรแกรม EA app (เดิมชื่อ Origin) แล้วโหลดเกมจาก Library",
  },
  {
    key: "battlenet",
    name: "Battle.net",
    shortName: "Battle.net",
    match: /^battle\.?net$/i,
    badge: "bg-cyan-950/85 text-cyan-200 border border-cyan-400/35",
    dot: "bg-cyan-400",
    color: "#22d3ee",
    client: "Battle.net",
    signupUrl: "https://battle.net/",
    claimSteps: [
      "สมัคร/login บัญชี Battle.net (ฟรี)",
      "กดปุ่ม \"ไปรับเกม\" แล้วทำตามขั้นตอนในหน้าแจก (บางครั้งเป็นโค้ดให้ใส่ใน Battle.net)",
    ],
    installNote: "ต้องลงโปรแกรม Battle.net ของ Blizzard แล้วโหลดเกมจากในโปรแกรม",
  },
];

export const STORE_KEYS: readonly StoreKey[] = STORES.map((s) => s.key);

/** จำนวนร้าน และรายชื่อร้านแบบ "Steam, Epic, … และ Battle.net" สำหรับข้อความแนะนำเว็บ */
export const STORE_COUNT = STORES.length;
export const STORE_LIST_TEXT = `${STORES.slice(0, -1)
  .map((s) => s.shortName)
  .join(", ")} และ ${STORES[STORES.length - 1].shortName}`;

export const DEFAULT_STORES: StoreKey[] = ["steam", "epic"];
export const DEFAULT_TYPES: GiveawayType[] = ["game"];

export const TYPE_LABELS: Record<GiveawayType, string> = {
  game: "FULL GAME",
  loot: "DLC/ITEM",
};

export function getStore(key: string): Store | undefined {
  return STORES.find((s) => s.key === key);
}

export function isStoreKey(value: string): value is StoreKey {
  return (STORE_KEYS as readonly string[]).includes(value);
}

export function isGiveawayType(value: string): value is GiveawayType {
  return value === "game" || value === "loot";
}

/**
 * แปลง platform string ของ GamerPower เช่น "PC, Itch.io, DRM-Free" เป็นร้าน
 * - ต้องมี "PC" (ตัดของคอนโซล/มือถือล้วน)
 * - ต้องระบุร้านที่อยู่ใน STORES (ตัดรายการที่ระบุแค่ "PC" และร้านอื่นอย่าง IndieGala / Stove)
 */
export function storeFromPlatforms(platforms: string): StoreKey | null {
  const tokens = platforms
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
  if (!tokens.some((t) => t.toLowerCase() === "pc")) return null;
  for (const store of STORES) {
    if (tokens.some((t) => store.match.test(t))) return store.key;
  }
  return null;
}

/** คีย์สำหรับจับคู่เกมเดียวกันที่มาจากหลายแหล่ง เช่น "Skull and Bones Deluxe Edition" */
export function titleKey(title: string): string {
  return title
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9ก-๙]+/g, "");
}
