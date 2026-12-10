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
          background: "#09090B",
        }}
      >
        <svg width="168" height="168" viewBox="0 0 48 48" fill="none">
          <defs>
            <linearGradient id="bg" x1="4" y1="2" x2="44" y2="46" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#2B1324" />
              <stop offset="55%" stopColor="#14111B" />
              <stop offset="100%" stopColor="#0B0A10" />
            </linearGradient>
            <linearGradient id="bdr" x1="2" y1="2" x2="46" y2="46" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F43F5E" />
              <stop offset="50%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#FDE047" />
            </linearGradient>
            <linearGradient id="pl" x1="17" y1="14" x2="35" y2="34" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="50%" stopColor="#F5C518" />
              <stop offset="100%" stopColor="#E11D48" />
            </linearGradient>
          </defs>
          <rect x="2" y="2" width="44" height="44" rx="13" fill="url(#bg)" stroke="url(#bdr)" strokeWidth="2" />
          <rect x="7.5" y="11" width="3" height="5" rx="1.2" fill="#FDE047" fillOpacity="0.55" />
          <rect x="7.5" y="21.5" width="3" height="5" rx="1.2" fill="#F59E0B" fillOpacity="0.75" />
          <rect x="7.5" y="32" width="3" height="5" rx="1.2" fill="#F43F5E" fillOpacity="0.65" />
          <rect x="37.5" y="11" width="3" height="5" rx="1.2" fill="#FDE047" fillOpacity="0.45" />
          <rect x="37.5" y="21.5" width="3" height="5" rx="1.2" fill="#F59E0B" fillOpacity="0.6" />
          <rect x="37.5" y="32" width="3" height="5" rx="1.2" fill="#F43F5E" fillOpacity="0.55" />
          <path
            d="M19.5 16.4C19.5 15.18 20.84 14.43 21.88 15.07L32.8 21.67C33.8 22.28 33.8 23.72 32.8 24.33L21.88 30.93C20.84 31.57 19.5 30.82 19.5 29.6V16.4Z"
            fill="url(#pl)"
          />
          <path
            d="M34 10.5L35.05 13.45L38 14.5L35.05 15.55L34 18.5L32.95 15.55L30 14.5L32.95 13.45L34 10.5Z"
            fill="#FEF08A"
          />
        </svg>
      </div>
    ),
    { ...size }
  );
}
