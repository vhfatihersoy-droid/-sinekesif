"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import {
  Sparkles,
  Play,
  Star,
  Clock,
  CheckCircle2,
  RotateCcw,
  ArrowRight,
  Shuffle,
  Bookmark,
  BookmarkCheck,
  RefreshCw,
  MessageSquare,
  Gem,
  Flame,
  Calendar,
  EyeOff,
  Loader2,
} from "lucide-react";
import {
  ALL_GENRES,
  getMediaHref,
  isSeriesItem,
  type WizardRecommendation,
} from "@/types/movie";
import { useApp } from "@/components/providers/AppProvider";
import { formatRuntime } from "@/lib/utils";
import { MoviePoster } from "@/components/movies/MoviePoster";

type EraOption = "any" | "recent" | "2020s" | "2015s" | "classics";
type DiscoveryMode = "popular" | "hidden_gems" | "surprise";
type RuntimeOption = "any" | "short" | "medium" | "long";
type AudienceOption = "tek" | "arkadas" | "aile";
type MediaPref = "movie" | "series" | "mini" | "all";

const MOODS = [
  {
    id: "zihin-acici",
    label: "Zihin Açıcı & Şaşırtıcı",
    emoji: "🧠",
    desc: "Kurgusuyla düşündüren, ters köşeli",
  },
  {
    id: "gerilimli",
    label: "Yüksek Gerilim",
    emoji: "⚡",
    desc: "Nefes kesen, tempolu ve sürükleyici",
  },
  {
    id: "duygusal",
    label: "Derin & Duygusal",
    emoji: "🎭",
    desc: "İz bırakan hikâyeler ve güçlü oyunculuk",
  },
  {
    id: "eglenceli",
    label: "Keyifli & Enerjik",
    emoji: "🍿",
    desc: "Mod yükselten, akıcı ve yaratıcı",
  },
  {
    id: "epiks",
    label: "Epik & Sinematik",
    emoji: "🌌",
    desc: "Dev dünyalar, görsel şölen",
  },
  {
    id: "karanlik",
    label: "Karanlık & Gizemli",
    emoji: "🕵️",
    desc: "Suç, noir ve atmosferik gerilim",
  },
] as const;

interface QuickPreset {
  id: string;
  label: string;
  subtitle: string;
  emoji: string;
  accent: string;
  config: {
    mood: string;
    genres: string[];
    era: EraOption;
    discoveryMode: DiscoveryMode;
    maxRuntime: RuntimeOption;
    minImdb: number;
    audience: AudienceOption;
  };
}

const QUICK_PRESETS: QuickPreset[] = [
  {
    id: "midnight-twist",
    label: "Gece Yarısı Ters Köşe",
    subtitle: "Gerilim & Gizem • IMDb 7.6+",
    emoji: "🌙",
    accent: "border-violet-400/35 bg-violet-500/10 hover:bg-violet-500/20",
    config: {
      mood: "zihin-acici",
      genres: ["Gerilim", "Gizem"],
      era: "any",
      discoveryMode: "popular",
      maxRuntime: "any",
      minImdb: 7.6,
      audience: "tek",
    },
  },
  {
    id: "recent-hits",
    label: "2023–2026'nın En İyileri",
    subtitle: "Güncel vizyon • IMDb 7.4+",
    emoji: "🎬",
    accent: "border-rose-500/35 bg-rose-500/10 hover:bg-rose-500/20",
    config: {
      mood: "epiks",
      genres: [],
      era: "recent",
      discoveryMode: "popular",
      maxRuntime: "any",
      minImdb: 7.4,
      audience: "arkadas",
    },
  },
  {
    id: "hidden-gems",
    label: "Gizli Cevher Keşfi",
    subtitle: "Az bilinen yüksek puanlılar",
    emoji: "💎",
    accent: "border-emerald-400/35 bg-emerald-500/10 hover:bg-emerald-500/20",
    config: {
      mood: "duygusal",
      genres: [],
      era: "any",
      discoveryMode: "hidden_gems",
      maxRuntime: "any",
      minImdb: 7.5,
      audience: "tek",
    },
  },
  {
    id: "short-popcorn",
    label: "2 Saat Altı Tempolu",
    subtitle: "Kısa ve akıcı akşam filmi",
    emoji: "🍿",
    accent: "border-amber-400/35 bg-amber-500/10 hover:bg-amber-500/20",
    config: {
      mood: "eglenceli",
      genres: ["Komedi", "Aksiyon", "Macera"],
      era: "2015s",
      discoveryMode: "popular",
      maxRuntime: "short",
      minImdb: 7.0,
      audience: "arkadas",
    },
  },
  {
    id: "family-night",
    label: "Ailece Film Gecesi",
    subtitle: "Animasyon & Macera • 7.3+",
    emoji: "🏠",
    accent: "border-sky-400/35 bg-sky-500/10 hover:bg-sky-500/20",
    config: {
      mood: "eglenceli",
      genres: ["Animasyon", "Macera"],
      era: "any",
      discoveryMode: "popular",
      maxRuntime: "medium",
      minImdb: 7.3,
      audience: "aile",
    },
  },
  {
    id: "pure-surprise",
    label: "Beni Şaşırt!",
    subtitle: "Sürpriz yüksek kaliteli 3 film",
    emoji: "🎲",
    accent: "border-fuchsia-400/35 bg-fuchsia-500/10 hover:bg-fuchsia-500/20",
    config: {
      mood: "zihin-acici",
      genres: [],
      era: "any",
      discoveryMode: "surprise",
      maxRuntime: "any",
      minImdb: 7.3,
      audience: "tek",
    },
  },
];

export function RecommendationWizard() {
  const { user, openTrailer, toggleMovieList, isInList } = useApp();
  const resultsRef = useRef<HTMLDivElement>(null);

  const [mood, setMood] = useState<string>("zihin-acici");
  const [mediaPreference, setMediaPreference] = useState<MediaPref>("movie");
  const [genres, setGenres] = useState<string[]>([]);
  const [era, setEra] = useState<EraOption>("any");
  const [discoveryMode, setDiscoveryMode] = useState<DiscoveryMode>("popular");
  const [maxRuntime, setMaxRuntime] = useState<RuntimeOption>("any");
  const [minImdb, setMinImdb] = useState<number>(7.6);
  const [audience, setAudience] = useState<AudienceOption>("tek");
  const [excludeWatched, setExcludeWatched] = useState<boolean>(true);

  const [activePreset, setActivePreset] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [swappingId, setSwappingId] = useState<number | null>(null);
  const [results, setResults] = useState<WizardRecommendation[] | null>(null);
  const [totalCandidates, setTotalCandidates] = useState<number>(0);
  const [seenIds, setSeenIds] = useState<number[]>([]);
  const [seed, setSeed] = useState<number>(0);

  const toggleGenre = (g: string) => {
    setActivePreset(null);
    setGenres((prev) => {
      if (prev.includes(g)) return prev.filter((x) => x !== g);
      if (prev.length >= 5) return prev;
      return [...prev, g];
    });
  };

  const fetchRecommendations = async (
    overrides?: Partial<{
      mood: string;
      genres: string[];
      era: EraOption;
      discoveryMode: DiscoveryMode;
      maxRuntime: RuntimeOption;
      minImdb: number;
      audience: AudienceOption;
      mediaPreference: MediaPref;
      excludeIds: number[];
      seed: number;
    }>
  ) => {
    setLoading(true);
    try {
      const payload = {
        mood: overrides?.mood ?? mood,
        mediaPreference: overrides?.mediaPreference ?? mediaPreference,
        genres: overrides?.genres ?? genres,
        era: overrides?.era ?? era,
        discoveryMode: overrides?.discoveryMode ?? discoveryMode,
        maxRuntime: overrides?.maxRuntime ?? maxRuntime,
        minImdb: overrides?.minImdb ?? minImdb,
        audience: overrides?.audience ?? audience,
        excludeWatched,
        excludeIds: overrides?.excludeIds ?? [],
        seed: overrides?.seed ?? seed,
        limit: 3,
      };

      const res = await fetch("/api/recommend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          recommendations: WizardRecommendation[];
          totalCandidates?: number;
        };
        setResults(data.recommendations);
        setTotalCandidates(data.totalCandidates ?? data.recommendations.length);
        const newIds = data.recommendations.map((r) => r.movie.id);
        setSeenIds((prev) =>
          Array.from(
            new Set([
              ...(overrides?.excludeIds ? prev : []),
              ...newIds,
            ])
          ).slice(-60)
        );
        setTimeout(() => {
          resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 60);
      }
    } finally {
      setLoading(false);
    }
  };

  const applyPreset = (preset: QuickPreset) => {
    setActivePreset(preset.id);
    setMood(preset.config.mood);
    setGenres(preset.config.genres);
    setEra(preset.config.era);
    setDiscoveryMode(preset.config.discoveryMode);
    setMaxRuntime(preset.config.maxRuntime);
    setMinImdb(preset.config.minImdb);
    setAudience(preset.config.audience);
    const nextSeed = Math.floor(Math.random() * 10000) + 1;
    setSeed(nextSeed);
    setSeenIds([]);
    void fetchRecommendations({
      ...preset.config,
      excludeIds: [],
      seed: nextSeed,
    });
  };

  const handleShuffleNextThree = () => {
    const nextSeed = seed + 1 + Math.floor(Math.random() * 500);
    setSeed(nextSeed);
    void fetchRecommendations({
      excludeIds: seenIds,
      seed: nextSeed,
    });
  };

  const handleSwapSingleCard = async (movieIdToReplace: number) => {
    if (!results || swappingId !== null) return;
    setSwappingId(movieIdToReplace);
    try {
      const currentIds = results.map((r) => r.movie.id);
      const excludeIds = Array.from(new Set([...seenIds, ...currentIds])).slice(-80);
      const nextSeed = seed + 1 + Math.floor(Math.random() * 1000);
      setSeed(nextSeed);

      const res = await fetch("/api/recommend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mood,
          mediaPreference,
          genres,
          era,
          discoveryMode,
          maxRuntime,
          minImdb,
          audience,
          excludeWatched,
          excludeIds,
          seed: nextSeed,
          limit: 1,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          recommendations: WizardRecommendation[];
        };
        const replacement = data.recommendations[0];
        if (replacement) {
          setResults((prev) =>
            prev
              ? prev.map((item) =>
                  item.movie.id === movieIdToReplace ? replacement : item
                )
              : prev
          );
          setSeenIds((prev) =>
            Array.from(new Set([...prev, replacement.movie.id])).slice(-80)
          );
        }
      }
    } finally {
      setSwappingId(null);
    }
  };

  const resetAll = () => {
    setActivePreset(null);
    setMood("zihin-acici");
    setGenres([]);
    setEra("any");
    setDiscoveryMode("popular");
    setMaxRuntime("any");
    setMinImdb(7.6);
    setAudience("tek");
    setSeenIds([]);
    setSeed(0);
    setResults(null);
  };

  return (
    <div className="space-y-8">
      {/* Hızlı Senaryo Kartları */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
            Tek Tıkla Hazır Senaryolar
          </h2>
          <span className="text-[11px] text-zinc-500">
            Anında 3 özel öneri getirir
          </span>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {QUICK_PRESETS.map((preset) => {
            const isSelected = activePreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                disabled={loading}
                onClick={() => applyPreset(preset)}
                className={`flex flex-col items-start rounded-2xl border p-3.5 text-left transition ${
                  preset.accent
                } ${isSelected ? "ring-2 ring-amber-400/70" : ""}`}
              >
                <span className="text-xl">{preset.emoji}</span>
                <span className="mt-2 text-xs font-bold text-white leading-snug">
                  {preset.label}
                </span>
                <span className="mt-0.5 text-[11px] text-zinc-300/80 leading-tight">
                  {preset.subtitle}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Detaylı Tercih Sihirbazı */}
      <div className="rounded-3xl border border-white/10 bg-[#121218] p-6 sm:p-8 space-y-8 shadow-2xl">
        {/* 0. Format Seçimi (Film / Dizi / Mini Dizi) */}
        <div className="space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-amber-400">
            Ne İzlemek İstiyorsun?
          </h2>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {(
              [
                { id: "movie", label: "🎬 Film", desc: "Tek oturuşluk sinema" },
                { id: "series", label: "📺 Dizi", desc: "Sürükleyici sezonlar" },
                { id: "mini", label: "✨ Mini Dizi", desc: "Tek sezonluk başyapıt" },
                { id: "all", label: "🔥 Film + Dizi", desc: "Karışık öneri" },
              ] as { id: MediaPref; label: string; desc: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setActivePreset(null);
                  setMediaPreference(opt.id);
                }}
                className={`rounded-2xl border p-3.5 text-left transition ${
                  mediaPreference === opt.id
                    ? "border-amber-400 bg-amber-400/15 shadow-md"
                    : "border-white/10 bg-white/[0.03] hover:bg-white/10"
                }`}
              >
                <p className="text-sm font-extrabold text-white">{opt.label}</p>
                <p className="mt-0.5 text-[11px] text-zinc-400">{opt.desc}</p>
              </button>
            ))}
          </div>
        </div>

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
                  onClick={() => {
                    setActivePreset(null);
                    setMood(m.id);
                  }}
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

        {/* 2. Tür Tercihi (Opsiyonel) */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold uppercase tracking-wider text-amber-400">
              2. Özellikle istediğin türler var mı?{" "}
              <span className="font-normal normal-case text-zinc-400">
                (opsiyonel, en fazla 5)
              </span>
            </h2>
            {genres.length > 0 && (
              <button
                type="button"
                onClick={() => setGenres([])}
                className="text-xs font-medium text-zinc-400 hover:text-white"
              >
                Türleri temizle ({genres.length})
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {ALL_GENRES.map((g) => {
              const selected = genres.includes(g);
              return (
                <button
                  key={g}
                  type="button"
                  onClick={() => toggleGenre(g)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    selected
                      ? "bg-amber-400 text-black shadow"
                      : "border border-white/10 bg-zinc-950/60 text-zinc-300 hover:border-white/25 hover:text-white"
                  }`}
                >
                  {g}
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. Dönem & Keşif Tarzı */}
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-3">
            <h2 className="flex items-center gap-1.5 text-sm font-bold uppercase tracking-wider text-amber-400">
              <Calendar className="h-4 w-4" />
              3. Hangi dönemden olsun?
            </h2>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ["any", "Tüm Yıllar"],
                  ["recent", "Güncel (2023–2026)"],
                  ["2020s", "2020'ler (2020–2026)"],
                  ["2015s", "2015–2019"],
                  ["classics", "Klasikler (2014 ve öncesi)"],
                ] as const
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => {
                    setActivePreset(null);
                    setEra(val);
                  }}
                  className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                    era === val
                      ? "border-sky-400 bg-sky-500/20 text-sky-200"
                      : "border-white/10 bg-zinc-950/60 text-zinc-300 hover:bg-white/5"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-amber-400">
              4. Keşif Tarzı
            </h2>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  {
                    val: "popular" as const,
                    label: "En Beğenilen",
                    desc: "Garanti yüksek kalite",
                    icon: Flame,
                  },
                  {
                    val: "hidden_gems" as const,
                    label: "Gizli Cevher",
                    desc: "Az bilinen iyiler",
                    icon: Gem,
                  },
                  {
                    val: "surprise" as const,
                    label: "Sürpriz",
                    desc: "Farklı keşifler",
                    icon: Shuffle,
                  },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                const active = discoveryMode === item.val;
                return (
                  <button
                    key={item.val}
                    type="button"
                    onClick={() => {
                      setActivePreset(null);
                      setDiscoveryMode(item.val);
                    }}
                    className={`flex flex-col items-start rounded-xl border p-3 text-left transition ${
                      active
                        ? "border-emerald-400 bg-emerald-500/15 text-emerald-200"
                        : "border-white/10 bg-zinc-950/60 text-zinc-300 hover:bg-white/5"
                    }`}
                  >
                    <Icon className="h-4 w-4 mb-1" />
                    <span className="text-xs font-bold">{item.label}</span>
                    <span className="text-[10px] text-zinc-400">{item.desc}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* 5. Süre, IMDb, İzleme Ortamı */}
        <div className="grid gap-6 md:grid-cols-3">
          {/* Süre */}
          <div className="space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-amber-400">
              5. Ne kadar vaktin var?
            </h2>
            <div className="flex flex-col gap-2">
              {(
                [
                  ["any", "Fark etmez"],
                  ["short", "Kısa olsun (< 110 dk)"],
                  ["medium", "Standart (105–145 dk)"],
                  ["long", "Uzun ve epik (145+ dk)"],
                ] as const
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => {
                    setActivePreset(null);
                    setMaxRuntime(val);
                  }}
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
              6. Minimum IMDb Puanı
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
                min={6.0}
                max={9.0}
                step={0.1}
                value={minImdb}
                onChange={(e) => {
                  setActivePreset(null);
                  setMinImdb(parseFloat(e.target.value));
                }}
                className="w-full cursor-pointer"
              />
              <div className="flex justify-between text-[11px] text-zinc-500">
                <span>6.0</span>
                <span>7.5</span>
                <span>9.0</span>
              </div>
            </div>
          </div>

          {/* İzleme Ortamı */}
          <div className="space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-amber-400">
              7. Kiminle izliyorsun?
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
                  onClick={() => {
                    setActivePreset(null);
                    setAudience(val);
                  }}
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

        {/* Alt Aksiyon Çubuğu */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
          <div className="flex flex-wrap items-center gap-4">
            {user ? (
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-zinc-300">
                <input
                  type="checkbox"
                  checked={excludeWatched}
                  onChange={(e) => setExcludeWatched(e.target.checked)}
                  className="h-4 w-4 rounded border-white/20 bg-zinc-900 accent-amber-400"
                />
                <EyeOff className="h-3.5 w-3.5 text-amber-400" />
                İzlediklerimi hariç tut
              </label>
            ) : (
              <p className="text-xs text-zinc-400">
                6.100+ afişli vitrin filmi arasından sana özel en uyumlu 3 filmi seçiyoruz.
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={resetAll}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-xs font-semibold text-zinc-300 transition hover:bg-white/10 hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Sıfırla
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => {
                setSeenIds([]);
                setSeed(0);
                void fetchRecommendations({ excludeIds: [], seed: 0 });
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-rose-600 to-amber-500 px-6 py-3 text-sm font-bold text-white shadow-xl shadow-rose-900/30 transition hover:brightness-110 disabled:opacity-50"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              {loading ? "Öneriler Hesaplanıyor..." : "Bana 3 Film Öner"}
            </button>
          </div>
        </div>
      </div>

      {/* Sonuçlar */}
      {results && (
        <div ref={resultsRef} className="space-y-5 scroll-mt-24">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-extrabold text-white">
                Sana Özel 3 Film Tavsiyesi
              </h2>
              <p className="text-xs text-zinc-400">
                Kriterlerine uyan{" "}
                <strong className="text-zinc-200">
                  {totalCandidates.toLocaleString("tr-TR")}
                </strong>{" "}
                aday arasından en yüksek eşleşmeler seçildi.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={loading}
                onClick={handleShuffleNextThree}
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/35 bg-amber-400/10 px-4 py-2 text-xs font-bold text-amber-300 transition hover:bg-amber-400/20 disabled:opacity-50"
              >
                <Shuffle className="h-3.5 w-3.5" />
                Başka 3 Film Öner
              </button>
              <button
                type="button"
                onClick={() => setResults(null)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2 text-xs font-medium text-zinc-300 hover:bg-white/10 hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Kapat
              </button>
            </div>
          </div>

          <div className="grid gap-5 lg:grid-cols-3">
            {results.map((rec, idx) => {
              const inWatchlist = isInList(rec.movie.id, "WATCHLIST");
              const isSwapping = swappingId === rec.movie.id;
              const hasDirector =
                rec.movie.director &&
                rec.movie.director !== "IMDb Kayıtlı" &&
                rec.movie.director !== "Bilinmiyor";

              return (
                <article
                  key={rec.movie.id}
                  className={`flex flex-col overflow-hidden rounded-3xl border bg-[#121218] shadow-xl transition ${
                    idx === 0
                      ? "border-[#F5C518]/45 shadow-amber-950/20"
                      : "border-white/10"
                  } ${isSwapping ? "opacity-60" : ""}`}
                >
                  <div className="relative h-52 overflow-hidden bg-zinc-900">
                    <Link href={getMediaHref(rec.movie)} className="block h-full w-full">
                      <MoviePoster
                        src={rec.movie.backdropUrl || rec.movie.posterUrl}
                        alt={rec.movie.title}
                        year={rec.movie.releaseYear}
                        className="h-full w-full object-cover transition duration-500 hover:scale-105"
                      />
                    </Link>
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#121218] via-black/40 to-transparent" />

                    <div
                      className={`absolute left-4 top-4 rounded-full px-3 py-1 text-xs font-extrabold shadow-lg ${
                        idx === 0
                          ? "bg-[#F5C518] text-black"
                          : "bg-emerald-500 text-black"
                      }`}
                    >
                      %{rec.matchScore} Uyum • {idx === 0 ? "En İyi Seçim" : `#${idx + 1}`}
                    </div>

                    <button
                      type="button"
                      onClick={() => void toggleMovieList(rec.movie.id, "WATCHLIST")}
                      title={
                        inWatchlist
                          ? "İzleme Listesinden Çıkar"
                          : "İzleme Listesine Ekle"
                      }
                      className={`absolute right-4 top-4 rounded-xl p-2 backdrop-blur-md transition ${
                        inWatchlist
                          ? "bg-amber-400 text-black shadow-lg"
                          : "bg-black/75 text-zinc-200 ring-1 ring-white/15 hover:text-amber-400"
                      }`}
                    >
                      {inWatchlist ? (
                        <BookmarkCheck className="h-4 w-4" />
                      ) : (
                        <Bookmark className="h-4 w-4" />
                      )}
                    </button>

                    <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 rounded-lg bg-black/80 px-2 py-0.5 text-xs font-extrabold text-[#F5C518] ring-1 ring-[#F5C518]/30">
                          <Star className="h-3 w-3 fill-[#F5C518]" />
                          {rec.movie.imdbRating.toFixed(1)}
                        </span>
                        {rec.movie.communityRating > 0 && (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-black/80 px-2 py-0.5 text-[11px] font-bold text-emerald-300 ring-1 ring-emerald-500/30">
                            <MessageSquare className="h-3 w-3" />
                            {rec.movie.communityRating.toFixed(1)}
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        disabled={isSwapping}
                        onClick={() => void handleSwapSingleCard(rec.movie.id)}
                        title="Bu öneriyi başka bir filmle değiştir"
                        className="inline-flex items-center gap-1 rounded-lg bg-black/80 px-2.5 py-1 text-[11px] font-semibold text-zinc-200 ring-1 ring-white/15 transition hover:bg-white/15 hover:text-white"
                      >
                        <RefreshCw
                          className={`h-3 w-3 ${isSwapping ? "animate-spin" : ""}`}
                        />
                        Değiştir
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col p-5 space-y-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <Link
                          href={getMediaHref(rec.movie)}
                          className="text-lg font-extrabold text-white hover:text-amber-400 transition line-clamp-1"
                        >
                          {rec.movie.title}
                        </Link>
                        {isSeriesItem(rec.movie) && (
                          <span className="shrink-0 rounded-md bg-indigo-600/90 px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                            {rec.movie.mediaType === "MINI_SERIES" ? "Mini Dizi" : "Dizi"}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-zinc-400">
                        <span>{rec.movie.releaseYear}</span>
                        <span>•</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {formatRuntime(rec.movie.runtime)}
                        </span>
                        {hasDirector && (
                          <>
                            <span>•</span>
                            <Link
                              href={`/kisi/${encodeURIComponent(rec.movie.director.split(",")[0].trim())}`}
                              className="truncate max-w-[140px] transition hover:text-amber-400 hover:underline"
                            >
                              {rec.movie.director}
                            </Link>
                          </>
                        )}
                      </p>

                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {rec.movie.genres.slice(0, 3).map((g) => (
                          <span
                            key={g}
                            className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-medium text-zinc-300"
                          >
                            {g}
                          </span>
                        ))}
                      </div>
                    </div>

                    <p className="text-xs leading-relaxed text-zinc-300 line-clamp-3">
                      {rec.movie.overview}
                    </p>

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
                        Fragman İzle
                      </button>
                      <Link
                        href={`/film/${rec.movie.id}`}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-xs font-semibold text-zinc-100 transition hover:bg-white/10"
                      >
                        Detay &amp; Yorumlar
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
