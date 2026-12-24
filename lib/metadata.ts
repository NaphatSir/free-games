import type { Metadata, ResolvingMetadata } from "next";
import { STORE_COUNT, STORE_LIST_TEXT } from "@/lib/stores";

export const SITE_NAME = "Game Free";

export const DEFAULT_TITLE = `${SITE_NAME} — รวมเกม PC และ DLC แจกฟรีเก็บถาวรจาก ${STORE_COUNT} ร้านหลัก`;

export const DEFAULT_DESCRIPTION = `อัปเดตอัตโนมัติทุก 6 ชั่วโมงจาก ${STORE_LIST_TEXT} พร้อมแจ้งเตือนทางอีเมลทันทีเมื่อมีของใหม่`;

export const OG_IMAGE_ALT = `${SITE_NAME} — รวมเกม PC และ DLC แจกฟรีเก็บถาวรจาก ${STORE_LIST_TEXT}`;

interface PageMetadataOptions {
  title: string;
  description: string;
  path: string;
  parent?: ResolvingMetadata;
}

/** สร้าง Metadata พร้อม Open Graph และ Twitter Card โดยสืบทอด OG image จาก parent segment */
export async function buildPageMetadata({
  title,
  description,
  path,
  parent,
}: PageMetadataOptions): Promise<Metadata> {
  const prev = parent ? await parent : undefined;

  return {
    title,
    description,
    openGraph: {
      type: "website",
      locale: "th_TH",
      url: path,
      siteName: SITE_NAME,
      title,
      description,
      ...(prev?.openGraph?.images ? { images: prev.openGraph.images } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      ...(prev?.twitter?.images ? { images: prev.twitter.images } : {}),
    },
  };
}
