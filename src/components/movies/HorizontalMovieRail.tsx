"use client";

import React, { useRef } from "react";
import Link from "next/link";
import {
  Star,
  Play,
  ChevronLeft,
  ChevronRight,
  Bookmark,
  BookmarkCheck,
  MessageSquare,
  Flame,
  Sparkles,
} from "lucide-react";
import { getMediaHref, isSeriesItem, type MovieDTO } from "@/types/movie";
import { useApp } from "@/components/providers/AppProvider";
import { MoviePoster } from "@/components/movies/MoviePoster";

interface HorizontalMovieRailProps {
  title: string;
  subtitle: string;
  movies: MovieDTO[];
  href: string;
  icon?: "flame" | "sparkles";
}

export function HorizontalMovieRail({
  title,
  subtitle,
  movies,
  href,
  icon = "flame",
}: HorizontalMovieRailProps) {
  const { openTrailer, toggleMovieList, isInList } = useApp();
  const railRef = useRef<HTMLDivElement>(null);

  if (movies.length === 0) return null;

  const scrollBy = (dir: "left" | "right") => {
    if (!railRef.current) return;
    railRef.current.scrollBy({
      left: dir === "left" ? -480 : 480,
      behavior: "smooth",
    });
  };

  const Icon = icon === "sparkles" ? Sparkles : Flame;

  return (
    <section className="space-y-4">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 font-display text-xl font-extrabold tracking-tight text-white">
            <Icon
              className={`h-5 w-5 ${
                icon === "sparkles" ? "text-emerald-400" : "text-rose-500"
              }`}
            />
            {title}
          </h2>
          <p className="mt-0.5 text-xs text-zinc-400">{subtitle}</p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href={href}
            className="text-xs font-semibold text-amber-400 transition hover:text-amber-300"
          >
            Tümünü Gör →
          </Link>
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
      </div>

      <div className="group/rail relative">
        <button
          type="button"
          onClick={() => scrollBy("left")}
          aria-label="Sola kaydır"
          className="hidden sm:flex absolute left-2 top-1/2 z-20 h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/75 text-white shadow-xl backdrop-blur-md opacity-0 transition hover:border-amber-400/60 hover:bg-black group-hover/rail:opacity-100"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        <button
          type="button"
          onClick={() => scrollBy("right")}
          aria-label="Sağa kaydır"
          className="hidden sm:flex absolute right-2 top-1/2 z-20 h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/75 text-white shadow-xl backdrop-blur-md opacity-0 transition hover:border-amber-400/60 hover:bg-black group-hover/rail:opacity-100"
        >
          <ChevronRight className="h-5 w-5" />
        </button>

        <div
          ref={railRef}
          className="no-scrollbar flex gap-4 overflow-x-auto pb-2 pt-1 snap-x snap-mandatory"
        >
          {movies.map((movie) => {
            const inWatchlist = isInList(movie.id, "WATCHLIST");
            return (
              <article
                key={movie.id}
                className="group relative flex w-44 sm:w-48 shrink-0 snap-start flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#121218] transition duration-300 hover:-translate-y-1 hover:border-amber-400/45 hover:shadow-2xl hover:shadow-rose-950/25"
              >
                <div className="relative aspect-[2/3] w-full overflow-hidden bg-zinc-900">
                  <Link href={getMediaHref(movie)} className="block h-full w-full">
                    <MoviePoster
                      src={movie.posterUrl}
                      alt={movie.title}
                      year={movie.releaseYear}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                  </Link>

                  <div className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-black/80 to-transparent" />

                  <div className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-lg bg-black/80 px-2 py-0.5 text-[11px] font-extrabold text-[#F5C518] ring-1 ring-[#F5C518]/35 backdrop-blur-md">
                    <Star className="h-3 w-3 fill-[#F5C518]" />
                    {movie.imdbRating.toFixed(1)}
                  </div>

                  <button
                    type="button"
                    onClick={() => void toggleMovieList(movie.id, "WATCHLIST")}
                    title={
                      inWatchlist
                        ? "İzleme Listesinden Çıkar"
                        : "İzleme Listesine Ekle"
                    }
                    className={`absolute right-2.5 top-2.5 rounded-lg p-1.5 backdrop-blur-md transition ${
                      inWatchlist
                        ? "bg-amber-400 text-black shadow-lg"
                        : "bg-black/70 text-zinc-200 ring-1 ring-white/15 hover:text-amber-400"
                    }`}
                  >
                    {inWatchlist ? (
                      <BookmarkCheck className="h-3.5 w-3.5" />
                    ) : (
                      <Bookmark className="h-3.5 w-3.5" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => openTrailer(movie)}
                    title="Fragman İzle"
                    className="absolute bottom-2.5 right-2.5 flex h-9 w-9 items-center justify-center rounded-full bg-rose-600/95 text-white shadow-lg opacity-0 transition group-hover:opacity-100 hover:bg-rose-500"
                  >
                    <Play className="h-4 w-4 fill-current ml-0.5" />
                  </button>
                </div>

                <div className="flex flex-1 flex-col p-3">
                  <Link
                    href={getMediaHref(movie)}
                    className="line-clamp-1 text-xs font-bold text-white transition hover:text-amber-400"
                  >
                    {movie.title}
                  </Link>
                  <div className="mt-1 flex items-center justify-between text-[11px] text-zinc-400">
                    <span className="truncate">
                      {movie.releaseYear}
                      {isSeriesItem(movie) && movie.seasonsCount
                        ? ` • ${movie.seasonsCount} Sezon`
                        : ` • ${movie.genres[0]}`}
                    </span>
                    {movie.communityRating > 0 && (
                      <span className="inline-flex items-center gap-0.5 text-emerald-400 font-semibold shrink-0 ml-1">
                        <MessageSquare className="h-2.5 w-2.5" />
                        {movie.communityRating.toFixed(1)}
                      </span>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* Sağ kenar sinematik yumuşak geçiş */}
        <div className="pointer-events-none absolute inset-y-0 right-0 hidden w-12 bg-gradient-to-l from-[#09090B] to-transparent sm:block" />
      </div>
    </section>
  );
}
