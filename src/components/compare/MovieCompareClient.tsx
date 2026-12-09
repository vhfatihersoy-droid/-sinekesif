"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Scale,
  Star,
  Clock,
  Calendar,
  Play,
  Trophy,
  Search,
  Sparkles,
  Award,
  Users,
} from "lucide-react";
import type { MovieDTO } from "@/types/movie";
import { useApp } from "@/components/providers/AppProvider";
import { MoviePoster } from "@/components/movies/MoviePoster";
import { formatRuntime, formatVotes } from "@/lib/utils";

interface MovieCompareClientProps {
  initialMovieA: MovieDTO;
  initialMovieB: MovieDTO;
  catalogSample: MovieDTO[];
}

const PRESET_MATCHUPS = [
  { label: "Yıldızlararası vs Başlangıç", a: 157336, b: 27205 },
  { label: "Kara Şövalye vs The Batman", a: 155, b: 414906 },
  { label: "Dune: Bölüm İki vs Oppenheimer", a: 693134, b: 872585 },
  { label: "Kış Uykusu vs Ahlat Ağacı", a: 263051, b: 521029 },
  { label: "Esaretin Bedeli vs Baba", a: 278, b: 238 },
];

function MoviePicker({
  label,
  selected,
  onSelect,
  catalogSample,
}: {
  label: string;
  selected: MovieDTO;
  onSelect: (m: MovieDTO) => void;
  catalogSample: MovieDTO[];
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<MovieDTO[]>([]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults(catalogSample.slice(0, 8));
      return;
    }
    const timer = setTimeout(async () => {
      const res = await fetch(`/api/movies/search?q=${encodeURIComponent(trimmed)}`);
      if (res.ok) {
        const data = (await res.json()) as { items?: MovieDTO[] };
        setResults(data.items ?? []);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [query, catalogSample]);

  return (
    <div className="relative space-y-1.5">
      <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
        {label}
      </span>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
        <input
          type="text"
          value={open ? query : `${selected.title} (${selected.releaseYear})`}
          onFocus={() => {
            setOpen(true);
            setQuery("");
            setResults(catalogSample.slice(0, 8));
          }}
          onBlur={() => setTimeout(() => setOpen(false), 180)}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Film ara ve seç..."
          className="w-full rounded-xl border border-white/15 bg-zinc-950 py-2.5 pl-9 pr-3 text-sm font-semibold text-white focus:border-amber-400/60 focus:outline-none"
        />
      </div>

      {open && results.length > 0 && (
        <div className="absolute left-0 right-0 top-full z-30 mt-1.5 max-h-72 overflow-y-auto rounded-2xl border border-white/15 bg-[#121218] shadow-2xl divide-y divide-white/5">
          {results.map((m) => (
            <button
              key={m.id}
              type="button"
              onMouseDown={() => {
                onSelect(m);
                setOpen(false);
                setQuery("");
              }}
              className="flex w-full items-center gap-3 p-2.5 text-left transition hover:bg-white/5"
            >
              <MoviePoster
                src={m.posterUrl}
                alt={m.title}
                year={m.releaseYear}
                className="h-11 w-8 shrink-0 rounded object-cover"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-bold text-white">{m.title}</p>
                <p className="truncate text-[11px] text-zinc-400">
                  {m.releaseYear} • {m.director}
                </p>
              </div>
              <span className="text-xs font-bold text-[#F5C518]">
                ★ {m.imdbRating.toFixed(1)}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function MetricBar({
  label,
  valA,
  valB,
  displayA,
  displayB,
  max,
  higherWins = true,
}: {
  label: string;
  valA: number;
  valB: number;
  displayA: string;
  displayB: string;
  max: number;
  higherWins?: boolean;
}) {
  const pctA = Math.min(100, Math.max(6, (valA / max) * 100));
  const pctB = Math.min(100, Math.max(6, (valB / max) * 100));
  const aWins = higherWins ? valA > valB : valA < valB;
  const bWins = higherWins ? valB > valA : valB < valA;

  return (
    <div className="space-y-2 rounded-2xl border border-white/5 bg-zinc-950/60 p-4">
      <div className="flex items-center justify-between text-xs">
        <span className={`font-extrabold ${aWins ? "text-amber-400" : "text-zinc-200"}`}>
          {displayA} {aWins && "🏆"}
        </span>
        <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
          {label}
        </span>
        <span className={`font-extrabold ${bWins ? "text-rose-400" : "text-zinc-200"}`}>
          {bWins && "🏆 "} {displayB}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div className="flex justify-end overflow-hidden rounded-full bg-white/5 h-2.5">
          <div
            className="h-full rounded-full bg-gradient-to-l from-amber-400 to-amber-500/60 transition-all duration-500"
            style={{ width: `${pctA}%` }}
          />
        </div>
        <div className="flex justify-start overflow-hidden rounded-full bg-white/5 h-2.5">
          <div
            className="h-full rounded-full bg-gradient-to-r from-rose-500 to-rose-600/60 transition-all duration-500"
            style={{ width: `${pctB}%` }}
          />
        </div>
      </div>
    </div>
  );
}

export function MovieCompareClient({
  initialMovieA,
  initialMovieB,
  catalogSample,
}: MovieCompareClientProps) {
  const { openTrailer } = useApp();
  const [movieA, setMovieA] = useState<MovieDTO>(initialMovieA);
  const [movieB, setMovieB] = useState<MovieDTO>(initialMovieB);

  const loadPreset = async (aId: number, bId: number) => {
    const [resA, resB] = await Promise.all([
      fetch(`/api/movies/${aId}`),
      fetch(`/api/movies/${bId}`),
    ]);
    if (resA.ok) {
      const data = (await resA.json()) as { movie?: MovieDTO };
      if (data.movie) setMovieA(data.movie);
    }
    if (resB.ok) {
      const data = (await resB.json()) as { movie?: MovieDTO };
      if (data.movie) setMovieB(data.movie);
    }
  };

  const sharedGenres = movieA.genres.filter((g) => movieB.genres.includes(g));
  const winner =
    movieA.imdbRating > movieB.imdbRating
      ? movieA
      : movieB.imdbRating > movieA.imdbRating
        ? movieB
        : movieA.imdbVotes >= movieB.imdbVotes
          ? movieA
          : movieB;

  const shorter = movieA.runtime <= movieB.runtime ? movieA : movieB;

  return (
    <div className="space-y-8">
      {/* Hızlı Karşılaştırma Önerileri */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-bold uppercase tracking-wider text-zinc-500 mr-1">
          Popüler Düellolar:
        </span>
        {PRESET_MATCHUPS.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => void loadPreset(p.a, p.b)}
            className="rounded-full border border-white/10 bg-[#121218] px-3.5 py-1.5 text-xs font-semibold text-zinc-200 transition hover:border-amber-400/50 hover:text-amber-300"
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Film Seçiciler */}
      <div className="grid gap-4 rounded-3xl border border-white/10 bg-[#121218] p-5 md:grid-cols-2">
        <MoviePicker
          label="1. Film (Altın Köşe)"
          selected={movieA}
          onSelect={setMovieA}
          catalogSample={catalogSample}
        />
        <MoviePicker
          label="2. Film (Kırmızı Köşe)"
          selected={movieB}
          onSelect={setMovieB}
          catalogSample={catalogSample}
        />
      </div>

      {/* Yan Yana Film Kartları */}
      <div className="grid gap-6 md:grid-cols-2">
        {[
          { movie: movieA, ring: "border-amber-400/40", badge: "1. Film" },
          { movie: movieB, ring: "border-rose-500/40", badge: "2. Film" },
        ].map(({ movie, ring, badge }) => (
          <div
            key={`${badge}-${movie.id}`}
            className={`overflow-hidden rounded-3xl border ${ring} bg-[#121218] shadow-2xl`}
          >
            <div className="relative h-52 bg-zinc-900">
              <MoviePoster
                src={movie.backdropUrl || movie.posterUrl}
                alt={movie.title}
                className="h-full w-full object-cover opacity-50"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#121218] via-[#121218]/40 to-transparent" />
              <div className="absolute bottom-4 left-5 right-5 flex items-end gap-4">
                <Link
                  href={`/film/${movie.id}`}
                  className="w-24 shrink-0 overflow-hidden rounded-xl border border-white/20 shadow-xl"
                >
                  <MoviePoster
                    src={movie.posterUrl}
                    alt={movie.title}
                    year={movie.releaseYear}
                    className="aspect-[2/3] w-full object-cover"
                  />
                </Link>
                <div className="min-w-0 pb-1">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-amber-400">
                    {badge}
                  </span>
                  <Link
                    href={`/film/${movie.id}`}
                    className="block truncate text-xl font-extrabold text-white hover:text-amber-300"
                  >
                    {movie.title}
                  </Link>
                  <p className="text-xs text-zinc-300">
                    {movie.releaseYear} • {formatRuntime(movie.runtime)} • {movie.director}
                  </p>
                </div>
              </div>
            </div>

            <div className="p-5 space-y-4">
              <p className="text-xs leading-relaxed text-zinc-300 line-clamp-3">
                {movie.overview}
              </p>

              <div className="flex flex-wrap gap-1.5">
                {movie.genres.map((g) => (
                  <span
                    key={g}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                      sharedGenres.includes(g)
                        ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40"
                        : "border border-white/10 bg-white/5 text-zinc-300"
                    }`}
                  >
                    {g}
                  </span>
                ))}
              </div>

              <div className="flex items-center gap-2 pt-1">
                {movie.trailers.length > 0 && (
                  <button
                    type="button"
                    onClick={() => openTrailer(movie)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-3 py-2 text-xs font-bold text-white hover:bg-rose-500"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    Fragman
                  </button>
                )}
                <Link
                  href={`/film/${movie.id}`}
                  className="inline-flex flex-1 items-center justify-center rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-bold text-zinc-100 hover:bg-white/10"
                >
                  Detay Sayfası →
                </Link>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Görsel Karşılaştırma Çubukları */}
      <section className="rounded-3xl border border-white/10 bg-[#121218] p-6 space-y-4">
        <h2 className="flex items-center gap-2 text-lg font-extrabold text-white">
          <Scale className="h-5 w-5 text-amber-400" />
          İstatistiksel Karşılaştırma
        </h2>

        <MetricBar
          label="IMDb Puanı"
          valA={movieA.imdbRating}
          valB={movieB.imdbRating}
          displayA={`${movieA.imdbRating.toFixed(1)} / 10`}
          displayB={`${movieB.imdbRating.toFixed(1)} / 10`}
          max={10}
        />

        <MetricBar
          label="IMDb Oy Popülerliği"
          valA={movieA.imdbVotes}
          valB={movieB.imdbVotes}
          displayA={`${formatVotes(movieA.imdbVotes)} oy`}
          displayB={`${formatVotes(movieB.imdbVotes)} oy`}
          max={Math.max(movieA.imdbVotes, movieB.imdbVotes, 1)}
        />

        <MetricBar
          label="Metacritic Eleştirmen Skoru"
          valA={movieA.metacriticScore ?? 0}
          valB={movieB.metacriticScore ?? 0}
          displayA={movieA.metacriticScore ? `${movieA.metacriticScore}/100` : "—"}
          displayB={movieB.metacriticScore ? `${movieB.metacriticScore}/100` : "—"}
          max={100}
        />

        <MetricBar
          label="Film Süresi (Daha Kısa)"
          valA={movieA.runtime}
          valB={movieB.runtime}
          displayA={formatRuntime(movieA.runtime)}
          displayB={formatRuntime(movieB.runtime)}
          max={Math.max(movieA.runtime, movieB.runtime, 180)}
          higherWins={false}
        />

        {/* Karar Özeti */}
        <div className="mt-4 grid gap-3 rounded-2xl border border-amber-400/25 bg-amber-400/10 p-5 sm:grid-cols-3">
          <div className="space-y-1">
            <p className="flex items-center gap-1.5 text-xs font-bold text-[#F5C518]">
              <Trophy className="h-4 w-4" />
              IMDb Lideri
            </p>
            <p className="text-sm font-extrabold text-white">{winner.title}</p>
            <p className="text-[11px] text-zinc-300">
              {winner.imdbRating.toFixed(1)} puan ({formatVotes(winner.imdbVotes)} oy)
            </p>
          </div>

          <div className="space-y-1">
            <p className="flex items-center gap-1.5 text-xs font-bold text-sky-300">
              <Clock className="h-4 w-4" />
              Daha Kısa Süreli Seçim
            </p>
            <p className="text-sm font-extrabold text-white">{shorter.title}</p>
            <p className="text-[11px] text-zinc-300">
              {formatRuntime(shorter.runtime)} ile daha hızlı akıyor
            </p>
          </div>

          <div className="space-y-1">
            <p className="flex items-center gap-1.5 text-xs font-bold text-emerald-300">
              <Sparkles className="h-4 w-4" />
              Ortak Noktalar
            </p>
            <p className="text-sm font-extrabold text-white">
              {sharedGenres.length > 0 ? sharedGenres.join(", ") : "Farklı Türler"}
            </p>
            <p className="text-[11px] text-zinc-300">
              {sharedGenres.length > 0
                ? "Benzer atmosferde güçlü ikili"
                : "Farklı modlar için iki ayrı alternatif"}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
