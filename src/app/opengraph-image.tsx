import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { APP } from "@/config/app";

export const alt = `${APP.name} – ${APP.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  const dir = join(process.cwd(), "src/lib/pdf/fonts");
  const [bold, regular] = await Promise.all([readFile(join(dir, "Inter_700Bold.ttf")), readFile(join(dir, "Inter_400Regular.ttf"))]);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#0b1f3a", color: "white", padding: 72, fontFamily: "Inter" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div style={{ width: 72, height: 72, borderRadius: 18, background: "#e0570b", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 44, fontWeight: 700 }}>✓</div>
          <div style={{ fontSize: 40, fontWeight: 700 }}>{APP.name}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ fontSize: 68, fontWeight: 700, lineHeight: 1.1 }}>{APP.tagline}</div>
          <div style={{ fontSize: 32, color: "#adc6e6" }}>Fotka → AI vyplní → podpis prstem → PDF zákazníkovi</div>
        </div>
        <div style={{ display: "flex", gap: 16, fontSize: 26, color: "#d6e3f3" }}>
          Hasicí přístroje · Kotle · Kominíci · Předávací protokoly · Přejímky
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Inter", data: bold, weight: 700, style: "normal" },
        { name: "Inter", data: regular, weight: 400, style: "normal" },
      ],
    },
  );
}
