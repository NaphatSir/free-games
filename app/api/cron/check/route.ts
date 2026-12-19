// Vercel schedule เรียกทุก 6 ชั่วโมง (ดู vercel.json) — ส่ง Authorization: Bearer <CRON_SECRET> มาเอง
import { timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";
import { runCheck } from "@/lib/check";
import { db } from "@/lib/db";
import { getUsdRates } from "@/lib/exchange-rate";
import { GIVEAWAYS_TAG } from "@/lib/giveaways";
import { getMailer } from "@/lib/mail";
import { getSiteUrl } from "@/lib/site";
import { fetchAllSources } from "@/lib/sources";

export const maxDuration = 60;

function authorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export async function GET(request: Request) {
  if (!authorized(request)) return new Response("Unauthorized", { status: 401 });

  const report = await runCheck({
    db,
    fetchSources: fetchAllSources,
    mailer: getMailer(),
    siteUrl: getSiteUrl(),
    rates: await getUsdRates(),
  });
  revalidateTag(GIVEAWAYS_TAG, { expire: 0 }); // หน้าแรกแสดงข้อมูลใหม่ทันที
  console.log("[cron] รอบเช็กเสร็จ", JSON.stringify(report));
  return Response.json(report);
}
