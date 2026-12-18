// ปุ่ม "ยกเลิกการสมัคร" ของ Gmail (one-click, RFC 8058) ส่ง POST มาที่นี่ตาม header List-Unsubscribe
import { unsubscribeByToken } from "@/lib/prefs";

export async function POST(request: Request) {
  const token = new URL(request.url).searchParams.get("token") ?? "";
  const ok = await unsubscribeByToken(token);
  return new Response(ok ? "unsubscribed" : "invalid token", { status: ok ? 200 : 404 });
}

// เปิดลิงก์ด้วยเบราว์เซอร์ → ไปหน้ายืนยัน
export async function GET(request: Request) {
  const url = new URL(request.url);
  const token = url.searchParams.get("token") ?? "";
  return Response.redirect(new URL(`/unsubscribe?token=${encodeURIComponent(token)}`, url), 303);
}
