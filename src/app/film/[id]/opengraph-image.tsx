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
