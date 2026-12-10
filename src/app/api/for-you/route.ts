import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { mapCacheToDTO } from "@/lib/services/movie-service";

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ items: [], reason: null });
    }

    const [lists, comments] = await Promise.all([
      prisma.userMovieList.findMany({
        where: { userId: user.id },
        include: { movie: true },
        orderBy: { createdAt: "desc" },
        take: 40,
      }),
      prisma.comment.findMany({
        where: { userId: user.id, parentId: null, isHidden: false, rating: { gte: 7 } },
        include: { movie: true },
        orderBy: { rating: "desc" },
        take: 25,
      }),
    ]);

    const seenIds = new Set<number>();
    const genreWeights = new Map<string, number>();
    const directorWeights = new Map<string, number>();

    const addSignal = (movie: (typeof lists)[number]["movie"], weight: number) => {
      seenIds.add(movie.id);
      let genres: string[] = [];
      try {
        genres = JSON.parse(movie.genresJson);
      } catch {
        genres = [];
      }
      for (const g of genres) {
        genreWeights.set(g, (genreWeights.get(g) ?? 0) + weight);
      }
      if (
        movie.director &&
        movie.director !== "IMDb Kayıtlı" &&
        movie.director !== "Bilinmiyor"
      ) {
        const primaryDir = movie.director.split(",")[0].trim();
        if (primaryDir) {
          directorWeights.set(primaryDir, (directorWeights.get(primaryDir) ?? 0) + weight);
        }
      }
    };

    for (const entry of lists) {
      const w = entry.listType === "FAVORITE" ? 3 : entry.listType === "WATCHED" ? 2 : 1.5;
      addSignal(entry.movie, w);
    }
    for (const c of comments) {
      addSignal(c.movie, (c.rating ?? 7) >= 9 ? 3 : 2);
    }

    if (seenIds.size === 0) {
      return NextResponse.json({ items: [], reason: null });
    }

    const topGenres = Array.from(genreWeights.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([g]) => g);

    const topDirectors = Array.from(directorWeights.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 2)
      .map(([d]) => d);

    const orFilters = [
      ...topGenres.map((g) => ({ genresJson: { contains: `"${g}"` } })),
      ...topDirectors.map((d) => ({ director: { contains: d } })),
    ];

    const candidates = await prisma.movieCache.findMany({
      where: {
        id: { notIn: Array.from(seenIds) },
        posterUrl: { not: "" },
        dataSource: { in: ["CURATED", "ENRICHED", "TMDB"] },
        imdbRating: { gte: 7.0 },
        imdbVotes: { gte: 5000 },
        ...(orFilters.length > 0 ? { OR: orFilters } : {}),
      },
      orderBy: [{ releaseYear: "desc" }, { imdbRating: "desc" }, { imdbVotes: "desc" }],
      take: 80,
    });

    const scored = candidates
      .map((row) => {
        const dto = mapCacheToDTO(row);
        let score = dto.imdbRating * 2;
        if (dto.releaseYear >= 2024) score += 2.5;
        else if (dto.releaseYear >= 2020) score += 1.2;

        for (const g of dto.genres) {
          score += (genreWeights.get(g) ?? 0) * 1.4;
        }
        const primaryDir = dto.director.split(",")[0].trim();
        if (directorWeights.has(primaryDir)) {
          score += (directorWeights.get(primaryDir) ?? 0) * 2.5;
        }
        return { dto, score };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 12)
      .map((s) => s.dto);

    const reason =
      topGenres.length > 0
        ? `${topGenres.slice(0, 2).join(" & ")} zevkine ve listelerine göre seçildi`
        : "İzleme geçmişine göre seçildi";

    return NextResponse.json({
      items: scored,
      topGenres,
      reason,
    });
  } catch (error) {
    console.error("GET /api/for-you error:", error);
    return NextResponse.json({ items: [], reason: null }, { status: 500 });
  }
}
