import React, { useId } from "react";

interface BrandMarkProps {
  className?: string;
  size?: number;
}

/**
 * FilmRehberi özgün SVG amblemi:
 * Sinema şeridi perforeleri + altın-kızıl oynat üçgeni + rehber yıldız kıvılcımı
 */
export function BrandMark({ className = "", size = 40 }: BrandMarkProps) {
  const uid = useId().replace(/:/g, "");
  const bgId = `fr-bg-${uid}`;
  const borderId = `fr-border-${uid}`;
  const playId = `fr-play-${uid}`;
  const glowId = `fr-glow-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={bgId} x1="4" y1="2" x2="44" y2="46" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#261322" />
          <stop offset="52%" stopColor="#14111B" />
          <stop offset="100%" stopColor="#0B0A10" />
        </linearGradient>
        <linearGradient id={borderId} x1="2" y1="2" x2="46" y2="46" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F43F5E" />
          <stop offset="50%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#FDE047" />
        </linearGradient>
        <linearGradient id={playId} x1="17" y1="14" x2="35" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="48%" stopColor="#F5C518" />
          <stop offset="100%" stopColor="#E11D48" />
        </linearGradient>
        <radialGradient
          id={glowId}
          cx="0"
          cy="0"
          r="1"
          gradientUnits="userSpaceOnUse"
          gradientTransform="translate(18 14) rotate(45) scale(28)"
        >
          <stop offset="0%" stopColor="#F43F5E" stopOpacity="0.34" />
          <stop offset="60%" stopColor="#F59E0B" stopOpacity="0.1" />
          <stop offset="100%" stopColor="#09090B" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Gövde Squircle */}
      <rect x="2" y="2" width="44" height="44" rx="13" fill={`url(#${bgId})`} />
      <rect x="2" y="2" width="44" height="44" rx="13" fill={`url(#${glowId})`} />
      <rect
        x="2.75"
        y="2.75"
        width="42.5"
        height="42.5"
        rx="12.25"
        stroke={`url(#${borderId})`}
        strokeWidth="1.5"
      />

      {/* Sol Sinema Şeridi Perforeleri */}
      <rect x="7.5" y="11" width="3" height="5" rx="1.2" fill="#FDE047" fillOpacity="0.5" />
      <rect x="7.5" y="21.5" width="3" height="5" rx="1.2" fill="#F59E0B" fillOpacity="0.7" />
      <rect x="7.5" y="32" width="3" height="5" rx="1.2" fill="#F43F5E" fillOpacity="0.6" />

      {/* Sağ Sinema Şeridi Perforeleri */}
      <rect x="37.5" y="11" width="3" height="5" rx="1.2" fill="#FDE047" fillOpacity="0.38" />
      <rect x="37.5" y="21.5" width="3" height="5" rx="1.2" fill="#F59E0B" fillOpacity="0.55" />
      <rect x="37.5" y="32" width="3" height="5" rx="1.2" fill="#F43F5E" fillOpacity="0.48" />

      {/* İnce İç Kadraj Çizgisi */}
      <rect
        x="13"
        y="9"
        width="22"
        height="30"
        rx="5"
        stroke="white"
        strokeOpacity="0.1"
        strokeWidth="1"
      />

      {/* Merkez Oynat & Pusula İbresi */}
      <path
        d="M19.5 16.4C19.5 15.18 20.84 14.43 21.88 15.07L32.8 21.67C33.8 22.28 33.8 23.72 32.8 24.33L21.88 30.93C20.84 31.57 19.5 30.82 19.5 29.6V16.4Z"
        fill={`url(#${playId})`}
      />

      {/* Üst Sağ Rehber Yıldızı (Pusula Kıvılcımı) */}
      <path
        d="M34 10.5L35.05 13.45L38 14.5L35.05 15.55L34 18.5L32.95 15.55L30 14.5L32.95 13.45L34 10.5Z"
        fill="#FEF08A"
      />
    </svg>
  );
}

interface BrandLogoProps {
  variant?: "full" | "compact";
}

export function BrandLogo({ variant = "full" }: BrandLogoProps) {
  if (variant === "compact") {
    return (
      <span className="inline-flex items-center gap-2.5 group">
        <BrandMark
          size={28}
          className="shrink-0 drop-shadow-[0_4px_12px_rgba(244,63,94,0.3)] transition duration-300 group-hover:scale-105"
        />
        <span className="font-display text-base font-extrabold tracking-tight text-white">
          Film
          <span className="bg-gradient-to-r from-amber-300 via-[#F5C518] to-orange-400 bg-clip-text text-transparent">
            Rehberi
          </span>
        </span>
        <span className="rounded-md border border-white/10 bg-white/5 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-zinc-300">
          Film &amp; Dizi
        </span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-2.5 group">
      <span className="relative flex items-center justify-center">
        <span className="pointer-events-none absolute -inset-1 rounded-2xl bg-gradient-to-tr from-rose-600/35 via-amber-400/25 to-yellow-300/20 opacity-70 blur-md transition duration-300 group-hover:opacity-100" />
        <BrandMark
          size={40}
          className="relative shrink-0 transition duration-300 group-hover:scale-105"
        />
      </span>
      <span className="leading-none">
        <span className="block font-display text-[19px] font-extrabold tracking-tight text-white">
          Film
          <span className="bg-gradient-to-r from-amber-300 via-[#F5C518] to-orange-400 bg-clip-text text-transparent">
            Rehberi
          </span>
        </span>
        <span className="mt-1 hidden items-center gap-1 text-[9.5px] font-bold uppercase tracking-[0.16em] text-zinc-400 sm:flex">
          <span className="text-zinc-200">Film &amp; Dizi</span>
          <span className="text-rose-500">•</span>
          <span>Fragman</span>
          <span className="text-amber-400">•</span>
          <span>Puan</span>
        </span>
      </span>
    </span>
  );
}
