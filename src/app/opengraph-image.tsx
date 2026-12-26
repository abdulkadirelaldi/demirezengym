import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";

export const alt = "Demirezen Gym — Atakum / Samsun spor salonu";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Atletik paylaşım görseli: siyah zemin, dev beyaz DEMİREZEN + kırmızı GYM, altta fırça kenarlı kırık beyaz şerit.
// Arka plan: siyah-beyaz kettlebell (public/brand/og-fon.jpg, design-assets/hizmetler/01-fitness.webp'ten üretildi).
// Varsayılan font Türkçe karakterleri (İ) destekler; tek ağırlık olduğu için kalınlık kontur ile verilir.
const BRUSH =
  "M0 90V52l38-9 31 12 44-21 29 14 52-26 41 19 33-8 47 17 36-22 58 15 27-11 49 21 39-27 45 18 31-9 57 20 34-24 52 16 30-12 46 19 41-25 37 13 55-18 33 15 48-21 29 11 51-19 39 22 44-14 36 17 50-23 27 10 49-16 41 21 38-12V90z";

export default async function OpengraphImage() {
  const photo = `data:image/jpeg;base64,${(await readFile(path.join(process.cwd(), "public/brand/og-fon.jpg"))).toString("base64")}`;
  const bold = (w: number) => ({ WebkitTextStroke: `${w}px currentColor` });
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", backgroundColor: "#000000", color: "#ffffff", position: "relative" }}>
        {/* eslint-disable-next-line jsx-a11y/alt-text */}
        <img src={photo} width={1200} height={630} style={{ position: "absolute", top: 0, left: 0, width: 1200, height: 630, objectFit: "cover" }} />
        <div style={{ position: "absolute", top: 0, left: 0, width: 1200, height: 630, display: "flex", backgroundImage: "linear-gradient(90deg, #000000 0%, rgba(0,0,0,0.82) 55%, rgba(0,0,0,0.25) 100%)" }} />
        <div style={{ display: "flex", flexDirection: "column", flex: 1, padding: "60px 72px 0", position: "relative" }}>
          <div style={{ display: "flex", fontSize: 24, letterSpacing: 6, color: "#d9d9de" }}>ATAKUM · SAMSUN SPOR SALONU</div>
          <div style={{ display: "flex", marginTop: 26, fontSize: 54, fontStyle: "italic", color: "#e01e22", ...bold(1.2) }}>Her gün daha</div>
          <div style={{ display: "flex", alignItems: "baseline", marginTop: 4 }}>
            <span style={{ fontSize: 150, letterSpacing: -2, lineHeight: 0.95, fontStyle: "italic", ...bold(7) }}>DEMİREZEN</span>
            <span style={{ marginLeft: 24, fontSize: 84, color: "#e01e22", fontStyle: "italic", ...bold(4) }}>GYM</span>
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", position: "relative" }}>
          <svg width="1200" height="60" viewBox="0 0 1437 90" preserveAspectRatio="none">
            <path fill="#f5f5f0" d={BRUSH} />
          </svg>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", backgroundColor: "#f5f5f0", color: "#000000", padding: "8px 72px 40px", fontSize: 28, letterSpacing: 2 }}>
            <span style={bold(0.8)}>FİTNESS · REFORMER PİLATES · CROSSFIT · PT</span>
            <span style={{ display: "flex", backgroundColor: "#e01e22", color: "#ffffff", padding: "12px 22px", fontSize: 24, ...bold(0.6) }}>ÜCRETSİZ DENEME</span>
          </div>
        </div>
      </div>
    ),
    size,
  );
}
