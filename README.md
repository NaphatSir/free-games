# 🎮 เกมฟรี (free-games)

เว็บรวมเกม PC และ DLC ที่แจกให้เก็บถาวรจาก 7 ร้าน (Steam, Epic, GOG, itch.io, Ubisoft Connect, EA app, Battle.net) และส่งอีเมลบอกทันทีเมื่อมีของใหม่ ผู้ใช้ login ด้วยบัญชี Google (Gmail) แล้วเลือกเองได้ว่าจะรับแจ้งเตือนร้านไหนและประเภทไหน

- **แจ้งเตือนอย่างเดียว** เว็บไม่ขอและไม่เก็บ login ของ Steam / Epic / ร้านไหนเลย ผู้ใช้กด "ไปรับเกม" แล้วกดรับเองที่หน้าร้าน
- ข้อมูลมาจาก [GamerPower API](https://www.gamerpower.com/api-read) และ endpoint เกมฟรีของ Epic (เวลาแม่นยำ และรู้ล่วงหน้าว่าสัปดาห์หน้าแจกอะไร)
- ราคาเดิมแสดงเป็นเงินบาท เลือกเป็น USD / EUR / GBP / JPY / SGD ได้จากหน้าแรก (จำไว้ในเบราว์เซอร์) ส่วนในอีเมลเป็นเงินบาทเสมอ ราคาที่มี `≈` แปลงด้วยเรตรายวันของ [Frankfurter](https://frankfurter.dev) ไม่ใช่ราคาขายจริงในประเทศนั้น
- เช็กของใหม่ทุก 6 ชั่วโมง (Vercel schedule เวลาไทย 05:05, 11:05, 17:05, 23:05) ถ้าเจอหลายชิ้นในรอบเดียวกันจะรวมเป็นอีเมลเดียว และไม่ส่งชิ้นเดิมซ้ำ
- ไม่อยากใช้อีเมลก็ติดตามผ่าน RSS ได้ที่ `/feed.xml` (ไม่ต้อง login)
- หน้าแรก: ตัวกรอง (ประเภท / ร้าน / เรียงลำดับ / คำค้น) อยู่ใน URL จึงรีเฟรชหรือแชร์ลิงก์ได้ ติ๊ก "รับแล้ว" บนการ์ดเพื่อจำว่าเกมไหนเก็บไปแล้ว (จำไว้ในเบราว์เซอร์ ไม่ส่งขึ้น server) และมีแถบเตือนเมื่อแหล่งข้อมูลไหนดึงไม่สำเร็จติดกันเกิน 13 ชั่วโมง

## สแตก

Next.js 16 (App Router, Cache Components) · TypeScript · Tailwind 4 · Better Auth (Google) · Drizzle ORM + Postgres (Neon บน production / PGlite ตอน dev) · Nodemailer + Gmail SMTP · Vitest

## รันในเครื่อง

```bash
npm install
cp .env.example .env.local   # แล้วใส่ BETTER_AUTH_SECRET กับ CRON_SECRET (คำสั่งสุ่มอยู่ในไฟล์)
npm run dev                  # http://localhost:3000
```

- **ไม่ต้องลงฐานข้อมูล** ถ้า `DATABASE_URL` ว่าง จะใช้ PGlite (Postgres ในไฟล์) ที่ `.data/pglite/` และสร้างตารางให้เอง อยากล้างข้อมูลก็ปิด dev server แล้วลบโฟลเดอร์ `.data/`
  - โฟลเดอร์นี้ใช้ได้ทีละ dev server (`.data/pglite.lock`) เปิดตัวที่สองพร้อมกันจะได้ฐานข้อมูลชั่วคราวในหน่วยความจำแทน และมีคำเตือนใน console
- **login จำลอง (ไม่ต้องตั้ง Google OAuth)** ใส่ `DEV_LOGIN=1` ใน `.env.local` แล้วเปิด http://localhost:3000/api/dev/login จะ login เป็น `mock-user@example.com` แล้วพาไปหน้า `/settings` (ใช้ได้เฉพาะ `npm run dev`)
- หน้าแรกยังว่างจนกว่าจะรันรอบเช็กครั้งแรก เรียกเองได้ด้วย
  ```bash
  curl -H "Authorization: Bearer <CRON_SECRET>" http://localhost:3000/api/cron/check
  ```
  - รอบแรกของแต่ละแหล่งข้อมูลจะเก็บของที่มีอยู่แล้วไว้เฉย ๆ **ไม่ส่งเมล** เมลจะส่งเฉพาะของที่โผล่มาใหม่หลังจากนั้น
- **ยังไม่ได้ตั้ง Google OAuth** → หน้าเว็บเปิดได้ แต่ login ไม่ได้
- **ยังไม่ได้ตั้ง Gmail** → เมลไม่ได้ส่งจริง แต่พิมพ์หัวข้อและผู้รับออกที่ console ของ dev server แทน

## คำสั่ง

| คำสั่ง | ทำอะไร |
|---|---|
| `npm run dev` | dev server (พอร์ต 3000) |
| `npm test` | Vitest — ใช้ fixture JSON จริงและ PGlite ในหน่วยความจำ ไม่ต้องต่อเน็ต |
| `npm run typecheck` / `npm run lint` | เช็ก type / ESLint |
| `npm run build` | migrate ฐานข้อมูล (ถ้ามี `DATABASE_URL`) แล้ว build |
| `npm run db:generate` | แก้ `lib/db/schema.ts` แล้วรันเพื่อสร้างไฟล์ migration ใหม่ใน `drizzle/` |

GitHub Actions (`.github/workflows/ci.yml`) รัน test → typecheck → lint → build ชุดเดียวกันนี้ทุก push เข้า `main` และทุก pull request โดยไม่ต้องตั้ง secret

## ตั้งค่าบัญชีที่ต้องใช้ (ทำครั้งเดียว)

### 1. Google OAuth (สำหรับ login)
1. [Google Cloud Console](https://console.cloud.google.com/) → สร้างโปรเจกต์ → **APIs & Services → OAuth consent screen**
   - User type: **External**
   - ใส่ชื่อแอป อีเมลติดต่อ ลิงก์หน้าแรก และลิงก์หน้า privacy (`https://<โดเมน>/privacy`)
   - Scopes: ขอแค่ `openid`, `email`, `profile` จึงไม่ต้องให้ Google ตรวจแอป
   - กด **Publish app** ถ้ายังค้างอยู่ในโหมด Testing จะ login ได้เฉพาะ test user ที่ใส่ไว้
2. **Credentials → Create credentials → OAuth client ID** → แบบ **Web application**
   - Authorized JavaScript origins: `http://localhost:3000` และ `https://<โดเมน>`
   - Authorized redirect URIs: `http://localhost:3000/api/auth/callback/google` และ `https://<โดเมน>/api/auth/callback/google`
3. เอา Client ID / Client secret ใส่ `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`

### 2. Gmail สำหรับส่งเมล
- แนะนำให้ใช้บัญชี Gmail แยกไว้ส่งเมลโดยเฉพาะ
- เปิด **2-Step Verification** → สร้าง [App Password](https://myaccount.google.com/apppasswords) → ใส่ `GMAIL_USER` กับ `GMAIL_APP_PASSWORD`
- Gmail ส่งได้ประมาณ 500 ฉบับต่อวัน พอสำหรับกลุ่มเพื่อน ครั้งแรกบอกเพื่อนให้กด "ไม่ใช่สแปม" ไว้

### 3. Vercel + Neon
1. Import repo `free-games` บน Vercel (Root Directory ใช้ค่าเริ่มต้น ไม่ต้องตั้ง)
2. Storage / Marketplace → เพิ่ม **Neon** แล้วเชื่อมกับโปรเจกต์ (Vercel ใส่ `DATABASE_URL` ให้เอง)
   - Region เลือก **Singapore** ให้ตรงกับ `regions` (`sin1`) ใน `vercel.json` (Neon เปลี่ยน region ทีหลังไม่ได้) / ปิด Managed Better Auth กับ Realtime / Custom Prefix เว้นว่าง
3. ใส่ Environment Variables ที่เหลือตาม `.env.example`
   - `BETTER_AUTH_URL` ไม่ต้องใส่ก็ได้ (ใช้โดเมน production ของ Vercel ให้เอง) ใส่เฉพาะตอนมีโดเมนของตัวเอง
   - `CRON_SECRET` = สุ่มใหม่ Vercel จะส่งค่านี้มากับ schedule เอง
4. Deploy — ตอน build จะ migrate ตารางให้อัตโนมัติ
5. schedule `check-giveaways` ใน `vercel.json` เรียก `/api/cron/check` ทุก 6 ชั่วโมง (เวลาไทย 05:05, 11:05, 17:05, 23:05 — รอบ 23:05 ตั้งให้อยู่หลัง Epic เปลี่ยนเกม)
   - แพลน Hobby รันได้ถี่สุดทุก 15 นาที และรวมไม่เกิน 5,000 ครั้งต่อรอบบิล (ทุก 6 ชั่วโมง ≈ 124 ครั้ง) รอบจริงอาจช้ากว่านาทีที่ 5 ได้ถึง 15 นาที — [ลิมิตล่าสุด](https://vercel.com/docs/schedules/limits) (Schedules ยังเป็น beta ตัวเลขอาจเปลี่ยน)
   - ถ้า schedule ใช้ไม่ได้ ให้ใช้ GitHub Actions (`schedule`) เรียก endpoint เดียวกันพร้อม header `Authorization: Bearer <CRON_SECRET>` แทน
   - Vercel Hobby ใช้ได้เฉพาะงานที่ไม่ใช่เชิงพาณิชย์ เว็บนี้ห้ามติดโฆษณา

## โครงไฟล์

```text
free-games/
├── app/
│   ├── page.tsx                  # หน้าแรก: การ์ด + ตัวกรองร้าน/ประเภท + "Epic กำลังจะแจก" (อ่านจาก DB)
│   ├── error.tsx, global-error.tsx, not-found.tsx   # หน้าเมื่อโหลดไม่สำเร็จ / ไม่พบหน้า
│   ├── feed.xml/                 # RSS ของรายการที่กำลังแจก
│   ├── robots.ts, sitemap.ts     # สำหรับ search engine (กันหน้า /settings, /unsubscribe, /api)
│   ├── guide/                    # วิธีรับเกม/ลงเกมแต่ละร้าน
│   ├── settings/                 # ต้อง login: เลือกร้าน/ประเภท, เปิด-ปิดเมล, ส่งเมลทดสอบ, ลบบัญชี
│   ├── privacy/                  # เก็บข้อมูลอะไรบ้าง
│   ├── unsubscribe/              # ยกเลิกรับเมลจากลิงก์ในเมล (ไม่ต้อง login)
│   └── api/
│       ├── auth/[...all]/        # Better Auth
│       ├── cron/check/           # รอบเช็ก (Vercel schedule เรียกทุก 6 ชั่วโมง)
│       ├── dev/login/            # login จำลองตอน dev (DEV_LOGIN=1) — production ตอบ 404
│       └── unsubscribe/          # one-click unsubscribe (List-Unsubscribe-Post)
├── components/                   # การ์ดเกม, ตัวกรอง, ปุ่ม login, ไอคอน (icons.tsx)
├── lib/
│   ├── stores.ts                 # 7 ร้าน + กฎแปลง platform + คู่มือภาษาไทย (เพิ่ม/ตัดร้านแก้ที่นี่ที่เดียว)
│   ├── sources/                  # ดึงข้อมูล GamerPower / Epic → รูปแบบกลาง → รวมเกมซ้ำ
│   ├── check.ts                  # รอบเช็ก: บันทึก DB, หมดอายุ, ส่งเมล
│   ├── exchange-rate.ts          # ดึงเรตแลกเปลี่ยน (cache รายวัน, ดึงไม่ได้ใช้เรตสำรอง)
│   ├── currency.ts               # สกุลเงินที่เลือกได้ + แปลงราคา (เพิ่มสกุลแก้ที่นี่ที่เดียว)
│   ├── filters.ts                # ตัวกรองของหน้าแรก ↔ query string
│   ├── claimed.ts, use-claimed.ts, local-store.ts   # เครื่องหมาย "รับแล้ว" + ค่าที่จำในเบราว์เซอร์ (localStorage)
│   ├── source-health.ts          # แหล่งข้อมูลไหนดึงไม่สำเร็จนานเกินไป (แถบเตือนบนหน้าแรก)
│   ├── feed.ts                   # สร้าง RSS
│   ├── db/                       # schema (Drizzle) + การเชื่อมต่อ
│   ├── auth.ts, prefs.ts, mail.ts, email-template.ts
├── drizzle/                      # ไฟล์ migration (สร้างด้วย npm run db:generate)
├── scripts/migrate.mjs           # migrate ตอน build
├── tests/                        # Vitest + fixtures/ (ข้อมูลจริงจาก GamerPower/Epic)
├── .github/workflows/ci.yml      # CI: test, typecheck, lint, build
└── vercel.json                   # schedule ทุก 6 ชั่วโมง
```
