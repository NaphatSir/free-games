// Login ด้วย Google (Better Auth)
import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { headers } from "next/headers";
import { cache } from "react";
import { db } from "@/lib/db";
import { account, session, user, verification } from "@/lib/db/schema";
import { createPrefsIfMissing } from "@/lib/prefs";
import { getSiteUrl } from "@/lib/site";

export const auth = betterAuth({
  baseURL: getSiteUrl(),
  secret: process.env.BETTER_AUTH_SECRET,
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: { user, session, account, verification },
  }),
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID ?? "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
      prompt: "select_account",
    },
  },
  account: {
    // ใช้ Google แค่ยืนยันตัวตน ไม่ได้เรียก Google API → ไม่ต้องเก็บ token ของ Google
    updateAccountOnSignIn: false,
  },
  databaseHooks: {
    user: {
      create: {
        after: async (created) => {
          await createPrefsIfMissing(created.id);
        },
      },
    },
    account: {
      create: {
        before: async (data) => ({
          data: { ...data, accessToken: null, refreshToken: null, idToken: null },
        }),
      },
    },
  },
  plugins: [nextCookies()],
});

export interface CurrentUser {
  id: string;
  name: string;
  email: string;
  image: string | null;
}

/**
 * ผู้ใช้ที่ login อยู่ (อ่าน cookie → ต้องเรียกใน <Suspense> หรือ Server Action)
 * จำผลไว้ตลอด 1 request (React.cache) — layout กับหน้าเรียกซ้ำได้โดยไม่ query session ซ้ำ
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const result = await auth.api.getSession({ headers: await headers() });
  if (!result) return null;
  const { id, name, email, image } = result.user;
  return { id, name, email, image: image ?? null };
});
