"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Play,
  Info,
  Sparkles,
  Star,
  Clock,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import {
  formatSeriesSpan,
  getMediaHref,
  isSeriesItem,
  type MovieDTO,
} from "@/types/movie";
import { useApp } from "@/components/providers/AppProvider";
import { formatRuntime, formatVotes } from "@/lib/utils";
import { MoviePoster } from "@/components/movies/MoviePoster";

interface HeroBannerProps {
  movies: MovieDTO[];
}

export function HeroBanner({ movies }: HeroBannerProps) {
  const { openTrailer } = useApp();
  const [activeIdx, setActiveIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  const count = movies.length;

  useEffect(() => {
    if (count <= 1 || paused) return;
    const timer = setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % count);
    }, 6500);
    return () => clearInterval(timer);
  }, [count, paused]);

  if (count === 0) return null;
  const movie = movies[activeIdx] ?? movies[0];
  const isSeries = isSeriesItem(movie);
  const href = getMediaHref(movie);

  const goPrev = () => setActiveIdx((prev) => (prev - 1 + count) % count);
  const goNext = () => setActiveIdx((prev) => (prev + 1) % count);

  return (
    <section
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#121218] shadow-2xl"
    >
      {/* Arka Plan Görseli (Ken Burns Sinematik Yakınlaşma) */}
      <div className="absolute inset-0 overflow-hidden transition-opacity duration-700">
        <MoviePoster
          key={movie.id}
          src={movie.backdropUrl || movie.posterUrl}
          alt={movie.title}
          priority
          className="h-full w-full object-cover opacity-45 animate-ken-burns"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#09090B] via-[#09090B]/85 to-[#09090B]/35" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#09090B] via-transparent to-[#09090B]/40" />
      </div>

      <div className="relative z-10 grid items-center gap-8 px-6 py-10 sm:px-10 sm:py-14 lg:grid-cols-12">
        <div className="lg:col-span-8 space-y-5">
          <div className="inline-flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/40 bg-rose-500/15 px-3 py-1 text-xs font-semibold text-rose-300">
              {movie.releaseYear} Öne Çıkan Seçki • {activeIdx + 1}/{count}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#F5C518]/15 px-3 py-1 text-xs font-bold text-[#F5C518] ring-1 ring-[#F5C518]/40">
              <Star className="h-3.5 w-3.5 fill-[#F5C518]" />
              IMDb {movie.imdbRating.toFixed(1)} ({formatVotes(movie.imdbVotes)} oy)
            </span>
          </div>

          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
              {movie.title}
            </h1>
            <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-zinc-300">
              <span>{formatSeriesSpan(movie)}</span>
              <span className="text-zinc-600">•</span>
              {isSeries && movie.seasonsCount ? (
                <span>
                  {movie.seasonsCount} Sezon
                  {movie.episodesCount ? ` (${movie.episodesCount} Bölüm)` : ""}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-zinc-400" />
                  {formatRuntime(movie.runtime)}
                </span>
              )}
              {movie.director &&
                movie.director !== "IMDb Kayıtlı" &&
                movie.director !== "Bilinmiyor" && (
                  <>
                    <span className="text-zinc-600">•</span>
                    <span>
                      Yönetmen:{" "}
                      <Link
                        href={`/kisi/${encodeURIComponent(movie.director.split(",")[0].trim())}`}
                        className="font-semibold text-white transition hover:text-amber-400 hover:underline"
                      >
                        {movie.director}
                      </Link>
                    </span>
                  </>
                )}
            </p>
          </div>

          <p className="max-w-2xl text-sm leading-relaxed text-zinc-300 sm:text-base line-clamp-3">
            {movie.overview}
          </p>

          <div className="flex flex-wrap gap-2">
            {movie.genres.map((g) => (
              <span
                key={g}
                className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-xs font-medium text-zinc-200"
              >
                {g}
              </span>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => openTrailer(movie)}
              className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-rose-900/40 transition hover:bg-rose-500"
            >
              <Play className="h-4 w-4 fill-current" />
              Fragmanı İzle
            </button>

            <Link
              href={href}
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-5 py-3 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/10"
            >
              <Info className="h-4 w-4" />
              Detaylar ve Yorumlar
            </Link>

            <Link
              href="/ne-izlesem"
              className="inline-flex items-center gap-2 rounded-xl border border-amber-400/35 bg-amber-400/10 px-5 py-3 text-sm font-semibold text-amber-300 transition hover:bg-amber-400/20"
            >
              <Sparkles className="h-4 w-4" />
              Bugün Ne İzlesem?
            </Link>
          </div>
        </div>

        {/* Sağ Poster Önizleme + Ambient Halo */}
        <div className="hidden lg:col-span-4 lg:flex justify-end">
          <Link
            href={href}
            className="group relative w-56 transition duration-300 hover:scale-[1.03]"
          >
            <div className="pointer-events-none absolute -inset-3 rounded-3xl bg-gradient-to-tr from-rose-600/35 via-amber-400/20 to-indigo-500/25 blur-2xl opacity-75 transition duration-500 group-hover:opacity-100" />
            <div className="relative overflow-hidden rounded-2xl border border-white/20 shadow-2xl shadow-black/80">
              <MoviePoster
                key={`poster-${movie.id}`}
                src={movie.posterUrl}
                alt={movie.title}
                year={movie.releaseYear}
                priority
                className="aspect-[2/3] w-full object-cover"
              />
            </div>
          </Link>
        </div>
      </div>

      {/* Carousel Kontrolleri & Mini Poster Şeridi */}
      {count > 1 && (
        <div className="relative z-10 border-t border-white/10 bg-black/45 backdrop-blur-md">
          {/* Otomatik Slayt İlerleme Çizgisi */}
          <div className="h-0.5 w-full bg-white/5 overflow-hidden">
            <div
              key={`progress-${activeIdx}`}
              style={{ animationPlayState: paused ? "paused" : "running" }}
              className="h-full bg-gradient-to-r from-rose-600 via-amber-400 to-amber-300 animate-hero-progress"
            />
          </div>

          <div className="flex items-center justify-between gap-4 px-6 py-3 sm:px-10">
            {/* Masaüstü Mini Poster Seçici */}
            <div className="hidden md:flex items-center gap-2.5 overflow-x-auto">
              {movies.map((m, idx) => {
                const isActive = idx === activeIdx;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setActiveIdx(idx)}
                    aria-label={`${m.title} slaytına geç`}
                    className={`group flex items-center gap-2 rounded-xl border p-1 pr-2.5 text-left transition ${
                      isActive
                        ? "border-amber-400/60 bg-white/10 shadow-md"
                        : "border-white/5 bg-white/[0.02] opacity-65 hover:border-white/20 hover:opacity-100"
                    }`}
                  >
                    <div className="h-9 w-6 shrink-0 overflow-hidden rounded-md bg-zinc-900">
                      <MoviePoster
                        src={m.posterUrl}
                        alt={m.title}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="max-w-[110px]">
                      <p
                        className={`truncate text-[11px] font-bold ${
                          isActive ? "text-amber-300" : "text-zinc-200"
                        }`}
                      >
                        {m.title}
                      </p>
                      <p className="text-[10px] text-zinc-400">
                        {m.releaseYear} • ★ {m.imdbRating.toFixed(1)}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Mobil Nokta Göstergesi */}
            <div className="flex md:hidden items-center gap-2">
              {movies.map((m, idx) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setActiveIdx(idx)}
                  aria-label={`${m.title} slaytına geç`}
                  className={`h-1.5 rounded-full transition-all ${
                    idx === activeIdx
                      ? "w-8 bg-amber-400"
                      : "w-2.5 bg-white/25 hover:bg-white/50"
                  }`}
                />
              ))}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={goPrev}
                aria-label="Önceki film"
                className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-zinc-300 transition hover:bg-white/15 hover:text-white"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="Sonraki film"
                className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-zinc-300 transition hover:bg-white/15 hover:text-white"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
