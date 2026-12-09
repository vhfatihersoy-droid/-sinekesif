"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  KeyRound,
  RefreshCw,
  Film,
  Users,
  MessageSquare,
  Flag,
  CheckCircle2,
  EyeOff,
  RotateCcw,
  XCircle,
  ExternalLink,
  PlugZap,
  Database,
  Clock,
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

interface AdminOverview {
  stats: {
    movieCount: number;
    userCount: number;
    commentCount: number;
    openReportCount: number;
  };
  apiStatus: {
    tmdbConfigured: boolean;
    tmdbMasked: string | null;
    omdbConfigured: boolean;
    omdbMasked: string | null;
  };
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

  const [tmdbKey, setTmdbKey] = useState("");
  const [omdbKey, setOmdbKey] = useState("");
  const [savingKeys, setSavingKeys] = useState(false);
  const [syncing, setSyncing] = useState<string | null>(null);
  const [testStatus, setTestStatus] = useState<{
    tmdbConnected?: boolean;
    omdbConnected?: boolean;
  } | null>(null);

  // IMDb resmi veri seti ayarları
  const [imdbAutoSync, setImdbAutoSync] = useState(true);
  const [imdbYearFrom, setImdbYearFrom] = useState(2016);
  const [imdbYearTo, setImdbYearTo] = useState(2026);
  const [imdbMinVotes, setImdbMinVotes] = useState(1000);
  const [imdbSyncing, setImdbSyncing] = useState(false);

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

  const handleSaveApiKeys = async (testOnly = false) => {
    setSavingKeys(true);
    try {
      const payload: Record<string, unknown> = { testOnly };
      if (!testOnly) {
        if (tmdbKey.trim()) payload.tmdbApiKey = tmdbKey.trim();
        if (omdbKey.trim()) payload.omdbApiKey = omdbKey.trim();
      }
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as {
        message?: string;
        error?: string;
        tmdbConnected?: boolean;
        omdbConnected?: boolean;
      };
      if (!res.ok) {
        showToast(json.error ?? "İşlem başarısız.", "error");
        return;
      }
      setTestStatus({
        tmdbConnected: json.tmdbConnected,
        omdbConnected: json.omdbConnected,
      });
      if (!testOnly) {
        setTmdbKey("");
        setOmdbKey("");
      }
      showToast(json.message ?? "Güncellendi.", "success");
      await loadOverview();
    } finally {
      setSavingKeys(false);
    }
  };

  const handleSync = async (
    category: "popular" | "top_rated" | "now_playing" | "refresh_omdb"
  ) => {
    setSyncing(category);
    try {
      const res = await fetch("/api/admin/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category, limit: 8 }),
      });
      const json = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        showToast(json.error ?? "Senkronizasyon başarısız.", "error");
        return;
      }
      showToast(json.message ?? "Katalog güncellendi.", "success");
      await loadOverview();
    } finally {
      setSyncing(null);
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
          IMDb otomatik veri senkronizasyonu, TMDB/OMDb API yönetimi ve yorum
          moderasyon paneline erişmek için yönetici hesabıyla giriş yapın. (Demo
          yönetici:{" "}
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
            SineKeşif Yönetim Paneli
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
              {data.stats.commentCount}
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

      {/* 1. IMDb Resmi Günlük Veri Seti Otomatik Senkronizasyon Merkezi */}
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
              veri setlerinden son 10 yılın filmlerini akış halinde çeker. Yeni
              çıkan filmleri otomatik ekler, mevcut filmlerin IMDb puanlarını ve
              oy sayılarını canlı günceller.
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
            {imdbAutoSync ? "Günlük Otomatik Güncelleme: AÇIK" : "Otomatik Güncelleme: KAPALI"}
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

        {/* Senkronizasyon Geçmişi */}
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

      {/* 2. TMDB & OMDb Canlı API Yönetimi */}
      <section className="rounded-3xl border border-white/10 bg-[#121218] p-6 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-white">
              <KeyRound className="h-5 w-5 text-amber-400" />
              TMDB &amp; OMDb Zenginleştirme (Afiş, Türkçe Özet &amp; Fragman)
            </h2>
            <p className="mt-1 text-xs text-zinc-400">
              TMDB API anahtarı eklendiğinde, IMDb&apos;den çekilen herhangi bir
              filmin detay sayfası açıldığında afiş, oyuncu kadrosu ve YouTube
              fragmanı otomatik olarak çekilip önbelleklenir.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-semibold ${
                data?.apiStatus.tmdbConfigured
                  ? "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/40"
                  : "bg-zinc-800 text-zinc-300"
              }`}
            >
              TMDB:{" "}
              {data?.apiStatus.tmdbConfigured
                ? `Bağlı (${data.apiStatus.tmdbMasked})`
                : "Opsiyonel"}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-semibold ${
                data?.apiStatus.omdbConfigured
                  ? "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/40"
                  : "bg-zinc-800 text-zinc-300"
              }`}
            >
              OMDb:{" "}
              {data?.apiStatus.omdbConfigured
                ? `Bağlı (${data.apiStatus.omdbMasked})`
                : "Opsiyonel"}
            </span>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="tmdb-key" className="font-semibold text-zinc-300">
                TMDB API Anahtarı (v3)
              </label>
              <a
                href="https://www.themoviedb.org/settings/api"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-amber-400 hover:underline"
              >
                Ücretsiz Anahtar Al
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
            <input
              id="tmdb-key"
              type="password"
              value={tmdbKey}
              onChange={(e) => setTmdbKey(e.target.value)}
              placeholder={
                data?.apiStatus.tmdbMasked
                  ? `Kayıtlı: ${data.apiStatus.tmdbMasked}`
                  : "TMDB API anahtarınızı yapıştırın..."
              }
              className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-amber-400/60 focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="omdb-key" className="font-semibold text-zinc-300">
                OMDb API Anahtarı (Metacritic Skoru)
              </label>
              <a
                href="https://www.omdbapi.com/apikey.aspx"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-amber-400 hover:underline"
              >
                Ücretsiz Anahtar Al
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
            <input
              id="omdb-key"
              type="password"
              value={omdbKey}
              onChange={(e) => setOmdbKey(e.target.value)}
              placeholder={
                data?.apiStatus.omdbMasked
                  ? `Kayıtlı: ${data.apiStatus.omdbMasked}`
                  : "OMDb API anahtarınızı yapıştırın..."
              }
              className="w-full rounded-xl border border-white/10 bg-zinc-950 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-amber-400/60 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={savingKeys || (!tmdbKey.trim() && !omdbKey.trim())}
            onClick={() => void handleSaveApiKeys(false)}
            className="rounded-xl bg-rose-600 px-5 py-2.5 text-xs font-bold text-white transition hover:bg-rose-500 disabled:opacity-40"
          >
            {savingKeys ? "Kaydediliyor..." : "Anahtarları Kaydet ve Test Et"}
          </button>

          <button
            type="button"
            disabled={savingKeys}
            onClick={() => void handleSaveApiKeys(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-semibold text-zinc-200 hover:bg-white/10"
          >
            <PlugZap className="h-3.5 w-3.5 text-amber-400" />
            Mevcut Bağlantıyı Test Et
          </button>

          {testStatus && (
            <span className="text-xs text-zinc-300">
              Sonuç: TMDB{" "}
              <strong
                className={
                  testStatus.tmdbConnected ? "text-emerald-400" : "text-rose-400"
                }
              >
                {testStatus.tmdbConnected ? "Aktif ✓" : "Bağlı Değil"}
              </strong>{" "}
              • OMDb{" "}
              <strong
                className={
                  testStatus.omdbConnected ? "text-emerald-400" : "text-rose-400"
                }
              >
                {testStatus.omdbConnected ? "Aktif ✓" : "Bağlı Değil"}
              </strong>
            </span>
          )}
        </div>

        <div className="rounded-2xl border border-white/10 bg-zinc-950/60 p-4 space-y-3">
          <p className="text-xs font-bold uppercase tracking-wider text-zinc-400">
            TMDB &amp; OMDb Ek İçe Aktarma
          </p>
          <div className="flex flex-wrap gap-2">
            {(
              [
                ["popular", "TMDB Popüler Filmleri Çek"],
                ["top_rated", "TMDB En Yüksek Puanlıları Çek"],
                ["now_playing", "Vizyondakileri Çek"],
                ["refresh_omdb", "Metacritic Skorlarını OMDb'den Yenile"],
              ] as const
            ).map(([cat, label]) => (
              <button
                key={cat}
                type="button"
                disabled={syncing !== null}
                onClick={() => void handleSync(cat)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2 text-xs font-semibold text-zinc-100 transition hover:border-amber-400/50 hover:bg-white/10 disabled:opacity-40"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 text-amber-400 ${
                    syncing === cat ? "animate-spin" : ""
                  }`}
                />
                {syncing === cat ? "Senkronize ediliyor..." : label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Topluluk Yorum Moderasyon Kuyruğu */}
      <section className="rounded-3xl border border-white/10 bg-[#121218] p-6 space-y-5">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold text-white">
            <Flag className="h-5 w-5 text-rose-400" />
            Yorum Moderasyon Kuyruğu
          </h2>
          <p className="text-xs text-zinc-400">
            Kullanıcılar tarafından bildirilen yorumları inceleyin, gizleyin veya
            bildirimi kapatın.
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
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-bold ${
                        rep.status === "OPEN"
                          ? "bg-rose-500/20 text-rose-300"
                          : "bg-zinc-800 text-zinc-400"
                      }`}
                    >
                      {rep.status === "OPEN" ? "Açık Bildirim" : "İncelendi"}
                    </span>
                    <span className="font-semibold text-amber-300">
                      Neden: {rep.reason}
                    </span>
                    <span className="text-zinc-500">
                      • Bildiren: @{rep.reporterUsername} •{" "}
                      {formatRelativeDate(rep.createdAt)}
                    </span>
                  </div>

                  <Link
                    href={`/film/${rep.comment.movieId}#yorumlar`}
                    className="font-semibold text-sky-400 hover:underline"
                  >
                    {rep.comment.movieTitle} →
                  </Link>
                </div>

                <div className="rounded-xl border border-white/5 bg-[#121218] p-3 text-xs text-zinc-200">
                  <div className="mb-1 flex items-center justify-between text-[11px] text-zinc-400">
                    <span>
                      Yorum Sahibi:{" "}
                      <strong className="text-white">
                        @{rep.comment.authorUsername}
                      </strong>
                    </span>
                    <span>
                      {rep.comment.isHidden
                        ? "🚫 Yayından Kaldırıldı"
                        : "✅ Yayında"}
                    </span>
                  </div>
                  <p className="leading-relaxed">{rep.comment.content}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {!rep.comment.isHidden ? (
                    <button
                      type="button"
                      onClick={() => void handleModeration(rep.id, "HIDE_COMMENT")}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-500"
                    >
                      <EyeOff className="h-3.5 w-3.5" />
                      Yorumu Gizle
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        void handleModeration(rep.id, "RESTORE_COMMENT")
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Yorumu Geri Al
                    </button>
                  )}

                  {rep.status === "OPEN" && (
                    <button
                      type="button"
                      onClick={() =>
                        void handleModeration(rep.id, "DISMISS_REPORT")
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-semibold text-zinc-200 hover:bg-white/10"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Bildirimi Kapat (Sorun Yok)
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
