@AGENTS.md

# free-games — คู่มือสำหรับ Claude Code

เว็บรวมเกม PC/DLC แจกฟรี 7 ร้าน + แจ้งเตือนทางอีเมล (รายละเอียดการใช้งานและการตั้งค่าบัญชีอยู่ใน README.md)

## กฎที่ห้ามละเมิด
- **ไม่ทำระบบกดรับอัตโนมัติ** ห้ามขอ ห้ามเก็บ login / cookie / token ของ Steam, Epic หรือร้านไหน ผู้ใช้กดรับเองจากปุ่ม "ไปรับเกม"
- ไม่เก็บ access/refresh token ของ Google (`databaseHooks.account.create.before` ใน `lib/auth.ts` ล้างทิ้ง) เก็บแค่อีเมล ชื่อ รูป และค่าที่ตั้ง — ถ้าเก็บอะไรเพิ่มต้องแก้หน้า `/privacy` ด้วย
- ค่าลับอยู่ใน `.env.local` / Vercel env เท่านั้น `.env.example` เข้า git ได้แต่ต้องเว้นค่าว่าง
- Vercel Hobby = ไม่ใช่เชิงพาณิชย์ ห้ามใส่โฆษณา

## Next.js 16 ในโปรเจกต์นี้
- เปิด `cacheComponents` → อะไรที่อ่าน cookies/headers/searchParams หรือ DB ตอนมีคนเปิด ต้องอยู่ใน `<Suspense>` (หน้าแรกเรียก `await connection()` ก่อนอ่าน DB)
- รายการเกมใช้ `'use cache'` + `cacheTag(GIVEAWAYS_TAG)` (`lib/giveaways.ts`) และ cron เรียก `revalidateTag(GIVEAWAYS_TAG, { expire: 0 })` หลังรอบเช็ก
- ไม่มี segment config `dynamic` / `revalidate` แล้ว; ก่อนเขียนโค้ด Next อ่าน `node_modules/next/dist/docs/` ตาม AGENTS.md
- `PageProps<"/route">` ต้องมี route types — ถ้า `tsc` ฟ้องให้รัน `npx next typegen`

## ฐานข้อมูล
- `lib/db/index.ts` export `db` ด้วย top-level await: มี `DATABASE_URL` → node-postgres (Neon) / ไม่มี → PGlite ที่ `.data/pglite` (migrate ให้เอง) / ตอน `next build` → pool เปล่าที่ไม่เชื่อมต่อ (หน้าไหนก็ไม่ query ตอน build และ PGlite เปิดซ้อนจากหลาย worker ไม่ได้)
- PGlite **ห้ามเปิดโฟลเดอร์เดียวกันซ้อน** (Postgres ใน WASM เช็ก lock เองไม่ได้ → ข้อมูลพังเงียบ ๆ / เปิดครั้งหน้าไม่ขึ้น) — ใช้โฟลเดอร์ได้เฉพาะ main thread ของ process ที่ถือ `.data/pglite.lock` (`lib/db/pglite-lock.ts`) ตัวอื่นได้ PGlite ในหน่วยความจำ เพราะ `next dev` import `lib/db` ซ้ำใน worker thread ของตัวเอง (dev validation worker) และ process ช่วย (`'use cache'` probe); การ kill dev server ไม่ทำให้ข้อมูลพัง
- `/api/dev/login` = login จำลองตอน dev (ต้อง `DEV_LOGIN=1`) — เงื่อนไขอยู่ที่ `isDevLoginEnabled` (`lib/dev-login.ts`) มี test ครอบ ห้ามผ่อนให้ใช้บน production
- แก้ `lib/db/schema.ts` แล้วต้อง `npm run db:generate` สร้าง migration ใหม่ใน `drizzle/` — production migrate ตอน build (`scripts/migrate.mjs`)
- `giveaways` กันซ้ำด้วย partial unique index บน `key` (`${store}:${titleKey}`) เฉพาะแถวที่ยังไม่ `expired` — insert ใช้ `onConflictDoNothing()`

## หลักของรอบเช็ก (`lib/check.ts`) — มี test ครอบทุกข้อใน `tests/check.test.ts`
- แหล่งไหนดึงไม่สำเร็จ = ข้ามรอบนั้น **ห้าม** ทำให้ของ expired
- แหล่งที่เพิ่งดึงสำเร็จครั้งแรก (`source_status.firstSuccessAt` ยังว่าง) = เก็บเงียบ ๆ ไม่ส่งเมล (`activeSince` = EPOCH)
- Epic หมดตาม `endsAt` จริง / GamerPower หมดเมื่อหายจาก feed (วันหมดของ GamerPower บางรายการค้างเป็นปีเก่า ใช้เฉพาะตอนดึงไม่สำเร็จ +1 วัน)
- ส่งเมล: claim แถว `notifications` แบบ `pending` ด้วย `ON CONFLICT DO NOTHING RETURNING` แล้วส่งเฉพาะที่ claim ได้ — กันเมลซ้ำเมื่อรันซ้อนกัน; ส่งพลาดค้าง `pending` และส่งใหม่เมื่อเกิน 30 นาที
- ผู้ใช้ได้เมลเฉพาะของที่ `activeSince > notifySince` (สมัครใหม่/เพิ่งเปิดเมลกลับมาไม่ได้ของเก่า)

## ร้านและแหล่งข้อมูล
- ร้านทั้งหมดอยู่ที่ `lib/stores.ts` ที่เดียว (regex จับชื่อ platform แบบตรงตัว + คู่มือภาษาไทย) — รายการ GamerPower ต้องมี `PC` และร้านที่รู้จัก ไม่งั้นตัดทิ้ง
- เกมเดียวกันจาก Epic + GamerPower รวมเป็นแถวเดียวด้วย key ร้าน+ชื่อ (`lib/sources/merge.ts`) — ข้อมูล Epic มาก่อน
- `giveaways.worth` เก็บราคาดิบจากต้นทาง (GamerPower = USD) แปลงตอนแสดงผลด้วย `convertWorth` (`lib/currency.ts`) + `getUsdRates()` (`lib/exchange-rate.ts`) — ดึงเรตไม่ได้ใช้ค่าสำรอง ห้าม throw
- การ์ดแสดงเวลาที่เหลือ (`formatRemaining`) และซ่อนเกม Epic ที่หมดเวลาระหว่างรอบเช็ก (`hasEnded`) โดยเริ่มจากเวลาของ server แล้วเดินต่อด้วย `useNow` — ห้ามเรียก `Date.now()` ตอน render ใน client component; อีเมลยังแสดงเป็นวันที่
- สกุลเงินที่เลือกบนหน้าแรกอยู่ใน localStorage เท่านั้น (`lib/use-currency.ts`) อีเมลใช้ `DEFAULT_CURRENCY` (บาท) เสมอ
- fixture ใน `tests/fixtures/` เป็นข้อมูลจริง (ธ.ค. 2026) ถ้ารูปแบบ API เปลี่ยนให้ดึงใหม่มาแทน

## ตรวจงาน
`npm test && npm run typecheck && npm run lint && npm run build` — ลองหน้าจริงด้วย `npm run dev` แล้วเรียก `/api/cron/check` ด้วย `Authorization: Bearer <CRON_SECRET>`
