"use client";

import React, { useEffect, useState } from "react";
import { Play, Bookmark, BookmarkCheck, Star } from "lucide-react";
import type { MovieDTO } from "@/types/movie";
import { useApp } from "@/components/providers/AppProvider";
import { MoviePoster } from "@/components/movies/MoviePoster";

interface StickyMovieBarProps {
  movie: MovieDTO;
}

export function StickyMovieBar({ movie }: StickyMovieBarProps) {
  const { openTrailer, toggleMovieList, isInList } = useApp();
  const [visible, setVisible] = useState(false);

  const inWatchlist = isInList(movie.id, "WATCHLIST");

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 440);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div
      aria-hidden={!visible}
      className={`fixed inset-x-0 top-[61px] z-30 border-b border-white/10 bg-[#09090B]/90 backdrop-blur-xl transition-all duration-300 ${
        visible
          ? "translate-y-0 opacity-100 pointer-events-auto"
          : "-translate-y-4 opacity-0 pointer-events-none"
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-2.5 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <div className="h-10 w-7 shrink-0 overflow-hidden rounded-md border border-white/15 bg-zinc-900">
            <MoviePoster
              src={movie.posterUrl}
              alt={movie.title}
              className="h-full w-full object-cover"
            />
          </div>
          <div className="min-w-0">
            <p className="truncate font-display text-sm font-extrabold text-white">
              {movie.title}
            </p>
            <div className="flex items-center gap-2 text-xs text-zinc-400">
              <span>{movie.releaseYear}</span>
              <span>•</span>
              <span className="inline-flex items-center gap-1 font-bold text-[#F5C518]">
                <Star className="h-3 w-3 fill-[#F5C518]" />
                {movie.imdbRating.toFixed(1)}
              </span>
              {movie.communityRating > 0 && (
                <>
                  <span className="hidden sm:inline">•</span>
                  <span className="hidden sm:inline font-semibold text-emerald-400">
                    Topluluk ★ {movie.communityRating.toFixed(1)}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => openTrailer(movie)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white shadow-md shadow-rose-950/40 transition hover:bg-rose-500"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            <span className="hidden sm:inline">Fragman İzle</span>
            <span className="sm:hidden">Fragman</span>
          </button>

          <button
            type="button"
            onClick={() => void toggleMovieList(movie.id, "WATCHLIST")}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
              inWatchlist
                ? "border-amber-400 bg-amber-400 text-black"
                : "border-white/15 bg-white/5 text-zinc-200 hover:bg-white/10"
            }`}
          >
            {inWatchlist ? (
              <>
                <BookmarkCheck className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Listemde</span>
              </>
            ) : (
              <>
                <Bookmark className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Listeye Ekle</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
