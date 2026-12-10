"use client";

import React from "react";
import Link from "next/link";
import {
  Star,
  Play,
  Bookmark,
  BookmarkCheck,
  Heart,
  Eye,
  Clock,
  MessageSquare,
} from "lucide-react";
import {
  formatSeriesSpan,
  getMediaHref,
  isSeriesItem,
  type MovieDTO,
} from "@/types/movie";
import { useApp } from "@/components/providers/AppProvider";
import { formatRuntime } from "@/lib/utils";
import { MoviePoster } from "@/components/movies/MoviePoster";

interface MovieCardProps {
  movie: MovieDTO;
}

export function MovieCard({ movie }: MovieCardProps) {
  const { openTrailer, toggleMovieList, isInList } = useApp();
  const inWatchlist = isInList(movie.id, "WATCHLIST");
  const isFavorite = isInList(movie.id, "FAVORITE");
  const isWatched = isInList(movie.id, "WATCHED");
  const isSeries = isSeriesItem(movie);
  const href = getMediaHref(movie);

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#121218] transition duration-300 hover:-translate-y-1 hover:border-amber-400/45 hover:shadow-2xl hover:shadow-rose-950/30">
      {/* Poster Alanı */}
      <div className="relative aspect-[2/3] w-full overflow-hidden bg-zinc-900">
        <Link href={href} className="block h-full w-full">
          <MoviePoster
            src={movie.posterUrl}
            alt={movie.title}
            year={movie.releaseYear}
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
        </Link>

        {/* Üst Gradient & IMDb + Dizi Rozeti */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/80 to-transparent" />
        <div className="absolute left-3 top-3 flex flex-col items-start gap-1.5">
          <div className="flex items-center gap-1 rounded-lg bg-black/80 px-2 py-1 text-xs font-extrabold text-[#F5C518] ring-1 ring-[#F5C518]/40 backdrop-blur-md">
            <Star className="h-3.5 w-3.5 fill-[#F5C518]" />
            <span>{movie.imdbRating.toFixed(1)}</span>
            <span className="text-[10px] font-semibold text-zinc-300">IMDb</span>
          </div>
          {isSeries && (
            <span className="rounded-md bg-indigo-600/90 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white shadow backdrop-blur-md">
              {movie.mediaType === "MINI_SERIES" ? "Mini Dizi" : "Dizi"}
            </span>
          )}
        </div>

        {/* Tek Tıkla İzleme Listesi & Favori */}
        <div className="absolute right-3 top-3 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => void toggleMovieList(movie.id, "WATCHLIST")}
            title={inWatchlist ? "İzleme Listesinden Çıkar" : "İzleme Listesine Ekle"}
            className={`rounded-lg p-2 backdrop-blur-md transition ${
              inWatchlist
                ? "bg-amber-400 text-black shadow-lg"
                : "bg-black/70 text-zinc-200 ring-1 ring-white/15 hover:bg-black/90 hover:text-amber-400"
            }`}
          >
            {inWatchlist ? (
              <BookmarkCheck className="h-4 w-4" />
            ) : (
              <Bookmark className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            onClick={() => void toggleMovieList(movie.id, "FAVORITE")}
            title={isFavorite ? "Favorilerden Çıkar" : "Favorilere Ekle"}
            className={`rounded-lg p-2 backdrop-blur-md transition ${
              isFavorite
                ? "bg-rose-600 text-white shadow-lg"
                : "bg-black/70 text-zinc-200 ring-1 ring-white/15 opacity-0 group-hover:opacity-100 hover:bg-black/90 hover:text-rose-400"
            }`}
          >
            <Heart className={`h-4 w-4 ${isFavorite ? "fill-current" : ""}`} />
          </button>

          <button
            type="button"
            onClick={() => void toggleMovieList(movie.id, "WATCHED")}
            title={isWatched ? "İzlediklerimden Çıkar" : "İzledim Olarak İşaretle"}
            className={`rounded-lg p-2 backdrop-blur-md transition ${
              isWatched
                ? "bg-emerald-500 text-black shadow-lg"
                : "bg-black/70 text-zinc-200 ring-1 ring-white/15 opacity-0 group-hover:opacity-100 hover:bg-black/90 hover:text-emerald-400"
            }`}
          >
            <Eye className="h-4 w-4" />
          </button>
        </div>

        {/* Hover Hızlı Bakış Özeti + Fragman Butonu */}
        <div className="absolute inset-x-0 bottom-0 flex flex-col gap-2 bg-gradient-to-t from-[#0d0d13] via-black/85 to-transparent p-3 pt-12 opacity-95 transition duration-300 sm:opacity-0 sm:group-hover:opacity-100">
          <p className="hidden sm:line-clamp-2 text-[11px] leading-relaxed text-zinc-200/95">
            {movie.overview}
          </p>
          <button
            type="button"
            onClick={() => openTrailer(movie)}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-rose-600/95 px-3 py-2 text-xs font-semibold text-white shadow-lg transition hover:bg-rose-500"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            Fragman İzle
          </button>
        </div>
      </div>

      {/* İçerik */}
      <div className="flex flex-1 flex-col p-3.5">
        <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px] text-zinc-400">
          <span className="truncate">{formatSeriesSpan(movie)}</span>
          <span className="inline-flex shrink-0 items-center gap-1">
            {isSeries && movie.seasonsCount ? (
              <span className="font-semibold text-indigo-300">
                {movie.seasonsCount} Sezon
              </span>
            ) : (
              <>
                <Clock className="h-3 w-3" />
                {formatRuntime(movie.runtime)}
              </>
            )}
          </span>
        </div>

        <Link
          href={href}
          className="line-clamp-1 text-sm font-bold text-white transition hover:text-amber-400"
        >
          {movie.title}
        </Link>

        <p className="mt-1 line-clamp-1 text-xs text-zinc-400">
          {movie.genres.slice(0, 3).join(" • ")}
        </p>

        {/* Platformlar & Topluluk Bilgisi */}
        <div className="mt-auto flex items-center justify-between gap-2 border-t border-white/5 pt-3 text-xs">
          <div className="flex flex-wrap gap-1">
            {movie.providers.slice(0, 2).map((p) => (
              <span
                key={p}
                className="rounded-md border border-white/10 bg-white/5 px-1.5 py-0.5 text-[10px] font-medium text-zinc-300"
              >
                {p}
              </span>
            ))}
          </div>
          <div className="flex items-center gap-2 text-[11px] text-zinc-400 shrink-0">
            {movie.communityRating > 0 && (
              <span className="font-semibold text-emerald-400">
                ★ {movie.communityRating.toFixed(1)}
              </span>
            )}
            <span className="inline-flex items-center gap-1">
              <MessageSquare className="h-3 w-3" />
              {movie.commentCount}
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}
