import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/site";

// เฉพาะหน้าสาธารณะ — /settings และ /unsubscribe ถูกกันไว้ใน robots.ts
export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = getSiteUrl();
  return [
    { url: `${siteUrl}/`, changeFrequency: "hourly", priority: 1 },
    { url: `${siteUrl}/guide`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${siteUrl}/privacy`, changeFrequency: "yearly", priority: 0.2 },
  ];
}
