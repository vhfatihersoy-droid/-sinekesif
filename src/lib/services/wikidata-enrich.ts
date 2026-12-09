import { prisma } from "@/lib/db";
import type { CastMember, TrailerItem } from "@/types/movie";

const USER_AGENT = "SineKesif/1.0 (https://sinekesif.local; movie-catalog-enrichment)";
const WIKIDATA_SPARQL_URL = "https://query.wikidata.org/sparql";

interface WikidataMovieInfo {
  imdbId: string;
  titleTr?: string;
  director?: string;
  cast: string[];
  youtubeKeys: string[];
  wikiTrTitle?: string;
  wikiEnTitle?: string;
}

interface WikiPageResult {
  posterUrl?: string;
  extract?: string;
}

async function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function extractWikiTitle(articleUrl?: string): string | undefined {
  if (!articleUrl) return undefined;
  const idx = articleUrl.indexOf("/wiki/");
  if (idx === -1) return undefined;
  try {
    return decodeURIComponent(articleUrl.slice(idx + 6)).replace(/_/g, " ");
  } catch {
    return articleUrl.slice(idx + 6).replace(/_/g, " ");
  }
}

function cleanTurkishTitle(raw?: string): string | undefined {
  if (!raw) return undefined;
  const cleaned = raw
    .replace(/\s*\((?:[^)]*film[^)]*|dizi)\)\s*$/i, "")
    .trim();
  return cleaned.length > 0 ? cleaned : undefined;
}

/**
 * Verilen IMDb ID listesi (max ~45-50 adet) için tek sorguda Wikidata'dan
 * Türkçe başlık, yönetmen, oyuncular, YouTube fragman anahtarları ve Wikipedia bağlantıları çeker.
 */
async function fetchWikidataBatch(
  imdbIds: string[]
): Promise<Map<string, WikidataMovieInfo>> {
  const result = new Map<string, WikidataMovieInfo>();
  if (imdbIds.length === 0) return result;

  const valuesClause = imdbIds.map((id) => `"${id}"`).join(" ");
  const query = `
    SELECT ?imdb ?itemLabel ?directorLabel ?castLabel ?yt ?trArticle ?enArticle WHERE {
      VALUES ?imdb { ${valuesClause} }
      ?item wdt:P345 ?imdb .
      OPTIONAL { ?item wdt:P57 ?director . }
      OPTIONAL { ?item wdt:P161 ?cast . }
      OPTIONAL { ?item wdt:P1651 ?yt . }
      OPTIONAL {
        ?trArticle schema:about ?item ;
                   schema:isPartOf <https://tr.wikipedia.org/> .
      }
      OPTIONAL {
        ?enArticle schema:about ?item ;
                   schema:isPartOf <https://en.wikipedia.org/> .
      }
      SERVICE wikibase:label { bd:serviceParam wikibase:language "tr,en". }
    }
  `;

  try {
    const res = await fetch(WIKIDATA_SPARQL_URL, {
      method: "POST",
      headers: {
        Accept: "application/sparql-results+json",
        "Content-Type": "application/x-www-form-urlencoded",
        "User-Agent": USER_AGENT,
      },
      body: new URLSearchParams({ query }).toString(),
      cache: "no-store",
    });

    if (!res.ok) return result;

    const json = (await res.json()) as {
      results?: {
        bindings?: Record<string, { value: string; "xml:lang"?: string }>[];
      };
    };

    for (const row of json.results?.bindings ?? []) {
      const imdbId = row.imdb?.value;
      if (!imdbId) continue;

      let entry = result.get(imdbId);
      if (!entry) {
        entry = {
          imdbId,
          cast: [],
          youtubeKeys: [],
        };
        result.set(imdbId, entry);
      }

      if (row.itemLabel?.value && row.itemLabel["xml:lang"] === "tr" && !entry.titleTr) {
        entry.titleTr = row.itemLabel.value;
      }
      if (
        row.directorLabel?.value &&
        !/^Q\d+$/.test(row.directorLabel.value) &&
        !entry.director
      ) {
        entry.director = row.directorLabel.value;
      }
      if (
        row.castLabel?.value &&
        !/^Q\d+$/.test(row.castLabel.value) &&
        entry.cast.length < 6 &&
        !entry.cast.includes(row.castLabel.value)
      ) {
        entry.cast.push(row.castLabel.value);
      }
      if (
        row.yt?.value &&
        /^[a-zA-Z0-9_-]{11}$/.test(row.yt.value) &&
        entry.youtubeKeys.length < 3 &&
        !entry.youtubeKeys.includes(row.yt.value)
      ) {
        entry.youtubeKeys.push(row.yt.value);
      }
      if (row.trArticle?.value && !entry.wikiTrTitle) {
        entry.wikiTrTitle = extractWikiTitle(row.trArticle.value);
      }
      if (row.enArticle?.value && !entry.wikiEnTitle) {
        entry.wikiEnTitle = extractWikiTitle(row.enArticle.value);
      }
    }
  } catch (err) {
    console.warn("[Wikidata Enrich] SPARQL batch hatası:", err);
  }

  return result;
}

/**
 * Wikipedia REST/Action API ile 20-35 filmin özetini ve resmi afişini tek istekte çeker.
 */
async function fetchWikipediaBatch(
  lang: "tr" | "en",
  titles: string[]
): Promise<Map<string, WikiPageResult>> {
  const map = new Map<string, WikiPageResult>();
  const unique = Array.from(new Set(titles.filter(Boolean)));
  if (unique.length === 0) return map;

  // Wikipedia prop=extracts limit 20 per batch for reliable full extracts
  const chunkSize = 20;
  for (let i = 0; i < unique.length; i += chunkSize) {
    const chunk = unique.slice(i, i + chunkSize);
    const url = new URL(`https://${lang}.wikipedia.org/w/api.php`);
    url.searchParams.set("action", "query");
    url.searchParams.set("format", "json");
    url.searchParams.set("prop", "pageimages|extracts");
    url.searchParams.set("pilicense", "any");
    url.searchParams.set("pithumbsize", "500");
    url.searchParams.set("exintro", "1");
    url.searchParams.set("explaintext", "1");
    url.searchParams.set("exsentences", "3");
    url.searchParams.set("exlimit", "max");
    url.searchParams.set("redirects", "1");
    url.searchParams.set("titles", chunk.join("|"));

    try {
      const res = await fetch(url.toString(), {
        headers: { "User-Agent": USER_AGENT },
        cache: "no-store",
      });
      if (!res.ok) continue;

      const data = (await res.json()) as {
        query?: {
          normalized?: { from: string; to: string }[];
          redirects?: { from: string; to: string }[];
          pages?: Record<
            string,
            {
              title?: string;
              missing?: string;
              thumbnail?: { source?: string };
              extract?: string;
            }
          >;
        };
      };

      const pagesByTitle = new Map<string, WikiPageResult>();
      for (const page of Object.values(data.query?.pages ?? {})) {
        if (!page.title || page.missing !== undefined) continue;
        const cleanUrl = page.thumbnail?.source
          ? page.thumbnail.source.split("?")[0]
          : undefined;
        // SVG/ikon veya alakasız küçük logoları poster olarak alma
        const validPoster =
          cleanUrl &&
          !cleanUrl.endsWith(".svg") &&
          !cleanUrl.includes("Commons-logo") &&
          !cleanUrl.includes("Flag_of_")
            ? cleanUrl
            : undefined;

        const cleanExtract = page.extract?.replace(/\s+/g, " ").trim();
        pagesByTitle.set(page.title, {
          posterUrl: validPoster,
          extract: cleanExtract && cleanExtract.length >= 45 ? cleanExtract : undefined,
        });
      }

      // Normalize + redirect zincirini çözerek orijinal anahtarlarla eşle
      const normMap = new Map<string, string>();
      for (const n of data.query?.normalized ?? []) normMap.set(n.from, n.to);
      const redirMap = new Map<string, string>();
      for (const r of data.query?.redirects ?? []) redirMap.set(r.from, r.to);

      for (const reqTitle of chunk) {
        const t1 = normMap.get(reqTitle) ?? reqTitle;
        const t2 = redirMap.get(t1) ?? t1;
        const hit = pagesByTitle.get(t2) ?? pagesByTitle.get(t1);
        if (hit) map.set(reqTitle, hit);
      }
    } catch (err) {
      console.warn(`[Wikipedia ${lang}] batch hatası:`, err);
    }
  }

  return map;
}

/**
 * Tek bir IMDb filmini anında zenginleştirir (ör. kullanıcı detay sayfasına tıkladığında).
 */
export async function enrichSingleMovieById(movieId: number): Promise<boolean> {
  const movie = await prisma.movieCache.findUnique({ where: { id: movieId } });
  if (!movie || !movie.imdbId) return false;

  const wdMap = await fetchWikidataBatch([movie.imdbId]);
  const wd = wdMap.get(movie.imdbId);
  if (!wd) return false;

  const [trWiki, enWiki] = await Promise.all([
    wd.wikiTrTitle ? fetchWikipediaBatch("tr", [wd.wikiTrTitle]) : Promise.resolve(new Map()),
    wd.wikiEnTitle ? fetchWikipediaBatch("en", [wd.wikiEnTitle]) : Promise.resolve(new Map()),
  ]);

  const trInfo = wd.wikiTrTitle ? trWiki.get(wd.wikiTrTitle) : undefined;
  const enInfo = wd.wikiEnTitle ? enWiki.get(wd.wikiEnTitle) : undefined;

  const posterUrl = movie.posterUrl || enInfo?.posterUrl || trInfo?.posterUrl || "";
  const trailers: TrailerItem[] = wd.youtubeKeys.map((key, idx) => ({
    key,
    name: idx === 0 ? "Resmi Fragman" : `Fragman ${idx + 1}`,
    type: "Fragman",
    site: "YouTube",
  }));
  const backdropUrl =
    movie.backdropUrl ||
    (trailers[0] ? `https://i.ytimg.com/vi/${trailers[0].key}/hqdefault.jpg` : "") ||
    posterUrl;

  // Yalnızca Türkçe Wikipedia özetini kullan; İngilizce özet asla kaydedilmez
  const overview = trInfo?.extract || movie.overview;
  const localizedTitle =
    cleanTurkishTitle(wd.titleTr) ||
    cleanTurkishTitle(wd.wikiTrTitle) ||
    cleanTurkishTitle(movie.title) ||
    movie.title;
  const cast: CastMember[] = wd.cast.map((name) => ({
    name,
    character: "Oyuncu",
  }));

  if (!posterUrl && !trInfo?.extract && trailers.length === 0) {
    return false;
  }

  await prisma.movieCache.update({
    where: { id: movie.id },
    data: {
      title: localizedTitle,
      overview,
      posterUrl,
      backdropUrl,
      director: wd.director || movie.director,
      ...(cast.length > 0 ? { castJson: JSON.stringify(cast) } : {}),
      ...(trailers.length > 0 ? { trailersJson: JSON.stringify(trailers) } : {}),
      dataSource: posterUrl ? "ENRICHED" : movie.dataSource,
      cachedAt: new Date(),
    },
  });

  return true;
}

export interface BulkEnrichResult {
  attempted: number;
  enriched: number;
  withPoster: number;
  withTrailer: number;
  durationSec: number;
}

/**
 * Veritabanındaki en popüler ve en yüksek oy alan afişsiz IMDb filmlerini
 * toplu halde Wikidata + Wikipedia üzerinden afiş, Türkçe/İngilizce özet, yönetmen,
 * oyuncu kadrosu ve YouTube fragmanı ile zenginleştirir.
 */
export async function enrichTopImdbMovies(options: {
  limit?: number;
  minVotes?: number;
  releaseYear?: number;
  onProgress?: (msg: string) => void;
} = {}): Promise<BulkEnrichResult> {
  const start = Date.now();
  const limit = options.limit ?? 350;
  const minVotes = options.minVotes ?? 15000;

  const candidates = await prisma.movieCache.findMany({
    where: {
      dataSource: "IMDB_DATASET",
      posterUrl: "",
      imdbId: { not: null },
      imdbVotes: { gte: minVotes },
      ...(options.releaseYear ? { releaseYear: options.releaseYear } : {}),
    },
    orderBy: [{ imdbVotes: "desc" }, { imdbRating: "desc" }],
    take: limit,
    select: {
      id: true,
      imdbId: true,
      title: true,
      overview: true,
      director: true,
    },
  });

  let enriched = 0;
  let withPoster = 0;
  let withTrailer = 0;
  const batchSize = 35;

  for (let i = 0; i < candidates.length; i += batchSize) {
    const slice = candidates.slice(i, i + batchSize);
    const imdbIds = slice
      .map((c) => c.imdbId)
      .filter((id): id is string => Boolean(id));

    const wdMap = await fetchWikidataBatch(imdbIds);

    const trTitles: string[] = [];
    const enTitles: string[] = [];
    for (const wd of wdMap.values()) {
      if (wd.wikiTrTitle) trTitles.push(wd.wikiTrTitle);
      if (wd.wikiEnTitle) enTitles.push(wd.wikiEnTitle);
    }

    const [trWikiMap, enWikiMap] = await Promise.all([
      fetchWikipediaBatch("tr", trTitles),
      fetchWikipediaBatch("en", enTitles),
    ]);

    for (const movie of slice) {
      if (!movie.imdbId) continue;
      const wd = wdMap.get(movie.imdbId);
      if (!wd) continue;

      const trInfo = wd.wikiTrTitle ? trWikiMap.get(wd.wikiTrTitle) : undefined;
      const enInfo = wd.wikiEnTitle ? enWikiMap.get(wd.wikiEnTitle) : undefined;

      const posterUrl = enInfo?.posterUrl || trInfo?.posterUrl || "";
      const trailers: TrailerItem[] = wd.youtubeKeys.map((key, idx) => ({
        key,
        name: idx === 0 ? "Resmi Fragman" : `Fragman ${idx + 1}`,
        type: "Fragman",
        site: "YouTube",
      }));
      const backdropUrl =
        (trailers[0] ? `https://i.ytimg.com/vi/${trailers[0].key}/hqdefault.jpg` : "") ||
        posterUrl;

      // Yalnızca Türkçe Wikipedia özetini kullan; İngilizce özet asla kaydedilmez
      const overview = trInfo?.extract || movie.overview;
      const localizedTitle =
        cleanTurkishTitle(wd.titleTr) ||
        cleanTurkishTitle(wd.wikiTrTitle) ||
        cleanTurkishTitle(movie.title) ||
        movie.title;
      const cast: CastMember[] = wd.cast.map((name) => ({
        name,
        character: "Oyuncu",
      }));

      // Sadece gerçekten afişi veya Türkçe açıklaması zenginleşenleri güncelle
      const hasRichData = Boolean(posterUrl && (trInfo?.extract || movie.overview));
      if (!posterUrl && !trInfo?.extract && trailers.length === 0) {
        continue;
      }

      await prisma.movieCache.update({
        where: { id: movie.id },
        data: {
          title: localizedTitle,
          overview,
          ...(posterUrl ? { posterUrl } : {}),
          ...(backdropUrl ? { backdropUrl } : {}),
          ...(wd.director ? { director: wd.director } : {}),
          ...(cast.length > 0 ? { castJson: JSON.stringify(cast) } : {}),
          ...(trailers.length > 0 ? { trailersJson: JSON.stringify(trailers) } : {}),
          ...(hasRichData ? { dataSource: "ENRICHED" } : {}),
          cachedAt: new Date(),
        },
      });

      enriched++;
      if (posterUrl) withPoster++;
      if (trailers.length > 0) withTrailer++;
    }

    options.onProgress?.(
      `İşlenen: ${Math.min(i + batchSize, candidates.length)}/${candidates.length} | Zenginleşen: ${enriched} (Afişli: ${withPoster}, Fragmanlı: ${withTrailer})`
    );

    if (i + batchSize < candidates.length) {
      await sleep(350);
    }
  }

  return {
    attempted: candidates.length,
    enriched,
    withPoster,
    withTrailer,
    durationSec: Number(((Date.now() - start) / 1000).toFixed(1)),
  };
}
