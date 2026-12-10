import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { mapCacheToDTO } from "@/lib/services/movie-service";

export async function GET(request: NextRequest) {
  try {
    const sp = request.nextUrl.searchParams;
    const genre = (sp.get("genre") ?? "").trim();
    const minImdb = parseFloat(sp.get("minImdb") ?? "7.0") || 7.0;
    const yearFrom = parseInt(sp.get("yearFrom") ?? "0", 10) || 0;
    const excludeId = parseInt(sp.get("excludeId") ?? "0", 10) || 0;
    const rawMedia = (sp.get("mediaType") ?? "movie").toLowerCase();
    const status = (sp.get("status") ?? "all").toLowerCase();

    const andClauses: Prisma.MovieCacheWhereInput[] = [
      { posterUrl: { not: "" } },
      { dataSource: { in: ["CURATED", "ENRICHED", "TMDB"] } },
      { imdbRating: { gte: minImdb } },
      { imdbVotes: { gte: rawMedia === "series" ? 3000 : 5000 } },
    ];

    if (rawMedia === "series") {
      andClauses.push({ mediaType: { in: ["SERIES", "MINI_SERIES"] } });
      if (status === "ongoing") {
        andClauses.push({ mediaType: "SERIES", endYear: null });
      } else if (status === "ended") {
        andClauses.push({ endYear: { not: null } });
      } else if (status === "mini") {
        andClauses.push({ mediaType: "MINI_SERIES" });
      } else if (status === "mini_ended") {
        andClauses.push({ mediaType: "MINI_SERIES", endYear: { not: null } });
      }
    } else if (rawMedia !== "all") {
      andClauses.push({ mediaType: "MOVIE" });
    }

    if (genre && genre !== "Tümü") {
      andClauses.push({ genresJson: { contains: `"${genre}"` } });
    }
    if (yearFrom > 0) {
      andClauses.push({ releaseYear: { gte: yearFrom } });
    }
    if (excludeId > 0) {
      andClauses.push({ id: { not: excludeId } });
    }

    const where: Prisma.MovieCacheWhereInput = { AND: andClauses };
    const total = await prisma.movieCache.count({ where });

    if (total === 0) {
      return NextResponse.json(
        { error: "Bu kriterlere uygun sürpriz film bulunamadı. Filtreyi biraz esnetebilirsin." },
        { status: 404 }
      );
    }

    const skip = Math.floor(Math.random() * total);
    const [picked] = await prisma.movieCache.findMany({
      where,
      skip,
      take: 1,
    });

    if (!picked) {
      return NextResponse.json({ error: "Film seçilemedi." }, { status: 404 });
    }

    return NextResponse.json({
      movie: mapCacheToDTO(picked),
      poolSize: total,
    });
  } catch (error) {
    console.error("GET /api/movies/random error:", error);
    return NextResponse.json({ error: "Rastgele film seçilemedi." }, { status: 500 });
  }
}
