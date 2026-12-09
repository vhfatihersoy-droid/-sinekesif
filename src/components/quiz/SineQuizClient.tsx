"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Gamepad2,
  Star,
  Flame,
  Trophy,
  ArrowUp,
  ArrowDown,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Clapperboard,
  Calendar,
} from "lucide-react";
import type { MovieDTO } from "@/types/movie";
import { MoviePoster } from "@/components/movies/MoviePoster";

type QuizMode = "imdb_duel" | "director" | "year";

interface SineQuizClientProps {
  pool: MovieDTO[];
}

function pickRandom<T>(arr: T[], exclude?: T): T {
  const filtered = exclude ? arr.filter((x) => x !== exclude) : arr;
  return filtered[Math.floor(Math.random() * filtered.length)] ?? arr[0];
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function SineQuizClient({ pool }: SineQuizClientProps) {
  const [mode, setMode] = useState<QuizMode>("imdb_duel");
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);

  // IMDb Higher/Lower state
  const [leftMovie, setLeftMovie] = useState<MovieDTO>(pool[0]);
  const [rightMovie, setRightMovie] = useState<MovieDTO>(pool[1] ?? pool[0]);
  const [duelFeedback, setDuelFeedback] = useState<"idle" | "correct" | "wrong">("idle");

  // Multiple choice (director / year) state
  const [targetMovie, setTargetMovie] = useState<MovieDTO>(pool[0]);
  const [choices, setChoices] = useState<string[]>([]);
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = parseInt(localStorage.getItem("sinekesif_quiz_best") ?? "0", 10);
      if (Number.isFinite(saved)) setBestStreak(saved);
    } catch {
      // ignore
    }
  }, []);

  const updateBest = useCallback((nextStreak: number) => {
    setBestStreak((prev) => {
      const next = Math.max(prev, nextStreak);
      try {
        localStorage.setItem("sinekesif_quiz_best", String(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const setupNextDuel = useCallback(
    (anchor?: MovieDTO) => {
      const base = anchor ?? pickRandom(pool);
      const challenger = pickRandom(
        pool.filter((m) => m.id !== base.id && m.imdbRating !== base.imdbRating)
      );
      setLeftMovie(base);
      setRightMovie(challenger);
      setDuelFeedback("idle");
    },
    [pool]
  );

  const setupNextChoice = useCallback(
    (selectedMode: "director" | "year") => {
      const validPool =
        selectedMode === "director"
          ? pool.filter((m) => m.director && m.director !== "IMDb Kayıtlı")
          : pool;
      const target = pickRandom(validPool);
      setTargetMovie(target);
      setSelectedChoice(null);

      if (selectedMode === "director") {
        const otherDirectors = Array.from(
          new Set(
            validPool
              .map((m) => m.director)
              .filter((d) => d !== target.director)
          )
        );
        const distractors = shuffle(otherDirectors).slice(0, 3);
        setChoices(shuffle([target.director, ...distractors]));
      } else {
        const y = target.releaseYear;
        const candidates = [y - 3, y - 2, y - 1, y + 1, y + 2, y + 3].filter(
          (yr) => yr >= 1972 && yr <= 2026
        );
        const distractors = shuffle(candidates).slice(0, 3).map(String);
        setChoices(shuffle([String(y), ...distractors]));
      }
    },
    [pool]
  );

  useEffect(() => {
    if (mode === "imdb_duel") {
      setupNextDuel();
    } else {
      setupNextChoice(mode);
    }
  }, [mode, setupNextDuel, setupNextChoice]);

  const handleDuelGuess = (guess: "higher" | "lower") => {
    if (duelFeedback !== "idle") return;
    const isCorrect =
      guess === "higher"
        ? rightMovie.imdbRating >= leftMovie.imdbRating
        : rightMovie.imdbRating <= leftMovie.imdbRating;

    if (isCorrect) {
      const next = streak + 1;
      setStreak(next);
      updateBest(next);
      setDuelFeedback("correct");
      setTimeout(() => {
        setupNextDuel(rightMovie);
      }, 1100);
    } else {
      setDuelFeedback("wrong");
    }
  };

  const handleChoiceClick = (choice: string) => {
    if (selectedChoice) return;
    setSelectedChoice(choice);
    const correctAnswer =
      mode === "director" ? targetMovie.director : String(targetMovie.releaseYear);
    if (choice === correctAnswer) {
      const next = streak + 1;
      setStreak(next);
      updateBest(next);
    } else {
      setStreak(0);
    }
  };

  return (
    <div className="space-y-8">
      {/* Mod Seçici ve Skor Barı */}
      <div className="flex flex-col gap-4 rounded-3xl border border-white/10 bg-[#121218] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["imdb_duel", "IMDb Alt / Üst Düellosu", Star],
              ["director", "Yönetmeni Bil", Clapperboard],
              ["year", "Vizyon Yılını Bil", Calendar],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setMode(id);
                setStreak(0);
              }}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                mode === id
                  ? "bg-rose-600 text-white shadow-lg"
                  : "border border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400/15 px-3 py-2 font-extrabold text-amber-300">
            <Flame className="h-4 w-4" />
            Seri: {streak}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 font-bold text-zinc-200">
            <Trophy className="h-4 w-4 text-[#F5C518]" />
            Rekor: {bestStreak}
          </span>
        </div>
      </div>

      {/* MOD 1: IMDb Higher / Lower Düellosu */}
      {mode === "imdb_duel" && (
        <div className="grid gap-6 md:grid-cols-2">
          {/* Sol Film (Bilinen) */}
          <div className="overflow-hidden rounded-3xl border border-white/10 bg-[#121218] shadow-2xl">
            <div className="relative h-64 bg-zinc-900">
              <MoviePoster
                src={leftMovie.backdropUrl || leftMovie.posterUrl}
                alt={leftMovie.title}
                className="h-full w-full object-cover opacity-55"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#121218] via-black/30 to-transparent" />
              <div className="absolute bottom-4 left-5 right-5 flex items-end gap-4">
                <MoviePoster
                  src={leftMovie.posterUrl}
                  alt={leftMovie.title}
                  year={leftMovie.releaseYear}
                  className="h-28 w-20 shrink-0 rounded-xl border border-white/20 object-cover shadow-xl"
                />
                <div className="min-w-0">
                  <Link
                    href={`/film/${leftMovie.id}`}
                    className="block truncate text-xl font-extrabold text-white hover:text-amber-300"
                  >
                    {leftMovie.title}
                  </Link>
                  <p className="text-xs text-zinc-300">
                    {leftMovie.releaseYear} • {leftMovie.director}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-col items-center justify-center p-8 text-center">
              <p className="text-xs font-bold uppercase tracking-widest text-zinc-400">
                IMDb Puanı
              </p>
              <p className="mt-2 flex items-center gap-2 text-5xl font-black text-[#F5C518]">
                <Star className="h-9 w-9 fill-[#F5C518]" />
                {leftMovie.imdbRating.toFixed(1)}
              </p>
            </div>
          </div>

          {/* Sağ Film (Tahmin Edilen) */}
          <div
            className={`overflow-hidden rounded-3xl border bg-[#121218] shadow-2xl transition ${
              duelFeedback === "correct"
                ? "border-emerald-500 ring-2 ring-emerald-500/40"
                : duelFeedback === "wrong"
                  ? "border-rose-500 ring-2 ring-rose-500/40"
                  : "border-white/10"
            }`}
          >
            <div className="relative h-64 bg-zinc-900">
              <MoviePoster
                src={rightMovie.backdropUrl || rightMovie.posterUrl}
                alt={rightMovie.title}
                className="h-full w-full object-cover opacity-55"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#121218] via-black/30 to-transparent" />
              <div className="absolute bottom-4 left-5 right-5 flex items-end gap-4">
                <MoviePoster
                  src={rightMovie.posterUrl}
                  alt={rightMovie.title}
                  year={rightMovie.releaseYear}
                  className="h-28 w-20 shrink-0 rounded-xl border border-white/20 object-cover shadow-xl"
                />
                <div className="min-w-0">
                  <Link
                    href={`/film/${rightMovie.id}`}
                    className="block truncate text-xl font-extrabold text-white hover:text-amber-300"
                  >
                    {rightMovie.title}
                  </Link>
                  <p className="text-xs text-zinc-300">
                    {rightMovie.releaseYear} • {rightMovie.director}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-col items-center justify-center p-6 text-center space-y-4">
              {duelFeedback === "idle" ? (
                <>
                  <p className="text-xs font-semibold text-zinc-300">
                    <strong className="text-white">{rightMovie.title}</strong> filminin
                    IMDb puanı <strong className="text-[#F5C518]">{leftMovie.imdbRating.toFixed(1)}</strong>{" "}
                    puanından yüksek mi, düşük mü?
                  </p>
                  <div className="grid w-full max-w-xs grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => handleDuelGuess("higher")}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-3 text-sm font-extrabold text-white shadow-lg transition hover:bg-emerald-500"
                    >
                      <ArrowUp className="h-4 w-4" />
                      Daha Yüksek
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDuelGuess("lower")}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-rose-600 py-3 text-sm font-extrabold text-white shadow-lg transition hover:bg-rose-500"
                    >
                      <ArrowDown className="h-4 w-4" />
                      Daha Düşük
                    </button>
                  </div>
                </>
              ) : duelFeedback === "correct" ? (
                <div className="space-y-1">
                  <p className="inline-flex items-center gap-1.5 text-sm font-extrabold text-emerald-400">
                    <CheckCircle2 className="h-5 w-5" />
                    Doğru! Seri devam ediyor
                  </p>
                  <p className="text-4xl font-black text-[#F5C518]">
                    ★ {rightMovie.imdbRating.toFixed(1)}
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="inline-flex items-center gap-1.5 text-sm font-extrabold text-rose-400">
                    <XCircle className="h-5 w-5" />
                    Seri Bitti! Gerçek Puan: ★ {rightMovie.imdbRating.toFixed(1)}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setStreak(0);
                      setupNextDuel();
                    }}
                    className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-xs font-extrabold text-black hover:bg-amber-300"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Yeniden Başla
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MOD 2 & 3: Yönetmen veya Vizyon Yılı Çoktan Seçmeli */}
      {(mode === "director" || mode === "year") && (
        <div className="mx-auto max-w-2xl overflow-hidden rounded-3xl border border-white/10 bg-[#121218] p-6 sm:p-8 shadow-2xl space-y-6">
          <div className="flex flex-col gap-5 sm:flex-row">
            <MoviePoster
              src={targetMovie.posterUrl}
              alt={targetMovie.title}
              className="h-48 w-32 shrink-0 self-center rounded-2xl border border-white/15 object-cover shadow-xl"
            />
            <div className="space-y-2.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/15 px-3 py-1 text-[11px] font-bold text-amber-300">
                <Gamepad2 className="h-3.5 w-3.5" />
                {mode === "director"
                  ? "Bu filmin yönetmeni kim?"
                  : "Bu film hangi yıl vizyona girdi?"}
              </span>
              <h2 className="text-2xl font-extrabold text-white">
                {targetMovie.title}
              </h2>
              <p className="text-xs leading-relaxed text-zinc-300 line-clamp-4">
                {targetMovie.overview}
              </p>
              <p className="text-xs text-zinc-400">
                Tür: {targetMovie.genres.join(" • ")} • IMDb{" "}
                <strong className="text-[#F5C518]">
                  {targetMovie.imdbRating.toFixed(1)}
                </strong>
              </p>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {choices.map((choice) => {
              const correctAnswer =
                mode === "director"
                  ? targetMovie.director
                  : String(targetMovie.releaseYear);
              const isSelected = selectedChoice === choice;
              const isRight = choice === correctAnswer;

              let style =
                "border-white/10 bg-zinc-950/70 text-zinc-100 hover:border-amber-400/50";
              if (selectedChoice) {
                if (isRight) {
                  style = "border-emerald-500 bg-emerald-500/20 text-emerald-200";
                } else if (isSelected) {
                  style = "border-rose-500 bg-rose-500/20 text-rose-200";
                } else {
                  style = "border-white/5 bg-zinc-950/40 text-zinc-500";
                }
              }

              return (
                <button
                  key={choice}
                  type="button"
                  disabled={Boolean(selectedChoice)}
                  onClick={() => handleChoiceClick(choice)}
                  className={`rounded-2xl border px-4 py-3.5 text-left text-sm font-bold transition ${style}`}
                >
                  {choice}
                </button>
              );
            })}
          </div>

          {selectedChoice && (
            <div className="flex items-center justify-between border-t border-white/10 pt-4">
              <Link
                href={`/film/${targetMovie.id}`}
                className="text-xs font-semibold text-amber-400 hover:underline"
              >
                {targetMovie.title} detayına git →
              </Link>
              <button
                type="button"
                onClick={() => setupNextChoice(mode)}
                className="rounded-xl bg-rose-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-rose-500"
              >
                Sonraki Soru →
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
