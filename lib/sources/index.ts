import { fetchEpic } from "./epic";
import { fetchGamerPower } from "./gamerpower";
import type { SourceResult } from "./types";

/** ดึงทุกแหล่งพร้อมกัน — แต่ละแหล่งพังแยกกันได้ ไม่ทำให้แหล่งอื่นพังตาม */
export function fetchAllSources(): Promise<SourceResult[]> {
  return Promise.all([fetchEpic(), fetchGamerPower()]);
}
