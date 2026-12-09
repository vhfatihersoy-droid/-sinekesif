"use client";

import React from "react";
import Link from "next/link";
import {
  Play,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  Heart,
  ExternalLink,
  Scale,
  Share2,
} from "lucide-react";
import type { MovieDTO } from "@/types/movie";
import { useApp } from "@/components/providers/AppProvider";

export function MovieDetailActions({ movie }: { movie: MovieDTO }) {
  const { openTrailer, toggleMovieList, isInList, showToast } = useApp();

  const handleShare = async () => {
    const url = `${window.location.origin}/film/${movie.id}`;
    try {
      await navigator.clipboard.writeText(
        `${movie.title} (${movie.releaseYear}) — IMDb ${movie.imdbRating.toFixed(1)} | ${url}`
      );
      showToast("Film bağlantısı panoya kopyalandı!", "success");
    } catch {
      showToast(url, "info");
    }
  };

  const inWatchlist = isInList(movie.id, "WATCHLIST");
  const isWatched = isInList(movie.id, "WATCHED");
  const isFavorite = isInList(movie.id, "FAVORITE");

  return (
    <div className="flex flex-wrap items-center gap-3 pt-2">
      {movie.trailers.length > 0 ? (
        <button
          type="button"
          onClick={() => openTrailer(movie)}
          className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-rose-900/40 transition hover:bg-rose-500"
        >
          <Play className="h-4 w-4 fill-current" />
          Fragmanı İzle ({movie.trailers.length})
        </button>
      ) : (
        <a
          href={`https://www.youtube.com/results?search_query=${encodeURIComponent(
            `${movie.originalTitle} ${movie.releaseYear} official trailer`
          )}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-rose-900/40 transition hover:bg-rose-500"
        >
          <Play className="h-4 w-4 fill-current" />
          YouTube&apos;da Fragman Ara
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      )}

      {movie.imdbId && (
        <a
          href={`https://www.imdb.com/title/${movie.imdbId}/`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#F5C518]/35 bg-[#F5C518]/10 px-4 py-3 text-sm font-bold text-[#F5C518] transition hover:bg-[#F5C518]/20"
        >
          IMDb Sayfası
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      )}

      <button
        type="button"
        onClick={() => void toggleMovieList(movie.id, "WATCHLIST")}
        className={`inline-flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition ${
          inWatchlist
            ? "border-amber-400 bg-amber-400 text-black"
            : "border-white/15 bg-white/5 text-zinc-100 hover:bg-white/10"
        }`}
      >
        {inWatchlist ? (
          <BookmarkCheck className="h-4 w-4" />
        ) : (
          <Bookmark className="h-4 w-4" />
        )}
        {inWatchlist ? "İzleme Listende" : "İzleme Listem"}
      </button>

      <button
        type="button"
        onClick={() => void toggleMovieList(movie.id, "WATCHED")}
        className={`inline-flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition ${
          isWatched
            ? "border-emerald-500 bg-emerald-500/20 text-emerald-300"
            : "border-white/15 bg-white/5 text-zinc-100 hover:bg-white/10"
        }`}
      >
        <CheckCircle2 className="h-4 w-4" />
        {isWatched ? "İzledim" : "İzledim İşaretle"}
      </button>

      <button
        type="button"
        onClick={() => void toggleMovieList(movie.id, "FAVORITE")}
        className={`inline-flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition ${
          isFavorite
            ? "border-rose-500 bg-rose-500/20 text-rose-300"
            : "border-white/15 bg-white/5 text-zinc-100 hover:bg-white/10"
        }`}
      >
        <Heart className={`h-4 w-4 ${isFavorite ? "fill-rose-400" : ""}`} />
        {isFavorite ? "Favorilerimde" : "Favori"}
      </button>

      <Link
        href={`/karsilastir?a=${movie.id}`}
        className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm font-semibold text-zinc-100 transition hover:border-amber-400/50 hover:bg-white/10"
      >
        <Scale className="h-4 w-4 text-amber-400" />
        Karşılaştır
      </Link>

      <button
        type="button"
        onClick={() => void handleShare()}
        className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm font-semibold text-zinc-100 transition hover:bg-white/10"
        title="Bağlantıyı Paylaş"
      >
        <Share2 className="h-4 w-4" />
        Paylaş
      </button>
    </div>
  );
}
