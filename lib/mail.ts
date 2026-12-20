// ส่งอีเมลผ่าน Gmail SMTP (ใช้ App Password ของ Gmail บัญชีที่แยกไว้ส่งเมล)
// ไม่ได้ตั้ง GMAIL_USER / GMAIL_APP_PASSWORD ตอน dev → พิมพ์เมลออก console แทนการส่งจริง
import "server-only";
import nodemailer from "nodemailer";
import type { Mailer } from "@/lib/check";

let cached: Mailer | undefined;

/** อีเมลผู้ส่ง (แสดงในหน้าตั้งค่าให้ผู้ใช้เพิ่มเป็นรายชื่อติดต่อ / สร้างตัวกรองกันเข้าขยะ) — ยังไม่ได้ตั้ง = null */
export function getSenderAddress(): string | null {
  return process.env.GMAIL_USER?.trim() || null;
}

export function getMailer(): Mailer {
  if (cached) return cached;
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;

  if (!user || !pass) {
    if (process.env.VERCEL) {
      // ยังไม่ได้ตั้ง Gmail บน Vercel: รอบเช็กยังบันทึกข้อมูลได้ แต่เมลทุกฉบับถือว่าส่งไม่สำเร็จ
      // (ค้าง pending แล้วส่งใหม่เองเมื่อตั้งค่าเสร็จ) — ไม่ cache เพื่อให้รู้ทันทีเมื่อใส่ค่าแล้ว
      return {
        async send() {
          throw new Error("ยังไม่ได้ตั้งค่า GMAIL_USER / GMAIL_APP_PASSWORD");
        },
      };
    }
    cached = {
      async send(message) {
        console.log(
          `[mail:dev] (ไม่ได้ส่งจริง — ยังไม่ได้ตั้ง GMAIL_USER) ถึง ${message.to}\n` +
            `หัวเรื่อง: ${message.subject}\n${message.text}\n`,
        );
      },
    };
    return cached;
  }

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: { user, pass: pass.replace(/\s+/g, "") }, // App Password ที่ Google แสดงมีเว้นวรรค
  });
  cached = {
    async send(message) {
      await transporter.sendMail({
        from: { name: "แจ้งเตือนเกมฟรี", address: user },
        to: message.to,
        subject: message.subject,
        text: message.text,
        html: message.html,
        headers: message.headers,
      });
    },
  };
  return cached;
}
