import React from "react";
import type { Metadata } from "next";
import { Scale } from "lucide-react";
import { getMovieById, queryMovies } from "@/lib/services/movie-service";
import { MovieCompareClient } from "@/components/compare/MovieCompareClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "İki Filmi Karşılaştır — IMDb, Süre ve Puan Düellosu",
  description:
    "İki film arasında kararsız mı kaldın? IMDb puanı, eleştirmen skoru, süre, tür ve fragmanları yan yana karşılaştır.",
};

interface ComparePageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function KarsilastirPage({ searchParams }: ComparePageProps) {
  const sp = await searchParams;
  const aRaw = Array.isArray(sp.a) ? sp.a[0] : sp.a;
  const bRaw = Array.isArray(sp.b) ? sp.b[0] : sp.b;

  const aId = parseInt(aRaw ?? "157336", 10) || 157336;
  const bId = parseInt(bRaw ?? "27205", 10) || 27205;

  const [fetchedA, fetchedB, catalog] = await Promise.all([
    getMovieById(aId),
    getMovieById(bId),
    queryMovies({ sort: "popular", limit: 32, onlyWithPoster: true }),
  ]);

  const movieA = fetchedA ?? catalog.items[0];
  const movieB =
    fetchedB && fetchedB.id !== movieA?.id
      ? fetchedB
      : catalog.items.find((m) => m.id !== movieA?.id) ?? catalog.items[0];

  if (!movieA || !movieB) {
    return null;
  }

  return (
    <div className="space-y-8">
      <div className="max-w-3xl space-y-3">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-400/10 px-3.5 py-1 text-xs font-bold text-amber-300">
          <Scale className="h-3.5 w-3.5" />
          Film Düellosu
        </span>
        <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          İki Filmi Yan Yana Karşılaştır
        </h1>
        <p className="text-sm text-zinc-400 sm:text-base">
          İki film arasında kararsız kaldıysan IMDb puanlarını, oy sayılarını,
          Metacritic skorlarını, sürelerini ve fragmanlarını tek ekranda kıyasla.
        </p>
      </div>

      <MovieCompareClient
        initialMovieA={movieA}
        initialMovieB={movieB}
        catalogSample={catalog.items}
      />
    </div>
  );
}
