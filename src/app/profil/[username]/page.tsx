import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import {
  Star,
  Heart,
  Bookmark,
  CheckCircle2,
  MessageSquare,
  Calendar,
  AlertTriangle,
} from "lucide-react";
import { prisma } from "@/lib/db";
import { mapCacheToDTO } from "@/lib/services/movie-service";
import { MovieCard } from "@/components/movies/MovieCard";
import { ShareProfileButton } from "@/components/profile/ShareProfileButton";
import { CinemaStatsCard } from "@/components/profile/CinemaStatsCard";
import { getAvatarGradient } from "@/lib/avatar";
import { formatRelativeDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ username: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { username } = await params;
  const decoded = decodeURIComponent(username);
  return {
    title: `@${decoded} — Film Profili ve Listeleri`,
    description: `${decoded} kullanıcısının FilmRehberi favori filmleri, izleme listesi ve değerlendirmeleri.`,
  };
}

export default async function UserProfilePage({ params }: PageProps) {
  const { username } = await params;
  const decoded = decodeURIComponent(username);

  const user = await prisma.user.findUnique({
    where: { username: decoded },
    select: {
      id: true,
      username: true,
      avatarUrl: true,
      role: true,
      createdAt: true,
      movieLists: {
        include: { movie: true },
        orderBy: { createdAt: "desc" },
      },
      customLists: {
        where: { isPublic: true },
        orderBy: { createdAt: "desc" },
        include: {
          _count: { select: { items: true } },
        },
      },
      comments: {
        where: { isHidden: false, parentId: null },
        orderBy: { createdAt: "desc" },
        take: 10,
        include: {
          movie: { select: { id: true, title: true, releaseYear: true } },
        },
      },
    },
  });

  if (!user) notFound();

  const favorites = user.movieLists
    .filter((l) => l.listType === "FAVORITE")
    .map((l) => mapCacheToDTO(l.movie));
  const watchlist = user.movieLists
    .filter((l) => l.listType === "WATCHLIST")
    .map((l) => mapCacheToDTO(l.movie));
  const watchedCount = user.movieLists.filter((l) => l.listType === "WATCHED").length;

  const ratedComments = user.comments.filter((c) => c.rating !== null);
  const avgRating =
    ratedComments.length > 0
      ? (
          ratedComments.reduce((acc, c) => acc + (c.rating ?? 0), 0) /
          ratedComments.length
        ).toFixed(1)
      : "—";

  return (
    <div className="space-y-10">
      {/* Profil Üst Kartı */}
      <section className="rounded-3xl border border-white/10 bg-gradient-to-br from-[#161622] via-[#121218] to-[#0e0e14] p-6 sm:p-8 shadow-2xl">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div
              className={`flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br ${getAvatarGradient(
                user.avatarUrl
              )} text-2xl font-extrabold text-white shadow-xl`}
            >
              {user.username.slice(0, 1).toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-extrabold text-white sm:text-3xl">
                  @{user.username}
                </h1>
                {user.role === "ADMIN" && (
                  <span className="rounded-full bg-amber-400/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-300 ring-1 ring-amber-400/40">
                    Küratör
                  </span>
                )}
              </div>
              <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-zinc-400">
                <Calendar className="h-3.5 w-3.5" />
                Katılım:{" "}
                {user.createdAt.toLocaleDateString("tr-TR", {
                  month: "long",
                  year: "numeric",
                })}
              </p>
            </div>
          </div>

          <ShareProfileButton username={user.username} />
        </div>

        {/* İstatistik Şeridi */}
        <div className="mt-6 grid grid-cols-2 gap-3 border-t border-white/10 pt-6 sm:grid-cols-4">
          <div className="rounded-2xl border border-white/5 bg-white/[0.03] p-3.5">
            <p className="flex items-center gap-1.5 text-xs text-zinc-400">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
              İzlediği
            </p>
            <p className="mt-1 text-2xl font-extrabold text-white">{watchedCount}</p>
          </div>
          <div className="rounded-2xl border border-white/5 bg-white/[0.03] p-3.5">
            <p className="flex items-center gap-1.5 text-xs text-zinc-400">
              <Heart className="h-3.5 w-3.5 text-rose-400" />
              Favorileri
            </p>
            <p className="mt-1 text-2xl font-extrabold text-white">{favorites.length}</p>
          </div>
          <div className="rounded-2xl border border-white/5 bg-white/[0.03] p-3.5">
            <p className="flex items-center gap-1.5 text-xs text-zinc-400">
              <Bookmark className="h-3.5 w-3.5 text-amber-400" />
              İzleme Listesi
            </p>
            <p className="mt-1 text-2xl font-extrabold text-white">{watchlist.length}</p>
          </div>
          <div className="rounded-2xl border border-white/5 bg-white/[0.03] p-3.5">
            <p className="flex items-center gap-1.5 text-xs text-zinc-400">
              <Star className="h-3.5 w-3.5 fill-[#F5C518] text-[#F5C518]" />
              Ortalama Puanı
            </p>
            <p className="mt-1 text-2xl font-extrabold text-white">{avgRating}</p>
          </div>
        </div>
      </section>

      {/* Sinema Karnesi & Zevk Analizi */}
      <CinemaStatsCard
        movies={user.movieLists.map((l) => mapCacheToDTO(l.movie))}
        title={`@${user.username} Sinema Karnesi`}
      />

      {/* Paylaşılan Özel Listeleri */}
      {user.customLists.length > 0 && (
        <section className="space-y-4">
          <h2 className="flex items-center gap-2 text-xl font-extrabold text-white">
            <Bookmark className="h-5 w-5 text-rose-500" />
            Hazırladığı Özel Listeler ({user.customLists.length})
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {user.customLists.map((cl) => (
              <Link
                key={cl.id}
                href={`/liste/${cl.slug}`}
                className="rounded-2xl border border-white/10 bg-[#121218] p-5 transition hover:border-amber-400/45 hover:-translate-y-0.5"
              >
                <p className="font-display text-base font-extrabold text-white">
                  {cl.title}
                </p>
                {cl.description && (
                  <p className="mt-1 line-clamp-2 text-xs text-zinc-400">
                    {cl.description}
                  </p>
                )}
                <p className="mt-3 text-[11px] font-semibold text-amber-400">
                  {cl._count.items} film →
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Favori Filmleri */}
      {favorites.length > 0 && (
        <section className="space-y-4">
          <h2 className="flex items-center gap-2 text-xl font-extrabold text-white">
            <Heart className="h-5 w-5 text-rose-500" />
            Favori Filmleri
          </h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {favorites.map((m) => (
              <MovieCard key={`fav-${m.id}`} movie={m} />
            ))}
          </div>
        </section>
      )}

      {/* Paylaşılan İzleme Listesi */}
      {watchlist.length > 0 && (
        <section className="space-y-4">
          <h2 className="flex items-center gap-2 text-xl font-extrabold text-white">
            <Bookmark className="h-5 w-5 text-amber-400" />
            İzleme Listesi
          </h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {watchlist.map((m) => (
              <MovieCard key={`wl-${m.id}`} movie={m} />
            ))}
          </div>
        </section>
      )}

      {/* Son Yorumları */}
      <section className="space-y-4">
        <h2 className="flex items-center gap-2 text-xl font-extrabold text-white">
          <MessageSquare className="h-5 w-5 text-sky-400" />
          Son Değerlendirmeleri ({user.comments.length})
        </h2>

        {user.comments.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-white/10 p-8 text-center text-sm text-zinc-400">
            Henüz yayınlanmış bir inceleme yok.
          </p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {user.comments.map((c) => (
              <div
                key={c.id}
                className="rounded-2xl border border-white/10 bg-[#121218] p-5 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <Link
                    href={`/film/${c.movie.id}`}
                    className="font-bold text-white hover:text-amber-400 transition"
                  >
                    {c.movie.title}{" "}
                    <span className="font-normal text-zinc-500">
                      ({c.movie.releaseYear})
                    </span>
                  </Link>
                  {c.rating !== null && (
                    <span className="inline-flex items-center gap-1 rounded-lg bg-[#F5C518]/15 px-2 py-0.5 text-xs font-extrabold text-[#F5C518]">
                      <Star className="h-3 w-3 fill-[#F5C518]" />
                      {c.rating}/10
                    </span>
                  )}
                </div>

                {c.isSpoiler ? (
                  <Link
                    href={`/film/${c.movie.id}#yorumlar`}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-950/30 px-3 py-2 text-xs font-semibold text-amber-300"
                  >
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Spoiler içeren değerlendirme — Film sayfasında görüntüle →
                  </Link>
                ) : (
                  <p className="text-xs leading-relaxed text-zinc-300 line-clamp-3">
                    {c.content}
                  </p>
                )}

                <p className="text-[11px] text-zinc-500">
                  {formatRelativeDate(c.createdAt.toISOString())}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
