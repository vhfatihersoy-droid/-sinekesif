"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Dices, Play, Star, Clock, Sparkles, ArrowRight, RefreshCw } from "lucide-react";
import { ALL_GENRES, type MovieDTO } from "@/types/movie";
import { useApp } from "@/components/providers/AppProvider";
import { MoviePoster } from "@/components/movies/MoviePoster";
import { formatRuntime } from "@/lib/utils";

export function SurpriseMeCard() {
  const { openTrailer, showToast } = useApp();
  const [genre, setGenre] = useState("Tümü");
  const [minImdb, setMinImdb] = useState(7.5);
  const [yearFrom, setYearFrom] = useState(2015);
  const [loading, setLoading] = useState(false);
  const [picked, setPicked] = useState<MovieDTO | null>(null);
  const [poolSize, setPoolSize] = useState<number | null>(null);

  const rollSurprise = async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        genre,
        minImdb: String(minImdb),
        yearFrom: String(yearFrom),
        ...(picked ? { excludeId: String(picked.id) } : {}),
      });
      const res = await fetch(`/api/movies/random?${qs.toString()}`, {
        cache: "no-store",
      });
      const data = (await res.json()) as {
        movie?: MovieDTO;
        poolSize?: number;
        error?: string;
      };
      if (!res.ok || !data.movie) {
        showToast(data.error ?? "Uygun film bulunamadı.", "error");
        return;
      }
      setPicked(data.movie);
      setPoolSize(data.poolSize ?? null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="relative overflow-hidden rounded-3xl border border-amber-400/25 bg-gradient-to-br from-[#191522] via-[#121218] to-[#161215] p-6 sm:p-8 shadow-2xl">
      <div className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-rose-600/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-20 -left-20 h-56 w-56 rounded-full bg-amber-400/10 blur-3xl" />

      <div className="relative z-10 space-y-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-400/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-300">
              <Sparkles className="h-3 w-3" />
              Şansımı Dene
            </span>
            <h2 className="mt-2 font-display text-xl font-extrabold text-white sm:text-2xl">
              Karar Veremiyor musun? Tek Tıkla Sürpriz Film Seç!
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-zinc-400">
              Tür, yıl ve minimum IMDb eşiğini seç — arşivden sana anında rastgele bir film çekelim.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={genre}
              onChange={(e) => setGenre(e.target.value)}
              aria-label="Tür seç"
              className="rounded-xl border border-white/10 bg-zinc-950 px-3 py-2 text-xs font-semibold text-zinc-100 focus:border-amber-400/60 focus:outline-none"
            >
              <option value="Tümü">Tüm Türler</option>
              {ALL_GENRES.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>

            <select
              value={yearFrom}
              onChange={(e) => setYearFrom(Number(e.target.value))}
              aria-label="Yıl aralığı seç"
              className="rounded-xl border border-white/10 bg-zinc-950 px-3 py-2 text-xs font-semibold text-zinc-100 focus:border-amber-400/60 focus:outline-none"
            >
              <option value={2024}>2024–2026</option>
              <option value={2020}>2020+</option>
              <option value={2015}>2015+</option>
              <option value={1970}>Tüm Yıllar</option>
            </select>

            <select
              value={minImdb}
              onChange={(e) => setMinImdb(Number(e.target.value))}
              aria-label="Minimum IMDb puanı"
              className="rounded-xl border border-white/10 bg-zinc-950 px-3 py-2 text-xs font-semibold text-zinc-100 focus:border-amber-400/60 focus:outline-none"
            >
              <option value={7.0}>IMDb 7.0+</option>
              <option value={7.5}>IMDb 7.5+</option>
              <option value={8.0}>IMDb 8.0+</option>
              <option value={8.5}>IMDb 8.5+</option>
            </select>

            <button
              type="button"
              disabled={loading}
              onClick={() => void rollSurprise()}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-rose-600 to-amber-500 px-5 py-2.5 text-xs sm:text-sm font-bold text-white shadow-lg shadow-rose-950/40 transition hover:brightness-110 disabled:opacity-60"
            >
              {loading ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <Dices className="h-4 w-4" />
              )}
              {picked ? "Başka Sürpriz Seç" : "Sürpriz Film Seç!"}
            </button>
          </div>
        </div>

        {/* Seçilen Sürpriz Film Kartı */}
        {picked && (
          <div className="flex flex-col gap-5 rounded-2xl border border-white/15 bg-black/45 p-4 sm:flex-row sm:items-center sm:p-5 backdrop-blur-md">
            <Link
              href={`/film/${picked.id}`}
              className="w-32 shrink-0 overflow-hidden rounded-xl border border-white/15 shadow-xl self-center sm:self-auto"
            >
              <MoviePoster
                src={picked.posterUrl}
                alt={picked.title}
                year={picked.releaseYear}
                className="aspect-[2/3] w-full object-cover"
              />
            </Link>

            <div className="min-w-0 flex-1 space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={`/film/${picked.id}`}
                  className="font-display text-xl font-extrabold text-white transition hover:text-amber-400"
                >
                  {picked.title}
                </Link>
                <span className="inline-flex items-center gap-1 rounded-lg bg-[#F5C518]/15 px-2.5 py-0.5 text-xs font-extrabold text-[#F5C518] ring-1 ring-[#F5C518]/35">
                  <Star className="h-3.5 w-3.5 fill-[#F5C518]" />
                  {picked.imdbRating.toFixed(1)} IMDb
                </span>
                {poolSize && (
                  <span className="text-[11px] text-zinc-500">
                    ({poolSize.toLocaleString("tr-TR")} film arasından seçildi)
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                <span>{picked.releaseYear}</span>
                <span>•</span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {formatRuntime(picked.runtime)}
                </span>
                <span>•</span>
                <span>{picked.genres.slice(0, 3).join(" • ")}</span>
              </div>

              <p className="line-clamp-3 text-xs sm:text-sm leading-relaxed text-zinc-200">
                {picked.overview}
              </p>

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => openTrailer(picked)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-rose-500"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Fragmanı İzle
                </button>
                <Link
                  href={`/film/${picked.id}`}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/10"
                >
                  Film Sayfasına Git
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
