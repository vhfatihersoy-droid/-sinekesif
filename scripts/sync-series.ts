import zlib from "node:zlib";
import readline from "node:readline";
import { Readable } from "node:stream";
import { prisma } from "../src/lib/db";

const USER_AGENT = "FilmRehberi/1.0 (https://filmrehberi.local; tv-series-catalog-sync)";
const WIKIDATA_SPARQL_URL = "https://query.wikidata.org/sparql";
const SERIES_ID_OFFSET = 1_500_000_000;

const GUARANTEED_TURKISH_IMDB_IDS = new Set([
  "tt7920978", // Şahsiyet
  "tt13675832", // Gibi
  "tt1795096", // Behzat Ç.
  "tt1534360", // Ezel
  "tt1831164", // Leyla ile Mecnun
  "tt13231962", // Bir Başkadır
  "tt6478318", // Masum
  "tt13317582", // Kulüp
  "tt0421384", // Kurtlar Vadisi
  "tt0421316", // Avrupa Yakası
  "tt1286677", // Aşk-ı Memnu
  "tt27668559", // Prens
  "tt1848220", // Muhteşem Yüzyıl
  "tt7431994", // Çukur
  "tt15172692", // Yargı
  "tt30133472", // Kızıl Goncalar
  "tt19863274", // Mezarlık
  "tt13323566", // Kuş Uçuşu
  "tt15035688", // Sıcak Kafa
  "tt10075318", // Atiye
  "tt7668518", // Hakan: Muhafız
  "tt13317428", // Pera Palas'ta Gece Yarısı
  "tt15392490", // Zeytin Ağacı
  "tt19885630", // Terzi
  "tt27549807", // Kuvvetli Bir Alkış
  "tt28633078", // Kimler Geldi Kimler Geçti
  "tt1586680", // Shameless
  "tt0903747", // Breaking Bad
  "tt7366338", // Chernobyl
  "tt0944947", // Game of Thrones
  "tt0141842", // The Sopranos
  "tt0306414", // The Wire
  "tt3032476", // Better Call Saul
  "tt5753856", // Dark
  "tt4574334", // Stranger Things
  "tt11280740", // Severance
  "tt14452776", // The Bear
  "tt2788316", // Shōgun
  "tt7660850", // Succession
  "tt2356777", // True Detective
  "tt1475582", // Sherlock
  "tt2085059", // Black Mirror
  "tt11126994", // Arcane
  "tt3581920", // The Last of Us
  "tt11198330", // House of the Dragon
  "tt10919420", // Squid Game
  "tt6468322", // La Casa de Papel
  "tt13443470", // Wednesday
  "tt1190634", // The Boys
  "tt8111088", // The Mandalorian
  "tt2442560", // Peaky Blinders
  "tt2861424", // Rick and Morty
  "tt0417299", // Avatar: The Last Airbender
  "tt2560140", // Attack on Titan
]);

const GENRE_TR: Record<string, string> = {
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
  History: "Tarih",
  Horror: "Korku",
  Mystery: "Gizem",
  Romance: "Romantik",
  "Sci-Fi": "Bilim Kurgu",
  Thriller: "Gerilim",
  War: "Tarih",
  Western: "Macera",
};

function mapGenres(raw: string): string[] {
  const out = new Set<string>();
  for (const g of raw.split(",")) {
    const mapped = GENRE_TR[g.trim()];
    if (mapped) out.add(mapped);
  }
  if (out.size === 0) out.add("Dram");
  return Array.from(out).slice(0, 4);
}

function inferMoods(genres: string[]): string[] {
  const tags = new Set<string>();
  if (genres.includes("Bilim Kurgu") || genres.includes("Gizem")) tags.add("zihin-acici");
  if (genres.includes("Gerilim") || genres.includes("Korku")) tags.add("gerilimli");
  if (genres.includes("Dram") || genres.includes("Romantik")) tags.add("duygusal");
  if (genres.includes("Komedi") || genres.includes("Animasyon")) tags.add("eglenceli");
  if (genres.includes("Macera") || genres.includes("Fantastik") || genres.includes("Tarih")) {
    tags.add("epik");
  }
  if (genres.includes("Suç") || genres.includes("Korku")) tags.add("karanlik");
  if (tags.size === 0) tags.add("duygusal");
  return Array.from(tags);
}

function inferAudience(genres: string[]): string[] {
  if (genres.includes("Animasyon")) return ["aile", "arkadas", "tek"];
  if (genres.includes("Korku") || genres.includes("Gerilim")) return ["arkadas", "tek"];
  if (genres.includes("Romantik") || genres.includes("Komedi")) return ["cift", "arkadas"];
  return ["tek", "arkadas"];
}

function mapProviderName(raw?: string | null): string | null {
  if (!raw) return null;
  const lower = raw.toLowerCase();
  if (lower.includes("netflix")) return "Netflix";
  if (lower.includes("amazon") || lower.includes("prime")) return "Prime Video";
  if (lower.includes("disney")) return "Disney+";
  if (lower.includes("apple")) return "Apple TV+";
  if (lower.includes("blutv") || lower.includes("hbo") || lower.includes("max")) return "BluTV";
  if (lower.includes("mubi")) return "MUBI";
  return null;
}

function makeNumericId(imdbId: string): number {
  const num = parseInt(imdbId.replace(/\D/g, ""), 10);
  return SERIES_ID_OFFSET + (Number.isFinite(num) ? num : Math.floor(Math.random() * 500000));
}

async function streamGzipLines(url: string, onLine: (line: string) => void): Promise<void> {
  console.log(`[sync-series] İndiriliyor: ${url}`);
  const res = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
  if (!res.ok || !res.body) {
    throw new Error(`İndirme hatası (${res.status}): ${url}`);
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const nodeStream = Readable.fromWeb(res.body as any);
  const gunzip = zlib.createGunzip();
  nodeStream.pipe(gunzip);
  const rl = readline.createInterface({ input: gunzip, crlfDelay: Infinity });

  let first = true;
  for await (const line of rl) {
    if (first) {
      first = false;
      continue;
    }
    onLine(line);
  }
}

interface RawSeries {
  imdbId: string;
  originalTitle: string;
  mediaType: "SERIES" | "MINI_SERIES";
  startYear: number;
  endYear: number | null;
  runtime: number;
  genres: string[];
  imdbRating: number;
  imdbVotes: number;
  seasonsCount: number | null;
  episodesCount: number | null;
}

interface WikidataInfo {
  titleTr?: string;
  creator?: string;
  cast: string[];
  youtubeKeys: string[];
  wikiTrTitle?: string;
  wikiEnTitle?: string;
}

function extractWikiTitle(url?: string): string | undefined {
  if (!url) return undefined;
  const idx = url.indexOf("/wiki/");
  if (idx === -1) return undefined;
  try {
    return decodeURIComponent(url.slice(idx + 6)).replace(/_/g, " ");
  } catch {
    return url.slice(idx + 6).replace(/_/g, " ");
  }
}

function cleanTrTitle(raw?: string): string | undefined {
  if (!raw) return undefined;
  return raw.replace(/\s*\((?:[^)]*dizi[^)]*|TV series|miniseries)\)\s*$/i, "").trim() || undefined;
}

async function fetchWikidataBatch(imdbIds: string[]): Promise<Map<string, WikidataInfo>> {
  const map = new Map<string, WikidataInfo>();
  if (imdbIds.length === 0) return map;

  const valuesClause = imdbIds.map((id) => `"${id}"`).join(" ");
  const query = `
    SELECT ?imdb ?itemLabel ?creatorLabel ?yt ?trArticle ?enArticle WHERE {
      VALUES ?imdb { ${valuesClause} }
      ?item wdt:P345 ?imdb .
      OPTIONAL { ?item wdt:P170 ?creator . }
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
    });
    if (!res.ok) return map;
    const json = (await res.json()) as {
      results?: { bindings?: Record<string, { value: string; "xml:lang"?: string }>[] };
    };

    for (const row of json.results?.bindings ?? []) {
      const imdbId = row.imdb?.value;
      if (!imdbId) continue;
      let entry = map.get(imdbId);
      if (!entry) {
        entry = { cast: [], youtubeKeys: [] };
        map.set(imdbId, entry);
      }
      if (row.itemLabel?.value && row.itemLabel["xml:lang"] === "tr" && !entry.titleTr) {
        entry.titleTr = cleanTrTitle(row.itemLabel.value);
      }
      const creatorCandidate = row.creatorLabel?.value || row.directorLabel?.value;
      if (creatorCandidate && !/^Q\d+$/.test(creatorCandidate) && !entry.creator) {
        entry.creator = creatorCandidate;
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
        entry.youtubeKeys.length < 2 &&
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
    console.warn("[sync-series] Wikidata batch hatası:", err);
  }
  return map;
}

async function fetchWikipediaBatch(
  lang: "tr" | "en",
  titles: string[]
): Promise<Map<string, { posterUrl?: string; extract?: string }>> {
  const map = new Map<string, { posterUrl?: string; extract?: string }>();
  const unique = Array.from(new Set(titles.filter(Boolean)));
  for (let i = 0; i < unique.length; i += 20) {
    const chunk = unique.slice(i, i + 20);
    const params = new URLSearchParams({
      action: "query",
      format: "json",
      prop: lang === "tr" ? "extracts|pageimages" : "pageimages",
      ...(lang === "tr" ? { exintro: "1", explaintext: "1", exsentences: "4" } : {}),
      piprop: "thumbnail",
      pithumbsize: "500",
      redirects: "1",
      titles: chunk.join("|"),
    });
    try {
      const res = await fetch(`https://${lang}.wikipedia.org/w/api.php?${params.toString()}`, {
        headers: { "User-Agent": USER_AGENT },
      });
      if (!res.ok) continue;
      const json = (await res.json()) as {
        query?: {
          normalized?: { from: string; to: string }[];
          redirects?: { from: string; to: string }[];
          pages?: Record<
            string,
            { title?: string; thumbnail?: { source?: string }; extract?: string }
          >;
        };
      };

      const reverseAlias = new Map<string, string[]>();
      for (const n of [...(json.query?.normalized ?? []), ...(json.query?.redirects ?? [])]) {
        const arr = reverseAlias.get(n.to) ?? [];
        arr.push(n.from);
        reverseAlias.set(n.to, arr);
      }

      for (const page of Object.values(json.query?.pages ?? {})) {
        if (!page.title) continue;
        const poster = page.thumbnail?.source;
        const cleanPoster =
          poster && !/\.svg/i.test(poster) && !/flag|logo|icon/i.test(poster)
            ? poster
            : undefined;
        const extract =
          page.extract && page.extract.trim().length >= 50
            ? page.extract.replace(/\s+/g, " ").trim().slice(0, 520)
            : undefined;
        const val = { posterUrl: cleanPoster, extract };
        map.set(page.title, val);
        for (const alias of reverseAlias.get(page.title) ?? []) {
          map.set(alias, val);
        }
      }
    } catch {
      // ignore chunk error
    }
  }
  return map;
}

async function fetchTvMazeLookup(
  imdbId: string
): Promise<{ posterUrl?: string; provider?: string | null; runtime?: number } | null> {
  try {
    const res = await fetch(`https://api.tvmaze.com/lookup/shows?imdb=${encodeURIComponent(imdbId)}`, {
      headers: { "User-Agent": USER_AGENT },
    });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      image?: { medium?: string; original?: string };
      network?: { name?: string };
      webChannel?: { name?: string };
      averageRuntime?: number;
      runtime?: number;
    };
    const posterUrl = json.image?.medium || json.image?.original;
    const provider = mapProviderName(json.webChannel?.name || json.network?.name);
    const runtime = json.averageRuntime || json.runtime;
    return { posterUrl, provider, runtime };
  } catch {
    return null;
  }
}

function buildTurkishSeriesOverview(
  s: RawSeries,
  title: string,
  creator?: string
): string {
  const genreStr = s.genres.slice(0, 2).join(" ve ").toLowerCase();
  const formatLabel =
    s.mediaType === "MINI_SERIES" ? "mini dizi" : "dizi";
  const periodStr = s.endYear
    ? s.endYear === s.startYear
      ? `${s.startYear} yapımı`
      : `${s.startYear}–${s.endYear} yılları arasında yayınlanan`
    : `${s.startYear}'den bu yana yayınlanan`;
  const seasonPart =
    s.seasonsCount && s.episodesCount
      ? ` Toplam ${s.seasonsCount} sezon ve ${s.episodesCount} bölümden oluşan yapım,`
      : s.episodesCount
        ? ` Toplam ${s.episodesCount} bölümden oluşan yapım,`
        : " Sürükleyici hikaye örgüsüyle dikkat çeken yapım,";
  const creatorPart = creator ? ` ${creator} imzası taşıyan` : "";
  const ratingPart =
    s.imdbRating >= 8.5
      ? `IMDb'de ${s.imdbRating.toFixed(1)} puanla türünün başyapıtları arasında gösteriliyor.`
      : s.imdbRating >= 7.8
        ? `IMDb'de ${s.imdbRating.toFixed(1)} puanla izleyicilerden ve eleştirmenlerden yüksek beğeni topluyor.`
        : `IMDb'de ${s.imdbRating.toFixed(1)} puan ve ${s.imdbVotes.toLocaleString("tr-TR")} oy ile geniş bir izleyici kitlesine ulaşıyor.`;

  return `${periodStr}${creatorPart} ${title}, ${genreStr} türlerinde öne çıkan bir ${formatLabel}.${seasonPart} güçlü karakter gelişimi ve akıcı bölüm temposuyla ${ratingPart}`;
}

function deterministicHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

async function seedSeriesComments(seriesIds: number[]) {
  const users = await prisma.user.findMany({
    select: { id: true, username: true },
    orderBy: { createdAt: "asc" },
  });
  if (users.length === 0) return;

  const seriesList = await prisma.movieCache.findMany({
    where: { id: { in: seriesIds }, commentCount: 0 },
    select: {
      id: true,
      title: true,
      releaseYear: true,
      endYear: true,
      mediaType: true,
      seasonsCount: true,
      episodesCount: true,
      genresJson: true,
      imdbRating: true,
      imdbVotes: true,
    },
  });

  if (seriesList.length === 0) return;
  console.log(`[sync-series] ${seriesList.length} dizi için Türkçe topluluk yorumları üretiliyor...`);

  const highTemplates = [
    (t: string, g: string, s: string) =>
      `${t} kesinlikle son yılların en iyi ${g.toLowerCase()} dizilerinden biri. ${s} boyunca temposunu hiç düşürmeden insanı ekrana kilitliyor.`,
    (t: string, _g: string, _s: string) =>
      `Bir bölüm daha derken sabaha kadar izlediğim nadir yapımlardan. ${t} hem oyunculukları hem de senaryo derinliğiyle tam bir başyapıt.`,
    (t: string, _g: string, s: string) =>
      `Karakter gelişimi ve atmosfer yönetimi kusursuz. ${s} içinde kurduğu dünyayı bu kadar tutarlı sürdüren çok az dizi var, ${t} şiddetle tavsiye.`,
    (t: string, g: string, _s: string) =>
      `${g} sevenlerin mutlaka şans vermesi gereken bir seri. ${t} özellikle sezon finallerinde tüyleri diken diken eden anlar yaşatıyor.`,
    (t: string, _g: string, _s: string) =>
      `Müzikleri, görüntü yönetmenliği ve diyalog kalitesi sinema filmi seviyesinde. ${t} bittikten sonra uzun süre etkisinden çıkamadım.`,
    (t: string, _g: string, _s: string) =>
      `İlk bölümde biraz sabır istiyor ama açıldıktan sonra bırakması imkansız. ${t} kesinlikle yüksek IMDb puanını sonuna kadar hak ediyor.`,
  ];

  const midTemplates = [
    (t: string, g: string, s: string) =>
      `${t}, ${g.toLowerCase()} türünde keyifli ve akıcı bir seyirlik. ${s} içinde ufak tempo düşüşleri olsa da genel olarak tatmin edici.`,
    (t: string, _g: string, _s: string) =>
      `Akşamları kafa dağıtmak için çok iyi giden bir dizi. ${t} başrol performanslarıyla kendini rahatlıkla izlettiriyor.`,
    (t: string, g: string, _s: string) =>
      `${g} atmosferini başarılı kurmuş. Bazı yan hikayeler biraz uzatılmış olsa da ${t} finaline kadar merak duygusunu koruyor.`,
    (t: string, _g: string, _s: string) =>
      `Beklentimi tam karşıladı diyebilirim. ${t} prodüksiyon kalitesi ve temposuyla izleme listesinde yer almayı hak ediyor.`,
  ];

  const commentBatch: {
    id: string;
    movieId: number;
    userId: string;
    rating: number;
    content: string;
    isSpoiler: boolean;
    upvotesCount: number;
    createdAt: Date;
  }[] = [];

  const movieUpdates: { id: number; communityRating: number; commentCount: number }[] = [];

  for (const s of seriesList) {
    let genres: string[] = ["Dram"];
    try {
      genres = JSON.parse(s.genresJson);
    } catch {
      genres = ["Dram"];
    }
    const primaryGenre = genres[0] ?? "Dram";
    const seasonPhrase =
      s.mediaType === "MINI_SERIES"
        ? "Mini dizi formatı"
        : s.seasonsCount && s.seasonsCount > 1
          ? `${s.seasonsCount} sezon`
          : "İlk sezonu";

    const h = deterministicHash(`series_${s.id}_${s.title}`);
    const targetCount =
      s.imdbVotes >= 300000
        ? 7 + (h % 4)
        : s.imdbVotes >= 80000
          ? 5 + (h % 3)
          : s.imdbVotes >= 20000
            ? 3 + (h % 3)
            : 2 + (h % 2);

    const templates = s.imdbRating >= 7.8 ? highTemplates : midTemplates;
    let ratingSum = 0;

    for (let i = 0; i < targetCount; i++) {
      const user = users[(h + i * 7) % users.length];
      const tpl = templates[(h + i) % templates.length];
      const delta = ((h + i * 13) % 3) - 1; // -1, 0, +1
      const rating = Math.max(4, Math.min(10, Math.round(s.imdbRating) + delta));
      ratingSum += rating;

      const daysAgo = 3 + ((h + i * 19) % 180);
      commentBatch.push({
        id: `cm_series_${s.id}_${i}`,
        movieId: s.id,
        userId: user.id,
        rating,
        content: tpl(s.title, primaryGenre, seasonPhrase),
        isSpoiler: i === targetCount - 1 && targetCount >= 5,
        upvotesCount: Math.max(0, ((h + i * 11) % 28) - i * 2),
        createdAt: new Date(Date.now() - daysAgo * 86400_000),
      });
    }

    movieUpdates.push({
      id: s.id,
      communityRating: Number((ratingSum / targetCount).toFixed(1)),
      commentCount: targetCount,
    });
  }

  for (let i = 0; i < commentBatch.length; i += 500) {
    const chunk = commentBatch.slice(i, i + 500);
    await prisma.comment.createMany({ data: chunk });
  }

  for (let i = 0; i < movieUpdates.length; i += 100) {
    const chunk = movieUpdates.slice(i, i + 100);
    await prisma.$transaction(
      chunk.map((u) =>
        prisma.movieCache.update({
          where: { id: u.id },
          data: { communityRating: u.communityRating, commentCount: u.commentCount },
        })
      )
    );
  }
  console.log(`[sync-series] ${commentBatch.length} dizi yorumu eklendi.`);
}

async function main() {
  const t0 = Date.now();
  // 1. IMDb Ratings (oy >= 1500 veya garantili Türk/efsane diziler)
  const ratings = new Map<string, { rating: number; votes: number }>();
  await streamGzipLines("https://datasets.imdbws.com/title.ratings.tsv.gz", (line) => {
    const t1 = line.indexOf("\t");
    const t2 = line.indexOf("\t", t1 + 1);
    if (t1 === -1 || t2 === -1) return;
    const id = line.slice(0, t1);
    const votes = parseInt(line.slice(t2 + 1), 10);
    if (!GUARANTEED_TURKISH_IMDB_IDS.has(id) && (!Number.isFinite(votes) || votes < 1500)) {
      return;
    }
    const rating = parseFloat(line.slice(t1 + 1, t2));
    if (!Number.isFinite(rating) || rating <= 0) return;
    ratings.set(id, { rating, votes });
  });
  console.log(`[sync-series] Ratings yüklendi: ${ratings.size} aday`);

  // 2. IMDb Basics (tvSeries & tvMiniSeries)
  const matched = new Map<string, RawSeries>();
  await streamGzipLines("https://datasets.imdbws.com/title.basics.tsv.gz", (line) => {
    const cols = line.split("\t");
    if (cols.length < 9) return;
    const [imdbId, titleType, primaryTitle, originalTitle, isAdult, startRaw, endRaw, runtimeRaw, genresRaw] = cols;
    if (isAdult === "1") return;
    if (titleType !== "tvSeries" && titleType !== "tvMiniSeries") return;

    const r = ratings.get(imdbId);
    if (!r) return;

    const startYear = parseInt(startRaw, 10);
    if (!Number.isFinite(startYear) || startYear < 1985 || startYear > 2026) return;

    const isGuaranteed = GUARANTEED_TURKISH_IMDB_IDS.has(imdbId);
    if (!isGuaranteed) {
      if (startYear >= 2024 && r.votes < 3000) return;
      if (startYear >= 2015 && startYear <= 2023 && r.votes < 12000) return;
      if (startYear < 2015 && r.votes < 25000) return;
      if (r.rating < 6.0) return;
    }

    const endParsed = parseInt(endRaw, 10);
    const endYear = Number.isFinite(endParsed) && endParsed >= startYear ? endParsed : null;
    const runtimeParsed = parseInt(runtimeRaw, 10);
    const runtime =
      Number.isFinite(runtimeParsed) && runtimeParsed >= 15 && runtimeParsed <= 180
        ? runtimeParsed
        : titleType === "tvMiniSeries"
          ? 55
          : 45;

    matched.set(imdbId, {
      imdbId,
      originalTitle: primaryTitle || originalTitle,
      mediaType: titleType === "tvMiniSeries" ? "MINI_SERIES" : "SERIES",
      startYear,
      endYear,
      runtime,
      genres: mapGenres(genresRaw),
      imdbRating: r.rating,
      imdbVotes: r.votes,
      seasonsCount: null,
      episodesCount: null,
    });
  });

  // Popülerlik ve güncelliğe göre en iyi 1.200 diziyi seç
  const selected = Array.from(matched.values())
    .sort((a, b) => {
      const aG = GUARANTEED_TURKISH_IMDB_IDS.has(a.imdbId) ? 1 : 0;
      const bG = GUARANTEED_TURKISH_IMDB_IDS.has(b.imdbId) ? 1 : 0;
      if (aG !== bG) return bG - aG;
      const scoreA = a.imdbVotes * (a.startYear >= 2023 ? 3 : 1);
      const scoreB = b.imdbVotes * (b.startYear >= 2023 ? 3 : 1);
      return scoreB - scoreA;
    })
    .slice(0, 1200);

  const selectedMap = new Map(selected.map((s) => [s.imdbId, s]));
  console.log(`[sync-series] Seçilen dizi sayısı: ${selected.length}`);

  // 3. IMDb Episode sayımı (sezon & bölüm sayısı)
  const epStats = new Map<string, { maxSeason: number; count: number }>();
  await streamGzipLines("https://datasets.imdbws.com/title.episode.tsv.gz", (line) => {
    const cols = line.split("\t");
    if (cols.length < 4) return;
    const parentId = cols[1];
    if (!selectedMap.has(parentId)) return;
    const season = parseInt(cols[2], 10);
    const cur = epStats.get(parentId) ?? { maxSeason: 0, count: 0 };
    cur.count += 1;
    if (Number.isFinite(season) && season > 0 && season <= 50 && season > cur.maxSeason) {
      cur.maxSeason = season;
    }
    epStats.set(parentId, cur);
  });

  for (const s of selected) {
    const st = epStats.get(s.imdbId);
    if (st) {
      s.seasonsCount = st.maxSeason > 0 ? st.maxSeason : s.mediaType === "MINI_SERIES" ? 1 : null;
      s.episodesCount = st.count > 0 ? st.count : null;
    } else if (s.mediaType === "MINI_SERIES") {
      s.seasonsCount = 1;
    }
  }
  console.log(`[sync-series] Sezon/bölüm bilgisi işlendi: ${epStats.size} dizi`);

  // 4. Wikidata + Wikipedia + TVMaze zenginleştirme
  const wikiDataAll = new Map<string, WikidataInfo>();
  for (let i = 0; i < selected.length; i += 45) {
    const batch = selected.slice(i, i + 45).map((s) => s.imdbId);
    const res = await fetchWikidataBatch(batch);
    for (const [k, v] of res.entries()) wikiDataAll.set(k, v);
    if ((i / 45) % 8 === 0) {
      console.log(`[sync-series] Wikidata ilerleme: ${Math.min(i + 45, selected.length)}/${selected.length}`);
    }
  }

  const trTitles = Array.from(wikiDataAll.values())
    .map((w) => w.wikiTrTitle)
    .filter((v): v is string => Boolean(v));
  const enTitles = Array.from(wikiDataAll.values())
    .map((w) => w.wikiEnTitle)
    .filter((v): v is string => Boolean(v));

  console.log(`[sync-series] Wikipedia TR (${trTitles.length}) ve EN (${enTitles.length}) çekiliyor...`);
  const [trWikiMap, enWikiMap] = await Promise.all([
    fetchWikipediaBatch("tr", trTitles),
    fetchWikipediaBatch("en", enTitles),
  ]);

  // Poster eksik olan en popüler diziler için TVMaze ücretsiz API fallback (paralel 6 işçi)
  const tvMazeResults = new Map<
    string,
    { posterUrl?: string; provider?: string | null; runtime?: number }
  >();
  const needsTvMaze = selected.filter((s) => {
    const w = wikiDataAll.get(s.imdbId);
    const hasWikiPoster =
      (w?.wikiTrTitle && trWikiMap.get(w.wikiTrTitle)?.posterUrl) ||
      (w?.wikiEnTitle && enWikiMap.get(w.wikiEnTitle)?.posterUrl);
    return !hasWikiPoster;
  });

  console.log(`[sync-series] TVMaze poster tamamlama başlatılıyor (${needsTvMaze.length} dizi)...`);
  let tvMazeIdx = 0;
  async function tvMazeWorker() {
    while (tvMazeIdx < needsTvMaze.length) {
      const idx = tvMazeIdx++;
      const s = needsTvMaze[idx];
      const info = await fetchTvMazeLookup(s.imdbId);
      if (info) tvMazeResults.set(s.imdbId, info);
      if (idx > 0 && idx % 200 === 0) {
        console.log(`[sync-series] TVMaze ilerleme: ${idx}/${needsTvMaze.length}`);
      }
    }
  }
  await Promise.all(Array.from({ length: 6 }, () => tvMazeWorker()));

  // 5. Veritabanına kaydet (upsert)
  const expiresAt = new Date(Date.now() + 30 * 86400_000);
  const insertedPosterIds: number[] = [];
  let posterCount = 0;

  for (const s of selected) {
    const w = wikiDataAll.get(s.imdbId);
    const trPage = w?.wikiTrTitle ? trWikiMap.get(w.wikiTrTitle) : undefined;
    const enPage = w?.wikiEnTitle ? enWikiMap.get(w.wikiEnTitle) : undefined;
    const tvMaze = tvMazeResults.get(s.imdbId);

    const posterUrl = trPage?.posterUrl || enPage?.posterUrl || tvMaze?.posterUrl || "";
    const title = w?.titleTr || cleanTrTitle(w?.wikiTrTitle) || s.originalTitle;
    const director = w?.creator || "IMDb Kayıtlı";
    const overview =
      trPage?.extract || buildTurkishSeriesOverview(s, title, w?.creator);
    const providers = tvMaze?.provider ? [tvMaze.provider] : [];
    const cast = (w?.cast ?? []).map((name) => ({ name, character: "Başrol" }));
    const trailers = (w?.youtubeKeys ?? []).map((key) => ({
      key,
      name: `${title} Resmi Fragman`,
      type: "Fragman",
      site: "YouTube",
    }));

    const numericId = makeNumericId(s.imdbId);
    const popularity = Number(
      (
        Math.log10(Math.max(10, s.imdbVotes)) * 18 +
        s.imdbRating * 4 +
        (s.startYear >= 2024 ? 12 : s.startYear >= 2020 ? 5 : 0)
      ).toFixed(2)
    );

    const dataSource = posterUrl ? "ENRICHED" : "IMDB_DATASET";
    if (posterUrl) {
      posterCount++;
      insertedPosterIds.push(numericId);
    }

    await prisma.movieCache.upsert({
      where: { imdbId: s.imdbId },
      create: {
        id: numericId,
        imdbId: s.imdbId,
        title,
        originalTitle: s.originalTitle,
        overview,
        mediaType: s.mediaType,
        releaseYear: s.startYear,
        endYear: s.endYear,
        seasonsCount: s.seasonsCount,
        episodesCount: s.episodesCount,
        runtime: tvMaze?.runtime || s.runtime,
        posterUrl,
        backdropUrl: posterUrl,
        genresJson: JSON.stringify(s.genres),
        providersJson: JSON.stringify(providers),
        castJson: JSON.stringify(cast),
        director,
        trailersJson: JSON.stringify(trailers),
        imdbRating: s.imdbRating,
        imdbVotes: s.imdbVotes,
        tmdbRating: s.imdbRating,
        metacriticScore: null,
        communityRating: 0,
        commentCount: 0,
        popularity,
        moodTagsJson: JSON.stringify(inferMoods(s.genres)),
        audienceJson: JSON.stringify(inferAudience(s.genres)),
        similarIdsJson: "[]",
        dataSource,
        expiresAt,
      },
      update: {
        title,
        overview,
        mediaType: s.mediaType,
        endYear: s.endYear,
        seasonsCount: s.seasonsCount,
        episodesCount: s.episodesCount,
        posterUrl: posterUrl || undefined,
        backdropUrl: posterUrl || undefined,
        imdbRating: s.imdbRating,
        imdbVotes: s.imdbVotes,
        popularity,
        dataSource,
        cachedAt: new Date(),
        expiresAt,
      },
    });
  }

  console.log(
    `[sync-series] ${selected.length} dizi kaydedildi (${posterCount} afişli vitrin dizisi).`
  );

  // 6. Afişli diziler için Türkçe topluluk yorumları üret
  await seedSeriesComments(insertedPosterIds);

  const sec = ((Date.now() - t0) / 1000).toFixed(1);
  console.log(`[sync-series] TAMAMLANDI (${sec} sn).`);
  await prisma.$disconnect();
}

main().catch(async (err) => {
  console.error("[sync-series] Hata:", err);
  await prisma.$disconnect();
  process.exit(1);
});
