/** URL หลักของเว็บ (ใช้ในลิงก์อีเมลและ login) */
export function getSiteUrl(): string {
  const explicit = process.env.SITE_URL ?? process.env.BETTER_AUTH_URL;
  if (explicit) return explicit.replace(/\/+$/, "");
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  return "http://localhost:3000";
}
