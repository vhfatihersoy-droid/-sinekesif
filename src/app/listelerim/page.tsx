"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Bookmark, CheckCircle2, Heart, Film, LogIn } from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import type { ListType, MovieDTO } from "@/types/movie";
import { MovieCard } from "@/components/movies/MovieCard";
import { ShareProfileButton } from "@/components/profile/ShareProfileButton";
import { CinemaStatsCard } from "@/components/profile/CinemaStatsCard";
import { CustomListsManager } from "@/components/lists/CustomListsManager";

interface ListEntry {
  listType: ListType;
  createdAt: string;
  movie: MovieDTO;
}

const TABS: { id: ListType; label: string; icon: typeof Bookmark }[] = [
  { id: "WATCHLIST", label: "İzleme Listem", icon: Bookmark },
  { id: "WATCHED", label: "İzlediklerim", icon: CheckCircle2 },
  { id: "FAVORITE", label: "Favorilerim", icon: Heart },
];

export default function ListelerimPage() {
  const { user, authLoading, userLists } = useApp();
  const [activeTab, setActiveTab] = useState<ListType>("WATCHLIST");
  const [entries, setEntries] = useState<ListEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const loadLists = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/lists", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { items?: ListEntry[] };
        setEntries(data.items ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && user) {
      void loadLists();
    } else if (!authLoading) {
      setLoading(false);
    }
  }, [authLoading, user, userLists, loadLists]);

  if (authLoading) {
    return (
      <div className="h-72 rounded-3xl border border-white/10 bg-[#121218] animate-pulse" />
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-lg rounded-3xl border border-white/10 bg-[#121218] p-10 text-center space-y-4">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-600/20 text-rose-400">
          <LogIn className="h-7 w-7" />
        </div>
        <h1 className="text-2xl font-extrabold text-white">
          Kişisel Listelerini Yönet
        </h1>
        <p className="text-sm text-zinc-400">
          İzleme listen, izlediğin filmler ve favorilerin hesabında güvenle
          saklanır. Devam etmek için giriş yap veya ücretsiz üye ol.
        </p>
        <div className="flex items-center justify-center gap-3 pt-2">
          <Link
            href="/giris"
            className="rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-rose-500"
          >
            Giriş Yap
          </Link>
          <Link
            href="/kayit"
            className="rounded-xl border border-white/15 px-5 py-2.5 text-sm font-semibold text-zinc-100 hover:bg-white/10"
          >
            Üye Ol
          </Link>
        </div>
      </div>
    );
  }

  const filtered = entries.filter((e) => e.listType === activeTab);

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-3xl font-extrabold tracking-tight text-white">
              Film Listelerim
            </h1>
            <ShareProfileButton username={user.username} />
            <Link
              href="/hesabim"
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/35 bg-amber-400/10 px-3.5 py-2 text-xs font-bold text-amber-300 transition hover:bg-amber-400/20"
            >
              Üye Panelime Git →
            </Link>
          </div>
          <p className="text-sm text-zinc-400">
            Merhaba <strong className="text-zinc-200">{user.username}</strong>,
            kaydettiğin tüm filmler burada.
          </p>
        </div>

        {/* Sekmeler */}
        <div className="flex flex-wrap gap-2">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const count = entries.filter((e) => e.listType === tab.id).length;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                  active
                    ? "bg-amber-400 text-black shadow-lg"
                    : "border border-white/10 bg-[#121218] text-zinc-300 hover:bg-white/10"
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                    active ? "bg-black/20 text-black" : "bg-white/10 text-zinc-300"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="aspect-[2/3] rounded-2xl border border-white/10 bg-[#121218] animate-pulse"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-white/15 bg-[#121218]/60 py-16 text-center px-4">
          <Film className="mb-3 h-11 w-11 text-zinc-600" />
          <h2 className="text-lg font-bold text-white">Bu listen şimdilik boş</h2>
          <p className="mt-1 text-sm text-zinc-400">
            Keşfet sayfasındaki film kartlarından tek tıkla film ekleyebilirsin.
          </p>
          <Link
            href="/"
            className="mt-5 rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-rose-500"
          >
            Filmleri Keşfet
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {filtered.map((entry) => (
            <MovieCard key={`${entry.listType}-${entry.movie.id}`} movie={entry.movie} />
          ))}
        </div>
      )}

      {/* Kişisel Sinema Karnesi & Zevk Analizi */}
      {!loading && entries.length > 0 && (
        <CinemaStatsCard
          movies={entries.map((e) => e.movie)}
          title="Kişisel Sinema Karnen & Zevk Analizin"
        />
      )}

      {/* Özel Paylaşılabilir Listeler */}
      <CustomListsManager />
    </div>
  );
}
