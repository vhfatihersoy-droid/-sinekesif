"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  MessageSquare,
  Star,
  ThumbsUp,
  Eye,
  EyeOff,
  Reply,
  Flag,
  Send,
  AlertTriangle,
} from "lucide-react";
import type { CommentDTO } from "@/types/movie";
import { useApp } from "@/components/providers/AppProvider";
import { formatRelativeDate } from "@/lib/utils";

interface CommentSectionProps {
  movieId: number;
  initialComments: CommentDTO[];
  mediaType?: "movie" | "series";
}

type CommentSort = "helpful" | "newest" | "highest" | "lowest";

export function CommentSection({
  movieId,
  initialComments,
  mediaType = "movie",
}: CommentSectionProps) {
  const isSeries = mediaType === "series";
  const { user, showToast } = useApp();
  const [comments, setComments] = useState<CommentDTO[]>(initialComments);
  const [sort, setSort] = useState<CommentSort>("helpful");
  const [hideSpoilers, setHideSpoilers] = useState(false);
  const [onlyRated, setOnlyRated] = useState(false);
  const [loading, setLoading] = useState(false);

  // Yeni yorum formu state
  const [rating, setRating] = useState<number>(8);
  const [content, setContent] = useState("");
  const [isSpoiler, setIsSpoiler] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Spoiler açılmış yorum ID'leri
  const [revealedSpoilers, setRevealedSpoilers] = useState<Record<string, boolean>>({});

  // Yanıtlama state
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyContent, setReplyContent] = useState("");
  const [replySpoiler, setReplySpoiler] = useState(false);

  // Bildirme state
  const [reportingId, setReportingId] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState("İşaretlenmemiş spoiler");

  const fetchComments = useCallback(
    async (selectedSort: CommentSort) => {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/comments?movieId=${movieId}&sort=${selectedSort}`,
          { cache: "no-store" }
        );
        if (res.ok) {
          const data = (await res.json()) as { comments: CommentDTO[] };
          setComments(data.comments);
        }
      } finally {
        setLoading(false);
      }
    },
    [movieId]
  );

  useEffect(() => {
    if (sort !== "helpful") {
      void fetchComments(sort);
    }
  }, [sort, fetchComments]);

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      showToast("Yorum yazmak için giriş yapmalısınız.", "error");
      return;
    }
    if (content.trim().length < 3) {
      showToast("Lütfen en az 3 karakterlik bir yorum yazın.", "error");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          movieId,
          rating,
          content: content.trim(),
          isSpoiler,
        }),
      });
      const data = (await res.json()) as { comment?: CommentDTO; error?: string };
      if (!res.ok) {
        showToast(data.error ?? "Yorum gönderilemedi.", "error");
        return;
      }
      setContent("");
      setIsSpoiler(false);
      showToast("Yorumunuz ve puanınız yayınlandı!", "success");
      await fetchComments(sort);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitReply = async (parentId: string) => {
    if (!user) {
      showToast("Yanıt vermek için giriş yapmalısınız.", "error");
      return;
    }
    if (replyContent.trim().length < 3) {
      showToast("Yanıt en az 3 karakter olmalıdır.", "error");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          movieId,
          parentId,
          content: replyContent.trim(),
          isSpoiler: replySpoiler,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        showToast(data.error ?? "Yanıt gönderilemedi.", "error");
        return;
      }
      setReplyingTo(null);
      setReplyContent("");
      setReplySpoiler(false);
      showToast("Yanıtınız eklendi.", "success");
      await fetchComments(sort);
    } finally {
      setSubmitting(false);
    }
  };

  const handleVote = async (commentId: string) => {
    if (!user) {
      showToast("Oy vermek için giriş yapmalısınız.", "error");
      return;
    }
    const res = await fetch(`/api/comments/${commentId}/vote`, {
      method: "POST",
    });
    const data = (await res.json()) as {
      upvoted?: boolean;
      upvotesCount?: number;
      error?: string;
    };
    if (!res.ok) {
      showToast(data.error ?? "İşlem başarısız.", "error");
      return;
    }

    const updateList = (list: CommentDTO[]): CommentDTO[] =>
      list.map((c) => {
        if (c.id === commentId) {
          return {
            ...c,
            userHasUpvoted: Boolean(data.upvoted),
            upvotesCount: data.upvotesCount ?? c.upvotesCount,
          };
        }
        return { ...c, replies: updateList(c.replies) };
      });

    setComments((prev) => updateList(prev));
  };

  const handleReport = async (commentId: string) => {
    if (!user) {
      showToast("Bildirim göndermek için giriş yapmalısınız.", "error");
      return;
    }
    const res = await fetch(`/api/comments/${commentId}/report`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason: reportReason }),
    });
    const data = (await res.json()) as { message?: string; error?: string };
    if (res.ok) {
      showToast(data.message ?? "Bildiriminiz alındı.", "success");
      setReportingId(null);
    } else {
      showToast(data.error ?? "Bildirim gönderilemedi.", "error");
    }
  };

  const renderCommentBody = (c: CommentDTO) => {
    const isRevealed = Boolean(revealedSpoilers[c.id]);

    if (c.isSpoiler && !isRevealed) {
      return (
        <div
          onClick={() =>
            setRevealedSpoilers((prev) => ({ ...prev, [c.id]: true }))
          }
          className="group relative mt-2 cursor-pointer overflow-hidden rounded-xl border border-amber-500/30 bg-amber-950/20 p-4"
        >
          <p className="select-none text-sm leading-relaxed text-zinc-300 blur-md">
            {c.content}
          </p>
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-black/50 backdrop-blur-[2px] transition group-hover:bg-black/40">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 px-3 py-1 text-xs font-bold text-amber-300 ring-1 ring-amber-400/40">
              <AlertTriangle className="h-3.5 w-3.5" />
              Spoiler İçerir
            </span>
            <span className="inline-flex items-center gap-1 text-xs text-zinc-200">
              <Eye className="h-3.5 w-3.5" />
              Görmek için tıklayın
            </span>
          </div>
        </div>
      );
    }

    return (
      <div className="mt-2 space-y-2">
        {c.isSpoiler && (
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
              <AlertTriangle className="h-3 w-3" />
              Spoiler Açık
            </span>
            <button
              type="button"
              onClick={() =>
                setRevealedSpoilers((prev) => ({ ...prev, [c.id]: false }))
              }
              className="inline-flex items-center gap-1 text-[11px] text-zinc-400 hover:text-zinc-200"
            >
              <EyeOff className="h-3 w-3" />
              Tekrar Gizle
            </button>
          </div>
        )}
        <p className="whitespace-pre-wrap text-sm leading-relaxed text-zinc-200">
          {c.content}
        </p>
      </div>
    );
  };

  return (
    <section id="yorumlar" className="rounded-3xl border border-white/10 bg-[#121218] p-5 sm:p-7 space-y-6">
      {/* Başlık ve Sıralama */}
      <div className="flex flex-col gap-4 border-b border-white/10 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-bold text-white">
            <MessageSquare className="h-5 w-5 text-amber-400" />
            Topluluk Yorumları ve Değerlendirmeler
          </h2>
          <p className="mt-0.5 text-xs text-zinc-400">
            Spoiler içeren incelemeler otomatik bulanıklaştırılır.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setHideSpoilers((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition ${
              hideSpoilers
                ? "border-amber-400 bg-amber-400/20 text-amber-200"
                : "border-white/10 bg-zinc-950 text-zinc-300 hover:border-white/25"
            }`}
          >
            <EyeOff className="h-3.5 w-3.5" />
            Spoiler Gizle
          </button>

          <button
            type="button"
            onClick={() => setOnlyRated((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition ${
              onlyRated
                ? "border-[#F5C518] bg-[#F5C518]/20 text-[#F5C518]"
                : "border-white/10 bg-zinc-950 text-zinc-300 hover:border-white/25"
            }`}
          >
            <Star className="h-3.5 w-3.5" />
            Sadece Puanlılar
          </button>

          <label htmlFor="comment-sort" className="text-xs text-zinc-400 ml-1">
            Sırala:
          </label>
          <select
            id="comment-sort"
            value={sort}
            onChange={(e) => {
              const next = e.target.value as CommentSort;
              setSort(next);
              void fetchComments(next);
            }}
            className="rounded-xl border border-white/10 bg-zinc-950 px-3 py-1.5 text-xs font-semibold text-zinc-100 focus:border-amber-400/60 focus:outline-none"
          >
            <option value="helpful">En Faydalı</option>
            <option value="newest">En Yeni</option>
            <option value="highest">En Yüksek Puan</option>
            <option value="lowest">En Düşük Puan</option>
          </select>
        </div>
      </div>

      {/* Yorum Yazma Formu */}
      {user ? (
        <form
          onSubmit={handleSubmitComment}
          className="rounded-2xl border border-white/10 bg-zinc-950/60 p-4 sm:p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm font-semibold text-zinc-200">
              Puanın (1–10):
            </span>
            <div className="flex flex-wrap items-center gap-1">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setRating(num)}
                  className={`h-8 w-8 rounded-lg text-xs font-bold transition ${
                    rating >= num
                      ? "bg-[#F5C518] text-black"
                      : "border border-white/10 bg-white/5 text-zinc-400 hover:bg-white/10"
                  }`}
                >
                  {num}
                </button>
              ))}
            </div>
          </div>

          <textarea
            rows={3}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={
              isSeries
                ? "Bu dizi hakkında ne düşünüyorsun? Sezon temposu, oyunculuk, final..."
                : "Bu film hakkında ne düşünüyorsun? Oyunculuk, kurgu, final..."
            }
            className="w-full rounded-xl border border-white/10 bg-[#121218] p-3.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-amber-400/60 focus:outline-none"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-amber-300">
              <input
                type="checkbox"
                checked={isSpoiler}
                onChange={(e) => setIsSpoiler(e.target.checked)}
                className="h-4 w-4 rounded border-white/20 bg-zinc-900 accent-amber-400"
              />
              <AlertTriangle className="h-3.5 w-3.5" />
              Bu yorum spoiler içerir (gizli gösterilsin)
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-rose-900/30 transition hover:bg-rose-500 disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              {submitting ? "Gönderiliyor..." : "Yorumu Yayınla"}
            </button>
          </div>
        </form>
      ) : (
        <div className="flex flex-col items-center justify-between gap-4 rounded-2xl border border-white/10 bg-zinc-950/60 p-5 sm:flex-row">
          <div>
            <p className="text-sm font-semibold text-white">
              {isSeries
                ? "Fikrini paylaşmak ve diziye puan vermek ister misin?"
                : "Fikrini paylaşmak ve filme puan vermek ister misin?"}
            </p>
            <p className="text-xs text-zinc-400">
              Ücretsiz hesabınla yorum yazabilir, spoiler etiketleyebilir ve faydalı yorumları oylayabilirsin.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/giris"
              className="rounded-xl border border-white/15 px-4 py-2 text-xs font-semibold text-zinc-100 hover:bg-white/10"
            >
              Giriş Yap
            </Link>
            <Link
              href="/kayit"
              className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500"
            >
              Üye Ol
            </Link>
          </div>
        </div>
      )}

      {/* Yorum Listesi */}
      {(() => {
        const visibleComments = comments.filter((c) => {
          if (hideSpoilers && c.isSpoiler) return false;
          if (onlyRated && c.rating === null) return false;
          return true;
        });

        if (loading) {
          return (
            <div className="space-y-3">
              {[1, 2].map((i) => (
                <div
                  key={i}
                  className="h-28 rounded-2xl border border-white/10 bg-zinc-900/50 animate-pulse"
                />
              ))}
            </div>
          );
        }

        if (visibleComments.length === 0) {
          return (
            <div className="rounded-2xl border border-dashed border-white/10 py-10 text-center text-sm text-zinc-400">
              {comments.length > 0
                ? "Seçili filtreye uyan yorum bulunamadı. Filtreleri kaldırarak tüm yorumları görebilirsin."
                : "Henüz yorum yapılmamış. İlk incelemeyi sen yaz!"}
            </div>
          );
        }

        return (
          <div className="space-y-4">
            {visibleComments.map((c) => (
            <div
              key={c.id}
              className="rounded-2xl border border-white/10 bg-zinc-950/50 p-4 sm:p-5"
            >
              {/* Yorum Üst Bilgi */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-rose-600 to-amber-500 text-xs font-extrabold text-white">
                    {c.user.username.slice(0, 1).toUpperCase()}
                  </div>
                  <div>
                    <Link
                      href={`/profil/${encodeURIComponent(c.user.username)}`}
                      className="text-sm font-bold text-white transition hover:text-amber-400"
                    >
                      {c.user.username}
                    </Link>
                    <p className="text-[11px] text-zinc-500">
                      {formatRelativeDate(c.createdAt)}
                    </p>
                  </div>
                </div>

                {c.rating !== null && (
                  <div className="inline-flex items-center gap-1 rounded-lg bg-[#F5C518]/15 px-2.5 py-1 text-xs font-extrabold text-[#F5C518] ring-1 ring-[#F5C518]/30">
                    <Star className="h-3.5 w-3.5 fill-[#F5C518]" />
                    {c.rating}/10
                  </div>
                )}
              </div>

              {/* İçerik / Spoiler */}
              {renderCommentBody(c)}

              {/* Aksiyonlar */}
              <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-white/5 pt-3 text-xs">
                <button
                  type="button"
                  onClick={() => void handleVote(c.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-medium transition ${
                    c.userHasUpvoted
                      ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40"
                      : "bg-white/5 text-zinc-300 hover:bg-white/10"
                  }`}
                >
                  <ThumbsUp className="h-3.5 w-3.5" />
                  Faydalı ({c.upvotesCount})
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setReplyingTo((cur) => (cur === c.id ? null : c.id))
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white/5 px-2.5 py-1.5 font-medium text-zinc-300 transition hover:bg-white/10"
                >
                  <Reply className="h-3.5 w-3.5" />
                  Yanıtla
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setReportingId((cur) => (cur === c.id ? null : c.id))
                  }
                  className="ml-auto inline-flex items-center gap-1 text-zinc-500 transition hover:text-rose-400"
                >
                  <Flag className="h-3.5 w-3.5" />
                  Bildir
                </button>
              </div>

              {/* Bildirim Kutusu */}
              {reportingId === c.id && (
                <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-950/20 p-3">
                  <select
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                    className="flex-1 rounded-lg border border-white/10 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100"
                  >
                    <option value="İşaretlenmemiş spoiler">İşaretlenmemiş spoiler</option>
                    <option value="Hakaret veya uygunsuz dil">Hakaret veya uygunsuz dil</option>
                    <option value="Spam veya reklam">Spam veya reklam</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => void handleReport(c.id)}
                    className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-500"
                  >
                    Gönder
                  </button>
                  <button
                    type="button"
                    onClick={() => setReportingId(null)}
                    className="rounded-lg bg-white/5 px-2.5 py-1.5 text-xs text-zinc-300"
                  >
                    Vazgeç
                  </button>
                </div>
              )}

              {/* Yanıt Yazma Kutusu */}
              {replyingTo === c.id && (
                <div className="mt-3 space-y-2 rounded-xl border border-white/10 bg-[#121218] p-3">
                  <textarea
                    rows={2}
                    value={replyContent}
                    onChange={(e) => setReplyContent(e.target.value)}
                    placeholder={`@${c.user.username} kullanıcısına yanıt yaz...`}
                    className="w-full rounded-lg border border-white/10 bg-zinc-950 p-2.5 text-xs text-zinc-100 focus:border-amber-400/50 focus:outline-none"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="inline-flex items-center gap-1.5 text-[11px] text-amber-300">
                      <input
                        type="checkbox"
                        checked={replySpoiler}
                        onChange={(e) => setReplySpoiler(e.target.checked)}
                        className="accent-amber-400"
                      />
                      Spoiler içerir
                    </label>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setReplyingTo(null)}
                        className="rounded-lg px-3 py-1 text-xs text-zinc-400 hover:text-white"
                      >
                        İptal
                      </button>
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => void handleSubmitReply(c.id)}
                        className="rounded-lg bg-rose-600 px-3.5 py-1 text-xs font-semibold text-white hover:bg-rose-500"
                      >
                        Yanıtı Gönder
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Alt Yanıtlar */}
              {c.replies.length > 0 && (
                <div className="mt-4 space-y-3 border-l-2 border-white/10 pl-4">
                  {c.replies.map((reply) => (
                    <div
                      key={reply.id}
                      className="rounded-xl border border-white/5 bg-white/[0.02] p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-zinc-800 text-[10px] font-bold text-amber-400">
                            {reply.user.username.slice(0, 1).toUpperCase()}
                          </span>
                          <span className="text-xs font-bold text-zinc-100">
                            {reply.user.username}
                          </span>
                          <span className="text-[11px] text-zinc-500">
                            • {formatRelativeDate(reply.createdAt)}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleVote(reply.id)}
                          className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] transition ${
                            reply.userHasUpvoted
                              ? "bg-emerald-500/20 text-emerald-300"
                              : "bg-white/5 text-zinc-400 hover:bg-white/10"
                          }`}
                        >
                          <ThumbsUp className="h-3 w-3" />
                          {reply.upvotesCount}
                        </button>
                      </div>
                      {renderCommentBody(reply)}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
          </div>
        );
      })()}
    </section>
  );
}
