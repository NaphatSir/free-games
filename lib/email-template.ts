// หน้าตาอีเมลแจ้งเตือน (HTML + ข้อความล้วน)
import { convertWorth, DEFAULT_CURRENCY, type Rates } from "@/lib/currency";
import { formatDeadline } from "@/lib/format";
import { getStore, TYPE_LABELS, type GiveawayType } from "@/lib/stores";

export interface EmailItem {
  title: string;
  store: string;
  type: string;
  worth: string | null;
  image: string | null;
  url: string;
  endsAt: Date | null;
  sources: string[];
}

export interface DigestInput {
  items: EmailItem[];
  /** เรตสำหรับแปลงราคาเดิม (ในเมลเป็นเงินบาทเสมอ) */
  rates: Rates;
  siteUrl: string;
  /** token ยกเลิกรับเมลของผู้รับ (user_prefs.unsubscribeToken) */
  unsubscribeToken: string;
}

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
  /** ให้ปุ่ม "ยกเลิกการสมัคร" ของ Gmail ใช้ได้ (one-click, RFC 8058 → POST /api/unsubscribe) */
  headers: Record<string, string>;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function safeUrl(url: string): string {
  return /^https?:\/\//i.test(url) ? url : "#";
}

export function renderDigest({ items, rates, siteUrl, unsubscribeToken }: DigestInput): RenderedEmail {
  const first = items[0];
  const subject =
    items.length === 1
      ? `เกมฟรีใหม่: ${first.title}`
      : `เกมฟรีใหม่ ${items.length} รายการ: ${first.title} และอื่น ๆ`;

  const settingsUrl = `${siteUrl}/settings`;
  const tokenQuery = `token=${encodeURIComponent(unsubscribeToken)}`;
  // ลิงก์ในเนื้อเมลพาไปหน้ายืนยันก่อน (กันโปรแกรมสแกนลิงก์กดยกเลิกให้เอง)
  const unsubscribeUrl = `${siteUrl}/unsubscribe?${tokenQuery}`;

  // ข้อความที่ใช้ทั้งแบบข้อความล้วนและ HTML — คำนวณครั้งเดียวต่อชิ้น
  const rows = items.map((item) => ({
    item,
    store: getStore(item.store)?.name ?? item.store,
    typeLabel: TYPE_LABELS[item.type as GiveawayType] ?? item.type,
    price: convertWorth(item.worth, DEFAULT_CURRENCY, rates),
    deadline: formatDeadline(item.endsAt, item.sources),
    guideUrl: `${siteUrl}/guide#${item.store}`,
  }));

  const lines = rows.map(({ item, store, typeLabel, price, deadline, guideUrl }) =>
    [
      `• ${item.title} (${store} / ${typeLabel})`,
      price ? `  ราคาเดิม ${price.approx ? "≈" : ""}${price.text}` : null,
      deadline ? `  รับได้ถึง ${deadline}` : null,
      `  ไปรับเกม: ${item.url}`,
      `  วิธีรับ: ${guideUrl}`,
    ]
      .filter(Boolean)
      .join("\n"),
  );

  const text = [
    "มีของแจกฟรีใหม่ตามร้านที่คุณเลือกไว้",
    "",
    ...lines,
    "",
    `ดูทั้งหมด: ${siteUrl}`,
    `เปลี่ยนร้าน / ประเภทที่แจ้งเตือน: ${settingsUrl}`,
    `ยกเลิกรับอีเมล: ${unsubscribeUrl}`,
  ].join("\n");

  const cards = rows
    .map(({ item, store, typeLabel, price, deadline, guideUrl }) => {
      const image = item.image
        ? `<img src="${escapeHtml(safeUrl(item.image))}" alt="" width="560" style="display:block;width:100%;max-width:560px;border-radius:8px 8px 0 0" />`
        : "";
      return `
<tr><td style="padding:0 0 20px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#18181b;border-radius:8px">
    <tr><td>${image}</td></tr>
    <tr><td style="padding:16px">
      <div style="font-size:12px;color:#a1a1aa">${escapeHtml(store)} · ${escapeHtml(typeLabel)}</div>
      <div style="font-size:18px;font-weight:bold;color:#fafafa;margin:4px 0 8px">${escapeHtml(item.title)}</div>
      ${price ? `<div style="font-size:14px;color:#a1a1aa">ราคาเดิม ${price.approx ? "≈" : ""}<s>${escapeHtml(price.text)}</s> → <b style="color:#4ade80">ฟรี</b></div>` : ""}
      ${deadline ? `<div style="font-size:14px;color:#fbbf24;margin-top:4px">รับได้ถึง ${escapeHtml(deadline)}</div>` : ""}
      <div style="margin-top:14px">
        <a href="${escapeHtml(safeUrl(item.url))}" style="display:inline-block;background:#22c55e;color:#052e16;font-weight:bold;text-decoration:none;padding:10px 18px;border-radius:6px">ไปรับเกม</a>
        <a href="${escapeHtml(guideUrl)}" style="display:inline-block;color:#a1a1aa;text-decoration:underline;padding:10px 12px">วิธีรับ</a>
      </div>
    </td></tr>
  </table>
</td></tr>`;
    })
    .join("");

  const html = `<!DOCTYPE html>
<html lang="th"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escapeHtml(subject)}</title></head>
<body style="margin:0;background:#09090b;font-family:Tahoma,Arial,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#09090b"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
  <tr><td style="padding:0 0 16px;color:#fafafa;font-size:20px;font-weight:bold">มีของแจกฟรีใหม่ 🎮</td></tr>
  ${cards}
  <tr><td style="color:#71717a;font-size:12px;line-height:1.6">
    <a href="${escapeHtml(siteUrl)}" style="color:#a1a1aa">ดูของแจกทั้งหมด</a> ·
    <a href="${escapeHtml(settingsUrl)}" style="color:#a1a1aa">เปลี่ยนร้านที่แจ้งเตือน</a> ·
    <a href="${escapeHtml(unsubscribeUrl)}" style="color:#a1a1aa">ยกเลิกรับอีเมล</a>
  </td></tr>
</table>
</td></tr></table>
</body></html>`;

  return {
    subject,
    html,
    text,
    headers: {
      "List-Unsubscribe": `<${siteUrl}/api/unsubscribe?${tokenQuery}>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    },
  };
}
