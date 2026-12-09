import fs from "node:fs";
import zlib from "node:zlib";
import readline from "node:readline";
import { prisma } from "../src/lib/db";
import { enrichTopImdbMovies } from "../src/lib/services/wikidata-enrich";

const USER_AGENT = "SineKesif/1.0 (https://sinekesif.local; movie-catalog-sync)";
const WIKIDATA_SPARQL_URL = "https://query.wikidata.org/sparql";
const IMDB_ID_OFFSET = 1_000_000_000;

const WIKIDATA_GENRE_TR: Record<string, string> = {
  action: "Aksiyon",
  adventure: "Macera",
  animation: "Animasyon",
  animated: "Animasyon",
  biography: "Tarih",
  biographical: "Tarih",
  comedy: "Komedi",
  crime: "Suç",
  documentary: "Dram",
  drama: "Dram",
  family: "Macera",
  fantasy: "Fantastik",
  history: "Tarih",
  historical: "Tarih",
  horror: "Korku",
  mystery: "Gizem",
  romance: "Romantik",
  romantic: "Romantik",
  "science fiction": "Bilim Kurgu",
  "sci-fi": "Bilim Kurgu",
  thriller: "Gerilim",
  war: "Tarih",
  western: "Macera",
};

function mapGenreText(raw: string): string | null {
  const lower = raw.toLowerCase();
  for (const [k, v] of Object.entries(WIKIDATA_GENRE_TR)) {
    if (lower.includes(k)) return v;
  }
  return null;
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

async function loadRatingsMap(
  ratingsGzPath: string,
  minVotes: number
): Promise<Map<string, { rating: number; votes: number }>> {
  const map = new Map<string, { rating: number; votes: number }>();
  if (!fs.existsSync(ratingsGzPath)) {
    throw new Error(`Ratings dosyası bulunamadı: ${ratingsGzPath}`);
  }

  const gunzip = zlib.createGunzip();
  fs.createReadStream(ratingsGzPath).pipe(gunzip);
  const rl = readline.createInterface({ input: gunzip, crlfDelay: Infinity });

  let header = true;
  for await (const line of rl) {
    if (header) {
      header = false;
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
    map.set(line.slice(0, tab1), { rating, votes });
  }
  return map;
}

interface WikidataYearFilm {
  imdbId: string;
  titleEn: string;
  titleTr?: string;
  runtime: number;
  genres: Set<string>;
}

async function fetchYearFilmsFromWikidata(year: number): Promise<WikidataYearFilm[]> {
  // 2 parçalı (Ocak-Haziran ve Temmuz-Aralık) sorgu ile Wikidata timeout'unu önle
  const ranges = [
    [`${year}-01-01T00:00:00Z`, `${year}-07-01T00:00:00Z`],
    [`${year}-07-01T00:00:00Z`, `${year + 1}-01-01T00:00:00Z`],
  ];

  const byImdb = new Map<string, WikidataYearFilm>();

  for (const [startIso, endIso] of ranges) {
    const query = `
      SELECT ?imdb ?titleEn ?titleTr ?duration ?genreLabel WHERE {
        ?item wdt:P31 wd:Q11424 ;
              wdt:P345 ?imdb ;
              wdt:P577 ?pubDate .
        FILTER(?pubDate >= "${startIso}"^^xsd:dateTime && ?pubDate < "${endIso}"^^xsd:dateTime)
        FILTER(STRSTARTS(?imdb, "tt"))
        OPTIONAL { ?item rdfs:label ?titleEn . FILTER(LANG(?titleEn) = "en") }
        OPTIONAL { ?item rdfs:label ?titleTr . FILTER(LANG(?titleTr) = "tr") }
        OPTIONAL { ?item wdt:P2047 ?duration . }
        OPTIONAL { ?item wdt:P136 ?genre . ?genre rdfs:label ?genreLabel . FILTER(LANG(?genreLabel) = "en") }
      }
    `;

    console.log(`Wikidata sorgulanıyor: ${startIso.slice(0, 10)} .. ${endIso.slice(0, 10)}...`);
    const res = await fetch(WIKIDATA_SPARQL_URL, {
      method: "POST",
      headers: {
        Accept: "application/sparql-results+json",
        "Content-Type": "application/x-www-form-urlencoded",
        "User-Agent": USER_AGENT,
      },
      body: new URLSearchParams({ query }).toString(),
    });

    if (!res.ok) {
      throw new Error(`Wikidata SPARQL hatası (${res.status})`);
    }

    const json = (await res.json()) as {
      results?: { bindings?: Record<string, { value: string }>[] };
    };

    for (const row of json.results?.bindings ?? []) {
      const imdbId = row.imdb?.value;
      if (!imdbId || !/^tt\d+$/.test(imdbId)) continue;

      let entry = byImdb.get(imdbId);
      if (!entry) {
        const titleEn = row.titleEn?.value || row.titleTr?.value || imdbId;
        const dur = row.duration?.value ? Math.round(parseFloat(row.duration.value)) : 105;
        entry = {
          imdbId,
          titleEn,
          titleTr: row.titleTr?.value,
          runtime: dur >= 45 && dur <= 360 ? dur : 105,
          genres: new Set<string>(),
        };
        byImdb.set(imdbId, entry);
      } else {
        if (!entry.titleTr && row.titleTr?.value) entry.titleTr = row.titleTr.value;
      }

      if (row.genreLabel?.value) {
        const mapped = mapGenreText(row.genreLabel.value);
        if (mapped) entry.genres.add(mapped);
      }
    }
  }

  return Array.from(byImdb.values());
}

async function main() {
  const year = parseInt(process.argv[2] ?? "2015", 10) || 2015;
  const minVotes = parseInt(process.argv[3] ?? "1000", 10) || 1000;
  const ratingsPath = process.env.IMDB_RATINGS_PATH || "/tmp/imdb_ratings_2015.tsv.gz";

  console.log(`[1/3] Resmi IMDb puanları okunuyor (${ratingsPath}, minVotes >= ${minVotes})...`);
  const ratingsMap = await loadRatingsMap(ratingsPath, minVotes);
  console.log(`Yüklenen puanlı IMDb kaydı: ${ratingsMap.size.toLocaleString("tr-TR")}`);

  console.log(`[2/3] ${year} yılı filmleri Wikidata üzerinden çekiliyor...`);
  const wdFilms = await fetchYearFilmsFromWikidata(year);
  console.log(`Wikidata'dan bulunan ${year} filmi: ${wdFilms.length.toLocaleString("tr-TR")}`);

  const matched = wdFilms
    .map((f) => ({ film: f, rating: ratingsMap.get(f.imdbId) }))
    .filter((x): x is { film: WikidataYearFilm; rating: { rating: number; votes: number } } =>
      Boolean(x.rating)
    )
    .sort((a, b) => b.rating.votes - a.rating.votes);

  console.log(`IMDb puanı ile eşleşen (minVotes >= ${minVotes}) ${year} filmi: ${matched.length}`);

  const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 30);
  let inserted = 0;
  let skipped = 0;

  for (const { film, rating } of matched) {
    const existing = await prisma.movieCache.findUnique({
      where: { imdbId: film.imdbId },
      select: { id: true },
    });
    if (existing) {
      skipped++;
      continue;
    }

    const numericImdb = parseInt(film.imdbId.slice(2), 10);
    if (!Number.isFinite(numericImdb) || numericImdb <= 0) continue;

    const genres = film.genres.size > 0 ? Array.from(film.genres).slice(0, 4) : ["Dram"];
    const moods = inferMoods(genres);
    const audience = genres.includes("Animasyon") || genres.includes("Komedi")
      ? ["tek", "arkadas", "aile"]
      : ["tek", "arkadas"];
    const popularity = Number(
      (Math.log10(Math.max(10, rating.votes)) * rating.rating * 2.1).toFixed(2)
    );
    const cleanTitle = (film.titleTr || film.titleEn)
      .replace(/\s*\((?:[^)]*film[^)]*|dizi)\)\s*$/i, "")
      .trim();
    const overview = `${year} yapımı ${genres.join(", ").toLocaleLowerCase("tr-TR")} filmi. IMDb'de ${rating.votes.toLocaleString("tr-TR")} kullanıcının oyuyla ${rating.rating.toFixed(1)}/10 puan almıştır.`;

    await prisma.movieCache.create({
      data: {
        id: IMDB_ID_OFFSET + numericImdb,
        imdbId: film.imdbId,
        title: cleanTitle,
        originalTitle: film.titleEn,
        overview,
        releaseYear: year,
        runtime: film.runtime,
        posterUrl: "",
        backdropUrl: "",
        genresJson: JSON.stringify(genres),
        providersJson: "[]",
        castJson: "[]",
        director: "IMDb Kayıtlı",
        trailersJson: "[]",
        imdbRating: rating.rating,
        imdbVotes: rating.votes,
        tmdbRating: rating.rating,
        communityRating: 0,
        commentCount: 0,
        popularity,
        moodTagsJson: JSON.stringify(moods),
        audienceJson: JSON.stringify(audience),
        similarIdsJson: "[]",
        dataSource: "IMDB_DATASET",
        expiresAt,
      },
    });
    inserted++;
  }

  console.log(`${year} aktarım tamamlandı: yeni=${inserted}, zaten mevcut=${skipped}`);

  console.log(`[3/3] ${year} yılının en popüler 500 filmi afiş, özet, yönetmen ve fragmanla zenginleştiriliyor...`);
  const enrichRes = await enrichTopImdbMovies({
    limit: 500,
    minVotes,
    releaseYear: year,
    onProgress: (m) => console.log(` [${year}]`, m),
  });
  console.log(`${year} zenginleştirme bitti:`, enrichRes);
}

main()
  .catch((err) => {
    console.error("Wikidata yıl senkronizasyonu hatası:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
