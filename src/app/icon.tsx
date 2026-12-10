import { ImageResponse } from "next/og";

export const size = { width: 512, height: 512 };
export const contentType = "image/png";

export default function AppIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: 112,
          background: "linear-gradient(135deg, #E11D48 0%, #F59E0B 100%)",
          color: "#FFFFFF",
          fontFamily: "sans-serif",
          fontSize: 220,
          fontWeight: 900,
          letterSpacing: -8,
        }}
      >
        FR
      </div>
    ),
    { ...size }
  );
}
