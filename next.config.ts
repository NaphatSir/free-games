import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // metadata (icon, apple-touch-icon, og:*) ต้องอยู่ใน <head> ของ HTML ชุดแรกสำหรับทุก User-Agent
  // (แอป save link / มือถือ / bookmark อ่านเฉพาะ <head>) — ได้มาจากการที่ metadata ของทุกหน้าเป็น static
  // หรือ 'use cache' จึงอยู่ใน static shell เลย ไม่ใช้ htmlLimitedBots: /.*/ เพราะมันบังคับ render สดทั้งหน้า
  // ทุกคำขอ (ไม่ได้ใช้ static shell / CDN) — ห้ามอ่าน request หรือ connection() ใน generateMetadata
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
