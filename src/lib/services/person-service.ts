import type { Prisma } from "@prisma/client";
import { isPostgresDatabase, prisma } from "@/lib/db";
import { ensureCatalogPopulated, mapCacheToDTO } from "@/lib/services/movie-service";
import type { MovieDTO } from "@/types/movie";

export interface PersonCollaborator {
  name: string;
  count: number;
  role: "Yönetmen" | "Oyuncu";
}

export interface PersonFilmography {
  name: string;
  roles: ("Yönetmen" | "Oyuncu")[];
  profileUrl: string | null;
  directedMovies: MovieDTO[];
  actedMovies: MovieDTO[];
  totalMovies: number;
  avgImdb: number;
  bestMovie: MovieDTO | null;
  yearSpan: string | null;
  topGenres: string[];
  collaborators: PersonCollaborator[];
}

function normalizeName(value: string): string {
  return value.trim().toLocaleLowerCase("tr-TR");
}

function directorMatches(directorField: string, targetNorm: string): boolean {
  if (
    !directorField ||
    directorField === "IMDb Kayıtlı" ||
    directorField === "Bilinmiyor"
  ) {
    return false;
  }
  const parts = directorField.split(",").map((p) => normalizeName(p));
  return parts.some((p) => p === targetNorm);
}

/**
 * Verilen yönetmen veya oyuncu adına göre katalogdaki tüm filmlerini,
 * istatistiklerini ve en sık birlikte çalıştığı isimleri döndürür.
 */
export async function getPersonFilmography(
  rawName: string
): Promise<PersonFilmography | null> {
  const cleanedName = rawName.trim();
  if (
    cleanedName.length < 2 ||
    cleanedName === "IMDb Kayıtlı" ||
    cleanedName === "Bilinmiyor"
  ) {
    return null;
  }

  await ensureCatalogPopulated();
  const targetNorm = normalizeName(cleanedName);

  const containsFilter = (
    isPostgresDatabase()
      ? { contains: cleanedName, mode: "insensitive" }
      : { contains: cleanedName }
  ) as Prisma.StringFilter;

  const candidates = await prisma.movieCache.findMany({
    where: {
      OR: [{ director: containsFilter }, { castJson: containsFilter }],
    },
    orderBy: [{ imdbRating: "desc" }, { imdbVotes: "desc" }],
    take: 250,
  });

  const directedMovies: MovieDTO[] = [];
  const actedMovies: MovieDTO[] = [];
  const allById = new Map<number, MovieDTO>();
  let canonicalName = cleanedName;
  let profileUrl: string | null = null;

  for (const row of candidates) {
    const dto = mapCacheToDTO(row);

    const isDirector = directorMatches(dto.director, targetNorm);
    if (isDirector) {
      const matchedPart = dto.director
        .split(",")
        .map((p) => p.trim())
        .find((p) => normalizeName(p) === targetNorm);
      if (matchedPart) canonicalName = matchedPart;
      directedMovies.push(dto);
      allById.set(dto.id, dto);
    }

    const castHit = dto.cast.find((c) => normalizeName(c.name) === targetNorm);
    if (castHit) {
      canonicalName = castHit.name;
      if (!profileUrl && castHit.profileUrl) {
        profileUrl = castHit.profileUrl;
      }
      actedMovies.push(dto);
      allById.set(dto.id, dto);
    }
  }

  const allMovies = Array.from(allById.values()).sort(
    (a, b) => b.imdbRating - a.imdbRating || b.imdbVotes - a.imdbVotes
  );

  if (allMovies.length === 0) {
    return null;
  }

  const roles: ("Yönetmen" | "Oyuncu")[] = [];
  if (directedMovies.length > 0) roles.push("Yönetmen");
  if (actedMovies.length > 0) roles.push("Oyuncu");

  const ratedMovies = allMovies.filter((m) => m.imdbRating > 0);
  const avgImdb =
    ratedMovies.length > 0
      ? Number(
          (
            ratedMovies.reduce((sum, m) => sum + m.imdbRating, 0) /
            ratedMovies.length
          ).toFixed(1)
        )
      : 0;

  const years = allMovies.map((m) => m.releaseYear).filter((y) => y > 1900);
  const minYear = years.length > 0 ? Math.min(...years) : null;
  const maxYear = years.length > 0 ? Math.max(...years) : null;
  const yearSpan =
    minYear && maxYear
      ? minYear === maxYear
        ? String(minYear)
        : `${minYear}–${maxYear}`
      : null;

  const genreCounts = new Map<string, number>();
  const collabCounts = new Map<string, { name: string; count: number; role: "Yönetmen" | "Oyuncu" }>();

  for (const m of allMovies) {
    for (const g of m.genres) {
      genreCounts.set(g, (genreCounts.get(g) ?? 0) + 1);
    }

    // Birlikte çalışılan yönetmenler
    if (
      m.director &&
      m.director !== "IMDb Kayıtlı" &&
      m.director !== "Bilinmiyor"
    ) {
      for (const d of m.director.split(",").map((s) => s.trim())) {
        const dNorm = normalizeName(d);
        if (dNorm && dNorm !== targetNorm) {
          const prev = collabCounts.get(dNorm);
          collabCounts.set(dNorm, {
            name: d,
            count: (prev?.count ?? 0) + 1,
            role: "Yönetmen",
          });
        }
      }
    }

    // Birlikte oynanan oyuncular
    for (const c of m.cast) {
      const cNorm = normalizeName(c.name);
      if (cNorm && cNorm !== targetNorm) {
        const prev = collabCounts.get(cNorm);
        collabCounts.set(cNorm, {
          name: c.name,
          count: (prev?.count ?? 0) + 1,
          role: prev?.role === "Yönetmen" ? "Yönetmen" : "Oyuncu",
        });
      }
    }
  }

  const topGenres = Array.from(genreCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([g]) => g);

  const collaborators = Array.from(collabCounts.values())
    .filter((c) => c.count >= 2 || allMovies.length === 1)
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  return {
    name: canonicalName,
    roles,
    profileUrl,
    directedMovies,
    actedMovies,
    totalMovies: allMovies.length,
    avgImdb,
    bestMovie: allMovies[0] ?? null,
    yearSpan,
    topGenres,
    collaborators,
  };
}

/**
 * Sitemap için katalogda en çok filmi bulunan öne çıkan yönetmenleri döndürür.
 */
export async function getTopDirectorsForSitemap(limit = 150): Promise<string[]> {
  const grouped = await prisma.movieCache.groupBy({
    by: ["director"],
    where: {
      posterUrl: { not: "" },
      dataSource: { in: ["CURATED", "ENRICHED", "TMDB"] },
      director: { notIn: ["", "IMDb Kayıtlı", "Bilinmiyor"] },
    },
    _count: { id: true },
    orderBy: { _count: { id: "desc" } },
    take: limit,
  });

  const unique = new Set<string>();
  for (const row of grouped) {
    const primary = row.director.split(",")[0]?.trim();
    if (primary && primary.length >= 3) {
      unique.add(primary);
    }
  }
  return Array.from(unique);
}
