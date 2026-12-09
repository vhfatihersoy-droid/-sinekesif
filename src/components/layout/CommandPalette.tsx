"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  Sparkles,
  Layers,
  BookOpen,
  Scale,
  Gamepad2,
  Shuffle,
  Star,
  X,
} from "lucide-react";
import type { MovieDTO } from "@/types/movie";
import { MoviePoster } from "@/components/movies/MoviePoster";

const SHORTCUTS = [
  { label: "Bugün Ne İzlesem? Sihirbazı", href: "/ne-izlesem", icon: Sparkles },
  { label: "İki Filmi Karşılaştır", href: "/karsilastir", icon: Scale },
  { label: "SineYarışma — IMDb Düellosu", href: "/quiz", icon: Gamepad2 },
  { label: "Editör Koleksiyonları", href: "/koleksiyonlar", icon: Layers },
  { label: "Sinema Rehberi & Analizler", href: "/rehber", icon: BookOpen },
];

export function CommandPalette() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<MovieDTO[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      return;
    }

    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/movies/search?q=${encodeURIComponent(trimmed)}`);
        if (res.ok) {
          const data = (await res.json()) as { items?: MovieDTO[] };
          setResults(data.items ?? []);
        }
      } finally {
        setLoading(false);
      }
    }, 220);

    return () => clearTimeout(timer);
  }, [query, open]);

  const openLuckyMovie = async () => {
    setOpen(false);
    const res = await fetch("/api/movies?sort=imdb_desc&minImdb=8&limit=40");
    if (res.ok) {
      const data = (await res.json()) as { items?: MovieDTO[] };
      if (data.items && data.items.length > 0) {
        const pick = data.items[Math.floor(Math.random() * data.items.length)];
        router.push(`/film/${pick.id}`);
      }
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/80 px-4 pt-20 backdrop-blur-md"
      onClick={() => setOpen(false)}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-3xl border border-white/15 bg-[#121218] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3.5">
          <Search className="h-5 w-5 text-amber-400" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="16.984 film arasında ara veya bir sayfaya atla..."
            className="flex-1 bg-transparent text-sm text-white placeholder:text-zinc-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded-lg p-1 text-zinc-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto p-3 space-y-3">
          {query.trim().length >= 2 ? (
            loading ? (
              <p className="p-4 text-center text-xs text-zinc-400">Aranıyor...</p>
            ) : results.length === 0 ? (
              <p className="p-4 text-center text-xs text-zinc-400">
                Eşleşen film bulunamadı.
              </p>
            ) : (
              <div className="space-y-1">
                {results.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      router.push(`/film/${m.id}`);
                    }}
                    className="flex w-full items-center gap-3 rounded-xl p-2 text-left transition hover:bg-white/5"
                  >
                    <MoviePoster
                      src={m.posterUrl}
                      alt={m.title}
                      year={m.releaseYear}
                      className="h-12 w-8 shrink-0 rounded object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-white">{m.title}</p>
                      <p className="truncate text-xs text-zinc-400">
                        {m.releaseYear} • {m.director}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-md bg-[#F5C518]/15 px-2 py-0.5 text-xs font-bold text-[#F5C518]">
                      <Star className="h-3 w-3 fill-[#F5C518]" />
                      {m.imdbRating.toFixed(1)}
                    </span>
                  </button>
                ))}
              </div>
            )
          ) : (
            <>
              <button
                type="button"
                onClick={() => void openLuckyMovie()}
                className="flex w-full items-center justify-between rounded-2xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-left text-xs font-bold text-amber-200 transition hover:bg-amber-400/20"
              >
                <span className="inline-flex items-center gap-2">
                  <Shuffle className="h-4 w-4 text-amber-400" />
                  Kendimi Şanslı Hissediyorum — Rastgele IMDb 8.0+ Film Aç
                </span>
                <span>→</span>
              </button>

              <div className="space-y-1">
                <p className="px-2 text-[10px] font-bold uppercase tracking-widest text-zinc-500">
                  Hızlı Geçiş
                </p>
                {SHORTCUTS.map((s) => {
                  const Icon = s.icon;
                  return (
                    <button
                      key={s.href}
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        router.push(s.href);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-semibold text-zinc-200 transition hover:bg-white/5 hover:text-white"
                    >
                      <Icon className="h-4 w-4 text-rose-400" />
                      {s.label}
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-white/10 bg-zinc-950/60 px-4 py-2 text-[11px] text-zinc-500">
          <span>Aç/Kapat: ⌘K veya Ctrl+K</span>
          <span>ESC ile kapat</span>
        </div>
      </div>
    </div>
  );
}
