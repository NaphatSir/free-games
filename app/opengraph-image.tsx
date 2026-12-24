import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { connection } from "next/server";
import { OG_IMAGE_ALT } from "@/lib/metadata";
import { getOgSummary, type StoreCount } from "@/lib/og-summary";
import { STORE_COUNT } from "@/lib/stores";

export const alt = OG_IMAGE_ALT;

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/png";

interface FontEntry {
  name: string;
  data: Buffer;
  weight: 500 | 700 | 800;
  style: "normal";
}

interface Assets {
  logoSrc: string;
  fonts: FontEntry[];
}

const FONT_FILES = [
  ["Inter", 700, "Inter-Bold.ttf"],
  ["Inter", 800, "Inter-ExtraBold.ttf"],
  ["Noto Sans Thai", 500, "NotoSansThai-Medium.ttf"],
  ["Noto Sans Thai", 700, "NotoSansThai-Bold.ttf"],
  ["Noto Sans Thai", 800, "NotoSansThai-ExtraBold.ttf"],
] as const;

let assetsPromise: Promise<Assets> | null = null;

function loadAssets(): Promise<Assets> {
  if (!assetsPromise) {
    const root = process.cwd();
    assetsPromise = Promise.all([
      readFile(join(root, "public", "logo-120x120.png"), "base64"),
      ...FONT_FILES.map(([, , file]) => readFile(join(root, "assets", "fonts", file))),
    ])
      .then(([logoB64, ...fontBuffers]) => ({
        logoSrc: `data:image/png;base64,${logoB64}`,
        fonts: FONT_FILES.map(([name, weight], i) => ({
          name,
          weight,
          data: fontBuffers[i] as Buffer,
          style: "normal" as const,
        })),
      }))
      .catch((err) => {
        assetsPromise = null;
        throw err;
      });
  }
  return assetsPromise;
}

function FeatureChip({ label, highlight = false }: { label: string; highlight?: boolean }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        padding: "8px 18px",
        borderRadius: 12,
        backgroundColor: highlight ? "#0d1a14" : "#111518",
        border: highlight
          ? "1.5px solid rgba(52, 211, 153, 0.38)"
          : "1.5px solid rgba(255, 255, 255, 0.14)",
        color: highlight ? "#86efac" : "#d4d4d8",
        fontSize: 18,
        fontWeight: 700,
      }}
    >
      {label}
    </div>
  );
}

function LiveStatsPanel({ activeCount, worthText }: { activeCount: number; worthText: string | null }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20, width: 356 }}>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          height: 180,
          padding: "24px 32px",
          borderRadius: 28,
          backgroundColor: "#0a1912",
          border: "2px solid rgba(74, 222, 128, 0.5)",
        }}
      >
        <span style={{ fontSize: 22, fontWeight: 700, color: "#86efac" }}>กำลังแจกฟรีตอนนี้</span>
        <div style={{ display: "flex", alignItems: "baseline", gap: 12 }}>
          <span style={{ fontSize: 78, fontWeight: 800, color: "#ffffff", lineHeight: 1 }}>
            {activeCount}
          </span>
          <span style={{ fontSize: 32, fontWeight: 700, color: "#4ade80" }}>รายการ</span>
        </div>
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          height: 180,
          padding: "24px 32px",
          borderRadius: 28,
          backgroundColor: "#0d1316",
          border: "2px solid rgba(255, 255, 255, 0.16)",
        }}
      >
        <span style={{ fontSize: 22, fontWeight: 700, color: "#a1a1aa" }}>
          มูลค่ารวมที่ประหยัดได้
        </span>
        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            fontSize: worthText && worthText.length > 8 ? 54 : 64,
            fontWeight: 800,
            color: "#4ade80",
            lineHeight: 1,
          }}
        >
          {worthText ?? "ฟรี 100%"}
        </div>
      </div>
    </div>
  );
}

function FallbackPanel({ logoSrc }: { logoSrc: string }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        width: 332,
        height: 332,
        borderRadius: 44,
        backgroundColor: "#09130f",
        border: "2px solid rgba(74, 222, 128, 0.45)",
        gap: 20,
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={logoSrc} width={176} height={176} alt="" style={{ borderRadius: 32 }} />
      <span style={{ fontSize: 22, fontWeight: 700, color: "#a7f3d0" }}>{`${STORE_COUNT} ร้านเกม PC ชั้นนำ`}</span>
    </div>
  );
}

function StorePill({ store, hasActive }: { store: StoreCount; hasActive: boolean }) {
  const highlighted = hasActive && store.count > 0;
  const visible = !hasActive || store.count > 0;
  const label = highlighted ? `${store.shortName} · ${store.count}` : store.shortName;

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 9,
        padding: "8px 16px",
        borderRadius: 999,
        backgroundColor: highlighted ? "#0c1f16" : "#0b0f10",
        border: highlighted
          ? "1.5px solid rgba(52, 211, 153, 0.48)"
          : "1.5px solid rgba(255, 255, 255, 0.14)",
        opacity: visible ? 1 : 0.42,
      }}
    >
      <div style={{ width: 9, height: 9, borderRadius: "50%", backgroundColor: store.color }} />
      <span style={{ fontSize: 17, fontWeight: 700, color: visible ? "#f4f4f5" : "#a1a1aa" }}>
        {label}
      </span>
    </div>
  );
}

export default async function Image() {
  await connection();
  const [summary, assets] = await Promise.all([getOgSummary(), loadAssets()]);
  const hasActive = summary.activeCount > 0;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "linear-gradient(135deg, #070a09 0%, #0a140f 55%, #050708 100%)",
          color: "#fafafa",
          fontFamily: '"Inter", "Noto Sans Thai"',
          position: "relative",
          padding: "56px 76px 48px 76px",
        }}
      >
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: 8,
            background: "linear-gradient(90deg, #34d399 0%, #2dd4bf 100%)",
          }}
        />
        <div
          style={{
            position: "absolute",
            top: -120,
            right: -60,
            width: 560,
            height: 560,
            borderRadius: "50%",
            background: "radial-gradient(circle, rgba(34,197,94,0.22) 0%, rgba(34,197,94,0) 70%)",
          }}
        />

        <div
          style={{
            display: "flex",
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
            width: "100%",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", width: 650 }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                alignSelf: "flex-start",
                gap: 12,
                padding: "9px 22px",
                borderRadius: 999,
                backgroundColor: "#052e16",
                border: "1.5px solid rgba(74, 222, 128, 0.55)",
                marginBottom: 28,
              }}
            >
              <div style={{ width: 12, height: 12, borderRadius: "50%", backgroundColor: "#4ade80" }} />
              <span style={{ fontSize: 20, fontWeight: 700, color: "#bbf7d0" }}>
                {hasActive ? "กำลังแจกฟรีตอนนี้ · อัปเดตทุก 6 ชม." : "PC FREE GAMES · อัปเดตทุก 6 ชม."}
              </span>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 22, marginBottom: 24 }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: 78,
                  height: 78,
                  borderRadius: 20,
                  backgroundColor: "#070a09",
                  border: "2px solid rgba(74, 222, 128, 0.45)",
                  overflow: "hidden",
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={assets.logoSrc} width={78} height={78} alt="" />
              </div>

              <div
                style={{
                  display: "flex",
                  alignItems: "baseline",
                  fontSize: 78,
                  fontWeight: 800,
                  letterSpacing: "-2px",
                  lineHeight: 1,
                }}
              >
                <span style={{ color: "#ffffff" }}>Game</span>
                <span style={{ color: "#4ade80", marginLeft: 18 }}>Free</span>
              </div>
            </div>

            <div
              style={{
                display: "flex",
                fontSize: 38,
                fontWeight: 800,
                color: "#f4f4f5",
                marginBottom: 12,
                lineHeight: 1.25,
              }}
            >
              เกม PC &amp; DLC แจกฟรีเก็บถาวร
            </div>

            <div
              style={{
                display: "flex",
                fontSize: 24,
                fontWeight: 500,
                color: "#a1a1aa",
                marginBottom: 28,
                lineHeight: 1.4,
              }}
            >
              {`เช็กครบ ${STORE_COUNT} ร้านในที่เดียว · แจ้งเตือนทางอีเมลเมื่อมีของใหม่`}
            </div>

            <div style={{ display: "flex", gap: 12 }}>
              <FeatureChip label="ฟรี 100% เก็บถาวร" highlight />
              <FeatureChip label="แจ้งเตือนอีเมลอัตโนมัติ" />
            </div>
          </div>

          {hasActive ? (
            <LiveStatsPanel activeCount={summary.activeCount} worthText={summary.worthText} />
          ) : (
            <FallbackPanel logoSrc={assets.logoSrc} />
          )}
        </div>

        <div style={{ display: "flex", flexDirection: "row", alignItems: "center", gap: 10, width: "100%" }}>
          {summary.stores.map((store) => (
            <StorePill key={store.key} store={store} hasActive={hasActive} />
          ))}
        </div>
      </div>
    ),
    {
      ...size,
      fonts: assets.fonts,
      headers: {
        "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=3600",
      },
    },
  );
}
