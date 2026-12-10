import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: 40,
          background: "linear-gradient(135deg, #E11D48 0%, #F59E0B 100%)",
          color: "#FFFFFF",
          fontFamily: "sans-serif",
          fontSize: 78,
          fontWeight: 900,
          letterSpacing: -3,
        }}
      >
        FR
      </div>
    ),
    { ...size }
  );
}
