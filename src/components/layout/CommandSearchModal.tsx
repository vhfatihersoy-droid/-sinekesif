"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  X,
  Star,
  Layers,
  BookOpen,
  User,
  Clock,
  Sparkles,
  ArrowRight,
  Trash2,
} from "lucide-react";
import { getMediaHref, isSeriesItem, type MovieDTO } from "@/types/movie";
import { EDITORIAL_COLLECTIONS, CINEMA_GUIDES } from "@/lib/collections";
import { MoviePoster } from "@/components/movies/MoviePoster";

interface CommandSearchModalProps {
  open: boolean;
  onClose: () => void;
}

const RECENT_KEY = "sinekesif_recent_searches";

interface PaletteItem {
  id: string;
  href: string;
  label: string;
  sublabel: string;
  kind: "movie" | "person" | "collection" | "guide";
  posterUrl?: string;
  rating?: number;
}

export function CommandSearchModal({ open, onClose }: CommandSearchModalProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);

  const [query, setQuery] = useState("");
  const [movies, setMovies] = useState<MovieDTO[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const [recent, setRecent] = useState<string[]>([]);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
      if (Array.isArray(saved)) setRecent(saved.slice(0, 5));
    } catch {
      setRecent([]);
    }
  }, [open]);

  useEffect(() => {
    if (open) {
      setActiveIdx(0);
      setTimeout(() => inputRef.current?.focus(), 30);
    } else {
      setQuery("");
      setMovies([]);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setMovies([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/movies/search?q=${encodeURIComponent(trimmed)}`);
        if (res.ok) {
          const data = (await res.json()) as { items?: MovieDTO[] };
          setMovies(data.items ?? []);
        }
      } catch {
        setMovies([]);
      } finally {
        setLoading(false);
      }
    }, 220);

    return () => clearTimeout(timer);
  }, [query, open]);

  const saveRecent = (term: string) => {
    const clean = term.trim();
    if (clean.length < 2) return;
    const next = [clean, ...recent.filter((r) => r.toLowerCase() !== clean.toLowerCase())].slice(
      0,
      5
    );
    setRecent(next);
    try {
      localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const clearRecent = () => {
    setRecent([]);
    try {
      localStorage.removeItem(RECENT_KEY);
    } catch {
      // ignore
    }
  };

  const items: PaletteItem[] = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list: PaletteItem[] = [];

    // 1. Filmler & Diziler
    for (const m of movies.slice(0, 6)) {
      const isSeries = isSeriesItem(m);
      list.push({
        id: `movie-${m.id}`,
        href: getMediaHref(m),
        label: m.title,
        sublabel: `${isSeries ? "DİZİ" : "FİLM"} • ${m.releaseYear} • ${m.genres.slice(0, 2).join(", ")}`,
        kind: "movie",
        posterUrl: m.posterUrl,
        rating: m.imdbRating,
      });
    }

    // 2. Eşleşen yönetmen / oyuncular
    if (q.length >= 2) {
      const peopleSet = new Set<string>();
      for (const m of movies) {
        if (
          m.director &&
          m.director !== "IMDb Kayıtlı" &&
          m.director !== "Bilinmiyor"
        ) {
          for (const d of m.director.split(",").map((s) => s.trim())) {
            if (d.toLowerCase().includes(q)) peopleSet.add(d);
          }
        }
        for (const c of m.cast) {
          if (c.name.toLowerCase().includes(q)) peopleSet.add(c.name);
        }
      }
      for (const person of Array.from(peopleSet).slice(0, 3)) {
        list.push({
          id: `person-${person}`,
          href: `/kisi/${encodeURIComponent(person)}`,
          label: person,
          sublabel: "Yönetmen / Oyuncu Filmografisi",
          kind: "person",
        });
      }
    }

    // 3. Eşleşen koleksiyonlar
    const matchingCols = q
      ? EDITORIAL_COLLECTIONS.filter(
          (c) =>
            c.title.toLowerCase().includes(q) ||
            c.subtitle.toLowerCase().includes(q) ||
            c.badge.toLowerCase().includes(q)
        ).slice(0, 3)
      : EDITORIAL_COLLECTIONS.slice(0, 3);

    for (const col of matchingCols) {
      list.push({
        id: `col-${col.slug}`,
        href: `/koleksiyonlar/${col.slug}`,
        label: col.title,
        sublabel: `Editör Koleksiyonu • ${col.badge}`,
        kind: "collection",
      });
    }

    // 4. Eşleşen sinema rehberleri
    const matchingGuides = q
      ? CINEMA_GUIDES.filter(
          (g) =>
            g.title.toLowerCase().includes(q) ||
            g.subtitle.toLowerCase().includes(q) ||
            g.category.toLowerCase().includes(q)
        ).slice(0, 2)
      : CINEMA_GUIDES.slice(0, 2);

    for (const g of matchingGuides) {
      list.push({
        id: `guide-${g.slug}`,
        href: `/rehber/${g.slug}`,
        label: g.title,
        sublabel: `Sinema Rehberi • ${g.readMinutes} dk okuma`,
        kind: "guide",
      });
    }

    return list;
  }, [movies, query]);

  useEffect(() => {
    setActiveIdx(0);
  }, [items.length, query]);

  const navigateTo = (href: string, searchTerm?: string) => {
    if (searchTerm) saveRecent(searchTerm);
    onClose();
    router.push(href);
  };

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIdx((prev) => (items.length > 0 ? (prev + 1) % items.length : 0));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIdx((prev) =>
          items.length > 0 ? (prev - 1 + items.length) % items.length : 0
        );
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (items[activeIdx]) {
          navigateTo(items[activeIdx].href, query);
        } else if (query.trim()) {
          navigateTo(`/?q=${encodeURIComponent(query.trim())}#kesfet`, query);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, items, activeIdx, query]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Hızlı arama ve komut paleti"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/80 px-4 pt-16 sm:pt-24 backdrop-blur-md"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl overflow-hidden rounded-3xl border border-white/15 bg-[#121218]/95 shadow-2xl shadow-black/90"
      >
        {/* Arama Girişi */}
        <div className="flex items-center gap-3 border-b border-white/10 px-5 py-4">
          <Search className="h-5 w-5 shrink-0 text-amber-400" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Film, yönetmen, oyuncu, koleksiyon veya rehber ara..."
            className="w-full bg-transparent text-sm sm:text-base text-white placeholder:text-zinc-500 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="rounded-lg p-1 text-zinc-400 hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
          <kbd className="hidden sm:inline-flex rounded-md border border-white/15 bg-white/5 px-2 py-0.5 text-[11px] font-semibold text-zinc-400">
            ESC
          </kbd>
        </div>

        {/* Son Aramalar */}
        {!query.trim() && recent.length > 0 && (
          <div className="border-b border-white/10 px-5 py-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                <Clock className="h-3 w-3" />
                Son Aramalar
              </span>
              <button
                type="button"
                onClick={clearRecent}
                className="inline-flex items-center gap-1 text-[11px] text-zinc-500 hover:text-rose-400"
              >
                <Trash2 className="h-3 w-3" />
                Temizle
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {recent.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => setQuery(term)}
                  className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-xs font-medium text-zinc-200 transition hover:border-amber-400/40 hover:text-amber-300"
                >
                  {term}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Sonuç Listesi */}
        <div className="max-h-[60vh] overflow-y-auto p-3 space-y-1">
          {loading ? (
            <p className="py-8 text-center text-xs text-zinc-400">
              25.000+ film arşivi taranıyor...
            </p>
          ) : items.length === 0 ? (
            <p className="py-8 text-center text-xs text-zinc-400">
              Eşleşen sonuç bulunamadı. Farklı bir kelime deneyebilirsin.
            </p>
          ) : (
            items.map((item, idx) => {
              const selected = idx === activeIdx;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={() => navigateTo(item.href, query)}
                  className={`flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition ${
                    selected ? "bg-white/10" : "hover:bg-white/5"
                  }`}
                >
                  {item.kind === "movie" ? (
                    <div className="h-12 w-8 shrink-0 overflow-hidden rounded-lg bg-zinc-900 ring-1 ring-white/10">
                      <MoviePoster
                        src={item.posterUrl || ""}
                        alt={item.label}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-amber-400">
                      {item.kind === "person" && <User className="h-4 w-4" />}
                      {item.kind === "collection" && <Layers className="h-4 w-4" />}
                      {item.kind === "guide" && <BookOpen className="h-4 w-4" />}
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-white">
                      {item.label}
                    </p>
                    <p className="truncate text-xs text-zinc-400">{item.sublabel}</p>
                  </div>

                  {typeof item.rating === "number" && (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#F5C518]/15 px-2 py-0.5 text-xs font-extrabold text-[#F5C518]">
                      <Star className="h-3 w-3 fill-[#F5C518]" />
                      {item.rating.toFixed(1)}
                    </span>
                  )}

                  <ArrowRight
                    className={`h-4 w-4 shrink-0 transition ${
                      selected ? "text-amber-400 translate-x-0.5" : "text-zinc-600"
                    }`}
                  />
                </button>
              );
            })
          )}

          {query.trim().length >= 2 && (
            <button
              type="button"
              onClick={() =>
                navigateTo(`/?q=${encodeURIComponent(query.trim())}#kesfet`, query)
              }
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-2xl border border-amber-400/25 bg-amber-400/10 py-2.5 text-xs font-bold text-amber-300 transition hover:bg-amber-400/20"
            >
              <Sparkles className="h-3.5 w-3.5" />
              &ldquo;{query.trim()}&rdquo; için tüm katalog sonuçlarını gör →
            </button>
          )}
        </div>

        {/* Alt Klavye Kısayol İpucu */}
        <div className="hidden sm:flex items-center justify-between border-t border-white/10 bg-black/35 px-5 py-2.5 text-[11px] text-zinc-500">
          <div className="flex items-center gap-3">
            <span>↑↓ Gezin</span>
            <span>↵ Aç</span>
            <span>ESC Kapat</span>
          </div>
          <span>Hızlı Erişim: ⌘K / Ctrl+K</span>
        </div>
      </div>
    </div>
  );
}
