// Epic Games Store — endpoint ที่หน้า "Free Games" ของ Epic ใช้เอง
// ได้เวลาเริ่ม/หมดที่แม่นยำ และรู้เกมฟรีรอบหน้า (status "upcoming")
import { errorMessage, fetchJson, type SourceItem, type SourceResult } from "./types";

export const EPIC_URL =
  "https://store-site-backend-static.ak.epicgames.com/freeGamesPromotions?locale=en-US&country=TH&allowCountries=TH";

const FREE_GAMES_PAGE = "https://store.epicgames.com/en-US/free-games";

interface EpicOffer {
  startDate: string;
  endDate: string;
  discountSetting?: { discountType?: string; discountPercentage?: number };
}

interface EpicElement {
  id: string;
  title: string;
  description?: string;
  offerType?: string;
  productSlug?: string | null;
  urlSlug?: string;
  offerMappings?: { pageSlug?: string; pageType?: string }[] | null;
  catalogNs?: { mappings?: { pageSlug?: string; pageType?: string }[] | null } | null;
  keyImages?: { type: string; url: string }[];
  price?: {
    totalPrice?: {
      originalPrice?: number;
      fmtPrice?: { originalPrice?: string };
    };
  };
  promotions?: {
    promotionalOffers?: { promotionalOffers: EpicOffer[] }[];
    upcomingPromotionalOffers?: { promotionalOffers: EpicOffer[] }[];
  } | null;
}

/** discountPercentage 0 = ลด 100% (ฟรี) — ราคา 0 อย่างเดียวไม่พอ ต้องมีโปรโมชันจริง */
function freeOffer(groups: { promotionalOffers: EpicOffer[] }[] | undefined): EpicOffer | null {
  for (const group of groups ?? []) {
    for (const offer of group.promotionalOffers ?? []) {
      if (offer.discountSetting?.discountPercentage === 0) return offer;
    }
  }
  return null;
}

// Epic บางรายการส่ง slug มาเป็นข้อความ "[]" (เช่น Mystery Game) → รับเฉพาะ slug ที่หน้าตาถูกต้อง
const VALID_SLUG = /^[a-z0-9][a-z0-9-]*$/i;

function pageSlug(el: EpicElement): string | null {
  const candidates = [
    el.productSlug?.replace(/\/home$/, ""),
    ...(el.offerMappings ?? []).map((m) => m.pageSlug),
    ...(el.catalogNs?.mappings ?? []).map((m) => m.pageSlug),
  ];
  return candidates.find((s): s is string => !!s && VALID_SLUG.test(s)) ?? null;
}

function pickImage(el: EpicElement): string | null {
  const images = el.keyImages ?? [];
  for (const type of ["OfferImageWide", "DieselStoreFrontWide", "Thumbnail", "OfferImageTall"]) {
    const found = images.find((i) => i.type === type);
    if (found) return found.url;
  }
  return images[0]?.url ?? null;
}

function toDate(value: string | undefined): Date | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function normalizeEpic(data: unknown): SourceItem[] {
  const elements = (data as { data?: { Catalog?: { searchStore?: { elements?: unknown } } } })
    ?.data?.Catalog?.searchStore?.elements;
  if (!Array.isArray(elements)) throw new Error("Epic ตอบกลับในรูปแบบที่ไม่รู้จัก");

  const items: SourceItem[] = [];
  let malformed = 0;
  for (const el of elements as (EpicElement | null)[]) {
    if (!el?.id || typeof el.title !== "string" || !el.title) {
      malformed++;
      continue;
    }
    const current = freeOffer(el.promotions?.promotionalOffers);
    const upcoming = current ? null : freeOffer(el.promotions?.upcomingPromotionalOffers);
    const offer = current ?? upcoming;
    if (!offer) continue; // ราคา 0 แต่ไม่มีโปรโมชัน เช่น Mystery Game ที่ยังไม่เปิด / เกมฟรีถาวร

    const slug = pageSlug(el);
    const total = el.price?.totalPrice;
    const worth =
      total?.originalPrice && total.originalPrice > 0 ? (total.fmtPrice?.originalPrice ?? null) : null;
    const isAddOn = el.offerType === "DLC" || el.offerType === "ADD_ON";

    items.push({
      source: "epic",
      sourceId: el.id,
      store: "epic",
      type: isAddOn ? "loot" : "game",
      title: el.title.trim(),
      description: el.description?.trim() || null,
      worth,
      image: pickImage(el),
      url: slug ? `https://store.epicgames.com/en-US/p/${slug}` : FREE_GAMES_PAGE,
      instructions: null,
      startsAt: toDate(offer.startDate),
      endsAt: toDate(offer.endDate),
      status: current ? "active" : "upcoming",
    });
  }
  // อ่านไม่ได้เลยทั้งชุด = รูปแบบ API เปลี่ยน → ถือว่าดึงไม่สำเร็จ (ไม่ใช่ "ไม่มีของ")
  if (malformed > 0 && malformed === elements.length) throw new Error("Epic ตอบกลับในรูปแบบที่ไม่รู้จัก");
  return items;
}

export async function fetchEpic(): Promise<SourceResult> {
  try {
    const data = await fetchJson(EPIC_URL);
    return { source: "epic", ok: true, items: normalizeEpic(data) };
  } catch (err) {
    return { source: "epic", ok: false, error: errorMessage(err) };
  }
}
