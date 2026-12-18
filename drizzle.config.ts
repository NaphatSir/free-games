// ใช้สร้างไฟล์ migration จาก lib/db/schema.ts: npm run db:generate
// (การรัน migration ทำโดย scripts/migrate.mjs ตอน build และ PGlite รันเองตอน dev)
import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "postgresql",
  schema: "./lib/db/schema.ts",
  out: "./drizzle",
});
