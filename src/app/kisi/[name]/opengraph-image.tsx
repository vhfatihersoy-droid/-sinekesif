import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function PersonOpenGraphImage({
  params,
}: {
  params: Promise<{ name: string }>;
}) {
  const { name } = await params;
  const decoded = decodeURIComponent(name);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 64px",
          background:
            "linear-gradient(135deg, #09090B 0%, #151424 55%, #1E1318 100%)",
          color: "#FFFFFF",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div
            style={{
              width: 48,
              height: 48,
              borderRadius: 14,
              background: "linear-gradient(135deg, #E11D48, #F59E0B)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 22,
              fontWeight: 900,
            }}
          >
            FR
          </div>
          <div style={{ display: "flex", fontSize: 28, fontWeight: 800 }}>
            <span>Film</span>
            <span style={{ color: "#FBBF24" }}>Rehberi</span>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div
            style={{
              fontSize: 22,
              fontWeight: 700,
              color: "#FBBF24",
              textTransform: "uppercase",
              letterSpacing: 3,
            }}
          >
            Yönetmen & Oyuncu Filmografisi
          </div>
          <div style={{ fontSize: 68, fontWeight: 900, lineHeight: 1.08 }}>
            {decoded.length > 36 ? `${decoded.slice(0, 36)}…` : decoded}
          </div>
        </div>

        <div style={{ fontSize: 22, color: "#A1A1AA" }}>
          En yüksek IMDb puanlı yapımlar, fragmanlar ve topluluk yorumları
        </div>
      </div>
    ),
    { ...size }
  );
}
