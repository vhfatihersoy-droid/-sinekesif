import type { MovieCache, Prisma } from "@prisma/client";
import { isPostgresDatabase, prisma } from "@/lib/db";
import { safeJsonParse } from "@/lib/utils";
import { MOCK_MOVIES } from "@/lib/services/mock-movies";
import {
  fetchTmdbMovieDetail,
  findTmdbIdByImdbId,
  hasTmdbKey,
  searchTmdbMovies,
} from "@/lib/services/tmdb";
import { fetchOmdbScores, hasOmdbKey } from "@/lib/services/omdb";
import { enrichSingleMovieById } from "@/lib/services/wikidata-enrich";
import { resolveAndCacheMovieTrailers } from "@/lib/services/trailer-resolver";
import type {
  CastMember,
  MediaType,
  MovieDTO,
  MovieFilterParams,
  SeasonsBucket,
  SeriesStatus,
  SortOption,
  TrailerItem,
  WizardRecommendation,
} from "@/types/movie";

const CACHE_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 gün

export function mapCacheToDTO(row: MovieCache): MovieDTO {
  return {
    id: row.id,
    imdbId: row.imdbId,
    title: row.title,
    originalTitle: row.originalTitle,
    overview: row.overview,
    mediaType: (row.mediaType as MediaType) || "MOVIE",
    releaseYear: row.releaseYear,
    endYear: row.endYear ?? null,
    seasonsCount: row.seasonsCount ?? null,
    episodesCount: row.episodesCount ?? null,
    runtime: row.runtime,
    posterUrl: row.posterUrl,
    backdropUrl: row.backdropUrl,
    genres: safeJsonParse<string[]>(row.genresJson, []),
    providers: safeJsonParse<string[]>(row.providersJson, []),
    cast: safeJsonParse<CastMember[]>(row.castJson, []),
    director: row.director,
    trailers: safeJsonParse<TrailerItem[]>(row.trailersJson, []),
    imdbRating: row.imdbRating,
    imdbVotes: row.imdbVotes,
    tmdbRating: row.tmdbRating,
    metacriticScore: row.metacriticScore,
    communityRating: row.communityRating,
    commentCount: row.commentCount,
    popularity: row.popularity,
    moodTags: safeJsonParse<string[]>(row.moodTagsJson, []),
    audience: safeJsonParse<string[]>(row.audienceJson, ["tek", "arkadas"]),
    similarIds: safeJsonParse<number[]>(row.similarIdsJson, []),
  };
}

export async function upsertMovieToCache(
  movie: MovieDTO,
  dataSource: "CURATED" | "TMDB" | "IMDB_DATASET" = "TMDB"
): Promise<MovieDTO> {
  const expiresAt = new Date(Date.now() + CACHE_TTL_MS);
  const saved = await prisma.movieCache.upsert({
    where: { id: movie.id },
    create: {
      id: movie.id,
      imdbId: movie.imdbId,
      title: movie.title,
      originalTitle: movie.originalTitle,
      overview: movie.overview,
      releaseYear: movie.releaseYear,
      runtime: movie.runtime,
      posterUrl: movie.posterUrl,
      backdropUrl: movie.backdropUrl,
      genresJson: JSON.stringify(movie.genres),
      providersJson: JSON.stringify(movie.providers),
      castJson: JSON.stringify(movie.cast),
      director: movie.director,
      trailersJson: JSON.stringify(movie.trailers),
      imdbRating: movie.imdbRating,
      imdbVotes: movie.imdbVotes,
      tmdbRating: movie.tmdbRating,
      metacriticScore: movie.metacriticScore,
      communityRating: movie.communityRating,
      commentCount: movie.commentCount,
      popularity: movie.popularity,
      moodTagsJson: JSON.stringify(movie.moodTags),
      audienceJson: JSON.stringify(movie.audience),
      similarIdsJson: JSON.stringify(movie.similarIds),
      dataSource,
      expiresAt,
    },
    update: {
      title: movie.title,
      originalTitle: movie.originalTitle,
      overview: movie.overview,
      posterUrl: movie.posterUrl,
      backdropUrl: movie.backdropUrl,
      genresJson: JSON.stringify(movie.genres),
      providersJson: JSON.stringify(movie.providers),
      castJson: JSON.stringify(movie.cast),
      director: movie.director,
      trailersJson: JSON.stringify(movie.trailers),
      imdbRating: movie.imdbRating,
      imdbVotes: movie.imdbVotes,
      tmdbRating: movie.tmdbRating,
      metacriticScore: movie.metacriticScore,
      popularity: movie.popularity,
      similarIdsJson: JSON.stringify(movie.similarIds),
      dataSource,
      cachedAt: new Date(),
      expiresAt,
    },
  });
  return mapCacheToDTO(saved);
}

/**
 * Veritabanı boşsa katalog otomatik olarak başlangıç filmleriyle doldurulur.
 */
export async function ensureCatalogPopulated(): Promise<void> {
  const count = await prisma.movieCache.count();
  if (count > 0) return;

  for (const movie of MOCK_MOVIES) {
    await upsertMovieToCache(movie, "CURATED");
  }
}

function getOrderBy(
  sort: SortOption,
  prioritizeNewest = true
): Prisma.MovieCacheOrderByWithRelationInput[] {
  const byCriteria = ((): Prisma.MovieCacheOrderByWithRelationInput[] => {
    switch (sort) {
      case "imdb_asc":
        return [{ imdbRating: "asc" }, { imdbVotes: "desc" }];
      case "community_desc":
        return [{ communityRating: "desc" }, { imdbRating: "desc" }, { imdbVotes: "desc" }];
      case "newest":
        return [{ releaseYear: "desc" }, { imdbVotes: "desc" }, { imdbRating: "desc" }];
      case "oldest":
        return [{ releaseYear: "asc" }, { imdbVotes: "desc" }];
      case "popular":
        return [{ popularity: "desc" }, { imdbVotes: "desc" }];
      case "most_commented":
        return [{ commentCount: "desc" }, { imdbVotes: "desc" }];
      case "runtime_asc":
        return [{ runtime: "asc" }, { imdbRating: "desc" }];
      case "runtime_desc":
        return [{ runtime: "desc" }, { imdbRating: "desc" }];
      case "imdb_desc":
      default:
        return [{ imdbRating: "desc" }, { imdbVotes: "desc" }];
    }
  })();

  // "En Eski" ve "En Yeni" dışındaki tüm sıralamalarda kendi düzeni içinde en son yıl ilk sırada gelir
  if (prioritizeNewest && sort !== "oldest" && sort !== "newest") {
    return [{ releaseYear: "desc" }, ...byCriteria];
  }

  return byCriteria;
}

export interface ExtendedMovieQueryParams extends MovieFilterParams {
  minVotes?: number;
  onlyWithPoster?: boolean;
  includeIncomplete?: boolean;
  prioritizeNewest?: boolean;
  mediaType?: "MOVIE" | "SERIES" | "MINI_SERIES" | "ALL_SERIES" | "ALL";
  seriesStatus?: SeriesStatus;
  seasonsBucket?: SeasonsBucket;
}

/**
 * 16.000+ IMDb filmi arasında dahi milisaniye seviyesinde çalışan SQL-tabanlı filtreleme ve sayfalama.
 * Varsayılan keşif görünümünde yalnızca afişi ve tam açıklaması olan zengin filmler gösterilir;
 * arama yapıldığında veya includeIncomplete=true seçildiğinde tüm IMDb arşivi taranır.
 */
export async function queryMovies(params: ExtendedMovieQueryParams): Promise<{
  items: MovieDTO[];
  total: number;
  page: number;
  totalPages: number;
}> {
  await ensureCatalogPopulated();

  const sort: SortOption = params.sort ?? "imdb_desc";
  const page = Math.max(1, params.page ?? 1);
  const limit = Math.min(48, Math.max(1, params.limit ?? 16));

  const andClauses: Prisma.MovieCacheWhereInput[] = [];

  const targetMedia = params.mediaType ?? "MOVIE";
  if (targetMedia === "MOVIE") {
    andClauses.push({ mediaType: "MOVIE" });
  } else if (targetMedia === "ALL_SERIES") {
    andClauses.push({ mediaType: { in: ["SERIES", "MINI_SERIES"] } });
  } else if (targetMedia === "SERIES" || targetMedia === "MINI_SERIES") {
    andClauses.push({ mediaType: targetMedia });
  }

  if (params.seriesStatus === "ongoing") {
    andClauses.push({ mediaType: "SERIES", endYear: null });
  } else if (params.seriesStatus === "ended") {
    andClauses.push({ endYear: { not: null } });
  } else if (params.seriesStatus === "mini") {
    andClauses.push({ mediaType: "MINI_SERIES" });
  } else if (params.seriesStatus === "mini_ended") {
    andClauses.push({ mediaType: "MINI_SERIES", endYear: { not: null } });
  }

  if (params.seasonsBucket === "single") {
    andClauses.push({
      OR: [{ seasonsCount: 1 }, { mediaType: "MINI_SERIES" }],
    });
  } else if (params.seasonsBucket === "short") {
    andClauses.push({ seasonsCount: { gte: 2, lte: 3 } });
  } else if (params.seasonsBucket === "long") {
    andClauses.push({ seasonsCount: { gte: 4 } });
  }

  if (params.minImdb && params.minImdb > 0) {
    andClauses.push({ imdbRating: { gte: params.minImdb } });
  }

  const hasSearchQuery = Boolean(params.q && params.q.trim().length > 0);

  if (params.onlyWithPoster || (!params.includeIncomplete && !hasSearchQuery)) {
    andClauses.push({ posterUrl: { not: "" } });
    andClauses.push({ dataSource: { in: ["CURATED", "ENRICHED", "TMDB"] } });
  }

  if (params.minVotes && params.minVotes > 0) {
    andClauses.push({ imdbVotes: { gte: params.minVotes } });
  } else if (sort === "imdb_desc" && !hasSearchQuery && params.includeIncomplete) {
    andClauses.push({ imdbVotes: { gte: 10000 } });
  }

  if (params.yearFrom || params.yearTo) {
    andClauses.push({
      releaseYear: {
        ...(params.yearFrom ? { gte: params.yearFrom } : {}),
        ...(params.yearTo ? { lte: params.yearTo } : {}),
      },
    });
  }

  if (params.runtime === "short") {
    andClauses.push({ runtime: { lte: 105 } });
  } else if (params.runtime === "medium") {
    andClauses.push({ runtime: { gt: 105, lte: 145 } });
  } else if (params.runtime === "long") {
    andClauses.push({ runtime: { gt: 145 } });
  }

  if (params.genres && params.genres.length > 0) {
    for (const g of params.genres) {
      andClauses.push({ genresJson: { contains: `"${g}"` } });
    }
  }

  if (params.providers && params.providers.length > 0) {
    andClauses.push({
      OR: params.providers.map((p) => ({
        providersJson: { contains: `"${p}"` },
      })),
    });
  }

  if (params.q && params.q.trim().length > 0) {
    const needle = params.q.trim();
    const containsFilter = (
      isPostgresDatabase()
        ? { contains: needle, mode: "insensitive" }
        : { contains: needle }
    ) as Prisma.StringFilter;
    andClauses.push({
      OR: [
        { title: containsFilter },
        { originalTitle: containsFilter },
        { director: containsFilter },
        { castJson: containsFilter },
        { imdbId: containsFilter },
      ],
    });
  }

  const where: Prisma.MovieCacheWhereInput =
    andClauses.length > 0 ? { AND: andClauses } : {};

  const [total, rows] = await Promise.all([
    prisma.movieCache.count({ where }),
    prisma.movieCache.findMany({
      where,
      orderBy: getOrderBy(sort, params.prioritizeNewest ?? true),
      skip: (page - 1) * limit,
      take: limit,
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return {
    items: rows.map(mapCacheToDTO),
    total,
    page,
    totalPages,
  };
}

export async function searchMoviesLive(query: string): Promise<MovieDTO[]> {
  await ensureCatalogPopulated();
  const trimmed = query.trim();
  if (!trimmed) return [];

  if ((await hasTmdbKey()) && trimmed.length >= 3) {
    const tmdbIds = await searchTmdbMovies(trimmed);
    const omdbEnabled = await hasOmdbKey();
    for (const id of tmdbIds.slice(0, 3)) {
      const existing = await prisma.movieCache.findUnique({ where: { id } });
      if (!existing) {
        const fetched = await fetchTmdbMovieDetail(id);
        if (fetched) {
          if (fetched.imdbId && omdbEnabled) {
            const scores = await fetchOmdbScores(fetched.imdbId);
            if (scores?.imdbRating) fetched.imdbRating = scores.imdbRating;
            if (scores?.imdbVotes) fetched.imdbVotes = scores.imdbVotes;
            if (scores?.metacriticScore) fetched.metacriticScore = scores.metacriticScore;
          }
          await upsertMovieToCache(fetched, "TMDB");
        }
      }
    }
  }

  const { items } = await queryMovies({
    q: trimmed,
    limit: 8,
    sort: "popular",
    minVotes: 0,
    prioritizeNewest: false,
    mediaType: "ALL",
  });
  return items;
}

export async function getMovieById(id: number): Promise<MovieDTO | null> {
  await ensureCatalogPopulated();
  const cached = await prisma.movieCache.findUnique({ where: { id } });
  const tmdbEnabled = await hasTmdbKey();

  // IMDb veri setinden gelmiş (afişsiz) bir film açıldığında önce TMDB (varsa), yoksa ücretsiz Wikidata+Wikipedia ile anlık zenginleştir
  if (cached && !cached.posterUrl && cached.imdbId) {
    if (tmdbEnabled) {
      const foundTmdbId = await findTmdbIdByImdbId(cached.imdbId);
      if (foundTmdbId) {
        const fresh = await fetchTmdbMovieDetail(foundTmdbId);
        if (fresh) {
          const enriched = await prisma.movieCache.update({
            where: { id: cached.id },
            data: {
              title: fresh.title || cached.title,
              overview: fresh.overview || cached.overview,
              posterUrl: fresh.posterUrl || cached.posterUrl,
              backdropUrl: fresh.backdropUrl || cached.backdropUrl,
              castJson: JSON.stringify(fresh.cast),
              director: fresh.director || cached.director,
              trailersJson: JSON.stringify(fresh.trailers),
              providersJson: JSON.stringify(fresh.providers),
              dataSource: "TMDB",
              cachedAt: new Date(),
              expiresAt: new Date(Date.now() + CACHE_TTL_MS),
            },
          });
          return mapCacheToDTO(enriched);
        }
      }
    }

    const wikidataOk = await enrichSingleMovieById(cached.id).catch(() => false);
    if (wikidataOk) {
      const refreshed = await prisma.movieCache.findUnique({ where: { id: cached.id } });
      if (refreshed) {
        const dto = mapCacheToDTO(refreshed);
        if (dto.trailers.length === 0) {
          const resolved = await resolveAndCacheMovieTrailers(refreshed.id).catch(() => []);
          if (resolved.length > 0) {
            dto.trailers = resolved;
            if (!dto.backdropUrl) {
              dto.backdropUrl = `https://i.ytimg.com/vi/${resolved[0].key}/hqdefault.jpg`;
            }
          }
        }
        return dto;
      }
    }
  }

  const isExpired = cached ? cached.expiresAt.getTime() < Date.now() : true;
  if (cached && (!isExpired || !tmdbEnabled || cached.dataSource === "IMDB_DATASET")) {
    const dto = mapCacheToDTO(cached);
    if (dto.trailers.length === 0) {
      const resolved = await resolveAndCacheMovieTrailers(cached.id).catch(() => []);
      if (resolved.length > 0) {
        dto.trailers = resolved;
        if (!dto.backdropUrl) {
          dto.backdropUrl = `https://i.ytimg.com/vi/${resolved[0].key}/hqdefault.jpg`;
        }
      }
    }
    return dto;
  }

  if (tmdbEnabled && id < 1_000_000_000) {
    const fresh = await fetchTmdbMovieDetail(id);
    if (fresh) {
      if (fresh.imdbId && (await hasOmdbKey())) {
        const scores = await fetchOmdbScores(fresh.imdbId);
        if (scores?.imdbRating) fresh.imdbRating = scores.imdbRating;
        if (scores?.imdbVotes) fresh.imdbVotes = scores.imdbVotes;
        if (scores?.metacriticScore) fresh.metacriticScore = scores.metacriticScore;
      }
      return upsertMovieToCache(fresh, "TMDB");
    }
  }

  return cached ? mapCacheToDTO(cached) : null;
}

export async function getSimilarMovies(movie: MovieDTO): Promise<MovieDTO[]> {
  await ensureCatalogPopulated();

  if (movie.similarIds.length > 0) {
    const direct = await prisma.movieCache.findMany({
      where: { id: { in: movie.similarIds } },
      orderBy: { imdbRating: "desc" },
    });
    if (direct.length >= 3) {
      return direct.slice(0, 4).map(mapCacheToDTO);
    }
  }

  const primaryGenre = movie.genres[0];
  const isSeries = movie.mediaType === "SERIES" || movie.mediaType === "MINI_SERIES";
  const candidates = await prisma.movieCache.findMany({
    where: {
      id: { not: movie.id },
      mediaType: isSeries ? { in: ["SERIES", "MINI_SERIES"] } : "MOVIE",
      imdbVotes: { gte: 3000 },
      posterUrl: { not: "" },
      ...(primaryGenre ? { genresJson: { contains: `"${primaryGenre}"` } } : {}),
    },
    orderBy: [{ popularity: "desc" }, { imdbRating: "desc" }],
    take: 40,
  });

  const scored = candidates
    .map(mapCacheToDTO)
    .map((candidate) => {
      const overlap = candidate.genres.filter((g) => movie.genres.includes(g)).length;
      const moodOverlap = candidate.moodTags.filter((t) =>
        movie.moodTags.includes(t)
      ).length;
      const hasPosterBonus = candidate.posterUrl ? 2 : 0;
      return {
        candidate,
        score: overlap * 3 + moodOverlap * 2 + candidate.imdbRating * 0.25 + hasPosterBonus,
      };
    })
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, 4).map((s) => s.candidate);
}

const MOOD_REASON_MAP: Record<string, string> = {
  "zihin-acici": "Zihin açıcı kurgusu ve şaşırtıcı detaylarıyla tam aradığın tonda",
  gerilimli: "Yüksek tansiyonlu temposuyla baştan sona koltuğa çiviliyor",
  duygusal: "Derin karakter gelişimi ve güçlü duygusal etkisiyle iz bırakıyor",
  eglenceli: "Yüksek enerjisi ve keyifli anlatımıyla modunu anında yükseltiyor",
  epiks: "Görkemli atmosferi ve sinematik ölçeğiyle unutulmaz bir deneyim",
  karanlik: "Karanlık, gizemli ve etkileyici atmosferiyle öne çıkıyor",
};

const AUDIENCE_REASON_MAP: Record<string, string> = {
  tek: "Tek başına odaklanarak izlemek için harika bir seçim",
  arkadas: "Arkadaşlarla izleyip sonrasında üzerine uzun uzun konuşmalık",
  aile: "Ailece keyifle izlenebilecek dengeli bir içerik",
};

export interface WizardInput {
  mood: string;
  maxRuntime: "any" | "short" | "medium" | "long";
  minImdb: number;
  audience: "tek" | "arkadas" | "aile";
  genres?: string[];
  era?: "any" | "recent" | "2020s" | "2015s" | "classics";
  discoveryMode?: "popular" | "hidden_gems" | "surprise";
  mediaPreference?: "movie" | "series" | "mini" | "all";
  excludeIds?: number[];
  limit?: number;
  seed?: number;
}

const ERA_LABELS: Record<string, string> = {
  recent: "2023–2026 güncel vizyon seçkisinden",
  "2020s": "2020'lerin öne çıkan yapımlarından",
  "2015s": "2015–2019 döneminin sevilen filmlerinden",
  classics: "Unutulmaz klasikler arasından",
};

function seededNoise(movieId: number, seed: number): number {
  const x = Math.sin((movieId * 9301 + (seed + 1) * 49297) % 233280) * 10000;
  return x - Math.floor(x);
}

export async function recommendForWizard(
  input: WizardInput
): Promise<{ recommendations: WizardRecommendation[]; totalCandidates: number }> {
  await ensureCatalogPopulated();

  const era = input.era ?? "any";
  const discoveryMode = input.discoveryMode ?? "popular";
  const genres = input.genres ?? [];
  const excludeIds = input.excludeIds ?? [];
  const limit = Math.min(6, Math.max(1, input.limit ?? 3));
  const seed = input.seed ?? 0;

  const andClauses: Prisma.MovieCacheWhereInput[] = [
    { posterUrl: { not: "" } },
    { dataSource: { in: ["CURATED", "ENRICHED", "TMDB"] } },
    { imdbRating: { gte: Math.max(5.5, input.minImdb - 0.5) } },
  ];

  const mediaPref = input.mediaPreference ?? "movie";
  if (mediaPref === "movie") {
    andClauses.push({ mediaType: "MOVIE" });
  } else if (mediaPref === "series") {
    andClauses.push({ mediaType: { in: ["SERIES", "MINI_SERIES"] } });
  } else if (mediaPref === "mini") {
    andClauses.push({ mediaType: "MINI_SERIES" });
  }

  if (excludeIds.length > 0) {
    andClauses.push({ id: { notIn: excludeIds } });
  }

  if (discoveryMode === "hidden_gems") {
    andClauses.push({ imdbVotes: { gte: 2000, lte: 140000 } });
  } else {
    andClauses.push({ imdbVotes: { gte: 5000 } });
  }

  if (era === "recent") {
    andClauses.push({ releaseYear: { gte: 2023 } });
  } else if (era === "2020s") {
    andClauses.push({ releaseYear: { gte: 2020 } });
  } else if (era === "2015s") {
    andClauses.push({ releaseYear: { gte: 2015, lte: 2019 } });
  } else if (era === "classics") {
    andClauses.push({ releaseYear: { lte: 2014 } });
  }

  if (genres.length > 0) {
    andClauses.push({
      OR: genres.map((g) => ({ genresJson: { contains: `"${g}"` } })),
    });
  }

  const where: Prisma.MovieCacheWhereInput = { AND: andClauses };

  const [totalCandidates, rows] = await Promise.all([
    prisma.movieCache.count({ where }),
    prisma.movieCache.findMany({
      where,
      orderBy:
        discoveryMode === "hidden_gems"
          ? [{ imdbRating: "desc" }, { communityRating: "desc" }]
          : [{ popularity: "desc" }, { imdbRating: "desc" }],
      take: 350,
    }),
  ]);

  // Çok dar filtrede sonuç boş kalırsa tür/oy sınırını esneterek yedek havuz çek
  const effectiveRows =
    rows.length > 0
      ? rows
      : await prisma.movieCache.findMany({
          where: {
            posterUrl: { not: "" },
            dataSource: { in: ["CURATED", "ENRICHED", "TMDB"] },
            ...(excludeIds.length > 0 ? { id: { notIn: excludeIds } } : {}),
            imdbRating: { gte: Math.max(5.5, input.minImdb - 1.0) },
          },
          orderBy: [{ imdbRating: "desc" }, { popularity: "desc" }],
          take: 150,
        });

  const movies = effectiveRows.map(mapCacheToDTO);

  const scored = movies.map((movie) => {
    let score = 0;
    const reasons: string[] = [];

    if (movie.moodTags.includes(input.mood)) {
      score += 36;
      reasons.push(MOOD_REASON_MAP[input.mood] ?? "Seçtiğin ruh haline birebir uyuyor");
    }

    if (genres.length > 0) {
      const matchedGenres = movie.genres.filter((g) => genres.includes(g));
      if (matchedGenres.length > 0) {
        score += 18 + matchedGenres.length * 8;
        reasons.push(`${matchedGenres.join(" & ")} türünde tam aradığın çizgide`);
      }
    }

    if (movie.audience.includes(input.audience)) {
      score += 18;
      reasons.push(AUDIENCE_REASON_MAP[input.audience]);
    }

    if (movie.imdbRating >= input.minImdb) {
      score += 16;
      reasons.push(
        `IMDb ${movie.imdbRating.toFixed(1)} puanıyla kalite beklentini karşılıyor`
      );
    } else {
      score -= 14;
    }

    const runtimeMatches =
      input.maxRuntime === "any" ||
      (input.maxRuntime === "short" && movie.runtime <= 110) ||
      (input.maxRuntime === "medium" && movie.runtime > 100 && movie.runtime <= 145) ||
      (input.maxRuntime === "long" && movie.runtime >= 140);

    if (runtimeMatches) {
      score += 12;
      if (input.maxRuntime !== "any") {
        reasons.push(`${movie.runtime} dakikalık süresiyle zaman planına tam uyuyor`);
      }
    } else {
      score -= 10;
    }

    if (era !== "any" && ERA_LABELS[era]) {
      score += 6;
      reasons.push(`${movie.releaseYear} yapımı — ${ERA_LABELS[era]}`);
    }

    if (discoveryMode === "hidden_gems") {
      score += 10;
      reasons.push("Gözden kaçmış yüksek puanlı bir gizli cevher");
    }

    if (movie.communityRating >= 8.0 && movie.commentCount >= 3) {
      score += 5;
      reasons.push(
        `FilmRehberi topluluğundan ${movie.communityRating.toFixed(1)}/10 puan aldı`
      );
    }

    score += movie.imdbRating * 1.1;

    // Yenileme/Sürpriz modunda aynı ilk 3'e takılmamak için kontrollü çeşitlilik ekle
    const diversityWeight =
      discoveryMode === "surprise" ? 28 : seed > 0 ? 12 : 4;
    const rankScore = score + seededNoise(movie.id, seed) * diversityWeight;

    const matchScore = Math.min(99, Math.max(68, Math.round(score)));
    const uniqueReasons = Array.from(new Set(reasons));
    if (uniqueReasons.length === 0) {
      uniqueReasons.push(
        `IMDb ${movie.imdbRating.toFixed(1)} puanı ve ${movie.genres.slice(0, 2).join(" / ")} atmosferiyle güçlü bir tercih`
      );
    }

    return {
      movie,
      matchScore,
      rankScore,
      reasons: uniqueReasons.slice(0, 3),
    };
  });

  scored.sort((a, b) => b.rankScore - a.rankScore);

  return {
    recommendations: scored.slice(0, limit).map(({ movie, matchScore, reasons }) => ({
      movie,
      matchScore,
      reasons,
    })),
    totalCandidates: totalCandidates || effectiveRows.length,
  };
}

/**
 * Bir filmdeki yorumlar değiştikten sonra topluluk ortalama puanını ve yorum sayısını günceller.
 */
export async function recalculateMovieCommunityStats(movieId: number): Promise<void> {
  const comments = await prisma.comment.findMany({
    where: { movieId, isHidden: false },
    select: { rating: true, parentId: true },
  });

  const rated = comments.filter((c) => c.parentId === null && c.rating !== null);
  const avg =
    rated.length > 0
      ? Number(
          (
            rated.reduce((sum, c) => sum + (c.rating ?? 0), 0) / rated.length
          ).toFixed(1)
        )
      : 0;

  await prisma.movieCache.update({
    where: { id: movieId },
    data: {
      commentCount: comments.length,
      communityRating: avg,
    },
  });
}
