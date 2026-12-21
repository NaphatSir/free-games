import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // ใส่ metadata (icon, apple-touch-icon, og:*) ใน <head> ตั้งต้นสำหรับทุก User-Agent
  // (กันแอป save link / มือถือ / bookmark ที่อ่านเฉพาะ <head> มองไม่เห็นโลโก้)
  htmlLimitedBots: /.*/,
  // PGlite (ฐานข้อมูลตอน dev) มีไฟล์ WASM — ให้ Node โหลดเองแทนการ bundle
  serverExternalPackages: ["@electric-sql/pglite"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
