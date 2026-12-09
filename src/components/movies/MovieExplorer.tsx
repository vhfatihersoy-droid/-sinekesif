"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  SlidersHorizontal,
  ArrowUpDown,
  RotateCcw,
  Star,
  Film,
  ChevronLeft,
  ChevronRight,
  Search,
} from "lucide-react";
import {
  ALL_GENRES,
  ALL_PROVIDERS,
  SORT_LABELS,
  type MovieDTO,
  type RuntimeBucket,
  type SortOption,
} from "@/types/movie";
import { MovieCard } from "@/components/movies/MovieCard";

interface MovieExplorerProps {
  initialMovies: MovieDTO[];
  initialTotal: number;
  initialTotalPages: number;
}

export function MovieExplorer({
  initialMovies,
  initialTotal,
  initialTotalPages,
}: MovieExplorerProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  // URL parametrelerinden başlangıç değerlerini oku
  const [q, setQ] = useState(searchParams.get("q") ?? "");
  const [genres, setGenres] = useState<string[]>(() => {
    const raw = searchParams.get("genres");
    return raw ? raw.split(",").filter(Boolean) : [];
  });
  const [providers, setProviders] = useState<string[]>(() => {
    const raw = searchParams.get("providers");
    return raw ? raw.split(",").filter(Boolean) : [];
  });
  const [minImdb, setMinImdb] = useState<number>(
    parseFloat(searchParams.get("minImdb") ?? "0") || 0
  );
  const [yearFrom, setYearFrom] = useState<number>(
    parseInt(searchParams.get("yearFrom") ?? "1970", 10) || 1970
  );
  const [yearTo, setYearTo] = useState<number>(
    parseInt(searchParams.get("yearTo") ?? "2026", 10) || 2026
  );
  const [runtime, setRuntime] = useState<RuntimeBucket>(
    (searchParams.get("runtime") as RuntimeBucket) || "all"
  );
  const [sort, setSort] = useState<SortOption>(
    (searchParams.get("sort") as SortOption) || "imdb_desc"
  );
  const [page, setPage] = useState<number>(
    parseInt(searchParams.get("page") ?? "1", 10) || 1
  );
  const [allArchive, setAllArchive] = useState<boolean>(
    searchParams.get("allArchive") === "1"
  );

  const [movies, setMovies] = useState<MovieDTO[]>(initialMovies);
  const [total, setTotal] = useState<number>(initialTotal);
  const [totalPages, setTotalPages] = useState<number>(initialTotalPages);
  const [loading, setLoading] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(true);
  const [hasInteracted, setHasInteracted] = useState(false);

  // URL değiştiğinde (ör. Navbar araması veya Hızlı Keşif pilleri) filtreleri senkronize et
  useEffect(() => {
    const urlQ = searchParams.get("q") ?? "";
    const urlGenres = (searchParams.get("genres") ?? "").split(",").filter(Boolean);
    const urlProviders = (searchParams.get("providers") ?? "").split(",").filter(Boolean);
    const urlMinImdb = parseFloat(searchParams.get("minImdb") ?? "0") || 0;
    const urlYearFrom = parseInt(searchParams.get("yearFrom") ?? "1970", 10) || 1970;
    const urlYearTo = parseInt(searchParams.get("yearTo") ?? "2026", 10) || 2026;
    const urlRuntime = ((searchParams.get("runtime") as RuntimeBucket) || "all");
    const urlSort = ((searchParams.get("sort") as SortOption) || "imdb_desc");

    const changed =
      urlQ !== q ||
      urlGenres.join(",") !== genres.join(",") ||
      urlProviders.join(",") !== providers.join(",") ||
      urlMinImdb !== minImdb ||
      urlYearFrom !== yearFrom ||
      urlYearTo !== yearTo ||
      urlRuntime !== runtime ||
      urlSort !== sort;

    if (changed) {
      setQ(urlQ);
      setGenres(urlGenres);
      setProviders(urlProviders);
      setMinImdb(urlMinImdb);
      setYearFrom(urlYearFrom);
      setYearTo(urlYearTo);
      setRuntime(urlRuntime);
      setSort(urlSort);
      setPage(1);
      setHasInteracted(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const fetchFiltered = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (genres.length > 0) params.set("genres", genres.join(","));
    if (providers.length > 0) params.set("providers", providers.join(","));
    if (minImdb > 0) params.set("minImdb", String(minImdb));
    if (yearFrom > 1970) params.set("yearFrom", String(yearFrom));
    if (yearTo < 2026) params.set("yearTo", String(yearTo));
    if (runtime !== "all") params.set("runtime", runtime);
    if (sort !== "imdb_desc") params.set("sort", sort);
    if (allArchive) params.set("allArchive", "1");
    if (page > 1) params.set("page", String(page));

    const qs = params.toString();
    router.replace(qs ? `/?${qs}` : "/", { scroll: false });

    try {
      const res = await fetch(`/api/movies?${qs}&limit=16`, { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as {
          items: MovieDTO[];
          total: number;
          totalPages: number;
        };
        setMovies(data.items);
        setTotal(data.total);
        setTotalPages(data.totalPages);
      }
    } finally {
      setLoading(false);
    }
  }, [q, genres, providers, minImdb, yearFrom, yearTo, runtime, sort, allArchive, page, router]);

  useEffect(() => {
    if (!hasInteracted) return;
    const timer = setTimeout(() => {
      void fetchFiltered();
    }, 180);
    return () => clearTimeout(timer);
  }, [hasInteracted, fetchFiltered]);

  const toggleGenre = (g: string) => {
    setHasInteracted(true);
    setPage(1);
    setGenres((prev) =>
      prev.includes(g) ? prev.filter((item) => item !== g) : [...prev, g]
    );
  };

  const toggleProvider = (p: string) => {
    setHasInteracted(true);
    setPage(1);
    setProviders((prev) =>
      prev.includes(p) ? prev.filter((item) => item !== p) : [...prev, p]
    );
  };

  const resetFilters = () => {
    setHasInteracted(true);
    setQ("");
    setGenres([]);
    setProviders([]);
    setMinImdb(0);
    setYearFrom(1970);
    setYearTo(2026);
    setRuntime("all");
    setSort("imdb_desc");
    setPage(1);
  };

  const activeFilterCount =
    genres.length +
    providers.length +
    (minImdb > 0 ? 1 : 0) +
    (yearFrom > 1970 || yearTo < 2026 ? 1 : 0) +
    (runtime !== "all" ? 1 : 0) +
    (q.trim() ? 1 : 0);

  return (
    <section id="kesfet" className="mt-12 space-y-6">
      {/* Üst Başlık ve Sıralama Çubuğu */}
      <div className="flex flex-col gap-4 rounded-2xl border border-white/10 bg-[#121218]/90 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setFiltersOpen((v) => !v)}
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2 text-sm font-semibold text-zinc-100 transition hover:bg-white/10"
          >
            <SlidersHorizontal className="h-4 w-4 text-amber-400" />
            Filtreler
            {activeFilterCount > 0 && (
              <span className="rounded-full bg-rose-600 px-2 py-0.5 text-xs font-bold text-white">
                {activeFilterCount}
              </span>
            )}
          </button>

          <p className="text-sm text-zinc-400">
            <span className="font-bold text-white">{total.toLocaleString("tr-TR")}</span> film listeleniyor
          </p>

          <label className="hidden sm:inline-flex cursor-pointer items-center gap-2 rounded-xl border border-white/10 bg-zinc-950/70 px-3 py-1.5 text-xs text-zinc-300 transition hover:border-amber-400/40">
            <input
              type="checkbox"
              checked={allArchive}
              onChange={(e) => {
                setHasInteracted(true);
                setPage(1);
                setAllArchive(e.target.checked);
              }}
              className="h-3.5 w-3.5 accent-amber-400"
            />
            <span>Tüm IMDb Arşivini Dahil Et</span>
          </label>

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

        {/* Sıralama Seçici */}
        <div className="flex items-center gap-2">
          <ArrowUpDown className="h-4 w-4 text-amber-400 shrink-0" />
          <label htmlFor="sort-select" className="text-xs font-medium text-zinc-400 shrink-0">
            Sırala:
          </label>
          <select
            id="sort-select"
            value={sort}
            onChange={(e) => {
              setHasInteracted(true);
              setPage(1);
              setSort(e.target.value as SortOption);
            }}
            className="rounded-xl border border-white/10 bg-zinc-950 px-3 py-2 text-sm font-medium text-zinc-100 focus:border-amber-400/60 focus:outline-none"
          >
            {(Object.entries(SORT_LABELS) as [SortOption, string][]).map(
              ([val, label]) => (
                <option key={val} value={val} className="bg-zinc-950 text-zinc-100">
                  {label}
                </option>
              )
            )}
          </select>
        </div>
      </div>

      {/* Genişletilebilir Gelişmiş Filtre Paneli */}
      {filtersOpen && (
        <div className="grid gap-6 rounded-2xl border border-white/10 bg-[#121218] p-5 lg:grid-cols-12">
          {/* Sol: Türler */}
          <div className="lg:col-span-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                Film Türleri (Çoklu Seçim)
              </span>
              {genres.length > 0 && (
                <span className="text-[11px] text-amber-400">
                  {genres.length} tür seçili
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {ALL_GENRES.map((g) => {
                const selected = genres.includes(g);
                return (
                  <button
                    key={g}
                    type="button"
                    onClick={() => toggleGenre(g)}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                      selected
                        ? "bg-amber-400 text-black font-semibold shadow-sm"
                        : "border border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10"
                    }`}
                  >
                    {g}
                  </button>
                );
              })}
            </div>

            {/* Katalog İçi Hızlı Arama */}
            <div className="pt-2">
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-zinc-400">
                Anahtar Kelime / Yönetmen / Oyuncu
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
                  placeholder="Örn: Nolan, Bilim Kurgu, Haluk Bilginer..."
                  className="w-full rounded-xl border border-white/10 bg-zinc-950 py-2 pl-9 pr-3 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-amber-400/60 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Orta: IMDb Puanı & Yıl Aralığı */}
          <div className="lg:col-span-4 space-y-5">
            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                  Minimum IMDb Puanı
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-[#F5C518]">
                  <Star className="h-3.5 w-3.5 fill-[#F5C518]" />
                  {minImdb > 0 ? `${minImdb.toFixed(1)}+` : "Tümü"}
                </span>
              </div>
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

            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                  Çıkış Yılı Aralığı
                </span>
                <span className="text-xs font-semibold text-zinc-200">
                  {yearFrom} — {yearTo}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="text-[11px] text-zinc-500">Başlangıç: {yearFrom}</span>
                  <input
                    type="range"
                    min={1970}
                    max={yearTo}
                    value={yearFrom}
                    onChange={(e) => {
                      setHasInteracted(true);
                      setPage(1);
                      setYearFrom(Number(e.target.value));
                    }}
                    className="w-full cursor-pointer"
                  />
                </div>
                <div>
                  <span className="text-[11px] text-zinc-500">Bitiş: {yearTo}</span>
                  <input
                    type="range"
                    min={yearFrom}
                    max={2026}
                    value={yearTo}
                    onChange={(e) => {
                      setHasInteracted(true);
                      setPage(1);
                      setYearTo(Number(e.target.value));
                    }}
                    className="w-full cursor-pointer"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Sağ: Süre & Dijital Platformlar */}
          <div className="lg:col-span-3 space-y-5">
            <div>
              <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-zinc-400">
                Film Süresi
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    ["all", "Tümü"],
                    ["short", "< 105 dk"],
                    ["medium", "105–145 dk"],
                    ["long", "145+ dk"],
                  ] as [RuntimeBucket, string][]
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => {
                      setHasInteracted(true);
                      setPage(1);
                      setRuntime(val);
                    }}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                      runtime === val
                        ? "bg-rose-600 text-white font-semibold"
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
                {ALL_PROVIDERS.map((p) => {
                  const selected = providers.includes(p);
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => toggleProvider(p)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                        selected
                          ? "bg-emerald-500 text-black font-semibold"
                          : "border border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10"
                      }`}
                    >
                      {p}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Film Grid veya Skeleton / Boş Durum */}
      {loading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="overflow-hidden rounded-2xl border border-white/10 bg-[#121218] animate-pulse"
            >
              <div className="aspect-[2/3] w-full bg-zinc-800/70" />
              <div className="space-y-2 p-3.5">
                <div className="h-3 w-1/3 rounded bg-zinc-800" />
                <div className="h-4 w-3/4 rounded bg-zinc-800" />
                <div className="h-3 w-1/2 rounded bg-zinc-800" />
              </div>
            </div>
          ))}
        </div>
      ) : movies.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-white/10 bg-[#121218] py-16 text-center px-4">
          <Film className="mb-3 h-12 w-12 text-zinc-600" />
          <h3 className="text-lg font-bold text-white">
            Seçtiğin kriterlere uygun film bulunamadı
          </h3>
          <p className="mt-1 max-w-md text-sm text-zinc-400">
            Filtreleri biraz esnetebilir veya tüm seçimleri sıfırlayıp yeniden keşfedebilirsin.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-rose-500"
          >
            <RotateCcw className="h-4 w-4" />
            Tüm Filtreleri Temizle
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {movies.map((movie) => (
            <MovieCard key={movie.id} movie={movie} />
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
            className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-[#121218] px-3.5 py-2 text-sm font-medium text-zinc-200 transition hover:bg-white/10 disabled:opacity-40"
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
            className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-[#121218] px-3.5 py-2 text-sm font-medium text-zinc-200 transition hover:bg-white/10 disabled:opacity-40"
          >
            Sonraki
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </section>
  );
}
