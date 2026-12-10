import { ImageResponse } from "next/og";
import { getMovieById } from "@/lib/services/movie-service";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function MovieOpenGraphImage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const movieId = parseInt(id, 10);
  const movie = Number.isFinite(movieId) ? await getMovieById(movieId) : null;

  const title = movie?.title ?? "FilmRehberi — Sinema & Fragman";
  const year = movie?.releaseYear ?? 2026;
  const imdb = movie ? movie.imdbRating.toFixed(1) : "8.5";
  const community =
    movie && movie.communityRating > 0 ? movie.communityRating.toFixed(1) : null;
  const genres = movie?.genres.slice(0, 3).join(" • ") ?? "Sinema & Fragman";
  const director =
    movie?.director &&
    movie.director !== "IMDb Kayıtlı" &&
    movie.director !== "Bilinmiyor"
      ? movie.director
      : null;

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
            "linear-gradient(135deg, #09090B 0%, #171222 50%, #1B0D14 100%)",
          color: "#FFFFFF",
          fontFamily: "sans-serif",
        }}
      >
        {/* Üst Marka Şeridi */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <svg width="52" height="52" viewBox="0 0 48 48" fill="none">
              <rect x="2" y="2" width="44" height="44" rx="13" fill="#18121E" stroke="#F59E0B" strokeWidth="2.5" />
              <rect x="7.5" y="11" width="3" height="5" rx="1.2" fill="#FDE047" fillOpacity="0.6" />
              <rect x="7.5" y="21.5" width="3" height="5" rx="1.2" fill="#F59E0B" fillOpacity="0.8" />
              <rect x="7.5" y="32" width="3" height="5" rx="1.2" fill="#F43F5E" fillOpacity="0.7" />
              <rect x="37.5" y="11" width="3" height="5" rx="1.2" fill="#FDE047" fillOpacity="0.45" />
              <rect x="37.5" y="21.5" width="3" height="5" rx="1.2" fill="#F59E0B" fillOpacity="0.65" />
              <rect x="37.5" y="32" width="3" height="5" rx="1.2" fill="#F43F5E" fillOpacity="0.55" />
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
              border: "1px solid rgba(255,255,255,0.18)",
              background: "rgba(255,255,255,0.06)",
              fontSize: 18,
              color: "#D4D4D8",
            }}
          >
            {genres}
          </div>
        </div>

        {/* Orta Başlık */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ fontSize: 62, fontWeight: 900, lineHeight: 1.08 }}>
            {title.length > 42 ? `${title.slice(0, 42)}…` : title}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 26, color: "#A1A1AA" }}>
            <span>{year}</span>
            {director && (
              <>
                <span>•</span>
                <span>Yönetmen: {director}</span>
              </>
            )}
          </div>
        </div>

        {/* Alt Puan Rozetleri */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", gap: 20 }}>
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

            {community && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  padding: "14px 24px",
                  borderRadius: 18,
                  background: "rgba(52, 211, 153, 0.14)",
                  border: "2px solid rgba(52, 211, 153, 0.4)",
                  color: "#34D399",
                  fontSize: 26,
                  fontWeight: 800,
                }}
              >
                Topluluk {community}/10
              </div>
            )}
          </div>

          <div style={{ fontSize: 20, color: "#71717A", fontWeight: 600 }}>
            Fragman • Yorumlar • Puan Analizi
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
