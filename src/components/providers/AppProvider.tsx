"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { ListType, MovieDTO, SessionUser } from "@/types/movie";
import { TrailerModal } from "@/components/movies/TrailerModal";
import { SineAssistant } from "@/components/assistant/SineAssistant";
import { CommandPalette } from "@/components/layout/CommandPalette";

interface ToastMessage {
  id: number;
  text: string;
  tone: "success" | "error" | "info";
}

interface AppContextValue {
  user: SessionUser | null;
  authLoading: boolean;
  userLists: Record<number, ListType[]>;
  refreshSession: () => Promise<void>;
  logout: () => Promise<void>;
  toggleMovieList: (movieId: number, listType: ListType) => Promise<void>;
  isInList: (movieId: number, listType: ListType) => boolean;
  openTrailer: (movie: MovieDTO) => void;
  showToast: (text: string, tone?: "success" | "error" | "info") => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [userLists, setUserLists] = useState<Record<number, ListType[]>>({});
  const [trailerMovie, setTrailerMovie] = useState<MovieDTO | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const showToast = useCallback(
    (text: string, tone: "success" | "error" | "info" = "info") => {
      const id = Date.now() + Math.random();
      setToasts((prev) => [...prev, { id, text, tone }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3200);
    },
    []
  );

  const refreshLists = useCallback(async () => {
    try {
      const res = await fetch("/api/lists", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { map?: Record<number, ListType[]> };
        setUserLists(data.map ?? {});
      }
    } catch {
      // ignore
    }
  }, []);

  const refreshSession = useCallback(async () => {
    setAuthLoading(true);
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { user: SessionUser | null };
        setUser(data.user);
        if (data.user) {
          await refreshLists();
        } else {
          setUserLists({});
        }
      }
    } catch {
      setUser(null);
    } finally {
      setAuthLoading(false);
    }
  }, [refreshLists]);

  useEffect(() => {
    void refreshSession();
  }, [refreshSession]);

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setUserLists({});
    showToast("Oturumunuz kapatıldı.", "info");
    router.refresh();
  }, [router, showToast]);

  const toggleMovieList = useCallback(
    async (movieId: number, listType: ListType) => {
      if (!user) {
        showToast("Listeye eklemek için giriş yapmalısınız.", "error");
        router.push("/giris");
        return;
      }

      try {
        const res = await fetch("/api/lists", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ movieId, listType }),
        });
        const data = (await res.json()) as {
          active?: boolean;
          error?: string;
        };

        if (!res.ok) {
          showToast(data.error ?? "İşlem gerçekleştirilemedi.", "error");
          return;
        }

        setUserLists((prev) => {
          const current = prev[movieId] ?? [];
          const next = data.active
            ? Array.from(new Set([...current, listType]))
            : current.filter((t) => t !== listType);
          return { ...prev, [movieId]: next };
        });

        const label =
          listType === "WATCHLIST"
            ? "İzleme Listem"
            : listType === "WATCHED"
              ? "İzlediklerim"
              : "Favorilerim";
        showToast(
          data.active ? `${label} listesine eklendi.` : `${label} listesinden çıkarıldı.`,
          "success"
        );
      } catch {
        showToast("Bağlantı hatası oluştu.", "error");
      }
    },
    [user, router, showToast]
  );

  const isInList = useCallback(
    (movieId: number, listType: ListType) => {
      return (userLists[movieId] ?? []).includes(listType);
    },
    [userLists]
  );

  const openTrailer = useCallback((movie: MovieDTO) => {
    setTrailerMovie(movie);
  }, []);

  return (
    <AppContext.Provider
      value={{
        user,
        authLoading,
        userLists,
        refreshSession,
        logout,
        toggleMovieList,
        isInList,
        openTrailer,
        showToast,
      }}
    >
      {children}

      {trailerMovie && (
        <TrailerModal
          movie={trailerMovie}
          onClose={() => setTrailerMovie(null)}
        />
      )}

      <SineAssistant />
      <CommandPalette />

      {/* Bildirim Toastları */}
      <div className="fixed bottom-20 right-5 z-50 flex flex-col gap-2 pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto rounded-xl border px-4 py-3 text-sm font-medium shadow-2xl backdrop-blur-md transition-all ${
              t.tone === "success"
                ? "border-emerald-500/40 bg-emerald-950/90 text-emerald-100"
                : t.tone === "error"
                  ? "border-rose-500/40 bg-rose-950/90 text-rose-100"
                  : "border-white/15 bg-zinc-900/95 text-zinc-100"
            }`}
          >
            {t.text}
          </div>
        ))}
      </div>
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useApp must be used inside AppProvider");
  }
  return ctx;
}
