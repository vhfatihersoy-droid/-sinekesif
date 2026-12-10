import { ImageResponse } from "next/og";
import { getMovieById } from "@/lib/services/movie-service";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function SeriesOpenGraphImage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const seriesId = parseInt(id, 10);
  const series = Number.isFinite(seriesId) ? await getMovieById(seriesId) : null;

  const title = series?.title ?? "FilmRehberi — Dizi Arşivi";
  const span = series
    ? series.endYear
      ? `${series.releaseYear}–${series.endYear}`
      : `${series.releaseYear}–Devam`
    : "2026";
  const seasons = series?.seasonsCount
    ? `${series.seasonsCount} Sezon${series.episodesCount ? ` • ${series.episodesCount} Bölüm` : ""}`
    : "Dizi";
  const imdb = series ? series.imdbRating.toFixed(1) : "8.8";
  const genres = series?.genres.slice(0, 3).join(" • ") ?? "Dizi & Fragman";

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
            "linear-gradient(135deg, #09090B 0%, #14122B 50%, #1D0F18 100%)",
          color: "#FFFFFF",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <svg width="52" height="52" viewBox="0 0 48 48" fill="none">
              <rect x="2" y="2" width="44" height="44" rx="13" fill="#18121E" stroke="#F59E0B" strokeWidth="2.5" />
              <path d="M19.5 16.4C19.5 15.18 20.84 14.43 21.88 15.07L32.8 21.67C33.8 22.28 33.8 23.72 32.8 24.33L21.88 30.93C20.84 31.57 19.5 30.82 19.5 29.6V16.4Z" fill="#F5C518" />
              <path d="M34 10.5L35.05 13.45L38 14.5L35.05 15.55L34 18.5L32.95 15.55L30 14.5L32.95 13.45L34 10.5Z" fill="#FEF08A" />
            </svg>
            <div style={{ display: "flex", fontSize: 30, fontWeight: 900 }}>
              <span>Film</span>
              <span style={{ color: "#F5C518" }}>Rehberi</span>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              padding: "8px 18px",
              borderRadius: 999,
              border: "1px solid rgba(129,140,248,0.45)",
              background: "rgba(99,102,241,0.22)",
              fontSize: 18,
              fontWeight: 700,
              color: "#C7D2FE",
            }}
          >
            {series?.mediaType === "MINI_SERIES" ? "MİNİ DİZİ" : "DİZİ"} • {genres}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ fontSize: 62, fontWeight: 900, lineHeight: 1.08 }}>
            {title.length > 42 ? `${title.slice(0, 42)}…` : title}
          </div>
          <div style={{ display: "flex", gap: 16, fontSize: 26, color: "#A1A1AA" }}>
            <span>{span}</span>
            <span>•</span>
            <span style={{ color: "#A5B4FC", fontWeight: 700 }}>{seasons}</span>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              padding: "14px 24px",
              borderRadius: 18,
              background: "rgba(245, 197, 24, 0.16)",
              border: "2px solid rgba(245, 197, 24, 0.45)",
              color: "#F5C518",
              fontSize: 28,
              fontWeight: 800,
            }}
          >
            ★ {imdb} IMDb
          </div>
          <div style={{ fontSize: 20, color: "#71717A", fontWeight: 600 }}>
            Sezon Rehberi • Fragman • Türkçe Yorumlar
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
