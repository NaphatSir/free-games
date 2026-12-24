import { connection } from "next/server";
import { renderFeed } from "@/lib/feed";
import { getFeedData } from "@/lib/giveaways";
import { getSiteUrl } from "@/lib/site";

// RSS ของรายการที่กำลังแจก — ข้อมูลชุดเดียวกับหน้าแรก (cache ด้วย GIVEAWAYS_TAG, cron ล้างหลังรอบเช็ก)
export async function GET(): Promise<Response> {
  await connection(); // อ่าน DB ตอนมีคนขอ (ไม่ต่อ DB ตอน build)
  const { items, rates } = await getFeedData();

  return new Response(renderFeed({ items, rates, siteUrl: getSiteUrl() }), {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      // โปรแกรมอ่าน feed ขอซ้ำเป็นรอบ ๆ — ให้ CDN ตอบแทน 15 นาที ไม่ต้องปลุกฟังก์ชันทุกครั้ง
      "Cache-Control": "public, max-age=0, s-maxage=900, stale-while-revalidate=3600",
    },
  });
}
