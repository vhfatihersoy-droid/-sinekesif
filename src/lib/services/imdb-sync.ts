import fs from "node:fs";
import zlib from "node:zlib";
import readline from "node:readline";
import { Readable } from "node:stream";
import { prisma } from "@/lib/db";
import { enrichTopImdbMovies } from "@/lib/services/wikidata-enrich";

const IMDB_RATINGS_URL = "https://datasets.imdbws.com/title.ratings.tsv.gz";
const IMDB_BASICS_URL = "https://datasets.imdbws.com/title.basics.tsv.gz";

const IMDB_ID_OFFSET = 1_000_000_000;

const IMDB_GENRE_TR: Record<string, string> = {
  Action: "Aksiyon",
  Adventure: "Macera",
  Animation: "Animasyon",
  Biography: "Tarih",
  Comedy: "Komedi",
  Crime: "Suç",
  Documentary: "Dram",
  Drama: "Dram",
  Family: "Macera",
  Fantasy: "Fantastik",
  "Film-Noir": "Suç",
  History: "Tarih",
  Horror: "Korku",
  Music: "Dram",
  Musical: "Romantik",
  Mystery: "Gizem",
  Romance: "Romantik",
  "Sci-Fi": "Bilim Kurgu",
  Sport: "Dram",
  Thriller: "Gerilim",
  War: "Tarih",
  Western: "Macera",
};

export interface ImdbSyncOptions {
  yearFrom?: number;
  yearTo?: number;
  minVotes?: number;
  source?: string;
  skipAutoEnrich?: boolean;
  localRatingsPath?: string;
  localBasicsPath?: string;
}

export interface ImdbSyncResult {
  jobId: string;
  moviesScanned: number;
  moviesInserted: number;
  moviesUpdated: number;
  yearFrom: number;
  yearTo: number;
  minVotes: number;
  durationSec: number;
}

let activeSyncPromise: Promise<ImdbSyncResult> | null = null;

export function isImdbSyncRunning(): boolean {
  return activeSyncPromise !== null;
}

function mapGenresToTurkish(rawGenres: string): string[] {
  if (!rawGenres || rawGenres === "\\N") return ["Dram"];
  const mapped = rawGenres
    .split(",")
    .map((g) => IMDB_GENRE_TR[g.trim()])
    .filter((g): g is string => Boolean(g));
  const unique = Array.from(new Set(mapped));
  return unique.length > 0 ? unique.slice(0, 4) : ["Dram"];
}

function inferMoods(genres: string[]): string[] {
  const tags = new Set<string>();
  if (genres.includes("Bilim Kurgu") || genres.includes("Gizem")) tags.add("zihin-acici");
  if (genres.includes("Gerilim") || genres.includes("Korku")) tags.add("gerilimli");
  if (genres.includes("Dram") || genres.includes("Romantik")) tags.add("duygusal");
  if (genres.includes("Komedi") || genres.includes("Animasyon")) tags.add("eglenceli");
  if (genres.includes("Macera") || genres.includes("Fantastik") || genres.includes("Tarih")) {
    tags.add("epiks");
  }
  if (genres.includes("Suç") || genres.includes("Korku")) tags.add("karanlik");
  if (tags.size === 0) tags.add("duygusal");
  return Array.from(tags);
}

function inferAudience(genres: string[]): string[] {
  if (genres.includes("Animasyon")) return ["tek", "arkadas", "aile"];
  if (genres.includes("Korku")) return ["tek", "arkadas"];
  if (genres.includes("Komedi") || genres.includes("Macera")) {
    return ["tek", "arkadas", "aile"];
  }
  return ["tek", "arkadas"];
}

async function openGzipLineStream(
  url: string,
  localPath?: string
): Promise<readline.Interface> {
  const gunzip = zlib.createGunzip();

  if (localPath && fs.existsSync(localPath)) {
    const fileStream = fs.createReadStream(localPath);
    fileStream.on("error", (err) => gunzip.destroy(err));
    fileStream.pipe(gunzip);
    return readline.createInterface({
      input: gunzip,
      crlfDelay: Infinity,
    });
  }

  const res = await fetch(url, {
    headers: { "User-Agent": "SineKesif/1.0 (Official IMDb Dataset Sync)" },
    cache: "no-store",
  });
  if (!res.ok || !res.body) {
    throw new Error(`IMDb veri seti indirilemedi (${res.status}): ${url}`);
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const nodeReadable = Readable.fromWeb(res.body as any);
  nodeReadable.on("error", (err) => gunzip.destroy(err));
  nodeReadable.pipe(gunzip);

  return readline.createInterface({
    input: gunzip,
    crlfDelay: Infinity,
  });
}

interface ParsedImdbMovie {
  id: number;
  imdbId: string;
  title: string;
  originalTitle: string;
  overview: string;
  releaseYear: number;
  runtime: number;
  genresJson: string;
  imdbRating: number;
  imdbVotes: number;
  tmdbRating: number;
  popularity: number;
  moodTagsJson: string;
  audienceJson: string;
}

async function flushBatch(batch: ParsedImdbMovie[]): Promise<void> {
  if (batch.length === 0) return;

  const dbUrl = (process.env.DATABASE_URL || process.env.POSTGRES_PRISMA_URL || "").trim();
  const isPostgres = dbUrl.startsWith("postgres://") || dbUrl.startsWith("postgresql://");

  if (isPostgres) {
    const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 7);
    await prisma.$transaction(
      batch.map((m) =>
        prisma.movieCache.upsert({
          where: { imdbId: m.imdbId },
          create: {
            id: m.id,
            imdbId: m.imdbId,
            title: m.title,
            originalTitle: m.originalTitle,
            overview: m.overview,
            releaseYear: m.releaseYear,
            runtime: m.runtime,
            posterUrl: "",
            backdropUrl: "",
            genresJson: m.genresJson,
            providersJson: "[]",
            castJson: "[]",
            director: "IMDb Kayıtlı",
            trailersJson: "[]",
            imdbRating: m.imdbRating,
            imdbVotes: m.imdbVotes,
            tmdbRating: m.tmdbRating,
            communityRating: 0,
            commentCount: 0,
            popularity: m.popularity,
            moodTagsJson: m.moodTagsJson,
            audienceJson: m.audienceJson,
            similarIdsJson: "[]",
            dataSource: "IMDB_DATASET",
            expiresAt,
          },
          update: {
            imdbRating: m.imdbRating,
            imdbVotes: m.imdbVotes,
            popularity: m.popularity,
            cachedAt: new Date(),
            expiresAt,
          },
        })
      )
    );
    return;
  }

  const nowIso = new Date().toISOString();
  const expiresIso = new Date(Date.now() + 1000 * 60 * 60 * 24 * 7).toISOString();

  // 40 satır x 21 parametre = 840 parametre (SQLite 999 limitinin güvenle altında)
  const chunkSize = 40;
  const statements: Promise<unknown>[] = [];

  for (let i = 0; i < batch.length; i += chunkSize) {
    const chunk = batch.slice(i, i + chunkSize);
    const placeholders: string[] = [];
    const values: unknown[] = [];

    for (const m of chunk) {
      placeholders.push(
        "(?, ?, ?, ?, ?, ?, ?, '', '', ?, '[]', '[]', 'IMDb Kayıtlı', '[]', ?, ?, ?, 0, 0, ?, ?, ?, '[]', 'IMDB_DATASET', ?, ?)"
      );
      values.push(
        m.id,
        m.imdbId,
        m.title,
        m.originalTitle,
        m.overview,
        m.releaseYear,
        m.runtime,
        m.genresJson,
        m.imdbRating,
        m.imdbVotes,
        m.tmdbRating,
        m.popularity,
        m.moodTagsJson,
        m.audienceJson,
        nowIso,
        expiresIso
      );
    }

    const sql = `
      INSERT INTO MovieCache (
        id, imdbId, title, originalTitle, overview, releaseYear, runtime,
        posterUrl, backdropUrl, genresJson, providersJson, castJson, director, trailersJson,
        imdbRating, imdbVotes, tmdbRating, communityRating, commentCount, popularity,
        moodTagsJson, audienceJson, similarIdsJson, dataSource, cachedAt, expiresAt
      ) VALUES ${placeholders.join(", ")}
      ON CONFLICT(imdbId) DO UPDATE SET
        imdbRating = excluded.imdbRating,
        imdbVotes = excluded.imdbVotes,
        popularity = CASE
          WHEN MovieCache.dataSource = 'CURATED' THEN MAX(MovieCache.popularity, excluded.popularity)
          ELSE excluded.popularity
        END,
        runtime = CASE
          WHEN MovieCache.runtime <= 0 THEN excluded.runtime
          ELSE MovieCache.runtime
        END,
        cachedAt = excluded.cachedAt,
        expiresAt = excluded.expiresAt
    `;

    statements.push(prisma.$executeRawUnsafe(sql, ...values));
  }

  for (const stmt of statements) {
    await stmt;
  }
}

/**
 * Resmi IMDb günlük veri setlerini (datasets.imdbws.com) akış (stream) halinde okuyarak
 * son 10 yılın filmlerini veritabanına ekler ve mevcut filmlerin IMDb puanlarını günceller.
 */
export async function syncOfficialImdbDataset(
  options: ImdbSyncOptions = {}
): Promise<ImdbSyncResult> {
  if (activeSyncPromise) {
    return activeSyncPromise;
  }

  const currentYear = new Date().getFullYear();
  const yearFrom = options.yearFrom ?? currentYear - 10;
  const yearTo = options.yearTo ?? currentYear;
  const minVotes = options.minVotes ?? 1000;
  const source = options.source ?? "IMDB_DATASET";

  activeSyncPromise = (async () => {
    const startTime = Date.now();
    const job = await prisma.syncJob.create({
      data: {
        source,
        status: "RUNNING",
        yearFrom,
        yearTo,
        minVotes,
      },
    });

    try {
      // 1. Mevcut imdbId'leri al (yeni eklenen vs güncellenen sayımı için)
      const existingRows = await prisma.movieCache.findMany({
        where: { imdbId: { not: null } },
        select: { imdbId: true },
      });
      const existingImdbIds = new Set(
        existingRows.map((r) => r.imdbId).filter((id): id is string => Boolean(id))
      );

      // 2. Resmi title.ratings.tsv.gz dosyasını akış halinde oku
      const ratingsMap = new Map<string, { rating: number; votes: number }>();
      const ratingsStream = await openGzipLineStream(
        IMDB_RATINGS_URL,
        options.localRatingsPath
      );
      let isHeader = true;

      for await (const line of ratingsStream) {
        if (isHeader) {
          isHeader = false;
          continue;
        }
        const tab1 = line.indexOf("\t");
        if (tab1 === -1) continue;
        const tab2 = line.indexOf("\t", tab1 + 1);
        if (tab2 === -1) continue;

        const votes = parseInt(line.slice(tab2 + 1), 10);
        if (!Number.isFinite(votes) || votes < minVotes) continue;

        const rating = parseFloat(line.slice(tab1 + 1, tab2));
        if (!Number.isFinite(rating) || rating <= 0) continue;

        const tconst = line.slice(0, tab1);
        ratingsMap.set(tconst, { rating, votes });
      }

      // 3. Resmi title.basics.tsv.gz dosyasını akış halinde oku ve son 10 yıl filmlerini filtrele
      const basicsStream = await openGzipLineStream(
        IMDB_BASICS_URL,
        options.localBasicsPath
      );
      let basicsHeader = true;
      let moviesScanned = 0;
      let moviesInserted = 0;
      let moviesUpdated = 0;
      const batch: ParsedImdbMovie[] = [];

      for await (const line of basicsStream) {
        if (basicsHeader) {
          basicsHeader = false;
          continue;
        }

        const cols = line.split("\t");
        if (cols.length < 9) continue;

        const [
          tconst,
          titleType,
          primaryTitle,
          originalTitle,
          isAdult,
          startYearRaw,
          ,
          runtimeRaw,
          genresRaw,
        ] = cols;

        if (titleType !== "movie" || isAdult === "1") continue;

        const releaseYear = parseInt(startYearRaw, 10);
        if (
          !Number.isFinite(releaseYear) ||
          releaseYear < yearFrom ||
          releaseYear > yearTo
        ) {
          continue;
        }

        moviesScanned++;

        const ratingInfo = ratingsMap.get(tconst);
        if (!ratingInfo) continue;

        const numericImdb = parseInt(tconst.slice(2), 10);
        if (!Number.isFinite(numericImdb) || numericImdb <= 0) continue;

        const runtimeParsed = parseInt(runtimeRaw, 10);
        const runtime =
          Number.isFinite(runtimeParsed) && runtimeParsed >= 40 && runtimeParsed <= 400
            ? runtimeParsed
            : 105;

        const genres = mapGenresToTurkish(genresRaw);
        const moods = inferMoods(genres);
        const audience = inferAudience(genres);
        const popularity = Number(
          (Math.log10(Math.max(10, ratingInfo.votes)) * ratingInfo.rating * 2.1).toFixed(2)
        );

        const safeTitle = primaryTitle && primaryTitle !== "\\N" ? primaryTitle : originalTitle;
        const safeOrig = originalTitle && originalTitle !== "\\N" ? originalTitle : safeTitle;

        const overview = `${releaseYear} yapımı ${genres.join(", ").toLocaleLowerCase("tr-TR")} filmi. IMDb'de ${ratingInfo.votes.toLocaleString("tr-TR")} kullanıcının oyuyla ${ratingInfo.rating.toFixed(1)}/10 puan almıştır.`;

        if (existingImdbIds.has(tconst)) {
          moviesUpdated++;
        } else {
          moviesInserted++;
          existingImdbIds.add(tconst);
        }

        batch.push({
          id: IMDB_ID_OFFSET + numericImdb,
          imdbId: tconst,
          title: safeTitle,
          originalTitle: safeOrig,
          overview,
          releaseYear,
          runtime,
          genresJson: JSON.stringify(genres),
          imdbRating: ratingInfo.rating,
          imdbVotes: ratingInfo.votes,
          tmdbRating: ratingInfo.rating,
          popularity,
          moodTagsJson: JSON.stringify(moods),
          audienceJson: JSON.stringify(audience),
        });

        if (batch.length >= 400) {
          await flushBatch(batch);
          batch.length = 0;
        }
      }

      if (batch.length > 0) {
        await flushBatch(batch);
        batch.length = 0;
      }

      // Yeni eklenen popüler filmlerin afiş, özet, kadro ve fragmanlarını otomatik zenginleştir
      if (!options.skipAutoEnrich) {
        await enrichTopImdbMovies({
          limit: 70,
          minVotes: Math.max(5000, minVotes),
          ...(yearFrom === yearTo ? { releaseYear: yearFrom } : {}),
        }).catch((err) => {
          console.warn("[IMDb Sync] Otomatik zenginleştirme atlandı:", err);
        });
      }

      const durationSec = Number(((Date.now() - startTime) / 1000).toFixed(1));

      await prisma.syncJob.update({
        where: { id: job.id },
        data: {
          status: "COMPLETED",
          moviesScanned,
          moviesInserted,
          moviesUpdated,
          finishedAt: new Date(),
        },
      });

      return {
        jobId: job.id,
        moviesScanned,
        moviesInserted,
        moviesUpdated,
        yearFrom,
        yearTo,
        minVotes,
        durationSec,
      };
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Bilinmeyen senkronizasyon hatası";
      await prisma.syncJob.update({
        where: { id: job.id },
        data: {
          status: "FAILED",
          errorMessage: message,
          finishedAt: new Date(),
        },
      });
      throw error;
    } finally {
      activeSyncPromise = null;
    }
  })();

  return activeSyncPromise;
}
