"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Sparkles,
  Play,
  Star,
  Clock,
  CheckCircle2,
  RotateCcw,
  ArrowRight,
} from "lucide-react";
import type { WizardRecommendation } from "@/types/movie";
import { useApp } from "@/components/providers/AppProvider";
import { formatRuntime } from "@/lib/utils";
import { MoviePoster } from "@/components/movies/MoviePoster";

const MOODS = [
  { id: "zihin-acici", label: "Zihin Açıcı & Şaşırtıcı", emoji: "🧠", desc: "Kurgusuyla düşündüren, ters köşeli" },
  { id: "gerilimli", label: "Yüksek Gerilim", emoji: "⚡", desc: "Nefes kesen, tempolu ve sürükleyici" },
  { id: "duygusal", label: "Derin & Duygusal", emoji: "🎭", desc: "İz bırakan hikayeler ve güçlü oyunculuk" },
  { id: "eglenceli", label: "Keyifli & Enerjik", emoji: "🍿", desc: "Mod yükselten, akıcı ve yaratıcı" },
  { id: "epiks", label: "Epik & Sinematik", emoji: "🌌", desc: "Dev dünyalar, görsel şölen" },
  { id: "karanlik", label: "Karanlık & Gizemli", emoji: "🕵️", desc: "Suç, noir ve atmosferik gerilim" },
] as const;

export function RecommendationWizard() {
  const { openTrailer } = useApp();

  const [mood, setMood] = useState<string>("zihin-acici");
  const [maxRuntime, setMaxRuntime] = useState<"any" | "short" | "medium" | "long">("any");
  const [minImdb, setMinImdb] = useState<number>(8.0);
  const [audience, setAudience] = useState<"tek" | "arkadas" | "aile">("tek");

  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<WizardRecommendation[] | null>(null);

  const handleFindMovies = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/recommend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mood, maxRuntime, minImdb, audience }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          recommendations: WizardRecommendation[];
        };
        setResults(data.recommendations);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Soru Kartı */}
      <div className="rounded-3xl border border-white/10 bg-[#121218] p-6 sm:p-8 space-y-8 shadow-2xl">
        {/* 1. Ruh Hali */}
        <div className="space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-amber-400">
            1. Şu an nasıl bir film havasındasın?
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {MOODS.map((m) => {
              const active = mood === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMood(m.id)}
                  className={`flex flex-col items-start rounded-2xl border p-4 text-left transition ${
                    active
                      ? "border-amber-400 bg-amber-400/10 shadow-lg shadow-amber-900/10"
                      : "border-white/10 bg-zinc-950/60 hover:border-white/25"
                  }`}
                >
                  <span className="text-2xl">{m.emoji}</span>
                  <span className="mt-2 text-sm font-bold text-white">
                    {m.label}
                  </span>
                  <span className="mt-0.5 text-xs text-zinc-400">{m.desc}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 2, 3, 4 */}
        <div className="grid gap-6 md:grid-cols-3">
          {/* Süre */}
          <div className="space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-amber-400">
              2. Ne kadar vaktin var?
            </h2>
            <div className="flex flex-col gap-2">
              {(
                [
                  ["any", "Fark etmez"],
                  ["short", "Kısa olsun (< 110 dk)"],
                  ["medium", "Standart (110–145 dk)"],
                  ["long", "Uzun ve epik (145+ dk)"],
                ] as const
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setMaxRuntime(val)}
                  className={`rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition ${
                    maxRuntime === val
                      ? "border-rose-500 bg-rose-600/20 text-white"
                      : "border-white/10 bg-zinc-950/60 text-zinc-300 hover:bg-white/5"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Minimum IMDb */}
          <div className="space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-amber-400">
              3. Minimum IMDb Puanı
            </h2>
            <div className="rounded-2xl border border-white/10 bg-zinc-950/60 p-4 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs text-zinc-400">Kalite eşiği</span>
                <span className="inline-flex items-center gap-1 text-lg font-extrabold text-[#F5C518]">
                  <Star className="h-4 w-4 fill-[#F5C518]" />
                  {minImdb.toFixed(1)}+
                </span>
              </div>
              <input
                type="range"
                min={7.0}
                max={9.0}
                step={0.1}
                value={minImdb}
                onChange={(e) => setMinImdb(parseFloat(e.target.value))}
                className="w-full cursor-pointer"
              />
              <div className="flex justify-between text-[11px] text-zinc-500">
                <span>7.0</span>
                <span>8.0</span>
                <span>9.0</span>
              </div>
            </div>
          </div>

          {/* İzleme Ortamı */}
          <div className="space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-amber-400">
              4. Kiminle izliyorsun?
            </h2>
            <div className="flex flex-col gap-2">
              {(
                [
                  ["tek", "Tek Başıma"],
                  ["arkadas", "Arkadaşlarla / Partnerle"],
                  ["aile", "Ailece"],
                ] as const
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setAudience(val)}
                  className={`rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition ${
                    audience === val
                      ? "border-emerald-500 bg-emerald-500/15 text-emerald-200"
                      : "border-white/10 bg-zinc-950/60 text-zinc-300 hover:bg-white/5"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
          <p className="text-xs text-zinc-400">
            Tercihlerine göre kataloğumuzu puanlayıp sana özel en iyi 3 filmi seçiyoruz.
          </p>
          <button
            type="button"
            disabled={loading}
            onClick={() => void handleFindMovies()}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-rose-600 to-amber-500 px-6 py-3 text-sm font-bold text-white shadow-xl shadow-rose-900/30 transition hover:brightness-110 disabled:opacity-50"
          >
            <Sparkles className="h-4 w-4" />
            {loading ? "Öneriler Hesaplanıyor..." : "Bana Film Öner"}
          </button>
        </div>
      </div>

      {/* Sonuçlar */}
      {results && (
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-extrabold text-white">
              Sana Özel 3 Film Tavsiyesi
            </h2>
            <button
              type="button"
              onClick={() => setResults(null)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Seçimleri Yenile
            </button>
          </div>

          <div className="grid gap-5 lg:grid-cols-3">
            {results.map((rec, idx) => (
              <article
                key={rec.movie.id}
                className="flex flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#121218] shadow-xl"
              >
                <div className="relative h-48 overflow-hidden bg-zinc-900">
                  <MoviePoster
                    src={rec.movie.backdropUrl || rec.movie.posterUrl}
                    alt={rec.movie.title}
                    year={rec.movie.releaseYear}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#121218] via-black/40 to-transparent" />
                  <div className="absolute left-4 top-4 rounded-full bg-emerald-500 px-3 py-1 text-xs font-extrabold text-black shadow-lg">
                    %{rec.matchScore} Uyum • #{idx + 1}
                  </div>
                  <div className="absolute right-4 top-4 inline-flex items-center gap-1 rounded-lg bg-black/80 px-2.5 py-1 text-xs font-bold text-[#F5C518]">
                    <Star className="h-3.5 w-3.5 fill-[#F5C518]" />
                    {rec.movie.imdbRating.toFixed(1)}
                  </div>
                </div>

                <div className="flex flex-1 flex-col p-5 space-y-4">
                  <div>
                    <Link
                      href={`/film/${rec.movie.id}`}
                      className="text-lg font-extrabold text-white hover:text-amber-400 transition"
                    >
                      {rec.movie.title}
                    </Link>
                    <p className="mt-1 flex items-center gap-2 text-xs text-zinc-400">
                      <span>{rec.movie.releaseYear}</span>
                      <span>•</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {formatRuntime(rec.movie.runtime)}
                      </span>
                    </p>
                  </div>

                  {/* Neden Bu Film? */}
                  <div className="space-y-2 rounded-2xl border border-white/5 bg-zinc-950/60 p-3.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
                      Neden Bu Film?
                    </p>
                    <ul className="space-y-1.5">
                      {rec.reasons.map((reason) => (
                        <li
                          key={reason}
                          className="flex items-start gap-2 text-xs text-zinc-300"
                        >
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                          <span>{reason}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-auto flex items-center gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => openTrailer(rec.movie)}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-rose-500"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      Fragman
                    </button>
                    <Link
                      href={`/film/${rec.movie.id}`}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-xs font-semibold text-zinc-100 transition hover:bg-white/10"
                    >
                      İncele
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
