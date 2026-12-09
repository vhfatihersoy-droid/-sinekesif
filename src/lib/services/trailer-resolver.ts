import { prisma } from "@/lib/db";
import { safeJsonParse } from "@/lib/utils";
import {
  fetchTmdbMovieDetail,
  findTmdbIdByImdbId,
  hasTmdbKey,
} from "@/lib/services/tmdb";
import type { TrailerItem } from "@/types/movie";

interface OEmbedResponse {
  title?: string;
  author_name?: string;
}

const inFlightResolutions = new Map<number, Promise<TrailerItem[]>>();

async function validateYoutubeEmbed(
  videoId: string
): Promise<OEmbedResponse | null> {
  try {
    const res = await fetch(
      `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}&format=json`,
      {
        signal: AbortSignal.timeout(4000),
        cache: "no-store",
      }
    );
    if (!res.ok) return null;
    return (await res.json()) as OEmbedResponse;
  } catch {
    return null;
  }
}

function scoreCandidate(
  oembed: OEmbedResponse,
  title: string,
  originalTitle: string,
  releaseYear: number
): number {
  const videoTitle = (oembed.title ?? "").toLowerCase();
  const author = (oembed.author_name ?? "").toLowerCase();
  let score = 0;

  if (videoTitle.includes("official trailer") || videoTitle.includes("resmi fragman")) {
    score += 40;
  } else if (videoTitle.includes("trailer") || videoTitle.includes("fragman")) {
    score += 28;
  } else if (videoTitle.includes("teaser") || videoTitle.includes("tanıtım")) {
    score += 18;
  }

  // Yanlış türdeki videoları (inceleme, tepki, sahne arkası, full movie) aşağı çek
  if (
    /\b(reaction|review|ending explained|breakdown|full movie|soundtrack|theme song|ost|behind the scenes)\b/i.test(
      videoTitle
    )
  ) {
    score -= 40;
  }

  const normalizedOrig = originalTitle.toLowerCase().replace(/[^a-z0-9\s]/g, "").trim();
  const normalizedTr = title.toLowerCase().replace(/[^a-z0-9çğıöşü\s]/gi, "").trim();
  if (normalizedOrig.length >= 3 && videoTitle.includes(normalizedOrig)) {
    score += 25;
  } else if (normalizedTr.length >= 3 && videoTitle.includes(normalizedTr)) {
    score += 25;
  } else {
    // Anahtar kelimelerin eşleşme oranı
    const words = normalizedOrig.split(/\s+/).filter((w) => w.length >= 3);
    const matched = words.filter((w) => videoTitle.includes(w)).length;
    if (words.length > 0) score += Math.round((matched / words.length) * 20);
  }

  if (videoTitle.includes(String(releaseYear))) {
    score += 10;
  }

  // Resmi stüdyo / fragman kanallarına öncelik ver
  if (
    /(netflix|warner|sony|universal|paramount|disney|marvel|a24|lionsgate|20th century|focus features|mgm|apple tv|prime video|rotten tomatoes trailers|ign|movieclips|trailers)/i.test(
      author
    )
  ) {
    score += 15;
  }

  return score;
}

async function searchYoutubeTrailer(
  title: string,
  originalTitle: string,
  releaseYear: number
): Promise<TrailerItem[]> {
  const baseTitle = (originalTitle || title).trim();
  const query = `${baseTitle} ${releaseYear} official trailer`;

  try {
    const res = await fetch(
      `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`,
      {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
          "Accept-Language": "en-US,en;q=0.9",
        },
        signal: AbortSignal.timeout(6000),
        cache: "no-store",
      }
    );
    if (!res.ok) return [];

    const html = await res.text();
    const matches = Array.from(
      html.matchAll(/"videoId":"([a-zA-Z0-9_-]{11})"/g)
    ).map((m) => m[1]);
    const uniqueIds = Array.from(new Set(matches)).slice(0, 6);
    if (uniqueIds.length === 0) return [];

    // İlk adayları oEmbed ile paralel doğrula (hem var olduğunu hem gömülebilir olduğunu kanıtlar)
    const validated = await Promise.all(
      uniqueIds.map(async (id) => {
        const info = await validateYoutubeEmbed(id);
        if (!info) return null;
        return {
          id,
          info,
          score: scoreCandidate(info, title, originalTitle, releaseYear),
        };
      })
    );

    const ranked = validated
      .filter((x): x is NonNullable<typeof x> => Boolean(x))
      .sort((a, b) => b.score - a.score);

    if (ranked.length === 0) return [];

    const best = ranked.slice(0, 2).filter((item, idx) => idx === 0 || item.score >= 35);
    return best.map((item, idx) => ({
      key: item.id,
      name: idx === 0 ? "Resmi Fragman" : "Fragman 2",
      type:
        /teaser/i.test(item.info.title ?? "") && idx > 0
          ? "Ön Tanıtım"
          : "Fragman",
      site: "YouTube" as const,
    }));
  } catch (err) {
    console.warn("[Trailer Resolver] YouTube araması başarısız:", err);
    return [];
  }
}

/**
 * Bir filmin gömülebilir YouTube fragmanını otomatik bulur, doğrular ve MovieCache'e kaydeder.
 * Zaten kayıtlı fragmanı varsa doğrudan onu döner.
 */
export async function resolveAndCacheMovieTrailers(
  movieId: number
): Promise<TrailerItem[]> {
  const existingPromise = inFlightResolutions.get(movieId);
  if (existingPromise) return existingPromise;

  const task = (async () => {
    const movie = await prisma.movieCache.findUnique({
      where: { id: movieId },
      select: {
        id: true,
        imdbId: true,
        title: true,
        originalTitle: true,
        releaseYear: true,
        trailersJson: true,
        backdropUrl: true,
      },
    });
    if (!movie) return [];

    const cached = safeJsonParse<TrailerItem[]>(movie.trailersJson, []);
    if (cached.length > 0) return cached;

    let resolved: TrailerItem[] = [];

    // 1. TMDB anahtarı varsa önce resmi TMDB videolarını dene
    if (movie.imdbId && (await hasTmdbKey())) {
      const tmdbId = await findTmdbIdByImdbId(movie.imdbId);
      if (tmdbId) {
        const detail = await fetchTmdbMovieDetail(tmdbId);
        if (detail && detail.trailers.length > 0) {
          resolved = detail.trailers;
        }
      }
    }

    // 2. TMDB yoksa/boşsa ücretsiz YouTube + oEmbed doğrulamasıyla resmi fragmanı bul
    if (resolved.length === 0) {
      resolved = await searchYoutubeTrailer(
        movie.title,
        movie.originalTitle,
        movie.releaseYear
      );
    }

    if (resolved.length > 0) {
      await prisma.movieCache.update({
        where: { id: movie.id },
        data: {
          trailersJson: JSON.stringify(resolved),
          ...(!movie.backdropUrl
            ? {
                backdropUrl: `https://i.ytimg.com/vi/${resolved[0].key}/hqdefault.jpg`,
              }
            : {}),
          cachedAt: new Date(),
        },
      });
    }

    return resolved;
  })();

  inFlightResolutions.set(movieId, task);
  try {
    return await task;
  } finally {
    inFlightResolutions.delete(movieId);
  }
}
