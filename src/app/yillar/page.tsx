import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { Calendar, Star, ArrowRight, Film, Sparkles } from "lucide-react";
import { prisma } from "@/lib/db";
import { mapCacheToDTO } from "@/lib/services/movie-service";
import { MovieCard } from "@/components/movies/MovieCard";
import { getSiteUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Yıllara Göre Sinema Zaman Tüneli (1970–2026)",
  description:
    "2026'dan 1970'lere kadar her yılın en yüksek IMDb puanlı ve en çok konuşulan filmlerini tek sayfada keşfet.",
  alternates: { canonical: `${getSiteUrl()}/yillar` },
};

const YEAR_BUCKETS: { label: string; subtitle: string; from: number; to: number }[] = [
  { label: "2026", subtitle: "Yılın en yeni ve en yüksek puanlı yapımları", from: 2026, to: 2026 },
  { label: "2025", subtitle: "2025 vizyonunun öne çıkan filmleri", from: 2025, to: 2025 },
  { label: "2024", subtitle: "2024 sinema yılının en iyileri", from: 2024, to: 2024 },
  { label: "2023", subtitle: "2023'e damga vuran yapımlar", from: 2023, to: 2023 },
  { label: "2022", subtitle: "2022'nin en yüksek oylu seçkisi", from: 2022, to: 2022 },
  { label: "2020–2021", subtitle: "Pandemi döneminin unutulmaz filmleri", from: 2020, to: 2021 },
  { label: "2015–2019", subtitle: "Modern sinemanın altın 5 yılı", from: 2015, to: 2019 },
  { label: "Klasikler (1970–2014)", subtitle: "Sinema tarihine kazınan başyapıtlar", from: 1970, to: 2014 },
];

export default async function YillarPage() {
  const sections = await Promise.all(
    YEAR_BUCKETS.map(async (bucket) => {
      const where = {
        releaseYear: { gte: bucket.from, lte: bucket.to },
        posterUrl: { not: "" },
        dataSource: { in: ["CURATED", "ENRICHED", "TMDB"] },
      };
      const [count, agg, rows] = await Promise.all([
        prisma.movieCache.count({ where }),
        prisma.movieCache.aggregate({ where, _avg: { imdbRating: true } }),
        prisma.movieCache.findMany({
          where: { ...where, imdbVotes: { gte: 10000 } },
          orderBy: [{ imdbRating: "desc" }, { imdbVotes: "desc" }],
          take: 4,
        }),
      ]);

      return {
        ...bucket,
        count,
        avgImdb: agg._avg.imdbRating ? agg._avg.imdbRating.toFixed(1) : "7.5",
        movies: rows.map(mapCacheToDTO),
      };
    })
  );

  return (
    <div className="space-y-12">
      {/* Üst Başlık */}
      <header className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-[#191524] via-[#121218] to-[#0c0c12] p-6 sm:p-10 shadow-2xl space-y-5">
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-amber-400/10 blur-3xl" />
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-400/10 px-3 py-1 text-xs font-bold text-amber-300">
          <Calendar className="h-3.5 w-3.5" />
          Sinema Zaman Tüneli
        </span>
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          Yıllara Göre En İyi Filmler
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-zinc-300">
          2026&apos;nın en taze yapımlarından 1970&apos;lerin ölümsüz klasiklerine kadar sinema tarihini yıl yıl gez. İstediğin döneme tek tıkla atlayabilirsin.
        </p>

        {/* Hızlı Dönem Atlama Çipleri */}
        <div className="flex flex-wrap gap-2 pt-1">
          {sections.map((s) => (
            <a
              key={s.label}
              href={`#yil-${s.from}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-zinc-200 transition hover:border-amber-400/50 hover:text-amber-300"
            >
              <span>{s.label}</span>
              <span className="text-[10px] text-zinc-500">({s.count})</span>
            </a>
          ))}
        </div>
      </header>

      {/* Her Dönem İçin Vitrin Şeridi */}
      <div className="space-y-12">
        {sections.map((sec) => (
          <section
            key={sec.label}
            id={`yil-${sec.from}`}
            className="scroll-mt-24 space-y-5"
          >
            <div className="flex flex-col gap-3 border-b border-white/10 pb-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="font-display text-2xl font-extrabold text-white">
                    {sec.label}
                  </h2>
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/5 px-2.5 py-0.5 text-xs font-semibold text-zinc-300">
                    <Film className="h-3 w-3 text-rose-400" />
                    {sec.count.toLocaleString("tr-TR")} afişli film
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#F5C518]/10 px-2.5 py-0.5 text-xs font-bold text-[#F5C518]">
                    <Star className="h-3 w-3 fill-[#F5C518]" />
                    Ort. {sec.avgImdb}
                  </span>
                </div>
                <p className="mt-1 text-xs text-zinc-400">{sec.subtitle}</p>
              </div>

              <Link
                href={`/?yearFrom=${sec.from}&yearTo=${sec.to}&sort=imdb_desc#kesfet`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/35 bg-amber-400/10 px-4 py-2 text-xs font-bold text-amber-300 transition hover:bg-amber-400/20 shrink-0"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {sec.label} Filmlerinin Tamamını Gör
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {sec.movies.map((m) => (
                <MovieCard key={`${sec.label}-${m.id}`} movie={m} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
