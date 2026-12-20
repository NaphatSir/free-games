// login จำลองต้องเปิดไม่ได้เลยบน production / Vercel
import { describe, expect, it } from "vitest";
import { isDevLoginEnabled } from "@/lib/dev-login";

describe("isDevLoginEnabled", () => {
  it("next dev + DEV_LOGIN=1 → เปิด", () => {
    expect(isDevLoginEnabled({ NODE_ENV: "development", DEV_LOGIN: "1" })).toBe(true);
  });

  it.each([
    ["ไม่ได้ตั้ง DEV_LOGIN", { NODE_ENV: "development" }],
    ["DEV_LOGIN ไม่ใช่ 1", { NODE_ENV: "development", DEV_LOGIN: "true" }],
    ["production build", { NODE_ENV: "production", DEV_LOGIN: "1" }],
    ["test", { NODE_ENV: "test", DEV_LOGIN: "1" }],
    ["บน Vercel (แม้ตั้งครบ)", { NODE_ENV: "development", DEV_LOGIN: "1", VERCEL: "1" }],
  ])("%s → ปิด", (_label, env) => {
    expect(isDevLoginEnabled(env)).toBe(false);
  });
});
