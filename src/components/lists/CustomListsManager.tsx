"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  FolderPlus,
  Share2,
  Trash2,
  Plus,
  Search,
  X,
  ExternalLink,
  Layers,
} from "lucide-react";
import type { MovieDTO } from "@/types/movie";
import { useApp } from "@/components/providers/AppProvider";
import { MoviePoster } from "@/components/movies/MoviePoster";

interface CustomListDTO {
  id: string;
  slug: string;
  title: string;
  description: string;
  isPublic: boolean;
  createdAt: string;
  movies: MovieDTO[];
}

export function CustomListsManager() {
  const { user, showToast } = useApp();
  const [lists, setLists] = useState<CustomListDTO[]>([]);
  const [loading, setLoading] = useState(true);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [creating, setCreating] = useState(false);

  // Bir listeye film ekleme arama state'i
  const [addingToId, setAddingToId] = useState<string | null>(null);
  const [movieQuery, setMovieQuery] = useState("");
  const [searchResults, setSearchResults] = useState<MovieDTO[]>([]);

  const loadCustomLists = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await fetch("/api/custom-lists", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { lists?: CustomListDTO[] };
        setLists(data.lists ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void loadCustomLists();
  }, [loadCustomLists]);

  useEffect(() => {
    const q = movieQuery.trim();
    if (!addingToId || q.length < 2) {
      setSearchResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      const res = await fetch(`/api/movies/search?q=${encodeURIComponent(q)}`);
      if (res.ok) {
        const data = (await res.json()) as { items?: MovieDTO[] };
        setSearchResults(data.items ?? []);
      }
    }, 240);
    return () => clearTimeout(timer);
  }, [addingToId, movieQuery]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 2) {
      showToast("Lütfen en az 2 karakterlik bir liste adı gir.", "error");
      return;
    }
    setCreating(true);
    try {
      const res = await fetch("/api/custom-lists", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          isPublic: true,
        }),
      });
      const data = (await res.json()) as { list?: CustomListDTO; error?: string };
      if (!res.ok || !data.list) {
        showToast(data.error ?? "Liste oluşturulamadı.", "error");
        return;
      }
      setLists((prev) => [data.list!, ...prev]);
      setTitle("");
      setDescription("");
      showToast("Özel listen oluşturuldu! Şimdi film ekleyip paylaşabilirsin.", "success");
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteList = async (id: string) => {
    const res = await fetch(`/api/custom-lists?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setLists((prev) => prev.filter((l) => l.id !== id));
      showToast("Liste silindi.", "info");
    }
  };

  const handleAddMovie = async (listId: string, movie: MovieDTO) => {
    const res = await fetch(`/api/custom-lists/${listId}/movies`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ movieId: movie.id }),
    });
    if (res.ok) {
      setLists((prev) =>
        prev.map((l) =>
          l.id === listId
            ? {
                ...l,
                movies: l.movies.some((m) => m.id === movie.id)
                  ? l.movies
                  : [movie, ...l.movies],
              }
            : l
        )
      );
      showToast(`"${movie.title}" listeye eklendi.`, "success");
    }
  };

  const handleRemoveMovie = async (listId: string, movieId: number) => {
    const res = await fetch(
      `/api/custom-lists/${listId}/movies?movieId=${movieId}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      setLists((prev) =>
        prev.map((l) =>
          l.id === listId
            ? { ...l, movies: l.movies.filter((m) => m.id !== movieId) }
            : l
        )
      );
    }
  };

  const handleShare = async (slug: string, listTitle: string) => {
    const url = `${window.location.origin}/liste/${slug}`;
    try {
      await navigator.clipboard.writeText(`${listTitle} — FilmRehberi Listesi | ${url}`);
      showToast("Paylaşılabilir liste linki panoya kopyalandı!", "success");
    } catch {
      showToast(url, "info");
    }
  };

  if (!user) return null;

  return (
    <section className="space-y-6 rounded-3xl border border-white/10 bg-[#121218] p-5 sm:p-7">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 font-display text-xl font-extrabold text-white">
            <Layers className="h-5 w-5 text-rose-500" />
            Özel Paylaşılabilir Listelerim
          </h2>
          <p className="text-xs text-zinc-400">
            Kendi tematik film seçkilerini oluştur, arkadaşlarına tek linkle gönder.
          </p>
        </div>
      </div>

      {/* Yeni Özel Liste Oluşturma Formu */}
      <form
        onSubmit={handleCreate}
        className="grid gap-3 rounded-2xl border border-white/10 bg-zinc-950/60 p-4 sm:grid-cols-12"
      >
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Liste adı (ör. Yağmurlu Gece Bilim Kurgu Maratonu)"
          className="sm:col-span-5 rounded-xl border border-white/10 bg-[#121218] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-amber-400/60 focus:outline-none"
        />
        <input
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Kısa açıklama (opsiyonel)"
          className="sm:col-span-5 rounded-xl border border-white/10 bg-[#121218] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-amber-400/60 focus:outline-none"
        />
        <button
          type="submit"
          disabled={creating}
          className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-rose-500 disabled:opacity-50"
        >
          <FolderPlus className="h-4 w-4" />
          Oluştur
        </button>
      </form>

      {/* Mevcut Özel Listeler */}
      {loading ? (
        <div className="h-28 rounded-2xl border border-white/10 bg-white/[0.02] animate-pulse" />
      ) : lists.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-white/10 py-8 text-center text-xs text-zinc-400">
          Henüz özel bir liste oluşturmadın. Yukarıdan ilk koleksiyonunu saniyeler içinde açabilirsin.
        </p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {lists.map((list) => {
            const isAdding = addingToId === list.id;
            return (
              <div
                key={list.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-white/10 bg-zinc-950/60 p-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link
                        href={`/liste/${list.slug}`}
                        className="inline-flex items-center gap-1.5 font-display text-base font-extrabold text-white transition hover:text-amber-400"
                      >
                        {list.title}
                        <ExternalLink className="h-3.5 w-3.5 text-zinc-500" />
                      </Link>
                      {list.description && (
                        <p className="mt-0.5 text-xs text-zinc-400">{list.description}</p>
                      )}
                      <p className="mt-1 text-[11px] text-zinc-500">
                        {list.movies.length} film • Herkese açık paylaşım linki hazır
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => void handleShare(list.slug, list.title)}
                        title="Paylaşım linkini kopyala"
                        className="rounded-lg border border-white/10 bg-white/5 p-2 text-zinc-300 transition hover:border-amber-400/50 hover:text-amber-300"
                      >
                        <Share2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAddingToId(isAdding ? null : list.id);
                          setMovieQuery("");
                          setSearchResults([]);
                        }}
                        title="Film Ekle"
                        className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                          isAdding
                            ? "border-amber-400 bg-amber-400 text-black"
                            : "border-white/10 bg-white/5 text-zinc-200 hover:bg-white/10"
                        }`}
                      >
                        <Plus className="inline h-3.5 w-3.5 mr-0.5" />
                        Film Ekle
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteList(list.id)}
                        title="Listeyi sil"
                        className="rounded-lg border border-white/10 bg-white/5 p-2 text-zinc-400 transition hover:border-rose-500/40 hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Film Ekleme Arama Kutusu */}
                  {isAdding && (
                    <div className="space-y-2 rounded-xl border border-amber-400/30 bg-[#121218] p-3">
                      <div className="relative">
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
                        <input
                          type="text"
                          value={movieQuery}
                          onChange={(e) => setMovieQuery(e.target.value)}
                          placeholder="Eklemek istediğin filmi ara..."
                          className="w-full rounded-lg border border-white/10 bg-zinc-950 py-2 pl-8 pr-3 text-xs text-white focus:border-amber-400/60 focus:outline-none"
                        />
                      </div>
                      {searchResults.length > 0 && (
                        <div className="max-h-48 space-y-1 overflow-y-auto">
                          {searchResults.slice(0, 6).map((m) => (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => void handleAddMovie(list.id, m)}
                              className="flex w-full items-center justify-between gap-2 rounded-lg p-1.5 text-left text-xs transition hover:bg-white/10"
                            >
                              <div className="flex min-w-0 items-center gap-2">
                                <MoviePoster
                                  src={m.posterUrl}
                                  alt={m.title}
                                  className="h-9 w-6 shrink-0 rounded object-cover"
                                />
                                <span className="truncate font-semibold text-white">
                                  {m.title}{" "}
                                  <span className="font-normal text-zinc-400">
                                    ({m.releaseYear})
                                  </span>
                                </span>
                              </div>
                              <span className="shrink-0 rounded-md bg-rose-600/90 px-2 py-0.5 text-[10px] font-bold text-white">
                                + Ekle
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Listedeki Filmler Önizleme */}
                  {list.movies.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {list.movies.map((m) => (
                        <div
                          key={m.id}
                          className="group relative flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] py-1 pl-1 pr-2.5 text-xs"
                        >
                          <MoviePoster
                            src={m.posterUrl}
                            alt={m.title}
                            className="h-8 w-6 rounded-md object-cover"
                          />
                          <Link
                            href={`/film/${m.id}`}
                            className="max-w-[140px] truncate font-semibold text-zinc-200 hover:text-amber-400"
                          >
                            {m.title}
                          </Link>
                          <button
                            type="button"
                            onClick={() => void handleRemoveMovie(list.id, m.id)}
                            aria-label={`${m.title} filmini çıkar`}
                            className="text-zinc-500 hover:text-rose-400"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
