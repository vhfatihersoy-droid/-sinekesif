import React, { Suspense } from "react";
import Link from "next/link";
import { Flame, Star, Clock, Sparkles, Clapperboard, Calendar } from "lucide-react";
import { queryMovies } from "@/lib/services/movie-service";
import { HeroBanner } from "@/components/movies/HeroBanner";
import { TopImdbRow } from "@/components/movies/TopImdbRow";
import { MovieExplorer } from "@/components/movies/MovieExplorer";
import type { RuntimeBucket, SortOption } from "@/types/movie";

export const dynamic = "force-dynamic";

interface HomePageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

const QUICK_PICKS = [
  {
    label: "Son 10 Yıl (2016–2026)",
    href: "/?yearFrom=2016&yearTo=2026&sort=newest#kesfet",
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
    href: "/?q=Ceylan#kesfet",
    icon: Clapperboard,
    tone: "text-emerald-300 border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20",
  },
];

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

  const [initialResult, featuredResult, topImdbResult] = await Promise.all([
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
    queryMovies({ sort: "popular", limit: 5, onlyWithPoster: true }),
    queryMovies({ sort: "imdb_desc", limit: 10, onlyWithPoster: true, minVotes: 50000 }),
  ]);

  return (
    <div className="space-y-10">
      {/* Çoklu Slayt Sinematik Hero */}
      <HeroBanner movies={featuredResult.items} />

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

      {/* IMDb Top 10 Yatay Sinema Şeridi */}
      <TopImdbRow movies={topImdbResult.items} />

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
    </div>
  );
}
