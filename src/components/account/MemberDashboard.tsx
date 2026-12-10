"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  LayoutDashboard,
  Bookmark,
  MessageSquare,
  Settings,
  CheckCircle2,
  Heart,
  ThumbsUp,
  Star,
  Trophy,
  Target,
  Edit3,
  Trash2,
  Save,
  X,
  Lock,
  Download,
  ExternalLink,
  AlertTriangle,
  LogIn,
  ShieldCheck,
  Sparkles,
  Calendar,
} from "lucide-react";
import type { ListType, MovieDTO } from "@/types/movie";
import { useApp } from "@/components/providers/AppProvider";
import { AVATAR_PRESETS, getAvatarGradient } from "@/lib/avatar";
import { MovieCard } from "@/components/movies/MovieCard";
import { MoviePoster } from "@/components/movies/MoviePoster";
import { ShareProfileButton } from "@/components/profile/ShareProfileButton";
import { CinemaStatsCard } from "@/components/profile/CinemaStatsCard";
import { CustomListsManager } from "@/components/lists/CustomListsManager";
import { ForYouRail } from "@/components/home/ForYouRail";
import { formatRelativeDate } from "@/lib/utils";

type DashboardTab = "ozet" | "listeler" | "yorumlar" | "ayarlar";

interface ListEntry {
  listType: ListType;
  createdAt: string;
  movie: MovieDTO;
}

interface MemberComment {
  id: string;
  movieId: number;
  rating: number | null;
  content: string;
  isSpoiler: boolean;
  upvotesCount: number;
  createdAt: string;
  movie: {
    id: number;
    title: string;
    releaseYear: number;
    posterUrl: string;
    imdbRating: number;
  };
}

interface AccountOverviewData {
  user: {
    id: string;
    email: string;
    username: string;
    avatarUrl: string | null;
    role: string;
    createdAt: string;
  };
  lists: ListEntry[];
  comments: MemberComment[];
  customListsCount: number;
  totalUpvotesReceived: number;
  annualGoal: number;
}

export function MemberDashboard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, authLoading, userLists, refreshSession, showToast } = useApp();

  const initialTab = (searchParams.get("tab") as DashboardTab) || "ozet";
  const [activeTab, setActiveTab] = useState<DashboardTab>(
    ["ozet", "listeler", "yorumlar", "ayarlar"].includes(initialTab)
      ? initialTab
      : "ozet"
  );
  const [listFilter, setListFilter] = useState<ListType>("WATCHLIST");

  const [data, setData] = useState<AccountOverviewData | null>(null);
  const [loading, setLoading] = useState(true);

  // Hedef düzenleme state
  const [goalInput, setGoalInput] = useState<number>(30);
  const [savingGoal, setSavingGoal] = useState(false);

  // Yorum düzenleme state
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState("");
  const [editRating, setEditRating] = useState<number>(8);
  const [editSpoiler, setEditSpoiler] = useState(false);
  const [savingComment, setSavingComment] = useState(false);

  // Profil & şifre ayarları state
  const [usernameInput, setUsernameInput] = useState("");
  const [avatarPreset, setAvatarPreset] = useState(AVATAR_PRESETS[0].id);
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    const t = searchParams.get("tab") as DashboardTab | null;
    if (t && ["ozet", "listeler", "yorumlar", "ayarlar"].includes(t)) {
      setActiveTab(t);
    }
  }, [searchParams]);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/account/overview", { cache: "no-store" });
      if (res.ok) {
        const json = (await res.json()) as AccountOverviewData;
        setData(json);
        setGoalInput(json.annualGoal);
        setUsernameInput(json.user.username);
        setAvatarPreset(json.user.avatarUrl || AVATAR_PRESETS[0].id);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && user) {
      void loadOverview();
    } else if (!authLoading) {
      setLoading(false);
    }
  }, [authLoading, user, userLists, loadOverview]);

  const switchTab = (tab: DashboardTab) => {
    setActiveTab(tab);
    router.replace(tab === "ozet" ? "/hesabim" : `/hesabim?tab=${tab}`, {
      scroll: false,
    });
  };

  const watchlist = useMemo(
    () => data?.lists.filter((l) => l.listType === "WATCHLIST") ?? [],
    [data]
  );
  const watched = useMemo(
    () => data?.lists.filter((l) => l.listType === "WATCHED") ?? [],
    [data]
  );
  const favorites = useMemo(
    () => data?.lists.filter((l) => l.listType === "FAVORITE") ?? [],
    [data]
  );

  const uniqueMovies = useMemo(() => {
    const map = new Map<number, MovieDTO>();
    for (const l of data?.lists ?? []) map.set(l.movie.id, l.movie);
    return Array.from(map.values());
  }, [data]);

  const totalWatchHours = useMemo(() => {
    const mins = watched.reduce((sum, l) => sum + (l.movie.runtime || 110), 0);
    return Math.round(mins / 60);
  }, [watched]);

  const cinemaRank = useMemo(() => {
    const score =
      watched.length * 2 +
      favorites.length * 2 +
      (data?.comments.length ?? 0) * 3 +
      (data?.customListsCount ?? 0) * 4;
    if (score >= 40) return { label: "Usta Sinefil", tone: "text-amber-300 border-amber-400/40 bg-amber-400/15" };
    if (score >= 20) return { label: "Sinema Küratörü", tone: "text-rose-300 border-rose-500/40 bg-rose-500/15" };
    if (score >= 8) return { label: "Aktif Keşifçi", tone: "text-emerald-300 border-emerald-500/40 bg-emerald-500/15" };
    return { label: "Yeni Üye", tone: "text-sky-300 border-sky-400/40 bg-sky-500/15" };
  }, [watched.length, favorites.length, data]);

  const badges = useMemo(() => {
    const commentCount = data?.comments.length ?? 0;
    const upvotes = data?.totalUpvotesReceived ?? 0;
    const customLists = data?.customListsCount ?? 0;
    return [
      {
        id: "first-step",
        title: "İlk Adım",
        desc: "En az 1 film kaydettin",
        unlocked: uniqueMovies.length >= 1,
        progress: `${Math.min(uniqueMovies.length, 1)}/1`,
      },
      {
        id: "marathon",
        title: "Film Maratoncusu",
        desc: "10+ filmi izledim olarak işaretle",
        unlocked: watched.length >= 10,
        progress: `${Math.min(watched.length, 10)}/10`,
      },
      {
        id: "critic",
        title: "Sinema Eleştirmeni",
        desc: "En az 3 film incelemesi yaz",
        unlocked: commentCount >= 3,
        progress: `${Math.min(commentCount, 3)}/3`,
      },
      {
        id: "star",
        title: "Topluluk Yıldızı",
        desc: "Yorumların 10+ faydalı oyu alsın",
        unlocked: upvotes >= 10,
        progress: `${Math.min(upvotes, 10)}/10`,
      },
      {
        id: "curator",
        title: "Liste Küratörü",
        desc: "Kendi özel paylaşılabilir listeni oluştur",
        unlocked: customLists >= 1,
        progress: `${Math.min(customLists, 1)}/1`,
      },
      {
        id: "hours",
        title: "Perde Tutkunu",
        desc: "Toplam 10+ saat film izle",
        unlocked: totalWatchHours >= 10,
        progress: `${Math.min(totalWatchHours, 10)}/10 sa`,
      },
    ];
  }, [uniqueMovies.length, watched.length, data, totalWatchHours]);

  // Hedef kaydet
  const handleSaveGoal = async (nextGoal: number) => {
    const clean = Math.max(1, Math.min(500, Math.round(nextGoal)));
    setGoalInput(clean);
    setSavingGoal(true);
    try {
      const res = await fetch("/api/account/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ annualGoal: clean }),
      });
      if (res.ok) {
        setData((prev) => (prev ? { ...prev, annualGoal: clean } : prev));
        showToast(`Yıllık film hedefin ${clean} olarak güncellendi!`, "success");
      }
    } finally {
      setSavingGoal(false);
    }
  };

  // Yorum düzenle
  const startEditComment = (c: MemberComment) => {
    setEditingCommentId(c.id);
    setEditContent(c.content);
    setEditRating(c.rating ?? 8);
    setEditSpoiler(c.isSpoiler);
  };

  const handleSaveComment = async (id: string) => {
    if (editContent.trim().length < 3) {
      showToast("Yorum en az 3 karakter olmalıdır.", "error");
      return;
    }
    setSavingComment(true);
    try {
      const res = await fetch(`/api/comments/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: editContent.trim(),
          rating: editRating,
          isSpoiler: editSpoiler,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        showToast(json.error ?? "Yorum güncellenemedi.", "error");
        return;
      }
      setData((prev) =>
        prev
          ? {
              ...prev,
              comments: prev.comments.map((c) =>
                c.id === id
                  ? {
                      ...c,
                      content: editContent.trim(),
                      rating: editRating,
                      isSpoiler: editSpoiler,
                    }
                  : c
              ),
            }
          : prev
      );
      setEditingCommentId(null);
      showToast("Yorumun güncellendi!", "success");
    } finally {
      setSavingComment(false);
    }
  };

  const handleDeleteComment = async (id: string) => {
    const res = await fetch(`/api/comments/${id}`, { method: "DELETE" });
    if (res.ok) {
      setData((prev) =>
        prev
          ? { ...prev, comments: prev.comments.filter((c) => c.id !== id) }
          : prev
      );
      showToast("Yorumun silindi.", "info");
    } else {
      showToast("Yorum silinemedi.", "error");
    }
  };

  // Profil ayarlarını kaydet
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await fetch("/api/account/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: usernameInput.trim(),
          avatarUrl: avatarPreset,
        }),
      });
      const json = (await res.json()) as {
        user?: AccountOverviewData["user"];
        error?: string;
        message?: string;
      };
      if (!res.ok) {
        showToast(json.error ?? "Profil güncellenemedi.", "error");
        return;
      }
      setData((prev) =>
        prev && json.user ? { ...prev, user: { ...prev.user, ...json.user } } : prev
      );
      await refreshSession();
      showToast(json.message ?? "Profil bilgilerin güncellendi!", "success");
    } finally {
      setSavingProfile(false);
    }
  };

  // Şifre değiştir
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      showToast("Yeni şifre en az 6 karakter olmalıdır.", "error");
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast("Yeni şifreler eşleşmiyor.", "error");
      return;
    }
    setSavingPassword(true);
    try {
      const res = await fetch("/api/account/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const json = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        showToast(json.error ?? "Şifre güncellenemedi.", "error");
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      showToast(json.message ?? "Şifren güncellendi!", "success");
    } finally {
      setSavingPassword(false);
    }
  };

  // Veri Dışa Aktarma (JSON / CSV)
  const handleExport = (format: "json" | "csv") => {
    if (!data) return;
    let content = "";
    let mime = "application/json;charset=utf-8";
    let filename = `filmrehberi-${data.user.username}-veriler.json`;

    if (format === "json") {
      content = JSON.stringify(
        {
          exportedAt: new Date().toISOString(),
          username: data.user.username,
          lists: data.lists.map((l) => ({
            listType: l.listType,
            movieId: l.movie.id,
            title: l.movie.title,
            releaseYear: l.movie.releaseYear,
            imdbRating: l.movie.imdbRating,
          })),
          reviews: data.comments.map((c) => ({
            movieId: c.movieId,
            movieTitle: c.movie.title,
            rating: c.rating,
            isSpoiler: c.isSpoiler,
            content: c.content,
            createdAt: c.createdAt,
          })),
        },
        null,
        2
      );
    } else {
      const rows = [
        ["Liste", "Film", "Yıl", "IMDb", "Eklenme Tarihi"],
        ...data.lists.map((l) => [
          l.listType === "WATCHLIST"
            ? "İzleme Listem"
            : l.listType === "WATCHED"
              ? "İzlediklerim"
              : "Favorilerim",
          `"${l.movie.title.replace(/"/g, '""')}"`,
          String(l.movie.releaseYear),
          l.movie.imdbRating.toFixed(1),
          l.createdAt.slice(0, 10),
        ]),
      ];
      content = "\uFEFF" + rows.map((r) => r.join(",")).join("\n");
      mime = "text/csv;charset=utf-8";
      filename = `filmrehberi-${data.user.username}-listeler.csv`;
    }

    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`${filename} indirildi!`, "success");
  };

  if (authLoading || (user && loading && !data)) {
    return (
      <div className="space-y-6">
        <div className="h-48 rounded-3xl border border-white/10 bg-[#121218] animate-pulse" />
        <div className="h-80 rounded-3xl border border-white/10 bg-[#121218] animate-pulse" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-lg rounded-3xl border border-white/10 bg-[#121218] p-10 text-center space-y-4">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-600/20 text-rose-400">
          <LogIn className="h-7 w-7" />
        </div>
        <h1 className="font-display text-2xl font-extrabold text-white">
          Üye Paneline Eriş
        </h1>
        <p className="text-sm text-zinc-400">
          Sinema karneni, yıllık film hedefini, rozetlerini, yorumlarını ve özel
          listelerini yönetmek için giriş yap veya ücretsiz üye ol.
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

  const avatarGradient = getAvatarGradient(data?.user.avatarUrl ?? user.avatarUrl);
  const goalPct = Math.min(
    100,
    Math.round((watched.length / Math.max(1, data?.annualGoal ?? 30)) * 100)
  );
  const unlockedBadgesCount = badges.filter((b) => b.unlocked).length;

  const currentListItems =
    listFilter === "WATCHLIST"
      ? watchlist
      : listFilter === "WATCHED"
        ? watched
        : favorites;

  return (
    <div className="space-y-8">
      {/* Üye Paneli Üst Kartı */}
      <header className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-[#191525] via-[#121218] to-[#0e0e14] p-6 sm:p-8 shadow-2xl">
        <div className="pointer-events-none absolute -right-16 -top-16 h-60 w-60 rounded-full bg-rose-600/15 blur-3xl" />
        <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-4">
            <div
              className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${avatarGradient} text-2xl font-extrabold text-white shadow-xl ring-2 ring-white/15`}
            >
              {(data?.user.username ?? user.username).slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
                  {data?.user.username ?? user.username}
                </h1>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${cinemaRank.tone}`}
                >
                  {cinemaRank.label}
                </span>
                {user.role === "ADMIN" && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-300 ring-1 ring-amber-400/40">
                    <ShieldCheck className="h-3 w-3" />
                    Yönetici
                  </span>
                )}
              </div>
              <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                <span>{data?.user.email ?? user.email}</span>
                {data?.user.createdAt && (
                  <>
                    <span>•</span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      Katılım:{" "}
                      {new Date(data.user.createdAt).toLocaleDateString("tr-TR", {
                        month: "long",
                        year: "numeric",
                      })}
                    </span>
                  </>
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <ShareProfileButton username={data?.user.username ?? user.username} />
            <Link
              href={`/profil/${encodeURIComponent(data?.user.username ?? user.username)}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-zinc-100 transition hover:bg-white/10"
            >
              Herkese Açık Profilim
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* 5 Özet KPI Kartı */}
        <div className="relative z-10 mt-6 grid grid-cols-2 gap-3 border-t border-white/10 pt-6 sm:grid-cols-5">
          <div className="rounded-2xl border border-white/5 bg-white/[0.03] p-3.5">
            <p className="flex items-center gap-1.5 text-xs text-zinc-400">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
              İzlediğim
            </p>
            <p className="mt-1 font-display text-2xl font-extrabold text-white">
              {watched.length}
            </p>
          </div>
          <div className="rounded-2xl border border-white/5 bg-white/[0.03] p-3.5">
            <p className="flex items-center gap-1.5 text-xs text-zinc-400">
              <Bookmark className="h-3.5 w-3.5 text-amber-400" />
              İzleme Listem
            </p>
            <p className="mt-1 font-display text-2xl font-extrabold text-white">
              {watchlist.length}
            </p>
          </div>
          <div className="rounded-2xl border border-white/5 bg-white/[0.03] p-3.5">
            <p className="flex items-center gap-1.5 text-xs text-zinc-400">
              <Heart className="h-3.5 w-3.5 text-rose-400" />
              Favorilerim
            </p>
            <p className="mt-1 font-display text-2xl font-extrabold text-white">
              {favorites.length}
            </p>
          </div>
          <div className="rounded-2xl border border-white/5 bg-white/[0.03] p-3.5">
            <p className="flex items-center gap-1.5 text-xs text-zinc-400">
              <MessageSquare className="h-3.5 w-3.5 text-sky-400" />
              Yorumlarım
            </p>
            <p className="mt-1 font-display text-2xl font-extrabold text-white">
              {data?.comments.length ?? 0}
            </p>
          </div>
          <div className="col-span-2 sm:col-span-1 rounded-2xl border border-white/5 bg-white/[0.03] p-3.5">
            <p className="flex items-center gap-1.5 text-xs text-zinc-400">
              <ThumbsUp className="h-3.5 w-3.5 text-[#F5C518]" />
              Faydalı Oyu
            </p>
            <p className="mt-1 font-display text-2xl font-extrabold text-[#F5C518]">
              {data?.totalUpvotesReceived ?? 0}
            </p>
          </div>
        </div>
      </header>

      {/* Sekme Çubuğu */}
      <nav
        aria-label="Üye paneli sekmeleri"
        className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1"
      >
        {(
          [
            { id: "ozet", label: "Genel Bakış & Rozetler", icon: LayoutDashboard },
            { id: "listeler", label: "Listelerim & Seçkiler", icon: Bookmark },
            {
              id: "yorumlar",
              label: `Yorumlarım (${data?.comments.length ?? 0})`,
              icon: MessageSquare,
            },
            { id: "ayarlar", label: "Hesap & Güvenlik", icon: Settings },
          ] as { id: DashboardTab; label: string; icon: typeof LayoutDashboard }[]
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => switchTab(tab.id)}
              className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-bold transition ${
                active
                  ? "bg-amber-400 text-black shadow-lg"
                  : "border border-white/10 bg-[#121218] text-zinc-300 hover:bg-white/10 hover:text-white"
              }`}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </button>
          );
        })}
      </nav>

      {/* SEKME 1: GENEL BAKIŞ */}
      {activeTab === "ozet" && (
        <div className="space-y-8">
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Yıllık Film Hedefi */}
            <section className="lg:col-span-5 rounded-3xl border border-white/10 bg-[#121218] p-6 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 font-display text-lg font-extrabold text-white">
                  <Target className="h-5 w-5 text-rose-500" />
                  2026 Film Hedefim
                </h2>
                <span className="rounded-full bg-rose-500/15 px-2.5 py-0.5 text-xs font-bold text-rose-300">
                  %{goalPct}
                </span>
              </div>

              <div className="space-y-2">
                <div className="flex items-baseline justify-between">
                  <span className="font-display text-3xl font-extrabold text-white">
                    {watched.length}
                    <span className="text-base font-medium text-zinc-400">
                      {" "}
                      / {data?.annualGoal ?? 30} film
                    </span>
                  </span>
                  <span className="text-xs text-zinc-400">
                    {watched.length >= (data?.annualGoal ?? 30)
                      ? "Hedefe ulaştın! 🎉"
                      : `${(data?.annualGoal ?? 30) - watched.length} film kaldı`}
                  </span>
                </div>
                <div className="h-3 w-full overflow-hidden rounded-full bg-white/[0.07]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-rose-600 via-amber-400 to-emerald-400 transition-all duration-500"
                    style={{ width: `${Math.max(4, goalPct)}%` }}
                  />
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                  Hedefini Belirle
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  {[15, 30, 50, 100].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      disabled={savingGoal}
                      onClick={() => void handleSaveGoal(preset)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                        (data?.annualGoal ?? 30) === preset
                          ? "bg-amber-400 text-black"
                          : "border border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10"
                      }`}
                    >
                      {preset} Film
                    </button>
                  ))}
                  <div className="flex items-center gap-1.5 ml-auto">
                    <input
                      type="number"
                      min={1}
                      max={500}
                      value={goalInput}
                      onChange={(e) => setGoalInput(Number(e.target.value))}
                      className="w-16 rounded-lg border border-white/10 bg-zinc-950 px-2 py-1.5 text-xs font-bold text-white focus:border-amber-400/60 focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={savingGoal}
                      onClick={() => void handleSaveGoal(goalInput)}
                      className="rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-rose-500"
                    >
                      Kaydet
                    </button>
                  </div>
                </div>
              </div>
            </section>

            {/* Başarım Rozetleri */}
            <section className="lg:col-span-7 rounded-3xl border border-white/10 bg-[#121218] p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 font-display text-lg font-extrabold text-white">
                  <Trophy className="h-5 w-5 text-[#F5C518]" />
                  Sinema Rozetleri
                </h2>
                <span className="text-xs font-semibold text-amber-300">
                  {unlockedBadgesCount} / {badges.length} kazanıldı
                </span>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {badges.map((b) => (
                  <div
                    key={b.id}
                    className={`rounded-2xl border p-3.5 transition ${
                      b.unlocked
                        ? "border-amber-400/40 bg-gradient-to-br from-amber-400/15 to-rose-600/10"
                        : "border-white/5 bg-white/[0.02] opacity-65"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 text-xs font-extrabold text-white">
                        <Sparkles
                          className={`h-3.5 w-3.5 ${
                            b.unlocked ? "text-amber-400" : "text-zinc-500"
                          }`}
                        />
                        {b.title}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          b.unlocked
                            ? "bg-emerald-500/20 text-emerald-300"
                            : "bg-white/5 text-zinc-400"
                        }`}
                      >
                        {b.progress}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[11px] leading-snug text-zinc-400">
                      {b.desc}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <CinemaStatsCard
            movies={uniqueMovies}
            title="Kişisel Sinema Karnen & Zevk Analizin"
          />

          <ForYouRail />
        </div>
      )}

      {/* SEKME 2: LİSTELERİM & ÖZEL SEÇKİLER */}
      {activeTab === "listeler" && (
        <div className="space-y-8">
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: "WATCHLIST", label: "İzleme Listem", count: watchlist.length },
                  { id: "WATCHED", label: "İzlediklerim", count: watched.length },
                  { id: "FAVORITE", label: "Favorilerim", count: favorites.length },
                ] as { id: ListType; label: string; count: number }[]
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setListFilter(t.id)}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
                    listFilter === t.id
                      ? "bg-rose-600 text-white"
                      : "border border-white/10 bg-[#121218] text-zinc-300 hover:bg-white/10"
                  }`}
                >
                  {t.label}
                  <span className="rounded-full bg-black/25 px-2 py-0.5 text-[10px]">
                    {t.count}
                  </span>
                </button>
              ))}
            </div>

            {currentListItems.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-white/15 bg-[#121218]/60 py-14 text-center space-y-3">
                <p className="text-sm font-semibold text-zinc-300">
                  Bu listede henüz film yok.
                </p>
                <Link
                  href="/"
                  className="inline-flex rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-500"
                >
                  Filmleri Keşfet
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                {currentListItems.map((entry) => (
                  <MovieCard
                    key={`${entry.listType}-${entry.movie.id}`}
                    movie={entry.movie}
                  />
                ))}
              </div>
            )}
          </div>

          <CustomListsManager />
        </div>
      )}

      {/* SEKME 3: YORUMLARIM & PUANLARIM */}
      {activeTab === "yorumlar" && (
        <section className="space-y-4">
          {!data || data.comments.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-white/15 bg-[#121218]/60 py-16 text-center space-y-3">
              <MessageSquare className="mx-auto h-10 w-10 text-zinc-600" />
              <h2 className="text-base font-bold text-white">
                Henüz bir film incelemesi yazmadın
              </h2>
              <p className="text-xs text-zinc-400">
                İzlediğin filmlere puan verip yorum yazdığında hepsini buradan düzenleyebilirsin.
              </p>
              <Link
                href="/"
                className="inline-flex rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-500"
              >
                Film Seç ve Değerlendir
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {data.comments.map((c) => {
                const isEditing = editingCommentId === c.id;
                return (
                  <article
                    key={c.id}
                    className="flex flex-col gap-4 rounded-2xl border border-white/10 bg-[#121218] p-4 sm:flex-row sm:p-5"
                  >
                    <Link
                      href={`/film/${c.movie.id}`}
                      className="h-28 w-20 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-zinc-900"
                    >
                      <MoviePoster
                        src={c.movie.posterUrl}
                        alt={c.movie.title}
                        year={c.movie.releaseYear}
                        className="h-full w-full object-cover"
                      />
                    </Link>

                    <div className="min-w-0 flex-1 space-y-2.5">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <Link
                            href={`/film/${c.movie.id}`}
                            className="font-display text-base font-extrabold text-white transition hover:text-amber-400"
                          >
                            {c.movie.title}{" "}
                            <span className="font-normal text-zinc-400">
                              ({c.movie.releaseYear})
                            </span>
                          </Link>
                          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-zinc-500">
                            <span>{formatRelativeDate(c.createdAt)}</span>
                            <span>•</span>
                            <span className="inline-flex items-center gap-1 text-zinc-400">
                              <ThumbsUp className="h-3 w-3 text-emerald-400" />
                              {c.upvotesCount} faydalı
                            </span>
                            {c.isSpoiler && !isEditing && (
                              <span className="inline-flex items-center gap-1 rounded bg-amber-500/15 px-1.5 py-0.5 font-semibold text-amber-300">
                                <AlertTriangle className="h-3 w-3" />
                                Spoiler
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          {c.rating !== null && !isEditing && (
                            <span className="inline-flex items-center gap-1 rounded-lg bg-[#F5C518]/15 px-2.5 py-1 text-xs font-extrabold text-[#F5C518]">
                              <Star className="h-3 w-3 fill-[#F5C518]" />
                              {c.rating}/10
                            </span>
                          )}
                          {!isEditing && (
                            <>
                              <button
                                type="button"
                                onClick={() => startEditComment(c)}
                                title="Yorumu Düzenle"
                                className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-zinc-300 transition hover:border-amber-400/50 hover:text-amber-300"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDeleteComment(c.id)}
                                title="Yorumu Sil"
                                className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-zinc-400 transition hover:border-rose-500/40 hover:text-rose-400"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>

                      {isEditing ? (
                        <div className="space-y-3 rounded-xl border border-amber-400/30 bg-zinc-950/80 p-3.5">
                          <div className="flex flex-wrap items-center gap-1">
                            <span className="mr-2 text-xs font-semibold text-zinc-300">
                              Puanın:
                            </span>
                            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                              <button
                                key={num}
                                type="button"
                                onClick={() => setEditRating(num)}
                                className={`h-7 w-7 rounded-md text-xs font-bold transition ${
                                  editRating >= num
                                    ? "bg-[#F5C518] text-black"
                                    : "border border-white/10 bg-white/5 text-zinc-400"
                                }`}
                              >
                                {num}
                              </button>
                            ))}
                          </div>
                          <textarea
                            rows={3}
                            value={editContent}
                            onChange={(e) => setEditContent(e.target.value)}
                            className="w-full rounded-xl border border-white/10 bg-[#121218] p-3 text-xs sm:text-sm text-white focus:border-amber-400/60 focus:outline-none"
                          />
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <label className="inline-flex items-center gap-2 text-xs text-amber-300 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={editSpoiler}
                                onChange={(e) => setEditSpoiler(e.target.checked)}
                                className="accent-amber-400"
                              />
                              Spoiler içerir
                            </label>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setEditingCommentId(null)}
                                className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-3 py-1.5 text-xs font-semibold text-zinc-300 hover:bg-white/10"
                              >
                                <X className="h-3.5 w-3.5" />
                                İptal
                              </button>
                              <button
                                type="button"
                                disabled={savingComment}
                                onClick={() => void handleSaveComment(c.id)}
                                className="inline-flex items-center gap-1 rounded-lg bg-amber-400 px-3.5 py-1.5 text-xs font-bold text-black hover:bg-amber-300 disabled:opacity-50"
                              >
                                <Save className="h-3.5 w-3.5" />
                                Kaydet
                              </button>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <p className="text-xs sm:text-sm leading-relaxed text-zinc-300">
                          {c.content}
                        </p>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* SEKME 4: HESAP & GÜVENLİK AYARLARI */}
      {activeTab === "ayarlar" && (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Profil & Avatar Ayarları */}
          <form
            onSubmit={handleSaveProfile}
            className="rounded-3xl border border-white/10 bg-[#121218] p-6 space-y-5"
          >
            <h2 className="flex items-center gap-2 font-display text-lg font-extrabold text-white">
              <Settings className="h-5 w-5 text-amber-400" />
              Profil &amp; Avatar Teması
            </h2>

            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                Kullanıcı Adı
              </label>
              <input
                type="text"
                value={usernameInput}
                onChange={(e) => setUsernameInput(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3.5 py-2.5 text-sm text-white focus:border-amber-400/60 focus:outline-none"
              />
              <p className="text-[11px] text-zinc-500">
                Herkese açık profil adresin: /profil/{usernameInput || user.username}
              </p>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                Avatar Renk Teması
              </label>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {AVATAR_PRESETS.map((preset) => {
                  const selected = avatarPreset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setAvatarPreset(preset.id)}
                      className={`flex items-center gap-2.5 rounded-xl border p-2.5 text-left transition ${
                        selected
                          ? "border-amber-400 bg-amber-400/10"
                          : "border-white/10 bg-white/[0.02] hover:bg-white/5"
                      }`}
                    >
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br ${preset.gradient} text-xs font-extrabold text-white`}
                      >
                        {(usernameInput || user.username).slice(0, 1).toUpperCase()}
                      </span>
                      <span className="truncate text-xs font-semibold text-zinc-200">
                        {preset.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-xs sm:text-sm font-bold text-black transition hover:bg-amber-300 disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              Profili Güncelle
            </button>
          </form>

          {/* Şifre Değiştirme + Veri Dışa Aktarma */}
          <div className="space-y-6">
            <form
              onSubmit={handleChangePassword}
              className="rounded-3xl border border-white/10 bg-[#121218] p-6 space-y-4"
            >
              <h2 className="flex items-center gap-2 font-display text-lg font-extrabold text-white">
                <Lock className="h-5 w-5 text-rose-500" />
                Şifre Değiştir
              </h2>

              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Mevcut şifren"
                className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-amber-400/60 focus:outline-none"
              />
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Yeni şifre (en az 6 karakter)"
                className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-amber-400/60 focus:outline-none"
              />
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Yeni şifre (tekrar)"
                className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-amber-400/60 focus:outline-none"
              />

              <button
                type="submit"
                disabled={savingPassword}
                className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-xs sm:text-sm font-bold text-white transition hover:bg-rose-500 disabled:opacity-50"
              >
                <Lock className="h-4 w-4" />
                Şifreyi Güncelle
              </button>
            </form>

            {/* Verilerimi Dışa Aktar */}
            <div className="rounded-3xl border border-white/10 bg-[#121218] p-6 space-y-3">
              <h2 className="flex items-center gap-2 font-display text-base font-extrabold text-white">
                <Download className="h-4 w-4 text-emerald-400" />
                Film Arşivimi Dışa Aktar
              </h2>
              <p className="text-xs text-zinc-400">
                İzlediğin tüm filmleri, favorilerini, izleme listeni ve incelemelerini yedek olarak indir.
              </p>
              <div className="flex flex-wrap gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => handleExport("json")}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-2 text-xs font-bold text-emerald-200 transition hover:bg-emerald-500/20"
                >
                  <Download className="h-3.5 w-3.5" />
                  Tam Yedek İndir (JSON)
                </button>
                <button
                  type="button"
                  onClick={() => handleExport("csv")}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/35 bg-sky-500/10 px-4 py-2 text-xs font-bold text-sky-200 transition hover:bg-sky-500/20"
                >
                  <Download className="h-3.5 w-3.5" />
                  Listeleri İndir (Excel CSV)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
