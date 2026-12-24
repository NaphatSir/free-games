// ตัวกรองของหน้าแรก ↔ query string — รีเฟรช / แชร์ลิงก์แล้วตัวกรองไม่หาย
import { STORES, type GiveawayType, type StoreKey } from "@/lib/stores";

export type TypeFilter = "all" | GiveawayType;
export type SortMode = "newest" | "ending-soon" | "price-desc";

export interface Filters {
  type: TypeFilter;
  /** ร้านที่เลือก (ว่าง = ทุกร้าน) เรียงตามลำดับใน STORES เสมอ */
  stores: readonly StoreKey[];
  sort: SortMode;
  /** คำค้นตามที่พิมพ์ (ยังไม่ตัดช่องว่าง) */
  query: string;
}

export const DEFAULT_FILTERS: Filters = { type: "game", stores: [], sort: "newest", query: "" };

export const TYPE_FILTERS: readonly TypeFilter[] = ["game", "loot", "all"];
export const SORT_MODES: readonly SortMode[] = ["newest", "ending-soon", "price-desc"];

const PARAM = { type: "type", store: "store", sort: "sort", query: "q" } as const;
const MAX_QUERY_LENGTH = 80;

interface ParamReader {
  get(name: string): string | null;
  getAll(name: string): string[];
}

function oneOf<T extends string>(allowed: readonly T[], value: string | null, fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback;
}

/** ค่าที่ไม่รู้จัก (พิมพ์ URL เอง / ลิงก์เก่า) ใช้ค่าเริ่มต้นแทน — ไม่ throw */
export function parseFilters(params: ParamReader): Filters {
  const wanted = new Set(params.getAll(PARAM.store).map((key) => key.toLowerCase()));
  return {
    type: oneOf(TYPE_FILTERS, params.get(PARAM.type), DEFAULT_FILTERS.type),
    stores: STORES.map((s) => s.key).filter((key) => wanted.has(key)),
    sort: oneOf(SORT_MODES, params.get(PARAM.sort), DEFAULT_FILTERS.sort),
    query: (params.get(PARAM.query) ?? "").slice(0, MAX_QUERY_LENGTH),
  };
}

/**
 * ใส่ตัวกรองลงใน query string เดิม (ไม่มี "?" นำหน้า) — ค่าที่ตรงกับค่าเริ่มต้นไม่ใส่ (หน้าแรกปกติได้ URL สะอาด)
 * พารามิเตอร์อื่นที่ไม่เกี่ยวกับตัวกรองคงไว้ตามเดิม
 */
export function withFilters(search: string, filters: Filters): string {
  const params = new URLSearchParams(search);
  for (const name of Object.values(PARAM)) params.delete(name);

  if (filters.type !== DEFAULT_FILTERS.type) params.set(PARAM.type, filters.type);
  for (const key of filters.stores) params.append(PARAM.store, key);
  if (filters.sort !== DEFAULT_FILTERS.sort) params.set(PARAM.sort, filters.sort);
  const query = filters.query.trim().slice(0, MAX_QUERY_LENGTH);
  if (query) params.set(PARAM.query, query);

  return params.toString();
}

/** สลับการเลือกร้าน 1 ร้าน — คืนลิสต์ใหม่ที่เรียงตาม STORES */
export function toggleStore(stores: readonly StoreKey[], key: StoreKey): StoreKey[] {
  return STORES.map((s) => s.key).filter((k) => (k === key ? !stores.includes(k) : stores.includes(k)));
}
