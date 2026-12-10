import React, { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import {
  Tv,
  Star,
  Flame,
  Sparkles,
  Calendar,
  Layers,
  BookOpen,
  Clock,
  ArrowRight,
  MessageSquare,
  Users,
  ThumbsUp,
} from "lucide-react";
import { prisma } from "@/lib/db";
import { mapCacheToDTO, queryMovies } from "@/lib/services/movie-service";
import { CINEMA_GUIDES } from "@/lib/collections";
import { HeroBanner } from "@/components/movies/HeroBanner";
import { HorizontalMovieRail } from "@/components/movies/HorizontalMovieRail";
import { TopImdbRow } from "@/components/movies/TopImdbRow";
import { SeriesExplorer } from "@/components/movies/SeriesExplorer";
import { SurpriseSeriesCard } from "@/components/movies/SurpriseSeriesCard";
import { MoviePoster } from "@/components/movies/MoviePoster";
import { getSiteUrl } from "@/lib/seo";
import type { SeasonsBucket, SeriesStatus, SortOption } from "@/types/movie";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "En İyi Diziler, Final Yapmış Mini Diziler ve Türk Dizileri (2026)",
  description:
    "2026'nın en yeni dizileri, final yapmış mini diziler, ödüllü Türk dizileri, sezon/bölüm bitirme planlayıcısı, gömülü fragmanlar ve Türkçe topluluk yorumları.",
  alternates: { canonical: `${getSiteUrl()}/diziler` },
};

const TURKISH_SERIES_IDS = [
  1513675832, // Gibi
  1501831164, // Leyla ile Mecnun
  1507920978, // Şahsiyet
  1501795096, // Behzat Ç.
  1501534360, // Ezel
  1500421384, // Kurtlar Vadisi
  1506478318, // Masum
  1513317582, // Kulüp
  1507431994, // Çukur
  1501286677, // Aşk-ı Memnu
  1501848220, // Muhteşem Yüzyıl
  1510075318, // Atiye
];

function pickRandomSubset<T>(items: T[], count: number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, count);
}

interface DizilerPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function DizilerPage({ searchParams }: DizilerPageProps) {
  const sp = await searchParams;
  const getStr = (k: string) => {
    const v = sp[k];
    return Array.isArray(v) ? v[0] : v;
  };

  const q = getStr("q");
  const genresRaw = getStr("genres");
  const providersRaw = getStr("providers");
  const status = (getStr("status") as SeriesStatus) || "all";
  const seasonsBucket = (getStr("seasons") as SeasonsBucket) || "all";
  const minImdb = parseFloat(getStr("minImdb") ?? "0") || 0;
  const yearFrom = parseInt(getStr("yearFrom") ?? "0", 10) || undefined;
  const yearTo = parseInt(getStr("yearTo") ?? "0", 10) || undefined;
  const sort = (getStr("sort") as SortOption) || "imdb_desc";
  const page = parseInt(getStr("page") ?? "1", 10) || 1;

  const seriesGuides = CINEMA_GUIDES.filter((g) => g.category === "Dizi Rehberi");
  const guideCoverIds = seriesGuides.map((g) => g.coverMovieId);

  const [
    initialResult,
    heroPool,
    trendingRecent,
    endedMiniRecent,
    miniSeriesRail,
    scifiMysteryPick,
    crimeDramaPick,
    comedyPick,
    turkishRows,
    guideCoverRows,
    top10Series,
    totalSeriesCount,
    endedMiniCount,
    seriesCommentsCount,
    castSeriesCount,
    featuredSeriesReviews,
  ] = await Promise.all([
    queryMovies({
      mediaType: "ALL_SERIES",
      seriesStatus: status,
      seasonsBucket,
      q,
      genres: genresRaw ? genresRaw.split(",").filter(Boolean) : [],
      providers: providersRaw ? providersRaw.split(",").filter(Boolean) : [],
      minImdb,
      yearFrom,
      yearTo,
      sort,
      page,
      limit: 16,
    }),
    queryMovies({
      mediaType: "ALL_SERIES",
      yearFrom: 2024,
      yearTo: 2026,
      sort: "imdb_desc",
      minVotes: 5000,
      limit: 24,
      onlyWithPoster: true,
    }),
    queryMovies({
      mediaType: "ALL_SERIES",
      yearFrom: 2024,
      yearTo: 2026,
      sort: "popular",
      limit: 12,
      onlyWithPoster: true,
    }),
    queryMovies({
      mediaType: "MINI_SERIES",
      seriesStatus: "mini_ended",
      sort: "imdb_desc",
      minVotes: 8000,
      limit: 12,
      onlyWithPoster: true,
    }),
    queryMovies({
      mediaType: "MINI_SERIES",
      seriesStatus: "mini_ended",
      sort: "imdb_desc",
      minVotes: 25000,
      limit: 12,
      onlyWithPoster: true,
      prioritizeNewest: false,
    }),
    queryMovies({
      mediaType: "ALL_SERIES",
      genres: ["Bilim Kurgu"],
      sort: "imdb_desc",
      minVotes: 25000,
      limit: 3,
      onlyWithPoster: true,
      prioritizeNewest: false,
    }),
    queryMovies({
      mediaType: "ALL_SERIES",
      genres: ["Suç"],
      sort: "imdb_desc",
      minVotes: 40000,
      limit: 3,
      onlyWithPoster: true,
      prioritizeNewest: false,
    }),
    queryMovies({
      mediaType: "ALL_SERIES",
      genres: ["Komedi"],
      sort: "imdb_desc",
      minVotes: 30000,
      limit: 3,
      onlyWithPoster: true,
      prioritizeNewest: false,
    }),
    prisma.movieCache.findMany({
      where: { id: { in: TURKISH_SERIES_IDS }, posterUrl: { not: "" } },
      orderBy: [{ imdbRating: "desc" }, { imdbVotes: "desc" }],
    }),
    prisma.movieCache.findMany({
      where: { id: { in: guideCoverIds } },
    }),
    queryMovies({
      mediaType: "ALL_SERIES",
      sort: "imdb_desc",
      minVotes: 50000,
      limit: 10,
      onlyWithPoster: true,
      prioritizeNewest: false,
    }),
    prisma.movieCache.count({
      where: {
        mediaType: { in: ["SERIES", "MINI_SERIES"] },
        posterUrl: { not: "" },
      },
    }),
    prisma.movieCache.count({
      where: {
        mediaType: "MINI_SERIES",
        endYear: { not: null },
        posterUrl: { not: "" },
      },
    }),
    prisma.comment.count({
      where: {
        isHidden: false,
        movie: { mediaType: { in: ["SERIES", "MINI_SERIES"] } },
      },
    }),
    prisma.movieCache.count({
      where: {
        mediaType: { in: ["SERIES", "MINI_SERIES"] },
        castJson: { not: "[]" },
      },
    }),
    prisma.comment.findMany({
      where: {
        parentId: null,
        isHidden: false,
        isSpoiler: false,
        rating: { gte: 8 },
        movie: {
          mediaType: { in: ["SERIES", "MINI_SERIES"] },
          posterUrl: { not: "" },
        },
      },
      orderBy: [{ upvotesCount: "desc" }, { createdAt: "desc" }],
      take: 12,
      include: {
        user: { select: { username: true } },
        movie: { select: { id: true, title: true, releaseYear: true } },
      },
    }),
  ]);

  const seenReviewSeries = new Set<number>();
  const topSeriesReviews = featuredSeriesReviews
    .filter((r) => {
      if (seenReviewSeries.has(r.movie.id)) return false;
      seenReviewSeries.add(r.movie.id);
      return true;
    })
    .slice(0, 3);

  const turkishSeries = turkishRows.map(mapCacheToDTO);
  const coverMap = new Map(guideCoverRows.map((r) => [r.id, r]));

  const heroItems = pickRandomSubset(
    heroPool.items.length > 0 ? heroPool.items : top10Series.items,
    5
  );

  const CURATED_SERIES_COLLECTIONS = [
    {
      title: "Hafta Sonu Mini Dizi Maratonu",
      subtitle: "Final yapmış, tek sezonda biten IMDb 8.5+ başyapıtlar",
      badge: "Tamamlanmış",
      href: "/diziler?status=mini_ended&minImdb=8.0&sort=imdb_desc#dizi-kesfet",
      accent: "from-indigo-950/70 via-[#121218] to-[#121218]",
      posters: miniSeriesRail.items.slice(0, 3),
    },
    {
      title: "Zihin Yakan Bilim Kurgu & Gizem",
      subtitle: "Paralel evrenler, distopyalar ve şaşırtıcı sezon finalleri",
      badge: "Bilim Kurgu",
      href: "/diziler?genres=Bilim+Kurgu&sort=imdb_desc#dizi-kesfet",
      accent: "from-cyan-950/60 via-[#121218] to-[#121218]",
      posters: scifiMysteryPick.items.slice(0, 3),
    },
    {
      title: "Efsane Suç & Dram Serileri",
      subtitle: "Televizyon tarihine damga vuran karanlık anti-kahramanlar",
      badge: "Suç & Dram",
      href: "/diziler?genres=Su%C3%A7&sort=imdb_desc#dizi-kesfet",
      accent: "from-rose-950/60 via-[#121218] to-[#121218]",
      posters: crimeDramaPick.items.slice(0, 3),
    },
    {
      title: "Kahkaha Garantili Komediler",
      subtitle: "Kısa bölümleriyle akşamları modunu anında yükselten seriler",
      badge: "Komedi",
      href: "/diziler?genres=Komedi&sort=imdb_desc#dizi-kesfet",
      accent: "from-amber-950/60 via-[#121218] to-[#121218]",
      posters: comedyPick.items.slice(0, 3),
    },
  ];

  const QUICK_PICKS = [
    {
      label: "2024–2026 Güncel Diziler",
      href: "/diziler?yearFrom=2024&yearTo=2026&sort=popular#dizi-kesfet",
      icon: Calendar,
      tone: "text-amber-200 border-amber-400/40 bg-amber-500/15 hover:bg-amber-500/25",
    },
    {
      label: "Final Yapmış Mini Diziler",
      href: "/diziler?status=mini_ended&sort=imdb_desc#dizi-kesfet",
      icon: Layers,
      tone: "text-indigo-300 border-indigo-400/35 bg-indigo-500/15 hover:bg-indigo-500/25",
    },
    {
      label: "IMDb 8.5+ Efsaneler",
      href: "/diziler?minImdb=8.5&sort=imdb_desc#dizi-kesfet",
      icon: Star,
      tone: "text-[#F5C518] border-[#F5C518]/30 bg-[#F5C518]/10 hover:bg-[#F5C518]/20",
    },
    {
      label: "2–3 Sezonluk İdeal Diziler",
      href: "/diziler?seasons=short&sort=imdb_desc#dizi-kesfet",
      icon: Tv,
      tone: "text-emerald-300 border-emerald-400/30 bg-emerald-500/10 hover:bg-emerald-500/20",
    },
    {
      label: "Bilim Kurgu Dizileri",
      href: "/diziler?genres=Bilim+Kurgu&sort=imdb_desc#dizi-kesfet",
      icon: Sparkles,
      tone: "text-purple-300 border-purple-400/30 bg-purple-500/10 hover:bg-purple-500/20",
    },
    {
      label: "Suç & Gerilim",
      href: "/diziler?genres=Su%C3%A7&sort=imdb_desc#dizi-kesfet",
      icon: Flame,
      tone: "text-rose-300 border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20",
    },
  ];

  return (
    <div className="space-y-12">
      {/* Üst Başlık */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-400/35 bg-indigo-500/15 px-3 py-1 text-xs font-bold text-indigo-300">
            <Tv className="h-3.5 w-3.5" />
            Dizi, Mini Dizi &amp; Sezon Rehberi
          </span>
          <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            En İyi Dizileri Keşfet
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 text-xs text-zinc-400">
          <span className="rounded-xl border border-white/10 bg-[#121218] px-3 py-2">
            <strong className="text-white">{totalSeriesCount.toLocaleString("tr-TR")}</strong>{" "}
            afişli dizi
          </span>
          <span className="rounded-xl border border-white/10 bg-[#121218] px-3 py-2">
            <strong className="text-indigo-300">{endedMiniCount.toLocaleString("tr-TR")}</strong>{" "}
            final yapmış mini dizi
          </span>
        </div>
      </div>

      {/* Sinematik Dizi Hero */}
      <HeroBanner movies={heroItems} />

      {/* Hızlı Dizi Kısayolları */}
      <section className="flex flex-wrap items-center gap-2.5">
        <span className="text-xs font-bold uppercase tracking-wider text-zinc-500 mr-1">
          Hızlı Keşfet:
        </span>
        {QUICK_PICKS.map((pick) => {
          const Icon = pick.icon;
          return (
            <Link
              key={pick.label}
              href={pick.href}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${pick.tone}`}
            >
              <Icon className="h-3.5 w-3.5" />
              {pick.label}
            </Link>
          );
        })}
      </section>

      {/* Son Yılların En Çok Konuşulan Dizileri */}
      <HorizontalMovieRail
        title="Son Yılların En Çok Konuşulan Dizileri"
        subtitle="2024–2026 döneminin en yüksek etkileşim alan yapımları"
        movies={trendingRecent.items}
        href="/diziler?yearFrom=2024&yearTo=2026&sort=popular#dizi-kesfet"
        icon="flame"
      />

      {/* Final Yapmış Güncel Mini Diziler */}
      <HorizontalMovieRail
        title="Final Yapmış Mini Diziler (Yeni & Tamamlanmış)"
        subtitle="Yarım kalma derdi olmadan tek sezonda başlayıp biten en güncel mini diziler"
        movies={endedMiniRecent.items}
        href="/diziler?status=mini_ended&sort=imdb_desc#dizi-kesfet"
        icon="sparkles"
      />

      {/* Efsane & Ödüllü Türk Dizileri */}
      {turkishSeries.length > 0 && (
        <HorizontalMovieRail
          title="Efsane & Ödüllü Türk Dizileri"
          subtitle="Şahsiyet'ten Gibi'ye, Behzat Ç.'den Ezel'e unutulmaz yerli diziler"
          movies={turkishSeries}
          href="/diziler?sort=imdb_desc#dizi-kesfet"
          icon="flame"
        />
      )}

      {/* Editör Dizi Seçkileri (Yelpaze Poster Kartları) */}
      <section className="space-y-5">
        <div>
          <h2 className="flex items-center gap-2 font-display text-xl font-extrabold tracking-tight text-white">
            <Layers className="h-5 w-5 text-amber-400" />
            Editör Dizi Seçkileri
          </h2>
          <p className="text-xs text-zinc-400">
            İzleme sürene ve ruh haline göre küratörlerimizin hazırladığı tematik dizi koleksiyonları.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CURATED_SERIES_COLLECTIONS.map((col) => (
            <Link
              key={col.title}
              href={col.href}
              className={`group flex flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br ${col.accent} p-4 transition duration-300 hover:-translate-y-1 hover:border-amber-400/45 hover:shadow-xl`}
            >
              <div className="space-y-3">
                <span className="inline-block rounded-full bg-black/45 px-2.5 py-0.5 text-[11px] font-bold text-amber-300">
                  {col.badge}
                </span>
                <div>
                  <h3 className="text-base font-extrabold text-white transition group-hover:text-amber-300">
                    {col.title}
                  </h3>
                  <p className="mt-1 text-xs text-zinc-400 line-clamp-2">
                    {col.subtitle}
                  </p>
                </div>

                {/* Yelpaze (Fan-Out) Poster Dizilimi */}
                <div className="relative flex h-36 items-center justify-center pt-2">
                  {col.posters.map((p, idx) => {
                    const fanStyles = [
                      "-translate-x-9 -rotate-6 z-10 group-hover:-translate-x-12 group-hover:-rotate-12",
                      "z-20 -translate-y-1 scale-105 group-hover:-translate-y-2.5 group-hover:scale-110",
                      "translate-x-9 rotate-6 z-10 group-hover:translate-x-12 group-hover:rotate-12",
                    ][idx] ?? "";
                    return (
                      <div
                        key={p.id}
                        className={`absolute w-[74px] overflow-hidden rounded-xl border border-white/20 bg-zinc-900 shadow-xl shadow-black/70 transition-all duration-300 ${fanStyles}`}
                      >
                        <MoviePoster
                          src={p.posterUrl}
                          alt={p.title}
                          year={p.releaseYear}
                          className="aspect-[2/3] w-full object-cover"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-[11px] font-bold text-amber-300">
                <span>Seçkiyi Keşfet</span>
                <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Dizi Şans Çarkı (Sürpriz Dizi Seç) */}
      <SurpriseSeriesCard />

      {/* Dizi Rehberi Editoryal Yazıları */}
      {seriesGuides.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="flex items-center gap-2 font-display text-xl font-extrabold text-white">
                <BookOpen className="h-5 w-5 text-rose-400" />
                Dizi Rehberi &amp; Özel Dosyalar
              </h2>
              <p className="text-xs text-zinc-400">
                Mini diziler ve Türk dijital dizi kültürü üzerine editoryal incelemeler.
              </p>
            </div>
            <Link
              href="/rehber"
              className="text-xs font-bold text-amber-400 hover:text-amber-300 shrink-0"
            >
              Tüm Yazılar →
            </Link>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {seriesGuides.map((g) => {
              const cover = coverMap.get(g.coverMovieId);
              return (
                <Link
                  key={g.slug}
                  href={`/rehber/${g.slug}`}
                  className="group relative overflow-hidden rounded-3xl border border-white/10 bg-[#121218] transition hover:border-amber-400/45"
                >
                  <div className="relative h-44 w-full bg-zinc-900">
                    <MoviePoster
                      src={cover?.backdropUrl || cover?.posterUrl || ""}
                      alt={g.title}
                      className="h-full w-full object-cover opacity-55 transition duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#121218] via-[#121218]/45 to-transparent" />
                    <span className="absolute left-4 top-4 rounded-full bg-indigo-600/90 px-3 py-1 text-[11px] font-bold text-white">
                      {g.category}
                    </span>
                  </div>
                  <div className="p-5 space-y-2">
                    <h3 className="font-display text-lg font-extrabold text-white transition group-hover:text-amber-300">
                      {g.title}
                    </h3>
                    <p className="line-clamp-2 text-xs text-zinc-400">{g.subtitle}</p>
                    <div className="flex items-center justify-between pt-2 text-[11px] text-zinc-500">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {g.readMinutes} dk okuma • @{g.author}
                      </span>
                      <span className="font-bold text-amber-400">Oku →</span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Gelişmiş Dizi Kataloğu (Durum + Sezon Uzunluğu + Yıl + Platform) */}
      <Suspense
        fallback={
          <div className="h-96 rounded-3xl border border-white/10 bg-[#121218] animate-pulse" />
        }
      >
        <SeriesExplorer
          initialItems={initialResult.items}
          initialTotal={initialResult.total}
          initialTotalPages={initialResult.totalPages}
        />
      </Suspense>

      {/* Tüm Zamanların En İyi Final Yapmış Mini Dizileri */}
      <HorizontalMovieRail
        title="Tüm Zamanların En İyi Final Yapmış Mini Dizileri"
        subtitle="Chernobyl'den Kardeşler Takımı'na tek sezonda tarih yazan başyapıtlar"
        movies={miniSeriesRail.items}
        href="/diziler?status=mini_ended&sort=imdb_desc#dizi-kesfet"
        icon="flame"
      />

      {/* Topluluktan Öne Çıkan Dizi İncelemeleri */}
      {topSeriesReviews.length > 0 && (
        <section className="space-y-4">
          <div>
            <h2 className="flex items-center gap-2 font-display text-xl font-extrabold tracking-tight text-white">
              <MessageSquare className="h-5 w-5 text-emerald-400" />
              Topluluktan Öne Çıkan Dizi İncelemeleri
            </h2>
            <p className="text-xs text-zinc-400">
              FilmRehberi üyelerinin en çok beğenilen spoiler korumalı dizi yorumları.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {topSeriesReviews.map((rev) => (
              <div
                key={rev.id}
                className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#121218] p-5 space-y-3"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      href={`/dizi/${rev.movie.id}#yorumlar`}
                      className="text-sm font-extrabold text-white transition hover:text-amber-400 line-clamp-1"
                    >
                      {rev.movie.title}{" "}
                      <span className="font-normal text-zinc-500">
                        ({rev.movie.releaseYear})
                      </span>
                    </Link>
                    {rev.rating !== null && (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-[#F5C518]/15 px-2 py-0.5 text-xs font-extrabold text-[#F5C518]">
                        <Star className="h-3 w-3 fill-[#F5C518]" />
                        {rev.rating}/10
                      </span>
                    )}
                  </div>
                  <p className="text-xs leading-relaxed text-zinc-300 line-clamp-3">
                    &ldquo;{rev.content}&rdquo;
                  </p>
                </div>

                <div className="flex items-center justify-between border-t border-white/10 pt-3 text-[11px] text-zinc-400">
                  <Link
                    href={`/profil/${encodeURIComponent(rev.user.username)}`}
                    className="font-semibold text-zinc-200 hover:text-amber-400"
                  >
                    @{rev.user.username}
                  </Link>
                  <span className="inline-flex items-center gap-1 text-zinc-400">
                    <ThumbsUp className="h-3 w-3 text-emerald-400" />
                    {rev.upvotesCount} faydalı
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* IMDb Zirvesindeki İlk 10 Dizi */}
      <TopImdbRow
        movies={top10Series.items}
        title="IMDb Zirvesindeki İlk 10 Dizi"
        subtitle="Tüm zamanların en yüksek IMDb puanlı efsane dizileri."
      />

      {/* Canlı Dizi Arşiv İstatistik Şeridi */}
      <section className="grid grid-cols-2 gap-3 rounded-3xl border border-white/10 bg-[#121218]/90 p-5 sm:grid-cols-4 sm:p-6">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-indigo-500/15 text-indigo-400 ring-1 ring-indigo-500/25">
            <Tv className="h-5 w-5" />
          </span>
          <div>
            <p className="font-display text-lg font-extrabold text-white sm:text-xl">
              {totalSeriesCount.toLocaleString("tr-TR")}
            </p>
            <p className="text-[11px] text-zinc-400">Afişli Vitrin Dizisi</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-amber-400/15 text-amber-400 ring-1 ring-amber-400/25">
            <Layers className="h-5 w-5" />
          </span>
          <div>
            <p className="font-display text-lg font-extrabold text-white sm:text-xl">
              {endedMiniCount.toLocaleString("tr-TR")}
            </p>
            <p className="text-[11px] text-zinc-400">Final Yapmış Mini Dizi</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/25">
            <MessageSquare className="h-5 w-5" />
          </span>
          <div>
            <p className="font-display text-lg font-extrabold text-white sm:text-xl">
              {seriesCommentsCount.toLocaleString("tr-TR")}
            </p>
            <p className="text-[11px] text-zinc-400">Türkçe Dizi Yorumu</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-400 ring-1 ring-rose-500/25">
            <Users className="h-5 w-5" />
          </span>
          <div>
            <p className="font-display text-lg font-extrabold text-white sm:text-xl">
              {castSeriesCount.toLocaleString("tr-TR")}
            </p>
            <p className="text-[11px] text-zinc-400">Kadrolu Popüler Dizi</p>
          </div>
        </div>
      </section>
    </div>
  );
}
