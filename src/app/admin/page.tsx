"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  RefreshCw,
  Film,
  Users,
  MessageSquare,
  Flag,
  CheckCircle2,
  EyeOff,
  RotateCcw,
  XCircle,
  Database,
  Clock,
  BarChart3,
  Play,
  Layers,
  Trash2,
  Search,
  UserCog,
  Sparkles,
  Star,
} from "lucide-react";
import { useApp } from "@/components/providers/AppProvider";
import { formatRelativeDate } from "@/lib/utils";

interface SyncJobDTO {
  id: string;
  source: string;
  status: string;
  yearFrom: number;
  yearTo: number;
  minVotes: number;
  moviesScanned: number;
  moviesInserted: number;
  moviesUpdated: number;
  errorMessage: string | null;
  startedAt: string;
  finishedAt: string | null;
}

interface AdminUserRow {
  id: string;
  username: string;
  email: string;
  role: string;
  createdAt: string;
  commentsCount: number;
  listsCount: number;
  customListsCount: number;
}

interface RecentCommentRow {
  id: string;
  content: string;
  rating: number | null;
  isSpoiler: boolean;
  isHidden: boolean;
  upvotesCount: number;
  createdAt: string;
  authorUsername: string;
  movieId: number;
  movieTitle: string;
}

interface AdminOverview {
  stats: {
    movieCount: number;
    userCount: number;
    commentCount: number;
    openReportCount: number;
  };
  catalogHealth: {
    posterCount: number;
    trailerCount: number;
    commentedMovieCount: number;
    customListCount: number;
    yearBuckets: { label: string; count: number }[];
  };
  users: AdminUserRow[];
  recentComments: RecentCommentRow[];
  imdbSync: {
    autoSyncEnabled: boolean;
    yearFrom: number;
    yearTo: number;
    minVotes: number;
    isRunning: boolean;
    jobs: SyncJobDTO[];
  };
  reports: {
    id: string;
    reason: string;
    status: string;
    createdAt: string;
    reporterUsername: string;
    comment: {
      id: string;
      content: string;
      isSpoiler: boolean;
      isHidden: boolean;
      movieId: number;
      movieTitle: string;
      authorUsername: string;
      createdAt: string;
    };
  }[];
}

export default function AdminPage() {
  const { user, authLoading, showToast } = useApp();
  const [data, setData] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);

  // IMDb resmi veri seti ayarları
  const [imdbAutoSync, setImdbAutoSync] = useState(true);
  const [imdbYearFrom, setImdbYearFrom] = useState(2016);
  const [imdbYearTo, setImdbYearTo] = useState(2026);
  const [imdbMinVotes, setImdbMinVotes] = useState(1000);
  const [imdbSyncing, setImdbSyncing] = useState(false);

  // Üye arama & rol güncelleme
  const [userSearch, setUserSearch] = useState("");
  const [updatingUserId, setUpdatingUserId] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/overview", { cache: "no-store" });
      if (res.ok) {
        const json = (await res.json()) as AdminOverview;
        setData(json);
        setImdbAutoSync(json.imdbSync.autoSyncEnabled);
        setImdbYearFrom(json.imdbSync.yearFrom);
        setImdbYearTo(json.imdbSync.yearTo);
        setImdbMinVotes(json.imdbSync.minVotes);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && user?.role === "ADMIN") {
      void loadOverview();
    } else if (!authLoading) {
      setLoading(false);
    }
  }, [authLoading, user, loadOverview]);

  const handleImdbSync = async (savePreferencesOnly = false) => {
    setImdbSyncing(true);
    try {
      const res = await fetch("/api/admin/imdb-sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          yearFrom: imdbYearFrom,
          yearTo: imdbYearTo,
          minVotes: imdbMinVotes,
          autoSync: imdbAutoSync,
          savePreferencesOnly,
        }),
      });
      const json = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        showToast(json.error ?? "IMDb senkronizasyonu başarısız.", "error");
        return;
      }
      showToast(json.message ?? "IMDb veri seti güncellendi!", "success");
      await loadOverview();
    } finally {
      setImdbSyncing(false);
    }
  };

  const handleToggleRole = async (row: AdminUserRow) => {
    const nextRole = row.role === "ADMIN" ? "USER" : "ADMIN";
    setUpdatingUserId(row.id);
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: row.id, role: nextRole }),
      });
      const json = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        showToast(json.error ?? "Rol güncellenemedi.", "error");
        return;
      }
      showToast(json.message ?? "Rol güncellendi.", "success");
      await loadOverview();
    } finally {
      setUpdatingUserId(null);
    }
  };

  const handleModeration = async (
    reportId: string,
    action: "HIDE_COMMENT" | "RESTORE_COMMENT" | "DISMISS_REPORT"
  ) => {
    const res = await fetch(`/api/admin/reports/${reportId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    if (res.ok) {
      showToast(
        action === "HIDE_COMMENT"
          ? "Yorum yayından kaldırıldı."
          : action === "RESTORE_COMMENT"
            ? "Yorum tekrar yayına alındı."
            : "Bildirim kapatıldı.",
        "success"
      );
      await loadOverview();
    } else {
      showToast("Moderasyon işlemi başarısız.", "error");
    }
  };

  const handleDirectCommentVisibility = async (id: string, isHidden: boolean) => {
    const res = await fetch(`/api/admin/comments/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isHidden }),
    });
    if (res.ok) {
      showToast(
        isHidden ? "Yorum gizlendi." : "Yorum tekrar yayına alındı.",
        "success"
      );
      await loadOverview();
    } else {
      showToast("İşlem başarısız.", "error");
    }
  };

  const handleDirectCommentDelete = async (id: string) => {
    const res = await fetch(`/api/admin/comments/${id}`, { method: "DELETE" });
    if (res.ok) {
      showToast("Yorum kalıcı olarak silindi.", "info");
      await loadOverview();
    } else {
      showToast("Yorum silinemedi.", "error");
    }
  };

  const filteredUsers = useMemo(() => {
    const list = data?.users ?? [];
    const q = userSearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (u) =>
        u.username.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)
    );
  }, [data, userSearch]);

  if (authLoading || loading) {
    return (
      <div className="space-y-4">
        <div className="h-32 rounded-3xl border border-white/10 bg-[#121218] animate-pulse" />
        <div className="h-64 rounded-3xl border border-white/10 bg-[#121218] animate-pulse" />
      </div>
    );
  }

  if (!user || user.role !== "ADMIN") {
    return (
      <div className="mx-auto max-w-lg rounded-3xl border border-white/10 bg-[#121218] p-10 text-center space-y-4">
        <ShieldCheck className="mx-auto h-12 w-12 text-amber-400" />
        <h1 className="text-2xl font-extrabold text-white">Yönetici Paneli</h1>
        <p className="text-sm text-zinc-400">
          IMDb otomatik veri senkronizasyonu, katalog sağlık durumu, üye yönetimi
          ve yorum moderasyon paneline erişmek için yönetici hesabıyla giriş
          yapın. (Demo yönetici:{" "}
          <strong className="text-zinc-200">
            sinefil@sinekesif.com / demo1234
          </strong>
          )
        </p>
        <Link
          href="/giris"
          className="inline-flex rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-rose-500"
        >
          Yönetici Girişi Yap
        </Link>
      </div>
    );
  }

  const maxBucketCount = Math.max(
    1,
    ...(data?.catalogHealth.yearBuckets.map((b) => b.count) ?? [1])
  );
  const posterPct =
    data && data.stats.movieCount > 0
      ? Math.round((data.catalogHealth.posterCount / data.stats.movieCount) * 100)
      : 0;

  return (
    <div className="space-y-8">
      {/* Başlık */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-400/10 px-3 py-1 text-xs font-bold text-amber-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            Yönetim &amp; Otomatik Veri Merkezi
          </span>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-white">
            FilmRehberi Yönetim Paneli
          </h1>
        </div>
        <button
          type="button"
          onClick={() => void loadOverview()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-zinc-200 hover:bg-white/10"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Verileri Yenile
        </button>
      </div>

      {/* KPI Kartları */}
      {data && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-2xl border border-white/10 bg-[#121218] p-5">
            <Film className="h-5 w-5 text-amber-400" />
            <p className="mt-3 text-3xl font-extrabold text-white">
              {data.stats.movieCount.toLocaleString("tr-TR")}
            </p>
            <p className="text-xs text-zinc-400">Veritabanındaki Film</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#121218] p-5">
            <Users className="h-5 w-5 text-sky-400" />
            <p className="mt-3 text-3xl font-extrabold text-white">
              {data.stats.userCount}
            </p>
            <p className="text-xs text-zinc-400">Kayıtlı Üye</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#121218] p-5">
            <MessageSquare className="h-5 w-5 text-emerald-400" />
            <p className="mt-3 text-3xl font-extrabold text-white">
              {data.stats.commentCount.toLocaleString("tr-TR")}
            </p>
            <p className="text-xs text-zinc-400">Aktif Yorum</p>
          </div>
          <div className="rounded-2xl border border-rose-500/30 bg-rose-950/20 p-5">
            <Flag className="h-5 w-5 text-rose-400" />
            <p className="mt-3 text-3xl font-extrabold text-white">
              {data.stats.openReportCount}
            </p>
            <p className="text-xs text-rose-300">Bekleyen Bildirim</p>
          </div>
        </div>
      )}

      {/* 1. Katalog Sağlık & Ücretsiz Zenginleştirme Durumu */}
      {data && (
        <section className="rounded-3xl border border-white/10 bg-[#121218] p-6 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-4">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-bold text-white">
                <BarChart3 className="h-5 w-5 text-emerald-400" />
                Katalog Sağlık &amp; Ücretsiz Zenginleştirme Durumu
              </h2>
              <p className="mt-1 text-xs text-zinc-400">
                API anahtarı gerektirmeyen aktif veri boru hatları ve vitrin doluluk oranları.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 text-[11px] font-semibold">
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 text-emerald-300 ring-1 ring-emerald-500/35">
                <Sparkles className="h-3 w-3" />
                IMDb Veri Seti: Aktif
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/15 px-2.5 py-1 text-sky-300 ring-1 ring-sky-500/35">
                Wikidata + TR Wikipedia: Aktif
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2.5 py-1 text-rose-300 ring-1 ring-rose-500/35">
                Otomatik YouTube Fragman: Aktif
              </span>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-white/5 bg-zinc-950/60 p-4">
              <p className="text-xs text-zinc-400">Afişli Vitrin Filmi</p>
              <p className="mt-1 font-display text-2xl font-extrabold text-white">
                {data.catalogHealth.posterCount.toLocaleString("tr-TR")}
                <span className="ml-1.5 text-xs font-semibold text-amber-400">
                  (%{posterPct})
                </span>
              </p>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-amber-400"
                  style={{ width: `${Math.max(4, posterPct)}%` }}
                />
              </div>
            </div>

            <div className="rounded-2xl border border-white/5 bg-zinc-950/60 p-4">
              <p className="flex items-center gap-1.5 text-xs text-zinc-400">
                <Play className="h-3.5 w-3.5 text-rose-400" />
                Önbellekli Fragman
              </p>
              <p className="mt-1 font-display text-2xl font-extrabold text-white">
                {data.catalogHealth.trailerCount.toLocaleString("tr-TR")}
              </p>
              <p className="mt-1 text-[11px] text-zinc-500">
                Diğerleri ilk tıklamada otomatik çözülür
              </p>
            </div>

            <div className="rounded-2xl border border-white/5 bg-zinc-950/60 p-4">
              <p className="flex items-center gap-1.5 text-xs text-zinc-400">
                <MessageSquare className="h-3.5 w-3.5 text-emerald-400" />
                Yorumlu Film Sayısı
              </p>
              <p className="mt-1 font-display text-2xl font-extrabold text-white">
                {data.catalogHealth.commentedMovieCount.toLocaleString("tr-TR")}
              </p>
              <p className="mt-1 text-[11px] text-zinc-500">
                Gerçekçi puan dağılımlı Türkçe incelemeler
              </p>
            </div>

            <div className="rounded-2xl border border-white/5 bg-zinc-950/60 p-4">
              <p className="flex items-center gap-1.5 text-xs text-zinc-400">
                <Layers className="h-3.5 w-3.5 text-purple-400" />
                Üye Özel Listeleri
              </p>
              <p className="mt-1 font-display text-2xl font-extrabold text-white">
                {data.catalogHealth.customListCount}
              </p>
              <p className="mt-1 text-[11px] text-zinc-500">
                Paylaşılabilir topluluk koleksiyonları
              </p>
            </div>
          </div>

          {/* Yıllara Göre Afişli Vitrin Dağılımı */}
          <div className="space-y-2.5">
            <p className="text-xs font-bold uppercase tracking-wider text-zinc-400">
              Dönemlere Göre Afişli Vitrin Dağılımı
            </p>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {data.catalogHealth.yearBuckets.map((b) => {
                const pct = Math.max(6, Math.round((b.count / maxBucketCount) * 100));
                return (
                  <div key={b.label} className="flex items-center gap-3 text-xs">
                    <span className="w-32 shrink-0 font-semibold text-zinc-300">
                      {b.label}
                    </span>
                    <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-rose-600 via-amber-400 to-yellow-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="w-16 text-right font-bold text-white">
                      {b.count.toLocaleString("tr-TR")}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* 2. IMDb Resmi Günlük Veri Seti Otomatik Senkronizasyon Merkezi */}
      <section className="rounded-3xl border border-[#F5C518]/30 bg-gradient-to-br from-[#17150d] via-[#121218] to-[#121218] p-6 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-white">
              <Database className="h-5 w-5 text-[#F5C518]" />
              IMDb Resmi Veri Seti Otomatik Güncelleme (datasets.imdbws.com)
            </h2>
            <p className="mt-1 text-xs text-zinc-400 max-w-3xl">
              IMDb&apos;nin her gün güncellediği resmi{" "}
              <code className="text-amber-300">title.basics.tsv.gz</code> ve{" "}
              <code className="text-amber-300">title.ratings.tsv.gz</code>{" "}
              veri setlerinden yeni filmleri ve güncel IMDb puanlarını ücretsiz çeker.
            </p>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
              imdbAutoSync
                ? "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/40"
                : "bg-zinc-800 text-zinc-400"
            }`}
          >
            <Clock className="h-3.5 w-3.5" />
            {imdbAutoSync
              ? "Günlük Otomatik Güncelleme: AÇIK"
              : "Otomatik Güncelleme: KAPALI"}
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-300">
              Başlangıç Yılı
            </label>
            <input
              type="number"
              min={1970}
              max={imdbYearTo}
              value={imdbYearFrom}
              onChange={(e) => setImdbYearFrom(Number(e.target.value))}
              className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3.5 py-2 text-sm text-white"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-300">
              Bitiş Yılı
            </label>
            <input
              type="number"
              min={imdbYearFrom}
              max={2030}
              value={imdbYearTo}
              onChange={(e) => setImdbYearTo(Number(e.target.value))}
              className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3.5 py-2 text-sm text-white"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-300">
              Minimum IMDb Oy Sayısı
            </label>
            <select
              value={imdbMinVotes}
              onChange={(e) => setImdbMinVotes(Number(e.target.value))}
              className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3.5 py-2 text-sm text-white"
            >
              <option value={250}>250+ oy (Çok Geniş Arşiv)</option>
              <option value={500}>500+ oy (Geniş Arşiv)</option>
              <option value={1000}>1.000+ oy (Önerilen — ~12.000+ Film)</option>
              <option value={5000}>5.000+ oy (Seçkin — ~4.500 Film)</option>
              <option value={10000}>10.000+ oy (Popüler — ~2.500 Film)</option>
            </select>
          </div>

          <div className="flex items-end">
            <label className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-zinc-950 px-3.5 py-2.5 text-xs font-semibold text-zinc-200">
              <span>24 Saatte Bir Otomatik</span>
              <input
                type="checkbox"
                checked={imdbAutoSync}
                onChange={(e) => setImdbAutoSync(e.target.checked)}
                className="h-4 w-4 accent-amber-400"
              />
            </label>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={imdbSyncing || data?.imdbSync.isRunning}
            onClick={() => void handleImdbSync(false)}
            className="inline-flex items-center gap-2 rounded-xl bg-[#F5C518] px-5 py-2.5 text-xs font-extrabold text-black shadow-lg transition hover:bg-amber-300 disabled:opacity-50"
          >
            <RefreshCw
              className={`h-4 w-4 ${imdbSyncing ? "animate-spin" : ""}`}
            />
            {imdbSyncing
              ? "IMDb Veri Seti İndiriliyor ve İşleniyor..."
              : "IMDb Resmi Veri Setini Şimdi Eşitle"}
          </button>

          <button
            type="button"
            disabled={imdbSyncing}
            onClick={() => void handleImdbSync(true)}
            className="rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-semibold text-zinc-200 hover:bg-white/10"
          >
            Sadece Zamanlayıcı Ayarlarını Kaydet
          </button>

          <span className="text-[11px] text-zinc-400">
            Harici Cron Endpoint:{" "}
            <code className="text-zinc-200">POST /api/cron/imdb-sync</code>
          </span>
        </div>

        {data && data.imdbSync.jobs.length > 0 && (
          <div className="overflow-x-auto rounded-2xl border border-white/10 bg-zinc-950/60">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/10 text-[11px] uppercase text-zinc-400">
                <tr>
                  <th className="px-4 py-2.5">Tarih</th>
                  <th className="px-4 py-2.5">Kaynak</th>
                  <th className="px-4 py-2.5">Kapsam</th>
                  <th className="px-4 py-2.5">Taranan</th>
                  <th className="px-4 py-2.5">Yeni Eklenen</th>
                  <th className="px-4 py-2.5">Güncellenen</th>
                  <th className="px-4 py-2.5">Durum</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-zinc-200">
                {data.imdbSync.jobs.map((job) => (
                  <tr key={job.id}>
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      {formatRelativeDate(job.startedAt)}
                    </td>
                    <td className="px-4 py-2.5 text-zinc-400">{job.source}</td>
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      {job.yearFrom}–{job.yearTo} ({job.minVotes}+ oy)
                    </td>
                    <td className="px-4 py-2.5">
                      {job.moviesScanned.toLocaleString("tr-TR")}
                    </td>
                    <td className="px-4 py-2.5 font-bold text-emerald-400">
                      +{job.moviesInserted.toLocaleString("tr-TR")}
                    </td>
                    <td className="px-4 py-2.5 text-amber-300">
                      {job.moviesUpdated.toLocaleString("tr-TR")}
                    </td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          job.status === "COMPLETED"
                            ? "bg-emerald-500/20 text-emerald-300"
                            : job.status === "FAILED"
                              ? "bg-rose-500/20 text-rose-300"
                              : "bg-amber-500/20 text-amber-300"
                        }`}
                      >
                        {job.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* 3. Üye & Rol Yönetimi */}
      {data && (
        <section className="rounded-3xl border border-white/10 bg-[#121218] p-6 space-y-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-bold text-white">
                <UserCog className="h-5 w-5 text-sky-400" />
                Üye &amp; Rol Yönetimi ({data.users.length})
              </h2>
              <p className="text-xs text-zinc-400">
                Kayıtlı üyelerin etkileşimlerini incele ve tek tıkla yönetici yetkisi ata veya kaldır.
              </p>
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Kullanıcı adı veya e-posta ara..."
                className="w-full rounded-xl border border-white/10 bg-zinc-950 py-2 pl-9 pr-3 text-xs text-white placeholder:text-zinc-500 focus:border-amber-400/60 focus:outline-none"
              />
            </div>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-white/10 bg-zinc-950/60">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/10 text-[11px] uppercase text-zinc-400">
                <tr>
                  <th className="px-4 py-2.5">Üye</th>
                  <th className="px-4 py-2.5">E-posta</th>
                  <th className="px-4 py-2.5">Rol</th>
                  <th className="px-4 py-2.5">Yorum</th>
                  <th className="px-4 py-2.5">Liste</th>
                  <th className="px-4 py-2.5 text-right">Yetki</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-zinc-200">
                {filteredUsers.map((u) => {
                  const isSelf = u.id === user.id;
                  return (
                    <tr key={u.id} className="hover:bg-white/[0.02]">
                      <td className="px-4 py-2.5 font-bold">
                        <Link
                          href={`/profil/${encodeURIComponent(u.username)}`}
                          className="text-white hover:text-amber-400"
                        >
                          @{u.username}
                        </Link>
                      </td>
                      <td className="px-4 py-2.5 text-zinc-400">{u.email}</td>
                      <td className="px-4 py-2.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            u.role === "ADMIN"
                              ? "bg-amber-400/20 text-amber-300"
                              : "bg-white/10 text-zinc-300"
                          }`}
                        >
                          {u.role === "ADMIN" ? "Yönetici" : "Üye"}
                        </span>
                      </td>
                      <td className="px-4 py-2.5">{u.commentsCount}</td>
                      <td className="px-4 py-2.5">
                        {u.listsCount} ({u.customListsCount} özel)
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <button
                          type="button"
                          disabled={isSelf || updatingUserId === u.id}
                          onClick={() => void handleToggleRole(u)}
                          className="rounded-lg border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-semibold text-zinc-200 transition hover:border-amber-400/50 hover:text-amber-300 disabled:opacity-35"
                        >
                          {isSelf
                            ? "Mevcut Oturum"
                            : u.role === "ADMIN"
                              ? "Üye Yap"
                              : "Yönetici Yap"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* 4. Yorum Moderasyon Kuyruğu + Son Topluluk Yorumları */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Bildirilen Yorumlar */}
        <section className="lg:col-span-6 rounded-3xl border border-white/10 bg-[#121218] p-6 space-y-5">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-white">
              <Flag className="h-5 w-5 text-rose-400" />
              Bildirilen Yorum Kuyruğu
            </h2>
            <p className="text-xs text-zinc-400">
              Kullanıcılar tarafından bildirilen yorumları inceleyin veya gizleyin.
            </p>
          </div>

          {!data || data.reports.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/10 py-10 text-center text-sm text-zinc-400">
              <CheckCircle2 className="mx-auto mb-2 h-8 w-8 text-emerald-500" />
              Şu an bekleyen moderasyon bildirimi bulunmuyor.
            </div>
          ) : (
            <div className="space-y-3">
              {data.reports.map((rep) => (
                <div
                  key={rep.id}
                  className="rounded-2xl border border-white/10 bg-zinc-950/60 p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-bold ${
                        rep.status === "OPEN"
                          ? "bg-rose-500/20 text-rose-300"
                          : "bg-zinc-800 text-zinc-400"
                      }`}
                    >
                      {rep.status === "OPEN" ? "Açık Bildirim" : "İncelendi"}
                    </span>
                    <Link
                      href={`/film/${rep.comment.movieId}#yorumlar`}
                      className="font-semibold text-sky-400 hover:underline"
                    >
                      {rep.comment.movieTitle} →
                    </Link>
                  </div>

                  <p className="text-xs text-amber-300 font-semibold">
                    Neden: {rep.reason} • @{rep.reporterUsername}
                  </p>

                  <div className="rounded-xl border border-white/5 bg-[#121218] p-3 text-xs text-zinc-200">
                    <p className="mb-1 text-[11px] text-zinc-400">
                      @{rep.comment.authorUsername} •{" "}
                      {rep.comment.isHidden ? "🚫 Gizli" : "✅ Yayında"}
                    </p>
                    <p className="leading-relaxed">{rep.comment.content}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {!rep.comment.isHidden ? (
                      <button
                        type="button"
                        onClick={() => void handleModeration(rep.id, "HIDE_COMMENT")}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-500"
                      >
                        <EyeOff className="h-3.5 w-3.5" />
                        Gizle
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void handleModeration(rep.id, "RESTORE_COMMENT")}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Geri Al
                      </button>
                    )}

                    {rep.status === "OPEN" && (
                      <button
                        type="button"
                        onClick={() => void handleModeration(rep.id, "DISMISS_REPORT")}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-zinc-200 hover:bg-white/10"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Kapat
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Son Topluluk Yorumları Hızlı Moderasyon */}
        <section className="lg:col-span-6 rounded-3xl border border-white/10 bg-[#121218] p-6 space-y-5">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-white">
              <MessageSquare className="h-5 w-5 text-amber-400" />
              Son Topluluk Yorumları (Hızlı Denetim)
            </h2>
            <p className="text-xs text-zinc-400">
              En güncel incelemeleri doğrudan gizleyebilir veya kalıcı olarak silebilirsin.
            </p>
          </div>

          <div className="space-y-3 max-h-[540px] overflow-y-auto pr-1">
            {(data?.recentComments ?? []).map((c) => (
              <div
                key={c.id}
                className="rounded-2xl border border-white/10 bg-zinc-950/60 p-3.5 space-y-2"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0 truncate">
                    <span className="font-bold text-white">@{c.authorUsername}</span>
                    <span className="text-zinc-500"> → </span>
                    <Link
                      href={`/film/${c.movieId}#yorumlar`}
                      className="font-semibold text-amber-300 hover:underline"
                    >
                      {c.movieTitle}
                    </Link>
                  </div>
                  {c.rating !== null && (
                    <span className="inline-flex shrink-0 items-center gap-0.5 text-[11px] font-bold text-[#F5C518]">
                      <Star className="h-3 w-3 fill-[#F5C518]" />
                      {c.rating}/10
                    </span>
                  )}
                </div>

                <p className="line-clamp-2 text-xs text-zinc-300">{c.content}</p>

                <div className="flex items-center justify-between pt-1 text-[11px]">
                  <span className="text-zinc-500">
                    {formatRelativeDate(c.createdAt)} •{" "}
                    {c.isHidden ? "🚫 Gizli" : "✅ Yayında"}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        void handleDirectCommentVisibility(c.id, !c.isHidden)
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 font-semibold text-zinc-200 hover:bg-white/10"
                    >
                      {c.isHidden ? (
                        <>
                          <RotateCcw className="h-3 w-3 text-emerald-400" />
                          Yayına Al
                        </>
                      ) : (
                        <>
                          <EyeOff className="h-3 w-3 text-amber-400" />
                          Gizle
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDirectCommentDelete(c.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 font-semibold text-rose-300 hover:bg-rose-500/20"
                    >
                      <Trash2 className="h-3 w-3" />
                      Sil
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
