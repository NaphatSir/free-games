// DEV เท่านั้น: login แบบจำลอง (ไม่ผ่าน Google) เพื่อดูหน้าที่ต้อง login ในเครื่อง เช่น /settings
// ใช้ได้เมื่อรัน `next dev` พร้อม DEV_LOGIN=1 เท่านั้น — production / Vercel ตอบ 404 เสมอ
// สร้าง session ด้วย plugin testUtils ของ Better Auth ใน auth instance แยก (secret / DB / baseURL เดียวกับ lib/auth.ts)
// ตามที่ Better Auth แนะนำ จึงไม่ต้องใส่ plugin นี้ใน auth ตัวจริง
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { testUtils } from "better-auth/plugins";
import { connection } from "next/server";
import { db } from "@/lib/db";
import { account, session, user, verification } from "@/lib/db/schema";
import { isDevLoginEnabled } from "@/lib/dev-login";
import { createPrefsIfMissing } from "@/lib/prefs";
import { getSiteUrl } from "@/lib/site";

const MOCK_USER = { email: "mock-user@example.com", name: "ผู้ทดสอบ (mock)" };

export async function GET(request: Request) {
  await connection(); // ห้าม prerender — ตัดสินตอนมีคนเรียกเท่านั้น
  if (!isDevLoginEnabled()) return new Response("Not Found", { status: 404 });

  const devAuth = betterAuth({
    baseURL: getSiteUrl(),
    secret: process.env.BETTER_AUTH_SECRET,
    database: drizzleAdapter(db, { provider: "pg", schema: { user, session, account, verification } }),
    plugins: [testUtils()],
  });
  const ctx = await devAuth.$context;

  const existing = await ctx.internalAdapter.findUserByEmail(MOCK_USER.email);
  const mockUser =
    existing?.user ?? (await ctx.test.saveUser(ctx.test.createUser({ ...MOCK_USER, emailVerified: true })));
  await createPrefsIfMissing(mockUser.id); // auth instance นี้ไม่มี databaseHooks ของตัวจริง

  const { cookies } = await ctx.test.login({ userId: mockUser.id });

  const headers = new Headers({ Location: new URL("/settings", request.url).toString() });
  for (const c of cookies) {
    const parts = [`${c.name}=${encodeURIComponent(c.value)}`, `Path=${c.path}`, `SameSite=${c.sameSite ?? "Lax"}`];
    if (c.httpOnly) parts.push("HttpOnly");
    if (c.secure) parts.push("Secure");
    if (c.expires) parts.push(`Expires=${new Date(c.expires * 1000).toUTCString()}`);
    headers.append("Set-Cookie", parts.join("; "));
  }
  console.log(`[dev-login] login จำลองเป็น ${mockUser.email}`);
  return new Response(null, { status: 303, headers });
}
