import React, { Suspense } from "react";
import Link from "next/link";
import { Flame, Star, Clock, Sparkles, Clapperboard, Calendar, Film, MessageSquare, Layers } from "lucide-react";
import { prisma } from "@/lib/db";
import { queryMovies, mapCacheToDTO } from "@/lib/services/movie-service";
import { EDITORIAL_COLLECTIONS, CINEMA_GUIDES } from "@/lib/collections";
import { HeroBanner } from "@/components/movies/HeroBanner";
import { TopImdbRow } from "@/components/movies/TopImdbRow";
import { HorizontalMovieRail } from "@/components/movies/HorizontalMovieRail";
import { ForYouRail } from "@/components/home/ForYouRail";
import { SurpriseMeCard } from "@/components/movies/SurpriseMeCard";
import { EditorialShowcase } from "@/components/home/EditorialShowcase";
import { MovieExplorer } from "@/components/movies/MovieExplorer";
import type { RuntimeBucket, SortOption } from "@/types/movie";

export const dynamic = "force-dynamic";

interface HomePageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

const QUICK_PICKS = [
  {
    label: "Son Yıllar (2015–2026)",
    href: "/?yearFrom=2015&yearTo=2026&sort=newest#kesfet",
    icon: Calendar,
    tone: "text-amber-200 border-amber-400/40 bg-amber-500/15 hover:bg-amber-500/25",
  },
  {
    label: "IMDb 8.5+ Başyapıtlar",
    href: "/?minImdb=8.5&sort=imdb_desc#kesfet",
    icon: Star,
    tone: "text-[#F5C518] border-[#F5C518]/30 bg-[#F5C518]/10 hover:bg-[#F5C518]/20",
  },
  {
    label: "2 Saatten Kısa",
    href: "/?runtime=short&sort=imdb_desc#kesfet",
    icon: Clock,
    tone: "text-sky-300 border-sky-400/30 bg-sky-500/10 hover:bg-sky-500/20",
  },
  {
    label: "Bilim Kurgu Seçkisi",
    href: "/?genres=Bilim+Kurgu&sort=imdb_desc#kesfet",
    icon: Sparkles,
    tone: "text-purple-300 border-purple-400/30 bg-purple-500/10 hover:bg-purple-500/20",
  },
  {
    label: "Netflix'te En İyiler",
    href: "/?providers=Netflix&sort=imdb_desc#kesfet",
    icon: Flame,
    tone: "text-rose-300 border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20",
  },
  {
    label: "Türk Sineması",
    href: "/koleksiyonlar/turk-sinemasi-odullu-secki",
    icon: Clapperboard,
    tone: "text-emerald-300 border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20",
  },
];

function pickRandomSubset<T>(items: T[], count: number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, count);
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const sp = await searchParams;
  const getStr = (key: string) => {
    const val = sp[key];
    return Array.isArray(val) ? val[0] : val;
  };

  const q = getStr("q");
  const genresRaw = getStr("genres");
  const providersRaw = getStr("providers");
  const minImdb = parseFloat(getStr("minImdb") ?? "0") || 0;
  const yearFrom = parseInt(getStr("yearFrom") ?? "0", 10) || undefined;
  const yearTo = parseInt(getStr("yearTo") ?? "0", 10) || undefined;
  const runtime = (getStr("runtime") as RuntimeBucket) || "all";
  const sort = (getStr("sort") as SortOption) || "imdb_desc";
  const page = parseInt(getStr("page") ?? "1", 10) || 1;
  const includeIncomplete = getStr("allArchive") === "1";

  const featuredCollections = EDITORIAL_COLLECTIONS.slice(0, 4);
  const featuredGuides = CINEMA_GUIDES.slice(0, 2);
  const editorialIds = Array.from(
    new Set([
      ...featuredCollections.flatMap((c) => c.movieIds),
      ...featuredGuides.map((g) => g.coverMovieId),
    ])
  );

  const latestYearAgg = await prisma.movieCache.aggregate({
    where: { posterUrl: { not: "" }, imdbVotes: { gte: 10000 } },
    _max: { releaseYear: true },
  });
  const latestYear = latestYearAgg._max.releaseYear ?? 2026;

  const [
    initialResult,
    featuredPoolResult,
    topImdbResult,
    trending2026Result,
    communityTopResult,
    endedMiniSeriesResult,
    editorialRows,
    recentReviewRows,
    totalArchiveCount,
    totalPosterCount,
    totalCommentCount,
  ] = await Promise.all([
    queryMovies({
      q,
      genres: genresRaw ? genresRaw.split(",").filter(Boolean) : [],
      providers: providersRaw ? providersRaw.split(",").filter(Boolean) : [],
      minImdb,
      includeIncomplete,
      yearFrom,
      yearTo,
      runtime,
      sort,
      page,
      limit: 16,
    }),
    queryMovies({
      yearFrom: latestYear,
      yearTo: latestYear,
      sort: "imdb_desc",
      minVotes: 10000,
      limit: 30,
      onlyWithPoster: true,
    }),
    queryMovies({
      sort: "imdb_desc",
      limit: 10,
      onlyWithPoster: true,
      minVotes: 50000,
      prioritizeNewest: false,
    }),
    queryMovies({
      yearFrom: latestYear,
      yearTo: latestYear,
      sort: "popular",
      limit: 12,
      onlyWithPoster: true,
    }),
    queryMovies({
      sort: "community_desc",
      minVotes: 15000,
      limit: 12,
      onlyWithPoster: true,
    }),
    queryMovies({
      mediaType: "MINI_SERIES",
      seriesStatus: "mini_ended",
      sort: "imdb_desc",
      minVotes: 10000,
      limit: 12,
      onlyWithPoster: true,
    }),
    prisma.movieCache.findMany({
      where: { id: { in: editorialIds } },
    }),
    prisma.comment.findMany({
      where: { isHidden: false, parentId: null },
      orderBy: [{ upvotesCount: "desc" }, { createdAt: "desc" }],
      take: 3,
      include: {
        user: { select: { username: true } },
        movie: { select: { id: true, title: true, releaseYear: true, mediaType: true } },
      },
    }),
    prisma.movieCache.count(),
    prisma.movieCache.count({
      where: { posterUrl: { not: "" }, dataSource: { in: ["CURATED", "ENRICHED", "TMDB"] } },
    }),
    prisma.comment.count({ where: { isHidden: false } }),
  ]);

  const featuredMovies = pickRandomSubset(featuredPoolResult.items, 5);

  const editorialMap = new Map(editorialRows.map((r) => [r.id, mapCacheToDTO(r)]));

  // Günün Filmi (takvim gününe göre Top 10 içinden döngüsel seçim)
  const dayOfYear = Math.floor(Date.now() / (1000 * 60 * 60 * 24));
  const movieOfTheDay =
    topImdbResult.items.length > 0
      ? topImdbResult.items[dayOfYear % topImdbResult.items.length]
      : featuredMovies[0] ?? null;

  const collectionsWithPosters = featuredCollections.map((col) => {
    const items = col.movieIds
      .map((id) => editorialMap.get(id))
      .filter((m): m is NonNullable<typeof m> => Boolean(m));
    const avgImdb =
      items.length > 0
        ? (items.reduce((s, m) => s + m.imdbRating, 0) / items.length).toFixed(1)
        : "8.2";
    return {
      ...col,
      posters: items.slice(0, 3).map((m) => ({
        id: m.id,
        title: m.title,
        posterUrl: m.posterUrl,
        releaseYear: m.releaseYear,
      })),
      avgImdb,
      count: items.length,
    };
  });

  const guidesWithCovers = featuredGuides.map((g) => {
    const cover = editorialMap.get(g.coverMovieId);
    return {
      ...g,
      coverUrl: cover?.backdropUrl || cover?.posterUrl || "",
    };
  });

  const recentReviews = recentReviewRows.map((r) => ({
    id: r.id,
    movieId: r.movie.id,
    mediaType: r.movie.mediaType,
    movieTitle: r.movie.title,
    movieYear: r.movie.releaseYear,
    username: r.user.username,
    rating: r.rating,
    content: r.content,
    isSpoiler: r.isSpoiler,
    upvotesCount: r.upvotesCount,
    createdAt: r.createdAt.toISOString(),
  }));

  return (
    <div className="space-y-12">
      {/* Çoklu Slayt Sinematik Hero (Son Yılın En Yüksek Puanlılarından Her Yenilemede Rastgele Seçki) */}
      <HeroBanner movies={featuredMovies} />

      {/* Hızlı Keşif Kısayolları */}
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

      {/* Son Yılın En Çok Konuşulanları Yatay Vitrini */}
      <HorizontalMovieRail
        title={`${latestYear}'nın En Çok Konuşulanları`}
        subtitle="Bu yılın en çok oy alan, öne çıkan güncel yapımları"
        movies={trending2026Result.items}
        href={`/?yearFrom=${latestYear}&yearTo=${latestYear}&sort=popular#kesfet`}
        icon="flame"
      />

      {/* Giriş Yapan Üyeler İçin Kişiselleştirilmiş Öneriler */}
      <ForYouRail />

      {/* Editör Seçkileri, Günün Filmi, Sinema Rehberi & Topluluk İncelemeleri */}
      <EditorialShowcase
        movieOfTheDay={movieOfTheDay}
        collections={collectionsWithPosters}
        guides={guidesWithCovers}
        recentReviews={recentReviews}
      />

      {/* Topluluğun En Yüksek Puan Verdikleri Yatay Vitrini */}
      <HorizontalMovieRail
        title="Topluluğun En Yüksek Puan Verdikleri"
        subtitle="FilmRehberi üyelerinin en beğendiği ve en yüksek oy verdiği filmler"
        movies={communityTopResult.items}
        href="/?sort=community_desc#kesfet"
        icon="sparkles"
      />

      {/* Final Yapmış Mini Diziler Vitrini */}
      <HorizontalMovieRail
        title="Final Yapmış Mini Diziler"
        subtitle="Yarım kalma derdi olmadan tek sezonda başlayıp biten yüksek puanlı mini diziler"
        movies={endedMiniSeriesResult.items}
        href="/diziler?status=mini_ended&sort=imdb_desc#dizi-kesfet"
        icon="flame"
      />

      {/* Tek Tıkla Şansımı Dene Sürpriz Film Kartı */}
      <SurpriseMeCard />

      {/* Gelişmiş Filtreleme & Sıralama Kataloğu */}
      <Suspense
        fallback={
          <div className="h-96 rounded-3xl border border-white/10 bg-[#121218] animate-pulse" />
        }
      >
        <MovieExplorer
          initialMovies={initialResult.items}
          initialTotal={initialResult.total}
          initialTotalPages={initialResult.totalPages}
        />
      </Suspense>

      {/* IMDb Zirvesindeki İlk 10 Film (Sayfa En Altında) */}
      <TopImdbRow movies={topImdbResult.items} />

      {/* Canlı Arşiv & Topluluk İstatistik Şeridi */}
      <section className="grid grid-cols-2 gap-3 rounded-3xl border border-white/10 bg-[#121218]/90 p-5 sm:grid-cols-4 sm:p-6">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-400 ring-1 ring-rose-500/25">
            <Film className="h-5 w-5" />
          </span>
          <div>
            <p className="font-display text-lg font-extrabold text-white sm:text-xl">
              {totalArchiveCount.toLocaleString("tr-TR")}
            </p>
            <p className="text-[11px] text-zinc-400">Kayıtlı Film Arşivi</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-amber-400/15 text-amber-400 ring-1 ring-amber-400/25">
            <Layers className="h-5 w-5" />
          </span>
          <div>
            <p className="font-display text-lg font-extrabold text-white sm:text-xl">
              {totalPosterCount.toLocaleString("tr-TR")}
            </p>
            <p className="text-[11px] text-zinc-400">Afişli Vitrin Filmi</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/25">
            <MessageSquare className="h-5 w-5" />
          </span>
          <div>
            <p className="font-display text-lg font-extrabold text-white sm:text-xl">
              {totalCommentCount.toLocaleString("tr-TR")}
            </p>
            <p className="text-[11px] text-zinc-400">Türkçe Topluluk Yorumu</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-sky-500/15 text-sky-400 ring-1 ring-sky-500/25">
            <Calendar className="h-5 w-5" />
          </span>
          <div>
            <p className="font-display text-lg font-extrabold text-white sm:text-xl">
              1970–{latestYear}
            </p>
            <p className="text-[11px] text-zinc-400">Güncel &amp; Klasik Katalog</p>
          </div>
        </div>
      </section>
    </div>
  );
}
