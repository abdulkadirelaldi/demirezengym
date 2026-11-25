import { ImageResponse } from "next/og";

export const alt = "Demirezen Gym — Atakum / Samsun spor salonu";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Siyah zemin + kırmızı parıltı + dev başlık. Varsayılan font Türkçe karakterleri (İ) destekler.
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          color: "#ffffff",
          backgroundColor: "#070707",
          backgroundImage: "radial-gradient(70% 70% at 50% 60%, rgba(224,30,34,0.6) 0%, rgba(188,21,25,0.25) 40%, rgba(7,7,7,0) 72%)",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 26, letterSpacing: 4, color: "#d9d9de" }}>
          <span>ATAKUM / SAMSUN</span>
          <span>UZMAN PT · REFORMER PİLATES</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <div style={{ fontSize: 200, fontWeight: 800, letterSpacing: -6, lineHeight: 0.9, fontStyle: "italic" }}>DEMİREZEN</div>
          <div style={{ marginTop: 8, fontSize: 64, fontWeight: 800, color: "#e01e22", letterSpacing: 12, fontStyle: "italic" }}>GYM</div>
        </div>
        <div style={{ display: "flex", justifyContent: "center", fontSize: 28, color: "#d9d9de" }}>
          Fitness · Vücut Geliştirme · Crossfit · Müsabaka Hazırlığı · Beslenme
        </div>
      </div>
    ),
    size,
  );
}
