import React, { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { Tv, Star, Flame, Sparkles, Calendar, Layers } from "lucide-react";
import { prisma } from "@/lib/db";
import { queryMovies } from "@/lib/services/movie-service";
import { HeroBanner } from "@/components/movies/HeroBanner";
import { HorizontalMovieRail } from "@/components/movies/HorizontalMovieRail";
import { TopImdbRow } from "@/components/movies/TopImdbRow";
import { SeriesExplorer } from "@/components/movies/SeriesExplorer";
import { getSiteUrl } from "@/lib/seo";
import type { SeriesStatus, SortOption } from "@/types/movie";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "En İyi Diziler, Mini Diziler ve IMDb Sıralamaları (2026)",
  description:
    "2026'nın en yeni dizileri, bir hafta sonunda bitirebileceğin mini diziler, sezon/bölüm rehberi, gömülü fragmanlar ve Türkçe topluluk yorumları.",
  alternates: { canonical: `${getSiteUrl()}/diziler` },
};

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
  const minImdb = parseFloat(getStr("minImdb") ?? "0") || 0;
  const yearFrom = parseInt(getStr("yearFrom") ?? "0", 10) || undefined;
  const yearTo = parseInt(getStr("yearTo") ?? "0", 10) || undefined;
  const sort = (getStr("sort") as SortOption) || "imdb_desc";
  const page = parseInt(getStr("page") ?? "1", 10) || 1;

  const [
    initialResult,
    heroPool,
    trendingRecent,
    endedMiniRecent,
    miniSeriesRail,
    top10Series,
    totalSeriesCount,
    miniSeriesCount,
  ] = await Promise.all([
    queryMovies({
      mediaType: "ALL_SERIES",
      seriesStatus: status,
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
      where: { mediaType: "MINI_SERIES", posterUrl: { not: "" } },
    }),
  ]);

  const heroItems = pickRandomSubset(
    heroPool.items.length > 0 ? heroPool.items : top10Series.items,
    5
  );

  const QUICK_PICKS = [
    {
      label: "2024–2026 Güncel Diziler",
      href: "/diziler?yearFrom=2024&yearTo=2026&sort=popular#dizi-kesfet",
      icon: Calendar,
      tone: "text-amber-200 border-amber-400/40 bg-amber-500/15 hover:bg-amber-500/25",
    },
    {
      label: "IMDb 8.5+ Efsaneler",
      href: "/diziler?minImdb=8.5&sort=imdb_desc#dizi-kesfet",
      icon: Star,
      tone: "text-[#F5C518] border-[#F5C518]/30 bg-[#F5C518]/10 hover:bg-[#F5C518]/20",
    },
    {
      label: "Final Yapmış Mini Diziler",
      href: "/diziler?status=mini_ended&sort=imdb_desc#dizi-kesfet",
      icon: Layers,
      tone: "text-indigo-300 border-indigo-400/35 bg-indigo-500/15 hover:bg-indigo-500/25",
    },
    {
      label: "Bilim Kurgu Dizileri",
      href: "/diziler?genres=Bilim+Kurgu&sort=imdb_desc#dizi-kesfet",
      icon: Sparkles,
      tone: "text-purple-300 border-purple-400/30 bg-purple-500/10 hover:bg-purple-500/20",
    },
    {
      label: "Suç & Gerilim",
      href: "/diziler?genres=Suç&sort=imdb_desc#dizi-kesfet",
      icon: Flame,
      tone: "text-rose-300 border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20",
    },
  ];

  return (
    <div className="space-y-12">
      {/* Dizi Başlık Özet Barı */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-400/35 bg-indigo-500/15 px-3 py-1 text-xs font-bold text-indigo-300">
            <Tv className="h-3.5 w-3.5" />
            Dizi &amp; Mini Dizi Arşivi
          </span>
          <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            En İyi Dizileri Keşfet
          </h1>
        </div>
        <div className="flex items-center gap-3 text-xs text-zinc-400">
          <span className="rounded-xl border border-white/10 bg-[#121218] px-3 py-2">
            <strong className="text-white">{totalSeriesCount.toLocaleString("tr-TR")}</strong>{" "}
            afişli dizi
          </span>
          <span className="rounded-xl border border-white/10 bg-[#121218] px-3 py-2">
            <strong className="text-indigo-300">{miniSeriesCount.toLocaleString("tr-TR")}</strong>{" "}
            mini dizi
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

      {/* Bir Hafta Sonunda Bitir: Tüm Zamanların En İyi Final Yapmış Mini Dizileri */}
      <HorizontalMovieRail
        title="Tüm Zamanların En İyi Final Yapmış Mini Dizileri"
        subtitle="Chernobyl'den Kardeşler Takımı'na tek sezonda tarih yazan başyapıtlar"
        movies={miniSeriesRail.items}
        href="/diziler?status=mini_ended&sort=imdb_desc#dizi-kesfet"
        icon="flame"
      />

      {/* Gelişmiş Dizi Kataloğu */}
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

      {/* IMDb Zirvesindeki İlk 10 Dizi */}
      <TopImdbRow
        movies={top10Series.items}
        title="IMDb Zirvesindeki İlk 10 Dizi"
        subtitle="Tüm zamanların en yüksek IMDb puanlı efsane dizileri."
      />
    </div>
  );
}
