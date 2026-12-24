import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // หน้าส่วนตัว / ลิงก์จากอีเมล / API — ไม่มีอะไรให้ค้นเจอ
      disallow: ["/api/", "/settings", "/unsubscribe"],
    },
    sitemap: `${getSiteUrl()}/sitemap.xml`,
  };
}
