# THB Prices Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** แสดงราคาเดิมเป็นเงินบาทโดยประมาณทั้งหน้าเว็บและอีเมล

**Architecture:** `giveaways.worth` ใน DB ยังเป็นค่าดิบ ฟังก์ชันล้วน `formatWorth` แปลงตอนแสดงผลโดยรับเรตเข้ามา ส่วน `getUsdThbRate` ดึงเรตและไม่ throw เด็ดขาด

**Tech Stack:** Next.js 16 `fetch` data cache, Vitest

**Spec:** `docs/superpowers/specs/2026-12-20-thb-prices-design.md`

## Global Constraints

- แหล่งเรต: `https://api.frankfurter.dev/v1/latest?base=USD&symbols=THB` / เรตสำรอง `34`
- รูปแบบ: `≈฿1,368` ปัดเป็นบาทเต็ม
- ไม่แก้ schema ไม่เพิ่ม dependency และไม่ส่งข้อมูลผู้ใช้ไปแหล่งเรต
- cache ด้วย `next: { revalidate: 86400 }` ของ `fetch` ไม่ใช้ `'use cache'` (entry มักไม่อยู่ข้าม request บน serverless)
- ไม่ commit / push จนกว่าผู้ใช้สั่ง

## Review Focus

- แหล่งเรตล่มหรือค้าง → ใช้ 34 ภายใน 5 วินาที รอบเช็กและหน้าเว็บทำงานต่อ (Task 1)
- แหล่งเรตตอบ 200 แต่ค่าผิดปกติ (0, ข้อความ, ไม่มี THB) → ใช้ 34 (Task 1)
- ราคามี comma เช่น `$1,299.99` → แปลงถูก ไม่อ่านเป็น 1 (Task 1)
- ราคาเป็นบาทอยู่แล้วจาก Epic → ไม่ถูกคูณซ้ำ (Task 1)
- `$0.00` → ไม่แสดง `≈฿0` ให้เหลือแค่ "ฟรี" (Task 1)

---

### Task 1: เรตและการแปลงราคา

**Files:**
- Create: `lib/exchange-rate.ts`
- Modify: `lib/format.ts`
- Test: `tests/price.test.ts`

**Interfaces:**
- Produces: `getUsdThbRate(): Promise<number>`, `FALLBACK_USD_THB = 34` จาก `lib/exchange-rate.ts`; `formatWorth(worth: string | null, usdThb: number): string | null` จาก `lib/format.ts`

- [ ] **Step 1: เขียน test** (stub `fetch` ด้วย `vi.stubGlobal` และคืนค่าหลังแต่ละข้อ)

```ts
it.each([
  ["$39.99", "≈฿1,368"],
  ["$4.99", "≈฿171"],
  ["$1,299.99", "≈฿44,460"],
  ["฿1,299.00", "฿1,299.00"],
  ["$0.00", null],
  [null, null],
])("formatWorth(%s) → %s", (worth, expected) => {
  expect(formatWorth(worth, 34.2)).toBe(expected);
});

// getUsdThbRate
// ตอบ {"rates":{"THB":34.2}}                       → 34.2
// fetch reject / HTTP 503                          → 34
// {"rates":{}} / THB เป็น 0 / THB เป็น "34.2"        → 34
// fetch ถูกเรียกด้วย URL ตาม Global Constraints, next.revalidate = 86400 และมี signal
```

- [ ] **Step 2: รัน** `npx vitest run tests/price.test.ts` → FAIL เพราะยังไม่มีโมดูล
- [ ] **Step 3: เขียน `formatWorth` และ `getUsdThbRate`** — แปลงเฉพาะข้อความที่ตรง `$ตัวเลข` ทั้งก้อน; timeout 5 วินาที; รับเรตเฉพาะ number ในช่วง 20–60; ใช้เรตสำรองแล้ว `console.warn`
- [ ] **Step 4: รันซ้ำ** → PASS

### Task 2: ใช้กับหน้าเว็บและอีเมล

**Files:**
- Modify: `lib/giveaways.ts`, `lib/email-template.ts`, `lib/check.ts`, `app/api/cron/check/route.ts`, `app/settings/actions.ts`
- Modify: `lib/sources/types.ts` (comment ของ `worth`: ค่าดิบ แปลงตอนแสดงผล), `README.md`, `CLAUDE.md`
- Test: `tests/check.test.ts`

**Interfaces:**
- Consumes: `getUsdThbRate`, `formatWorth` จาก Task 1
- Produces: `usdThb: number` เป็น field บังคับใน `CheckDeps` และ `DigestInput`

- [ ] **Step 1: เขียน test** — ให้ helper `check()` ส่ง `usdThb: 34.2` แล้วเพิ่มข้อ "ราคาในเมลเป็นเงินบาท": ของใหม่ราคา `$9.99` ต้องได้

```ts
expect(sent[0].html).toContain("≈฿342");
expect(sent[0].text).toContain("ราคาเดิม ≈฿342");
expect(sent[0].html + sent[0].text).not.toContain("$9.99");
// แถวใน DB ยังเก็บ worth = "$9.99"
```

- [ ] **Step 2: รัน** `npx vitest run tests/check.test.ts` → FAIL เฉพาะข้อใหม่
- [ ] **Step 3: ต่อเข้ากับทุกจุดแสดงราคา** — `getGiveawayListing` แปลง `worth` ก่อนส่งให้การ์ด (การ์ดไม่ต้องแก้); `renderDigest` แปลงทั้ง HTML และ text; cron route และ `sendTestEmail` เรียก `getUsdThbRate()` แล้วส่งต่อ
- [ ] **Step 4: อัปเดตเอกสาร** — README (แหล่งเรต, เป็นราคาโดยประมาณ) และ CLAUDE.md (DB เก็บค่าดิบ, เรตล่มห้ามทำให้รอบเช็กพัง)
- [ ] **Step 5: ตรวจทั้งหมด** — `npm test`, `npm run typecheck`, `npm run lint` พร้อมกัน แล้ว `npm run build` → ผ่านทั้งหมด
- [ ] **Step 6: ดูของจริง** — `npm run dev`, เรียก `/api/cron/check` ในเครื่อง, เปิดหน้าแรก → การ์ดที่มีราคาแสดง `≈฿` และไม่มี `$`
