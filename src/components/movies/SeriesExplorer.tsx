"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  SlidersHorizontal,
  ArrowUpDown,
  RotateCcw,
  Star,
  Tv,
  ChevronLeft,
  ChevronRight,
  Search,
  LayoutGrid,
  List,
  Play,
  Bookmark,
  BookmarkCheck,
  MessageSquare,
  Calendar,
  X,
} from "lucide-react";
import {
  ALL_GENRES,
  ALL_PROVIDERS,
  SORT_LABELS,
  formatSeriesSpan,
  getMediaHref,
  type MovieDTO,
  type SeasonsBucket,
  type SeriesStatus,
  type SortOption,
} from "@/types/movie";
import { MovieCard } from "@/components/movies/MovieCard";
import { MoviePoster } from "@/components/movies/MoviePoster";
import { useApp } from "@/components/providers/AppProvider";

const YEAR_SHORTCUTS: { label: string; from: number; to: number }[] = [
  { label: "Tüm Yıllar", from: 1985, to: 2026 },
  { label: "2026", from: 2026, to: 2026 },
  { label: "2025", from: 2025, to: 2025 },
  { label: "2024", from: 2024, to: 2024 },
  { label: "2022–2023", from: 2022, to: 2023 },
  { label: "2020–2021", from: 2020, to: 2021 },
  { label: "2015–2019", from: 2015, to: 2019 },
  { label: "Klasikler (≤2014)", from: 1985, to: 2014 },
];

const STATUS_OPTIONS: { id: SeriesStatus; label: string }[] = [
  { id: "all", label: "Tüm Diziler" },
  { id: "ongoing", label: "Devam Ediyor" },
  { id: "ended", label: "Final Yaptı" },
  { id: "mini", label: "Mini Diziler" },
  { id: "mini_ended", label: "Final Yapmış Mini Diziler" },
];

interface SeriesExplorerProps {
  initialItems: MovieDTO[];
  initialTotal: number;
  initialTotalPages: number;
}

export function SeriesExplorer({
  initialItems,
  initialTotal,
  initialTotalPages,
}: SeriesExplorerProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { openTrailer, toggleMovieList, isInList } = useApp();

  const [q, setQ] = useState(searchParams.get("q") ?? "");
  const [genres, setGenres] = useState<string[]>(() =>
    (searchParams.get("genres") ?? "").split(",").filter(Boolean)
  );
  const [providers, setProviders] = useState<string[]>(() =>
    (searchParams.get("providers") ?? "").split(",").filter(Boolean)
  );
  const [status, setStatus] = useState<SeriesStatus>(
    (searchParams.get("status") as SeriesStatus) || "all"
  );
  const [seasons, setSeasons] = useState<SeasonsBucket>(
    (searchParams.get("seasons") as SeasonsBucket) || "all"
  );
  const [minImdb, setMinImdb] = useState<number>(
    parseFloat(searchParams.get("minImdb") ?? "0") || 0
  );
  const [yearFrom, setYearFrom] = useState<number>(
    parseInt(searchParams.get("yearFrom") ?? "1985", 10) || 1985
  );
  const [yearTo, setYearTo] = useState<number>(
    parseInt(searchParams.get("yearTo") ?? "2026", 10) || 2026
  );
  const [sort, setSort] = useState<SortOption>(
    (searchParams.get("sort") as SortOption) || "imdb_desc"
  );
  const [page, setPage] = useState<number>(
    parseInt(searchParams.get("page") ?? "1", 10) || 1
  );

  const [items, setItems] = useState<MovieDTO[]>(initialItems);
  const [total, setTotal] = useState<number>(initialTotal);
  const [totalPages, setTotalPages] = useState<number>(initialTotalPages);
  const [loading, setLoading] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [hasInteracted, setHasInteracted] = useState(false);

  const fetchFiltered = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    params.set("mediaType", "series");
    if (q.trim()) params.set("q", q.trim());
    if (genres.length > 0) params.set("genres", genres.join(","));
    if (providers.length > 0) params.set("providers", providers.join(","));
    if (status !== "all") params.set("status", status);
    if (seasons !== "all") params.set("seasons", seasons);
    if (minImdb > 0) params.set("minImdb", String(minImdb));
    if (yearFrom > 1985) params.set("yearFrom", String(yearFrom));
    if (yearTo < 2026) params.set("yearTo", String(yearTo));
    if (sort !== "imdb_desc") params.set("sort", sort);
    if (page > 1) params.set("page", String(page));

    const urlParams = new URLSearchParams(params);
    urlParams.delete("mediaType");
    const urlQs = urlParams.toString();
    router.replace(urlQs ? `/diziler?${urlQs}` : "/diziler", { scroll: false });

    try {
      const res = await fetch(`/api/movies?${params.toString()}&limit=16`, {
        cache: "no-store",
      });
      if (res.ok) {
        const data = (await res.json()) as {
          items: MovieDTO[];
          total: number;
          totalPages: number;
        };
        setItems(data.items);
        setTotal(data.total);
        setTotalPages(data.totalPages);
      }
    } finally {
      setLoading(false);
    }
  }, [q, genres, providers, status, seasons, minImdb, yearFrom, yearTo, sort, page, router]);

  useEffect(() => {
    if (!hasInteracted) return;
    const timer = setTimeout(() => void fetchFiltered(), 180);
    return () => clearTimeout(timer);
  }, [hasInteracted, fetchFiltered]);

  const toggleGenre = (g: string) => {
    setHasInteracted(true);
    setPage(1);
    setGenres((prev) => (prev.includes(g) ? prev.filter((x) => x !== g) : [...prev, g]));
  };

  const toggleProvider = (p: string) => {
    setHasInteracted(true);
    setPage(1);
    setProviders((prev) => (prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]));
  };

  const resetFilters = () => {
    setHasInteracted(true);
    setQ("");
    setGenres([]);
    setProviders([]);
    setStatus("all");
    setSeasons("all");
    setMinImdb(0);
    setYearFrom(1985);
    setYearTo(2026);
    setSort("imdb_desc");
    setPage(1);
  };

  const activeFilterCount =
    genres.length +
    providers.length +
    (status !== "all" ? 1 : 0) +
    (seasons !== "all" ? 1 : 0) +
    (minImdb > 0 ? 1 : 0) +
    (yearFrom > 1985 || yearTo < 2026 ? 1 : 0) +
    (q.trim() ? 1 : 0);

  return (
    <section id="dizi-kesfet" className="space-y-5">
      {/* Üst Araç Çubuğu */}
      <div className="flex flex-col gap-4 rounded-2xl border border-white/10 bg-[#121218]/90 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setFiltersOpen((v) => !v)}
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2 text-sm font-semibold text-zinc-100 transition hover:bg-white/10"
          >
            <SlidersHorizontal className="h-4 w-4 text-amber-400" />
            Dizi Filtreleri
            {activeFilterCount > 0 && (
              <span className="rounded-full bg-indigo-600 px-2 py-0.5 text-xs font-bold text-white">
                {activeFilterCount}
              </span>
            )}
          </button>

          <p className="text-sm text-zinc-400">
            <span className="font-bold text-white">{total.toLocaleString("tr-TR")}</span> dizi
            listeleniyor
          </p>

          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-xs font-medium text-rose-400 hover:text-rose-300"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Sıfırla
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center rounded-xl border border-white/10 bg-zinc-950 p-1">
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              aria-label="Izgara Görünümü"
              className={`rounded-lg p-1.5 transition ${
                viewMode === "grid" ? "bg-amber-400 text-black" : "text-zinc-400 hover:text-white"
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              aria-label="Liste Görünümü"
              className={`rounded-lg p-1.5 transition ${
                viewMode === "list" ? "bg-amber-400 text-black" : "text-zinc-400 hover:text-white"
              }`}
            >
              <List className="h-4 w-4" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <ArrowUpDown className="h-4 w-4 text-amber-400 shrink-0" />
            <select
              value={sort}
              onChange={(e) => {
                setHasInteracted(true);
                setPage(1);
                setSort(e.target.value as SortOption);
              }}
              aria-label="Dizileri sırala"
              className="rounded-xl border border-white/10 bg-zinc-950 px-3 py-2 text-sm font-medium text-zinc-100 focus:border-amber-400/60 focus:outline-none"
            >
              {(Object.entries(SORT_LABELS) as [SortOption, string][]).map(([val, label]) => (
                <option key={val} value={val} className="bg-zinc-950 text-zinc-100">
                  {label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Durum & Yıl Hızlı Şeridi */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {STATUS_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                setHasInteracted(true);
                setPage(1);
                setStatus(opt.id);
              }}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-bold transition ${
                status === opt.id
                  ? "border-indigo-500 bg-indigo-600 text-white shadow-sm"
                  : "border-white/10 bg-[#121218] text-zinc-300 hover:border-indigo-400/50 hover:text-white"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1">
          <Calendar className="h-3.5 w-3.5 shrink-0 text-amber-400 mr-1" />
          {YEAR_SHORTCUTS.map((slot) => {
            const active = yearFrom === slot.from && yearTo === slot.to;
            return (
              <button
                key={slot.label}
                type="button"
                onClick={() => {
                  setHasInteracted(true);
                  setPage(1);
                  setYearFrom(slot.from);
                  setYearTo(slot.to);
                }}
                className={`shrink-0 rounded-full border px-2.5 py-1 text-xs font-semibold transition ${
                  active
                    ? "border-amber-400 bg-amber-400 text-black"
                    : "border-white/10 bg-[#121218] text-zinc-300 hover:border-amber-400/40"
                }`}
              >
                {slot.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Aktif Filtre Çipleri */}
      {activeFilterCount > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {q.trim() && (
            <button
              type="button"
              onClick={() => {
                setHasInteracted(true);
                setPage(1);
                setQ("");
              }}
              className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-xs font-semibold text-zinc-100"
            >
              Arama: &ldquo;{q.trim()}&rdquo;
              <X className="h-3 w-3" />
            </button>
          )}
          {genres.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => toggleGenre(g)}
              className="inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-amber-400/15 px-2.5 py-1 text-xs font-semibold text-amber-200"
            >
              {g}
              <X className="h-3 w-3" />
            </button>
          ))}
          {providers.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => toggleProvider(p)}
              className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-200"
            >
              {p}
              <X className="h-3 w-3" />
            </button>
          ))}
          {minImdb > 0 && (
            <button
              type="button"
              onClick={() => {
                setHasInteracted(true);
                setPage(1);
                setMinImdb(0);
              }}
              className="inline-flex items-center gap-1 rounded-full border border-[#F5C518]/40 bg-[#F5C518]/15 px-2.5 py-1 text-xs font-semibold text-[#F5C518]"
            >
              IMDb {minImdb.toFixed(1)}+
              <X className="h-3 w-3" />
            </button>
          )}
          {seasons !== "all" && (
            <button
              type="button"
              onClick={() => {
                setHasInteracted(true);
                setPage(1);
                setSeasons("all");
              }}
              className="inline-flex items-center gap-1 rounded-full border border-indigo-400/40 bg-indigo-500/15 px-2.5 py-1 text-xs font-semibold text-indigo-200"
            >
              {seasons === "single"
                ? "1 Sezon / Mini"
                : seasons === "short"
                ? "2–3 Sezon"
                : "4+ Sezon"}
              <X className="h-3 w-3" />
            </button>
          )}
        </div>
      )}

      {/* Genişletilebilir Filtre Paneli */}
      {filtersOpen && (
        <div className="grid gap-6 rounded-2xl border border-white/10 bg-[#121218] p-5 lg:grid-cols-12">
          <div className="lg:col-span-5 space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
              Dizi Türleri
            </span>
            <div className="flex flex-wrap gap-1.5">
              {ALL_GENRES.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => toggleGenre(g)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                    genres.includes(g)
                      ? "bg-amber-400 text-black font-semibold"
                      : "border border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10"
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-4 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-zinc-400">
                Dizi / Yaratıcı / Oyuncu Ara
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                <input
                  type="text"
                  value={q}
                  onChange={(e) => {
                    setHasInteracted(true);
                    setPage(1);
                    setQ(e.target.value);
                  }}
                  placeholder="Örn: Breaking Bad, Gibi, Severance..."
                  className="w-full rounded-xl border border-white/10 bg-zinc-950 py-2 pl-9 pr-3 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-amber-400/60 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-zinc-400">
                Minimum IMDb Puanı
              </span>
              <div className="flex flex-wrap gap-1.5">
                {[0, 7.5, 8.0, 8.5, 9.0].map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => {
                      setHasInteracted(true);
                      setPage(1);
                      setMinImdb(val);
                    }}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                      minImdb === val
                        ? "bg-[#F5C518] text-black"
                        : "border border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10"
                    }`}
                  >
                    {val === 0 ? "Tümü" : `${val.toFixed(1)}+`}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-3 space-y-4">
            <div>
              <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-zinc-400">
                Sezon Uzunluğu
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    ["all", "Tümü"],
                    ["single", "1 Sezon / Mini"],
                    ["short", "2–3 Sezon"],
                    ["long", "4+ Sezon"],
                  ] as [SeasonsBucket, string][]
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => {
                      setHasInteracted(true);
                      setPage(1);
                      setSeasons(val);
                    }}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                      seasons === val
                        ? "bg-indigo-600 text-white font-semibold"
                        : "border border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-zinc-400">
                Dijital Platform
              </span>
              <div className="flex flex-wrap gap-1.5">
                {ALL_PROVIDERS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => toggleProvider(p)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                      providers.includes(p)
                        ? "bg-emerald-500 text-black font-semibold"
                        : "border border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10"
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Sonuçlar */}
      {loading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="aspect-[2/3] rounded-2xl border border-white/10 bg-[#121218] animate-pulse"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-white/10 bg-[#121218] py-16 text-center px-4">
          <Tv className="mb-3 h-12 w-12 text-zinc-600" />
          <h3 className="text-lg font-bold text-white">
            Seçtiğin kriterlere uygun dizi bulunamadı
          </h3>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-rose-500"
          >
            <RotateCcw className="h-4 w-4" />
            Filtreleri Temizle
          </button>
        </div>
      ) : viewMode === "list" ? (
        <div className="space-y-3">
          {items.map((series) => {
            const inWatchlist = isInList(series.id, "WATCHLIST");
            const href = getMediaHref(series);
            return (
              <article
                key={series.id}
                className="group flex flex-col gap-4 rounded-2xl border border-white/10 bg-[#121218] p-4 transition hover:border-amber-400/40 sm:flex-row sm:items-center"
              >
                <Link
                  href={href}
                  className="h-44 w-32 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-zinc-900 sm:h-36 sm:w-24"
                >
                  <MoviePoster
                    src={series.posterUrl}
                    alt={series.title}
                    year={series.releaseYear}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                </Link>
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={href}
                      className="font-display text-base font-extrabold text-white transition hover:text-amber-400 sm:text-lg"
                    >
                      {series.title}
                    </Link>
                    <span className="rounded-md bg-indigo-600/85 px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                      {series.mediaType === "MINI_SERIES" ? "Mini Dizi" : "Dizi"}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-lg bg-[#F5C518]/15 px-2 py-0.5 text-xs font-extrabold text-[#F5C518]">
                      <Star className="h-3 w-3 fill-[#F5C518]" />
                      {series.imdbRating.toFixed(1)}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                    <span>{formatSeriesSpan(series)}</span>
                    {series.seasonsCount && (
                      <>
                        <span>•</span>
                        <span className="font-semibold text-indigo-300">
                          {series.seasonsCount} Sezon
                          {series.episodesCount ? ` (${series.episodesCount} Bölüm)` : ""}
                        </span>
                      </>
                    )}
                    <span>•</span>
                    <span className="inline-flex items-center gap-1">
                      <MessageSquare className="h-3 w-3" />
                      {series.commentCount} yorum
                    </span>
                  </div>
                  <p className="line-clamp-2 text-xs sm:text-sm text-zinc-300">
                    {series.overview}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2 sm:flex-col sm:items-stretch">
                  <button
                    type="button"
                    onClick={() => openTrailer(series)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-500"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    Fragman
                  </button>
                  <button
                    type="button"
                    onClick={() => void toggleMovieList(series.id, "WATCHLIST")}
                    className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold ${
                      inWatchlist
                        ? "border-amber-400 bg-amber-400 text-black"
                        : "border-white/15 bg-white/5 text-zinc-200 hover:bg-white/10"
                    }`}
                  >
                    {inWatchlist ? (
                      <>
                        <BookmarkCheck className="h-3.5 w-3.5" />
                        Listemde
                      </>
                    ) : (
                      <>
                        <Bookmark className="h-3.5 w-3.5" />
                        Listeye Ekle
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {items.map((series) => (
            <MovieCard key={series.id} movie={series} />
          ))}
        </div>
      )}

      {/* Sayfalama */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-4">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => {
              setHasInteracted(true);
              setPage((p) => Math.max(1, p - 1));
            }}
            className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-[#121218] px-3.5 py-2 text-sm font-medium text-zinc-200 hover:bg-white/10 disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
            Önceki
          </button>
          <span className="px-3 text-sm text-zinc-400">
            Sayfa <strong className="text-white">{page}</strong> / {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => {
              setHasInteracted(true);
              setPage((p) => Math.min(totalPages, p + 1));
            }}
            className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-[#121218] px-3.5 py-2 text-sm font-medium text-zinc-200 hover:bg-white/10 disabled:opacity-40"
          >
            Sonraki
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </section>
  );
}
