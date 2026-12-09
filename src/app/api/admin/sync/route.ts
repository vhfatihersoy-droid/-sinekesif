import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import {
  fetchTmdbListIds,
  fetchTmdbMovieDetail,
  hasTmdbKey,
} from "@/lib/services/tmdb";
import { fetchOmdbScores, hasOmdbKey } from "@/lib/services/omdb";
import { upsertMovieToCache } from "@/lib/services/movie-service";

const syncSchema = z.object({
  category: z.enum(["popular", "top_rated", "now_playing", "refresh_omdb"]).default("popular"),
  limit: z.number().int().min(1).max(20).default(8),
});

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user || user.role !== "ADMIN") {
      return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 403 });
    }

    const body = await request.json().catch(() => ({}));
    const parsed = syncSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Geçersiz senkronizasyon parametresi." }, { status: 400 });
    }

    const { category, limit } = parsed.data;
    const omdbEnabled = await hasOmdbKey();

    if (category === "refresh_omdb") {
      if (!omdbEnabled) {
        return NextResponse.json(
          { error: "IMDb puanlarını yenilemek için önce geçerli bir OMDb API anahtarı girin." },
          { status: 400 }
        );
      }

      const cached = await prisma.movieCache.findMany({
        where: { imdbId: { not: null } },
        take: limit,
        orderBy: { cachedAt: "asc" },
      });

      let updated = 0;
      for (const movie of cached) {
        if (!movie.imdbId) continue;
        const scores = await fetchOmdbScores(movie.imdbId);
        if (scores?.imdbRating) {
          await prisma.movieCache.update({
            where: { id: movie.id },
            data: {
              imdbRating: scores.imdbRating,
              ...(scores.imdbVotes ? { imdbVotes: scores.imdbVotes } : {}),
              ...(scores.metacriticScore ? { metacriticScore: scores.metacriticScore } : {}),
              cachedAt: new Date(),
            },
          });
          updated++;
        }
      }

      return NextResponse.json({
        ok: true,
        importedCount: updated,
        message: `${updated} filmin gerçek IMDb ve Metacritic puanları OMDb üzerinden güncellendi.`,
      });
    }

    if (!(await hasTmdbKey())) {
      return NextResponse.json(
        { error: "Canlı film çekmek için önce TMDB API anahtarınızı kaydedin." },
        { status: 400 }
      );
    }

    const ids = await fetchTmdbListIds(category, limit);
    let importedCount = 0;

    for (const tmdbId of ids) {
      const detail = await fetchTmdbMovieDetail(tmdbId);
      if (!detail) continue;

      if (detail.imdbId && omdbEnabled) {
        const scores = await fetchOmdbScores(detail.imdbId);
        if (scores?.imdbRating) detail.imdbRating = scores.imdbRating;
        if (scores?.imdbVotes) detail.imdbVotes = scores.imdbVotes;
        if (scores?.metacriticScore) detail.metacriticScore = scores.metacriticScore;
      }

      await upsertMovieToCache(detail);
      importedCount++;
    }

    return NextResponse.json({
      ok: true,
      importedCount,
      message: `${importedCount} film TMDB (${category}) üzerinden başarıyla içe aktarıldı ve önbelleklendi.`,
    });
  } catch (error) {
    console.error("POST /api/admin/sync error:", error);
    return NextResponse.json(
      { error: "Senkronizasyon sırasında hata oluştu." },
      { status: 500 }
    );
  }
}
