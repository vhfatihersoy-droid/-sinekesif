"use client";

import React, { useRef } from "react";
import Link from "next/link";
import { Star, Play, ChevronLeft, ChevronRight, Trophy } from "lucide-react";
import { getMediaHref, isSeriesItem, type MovieDTO } from "@/types/movie";
import { useApp } from "@/components/providers/AppProvider";
import { MoviePoster } from "@/components/movies/MoviePoster";

interface TopImdbRowProps {
  movies: MovieDTO[];
  title?: string;
  subtitle?: string;
}

export function TopImdbRow({
  movies,
  title = "IMDb Zirvesindeki İlk 10 Film",
  subtitle = "Tüm zamanların en yüksek IMDb puanlı yapımları tek şeritte.",
}: TopImdbRowProps) {
  const { openTrailer } = useApp();
  const rowRef = useRef<HTMLDivElement>(null);

  const scrollBy = (dir: "left" | "right") => {
    if (!rowRef.current) return;
    const offset = dir === "left" ? -420 : 420;
    rowRef.current.scrollBy({ left: offset, behavior: "smooth" });
  };

  if (movies.length === 0) return null;

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-extrabold tracking-tight text-white">
            <Trophy className="h-5 w-5 text-[#F5C518]" />
            {title}
          </h2>
          <p className="text-xs text-zinc-400">
            {subtitle}
          </p>
        </div>

        <div className="hidden sm:flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => scrollBy("left")}
            aria-label="Sola kaydır"
            className="rounded-xl border border-white/10 bg-[#121218] p-2 text-zinc-300 transition hover:border-amber-400/50 hover:text-white"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollBy("right")}
            aria-label="Sağa kaydır"
            className="rounded-xl border border-white/10 bg-[#121218] p-2 text-zinc-300 transition hover:border-amber-400/50 hover:text-white"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="group/rail relative">
        <button
          type="button"
          onClick={() => scrollBy("left")}
          aria-label="Sola kaydır"
          className="hidden sm:flex absolute left-2 top-1/2 z-20 h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/75 text-white shadow-xl backdrop-blur-md opacity-0 transition hover:border-[#F5C518]/60 hover:bg-black group-hover/rail:opacity-100"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        <button
          type="button"
          onClick={() => scrollBy("right")}
          aria-label="Sağa kaydır"
          className="hidden sm:flex absolute right-2 top-1/2 z-20 h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/75 text-white shadow-xl backdrop-blur-md opacity-0 transition hover:border-[#F5C518]/60 hover:bg-black group-hover/rail:opacity-100"
        >
          <ChevronRight className="h-5 w-5" />
        </button>

        <div
          ref={rowRef}
          className="no-scrollbar flex gap-4 overflow-x-auto pb-2 pt-1 snap-x snap-mandatory"
        >
        {movies.map((movie, idx) => (
          <div
            key={movie.id}
            className="group relative flex w-52 shrink-0 snap-start items-end pl-6"
          >
            {/* Dev Sıra Numarası */}
            <span
              className="pointer-events-none absolute -left-1 bottom-2 z-0 select-none text-7xl font-black leading-none tracking-tighter text-transparent transition group-hover:scale-105"
              style={{
                WebkitTextStroke: "2px rgba(245, 197, 24, 0.45)",
              }}
            >
              {idx + 1}
            </span>

            <div className="relative z-10 w-full overflow-hidden rounded-2xl border border-white/10 bg-[#121218] shadow-xl transition duration-300 group-hover:-translate-y-1 group-hover:border-[#F5C518]/50">
              <div className="relative aspect-[2/3] w-full overflow-hidden bg-zinc-900">
                <Link href={getMediaHref(movie)} className="block h-full w-full">
                  <MoviePoster
                    src={movie.posterUrl}
                    alt={movie.title}
                    year={movie.releaseYear}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                </Link>

                <div className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-md bg-black/80 px-2 py-0.5 text-[11px] font-extrabold text-[#F5C518] ring-1 ring-[#F5C518]/40 backdrop-blur-md">
                  <Star className="h-3 w-3 fill-[#F5C518]" />
                  {movie.imdbRating.toFixed(1)}
                </div>

                <button
                  type="button"
                  onClick={() => openTrailer(movie)}
                  title="Fragman İzle"
                  className="absolute bottom-2.5 right-2.5 flex h-9 w-9 items-center justify-center rounded-full bg-rose-600/95 text-white shadow-lg opacity-0 transition group-hover:opacity-100 hover:bg-rose-500"
                >
                  <Play className="h-4 w-4 fill-current ml-0.5" />
                </button>
              </div>

              <div className="p-3">
                <Link
                  href={getMediaHref(movie)}
                  className="line-clamp-1 text-xs font-bold text-white hover:text-amber-400"
                >
                  {movie.title}
                </Link>
                <p className="mt-0.5 text-[11px] text-zinc-400">
                  {movie.releaseYear}
                  {isSeriesItem(movie) && movie.seasonsCount
                    ? ` • ${movie.seasonsCount} Sezon`
                    : ` • ${movie.genres[0]}`}
                </p>
              </div>
            </div>
          </div>
        ))}
        </div>
        <div className="pointer-events-none absolute inset-y-0 right-0 hidden w-12 bg-gradient-to-l from-[#09090B] to-transparent sm:block" />
      </div>
    </section>
  );
}
