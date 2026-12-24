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
- metadata ของทุกหน้าต้องเป็น static หรือมาจาก `'use cache'` (หน้าแรกใช้ `getOgSummary` ใน `lib/og-summary.ts`) — **ห้าม** `connection()` / อ่าน request ใน `generateMetadata` ไม่งั้น metadata ทั้งชุด (icon, apple-touch-icon, og:*) จะถูก stream ตามมาใน `<body>` และแอป save link / bookmark มองไม่เห็น; อย่าแก้ด้วย `htmlLimitedBots: /.*/` (เคยใช้แล้วเอาออก) เพราะมันบังคับ render สดทั้งหน้าทุกคำขอ ไม่ได้ใช้ static shell
- ไม่มี segment config `dynamic` / `revalidate` แล้ว; ก่อนเขียนโค้ด Next อ่าน `node_modules/next/dist/docs/` ตาม AGENTS.md
- `PageProps<"/route">` ต้องมี route types — ถ้า `tsc` ฟ้องให้รัน `npx next typegen`

## ฐานข้อมูล
- `lib/db/index.ts` export `db` ด้วย top-level await: มี `DATABASE_URL` → node-postgres (Neon) / ไม่มี → PGlite ที่ `.data/pglite` (migrate ให้เอง) / `next build` ในเครื่องที่ไม่มี `DATABASE_URL` → pool เปล่าที่ไม่เชื่อมต่อ (PGlite เปิดซ้อนจากหลาย worker ไม่ได้) — หน้าเว็บอ่าน DB หลัง `connection()` จึงไม่ query ตอน build; โค้ดที่ทำงานตอน build ได้ (metadata ของหน้าแรก) ต้องเช็ก `isBuildPlaceholderDb` ก่อนอ่าน ส่วน build บน Vercel มี `DATABASE_URL` จึงอ่านข้อมูลจริง
- pool ของ Neon สร้างที่ `createPgPool` (`lib/db/pg-pool.ts`, test ใน `tests/pg-pool.test.ts`) ที่เดียว — Vercel พัก instance แล้ว connection ที่ค้างใน pool ตาย จึงต้องมีครบ 3 อย่าง: ตัวรับ `pool.on("error")` (ไม่มี = process ล้ม), `attachDatabasePool` (ปิด connection ที่ว่างก่อนพัก), และลองใหม่ 1 ครั้งเฉพาะขั้นขอ connection (**ห้าม** ลองใหม่ทั้ง query เพราะ insert/update อาจซ้ำ); `sslmode=require` ของ Neon ถูกเปลี่ยนเป็น `verify-full` ด้วย `withExplicitSslMode` (`lib/db/connection-string.mjs` — ใช้ร่วมกับ `scripts/migrate.mjs`) พฤติกรรมเท่าเดิมแต่ pg ไม่เตือน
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
- ส่งเมลพร้อมกันไม่เกิน `MAIL_CONCURRENCY` คน (cron มีเวลา 60 วินาที; pool ของ DB มี 3 connection) — คนไหนส่งพลาดไม่กระทบคนอื่น
- `onSaved` (cron ใช้เรียก `revalidateTag`) ถูกเรียกหลังบันทึกข้อมูล **ก่อน** ส่งเมล → ส่งเมลช้าหรือหมดเวลา หน้าเว็บก็ยังอัปเดต; รอบเช็กลบ `session` / `verification` ที่หมดอายุด้วย

## ร้านและแหล่งข้อมูล
- ร้านทั้งหมดอยู่ที่ `lib/stores.ts` ที่เดียว (regex จับชื่อ platform แบบตรงตัว + คู่มือภาษาไทย + ชื่อสั้น/สี hex ของรูป OG) — รายการ GamerPower ต้องมี `PC` และร้านที่รู้จัก ไม่งั้นตัดทิ้ง; ข้อความ "7 ร้าน" / รายชื่อร้านบนหน้าเว็บใช้ `STORE_COUNT` / `STORE_LIST_TEXT` ห้ามพิมพ์ตรง ๆ
- ตัวแปลงข้อมูล (`normalizeGamerPower` / `normalizeEpic`): รายการที่ช่องหลักหายหรือลิงก์ไม่ใช่ http ข้ามเฉพาะชิ้นนั้น แต่ถ้าอ่านไม่ได้เลยทั้งชุด (รูปแบบ API เปลี่ยน) ต้อง throw = ดึงไม่สำเร็จ — ห้ามคืนลิสต์ว่าง เพราะรอบเช็กจะทำให้ของทุกชิ้น expired
- เกมเดียวกันจาก Epic + GamerPower รวมเป็นแถวเดียวด้วย key ร้าน+ชื่อ (`lib/sources/merge.ts`) — ข้อมูล Epic มาก่อน
- `giveaways.worth` เก็บราคาดิบจากต้นทาง (GamerPower = USD) แปลงตอนแสดงผลด้วย `convertWorth` (`lib/currency.ts`) + `getUsdRates()` (`lib/exchange-rate.ts`) — ดึงเรตไม่ได้ใช้ค่าสำรอง ห้าม throw
- การ์ดแสดงเวลาที่เหลือ (`formatRemaining`) และซ่อนเกม Epic ที่หมดเวลาระหว่างรอบเช็ก (`hasEnded`) โดยเริ่มจากเวลาของ server แล้วเดินต่อด้วย `useNow` — ห้ามเรียก `Date.now()` ตอน render ใน client component; อีเมลยังแสดงเป็นวันที่
- สกุลเงินที่เลือกบนหน้าแรกอยู่ใน localStorage เท่านั้น (`lib/use-currency.ts`) อีเมลใช้ `DEFAULT_CURRENCY` (บาท) เสมอ

## หน้าแรก
- ค่าที่จำในเบราว์เซอร์ (สกุลเงิน, เครื่องหมาย "รับแล้ว", ซ่อนของที่รับแล้ว) ใช้ `createLocalStore` (`lib/local-store.ts`) — ไม่ส่งขึ้น server; เพิ่มค่าใหม่ต้องแก้หัวข้อ "เก็บไว้ในเบราว์เซอร์" ในหน้า `/privacy` ด้วย
- ตัวกรองอยู่ใน state ของ `GiveawayBrowser` โดยเริ่มจาก query string แล้วเขียนกลับด้วย `history.replaceState` (`lib/filters.ts`) — state เป็นตัวจริง URL เป็นเงา ห้ามทำ sync สองทางจาก `useSearchParams` (ค่าตามหลังการพิมพ์ ทำให้ตัวอักษรหาย)
- แถบเตือนแหล่งข้อมูลค้าง: `staleSources` (`lib/source-health.ts`) เทียบ `lastSuccessAt` กับเวลาจาก `useNow` — เพิ่มแหล่งข้อมูลใหม่ต้องเพิ่มชื่อใน `SOURCE_LABELS`
- RSS (`/feed.xml`) สร้างด้วย `renderFeed` (`lib/feed.ts`) — ข้อความจากต้นทางทุกช่องต้องผ่าน `escapeXml`
- fixture ใน `tests/fixtures/` เป็นข้อมูลจริง (ธ.ค. 2026) ถ้ารูปแบบ API เปลี่ยนให้ดึงใหม่มาแทน

## ตรวจงาน
`npm test && npm run typecheck && npm run lint && npm run build` (CI ใน `.github/workflows/ci.yml` รันชุดเดียวกัน) — ลองหน้าจริงด้วย `npm run dev` แล้วเรียก `/api/cron/check` ด้วย `Authorization: Bearer <CRON_SECRET>`
