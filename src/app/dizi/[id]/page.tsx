import React, { cache } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import {
  Star,
  Clock,
  Calendar,
  ArrowLeft,
  Users,
  Tv,
  Sparkles,
  Layers,
  Timer,
} from "lucide-react";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { getMovieById, getSimilarMovies, mapCacheToDTO } from "@/lib/services/movie-service";
import { formatVotes } from "@/lib/utils";
import { MoviePoster } from "@/components/movies/MoviePoster";
import { MovieDetailActions } from "@/components/movies/MovieDetailActions";
import { InlineTrailerPlayer } from "@/components/movies/InlineTrailerPlayer";
import { RatingBreakdown } from "@/components/movies/RatingBreakdown";
import { StickyMovieBar } from "@/components/movies/StickyMovieBar";
import { PosterLightbox } from "@/components/movies/PosterLightbox";
import { WatchGuideCard } from "@/components/movies/WatchGuideCard";
import { BingePlannerCard } from "@/components/movies/BingePlannerCard";
import { CommentSection } from "@/components/comments/CommentSection";
import { MovieCard } from "@/components/movies/MovieCard";
import {
  buildBreadcrumbJsonLd,
  buildMovieJsonLd,
  getSiteUrl,
  serializeJsonLd,
} from "@/lib/seo";
import { formatSeriesSpan, type CommentDTO } from "@/types/movie";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ id: string }>;
}

const getCachedSeriesById = cache(async (id: number) => getMovieById(id));

function getActorInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

const AVATAR_TONES = [
  "bg-indigo-500/20 text-indigo-200 ring-indigo-500/30",
  "bg-amber-500/20 text-amber-200 ring-amber-400/30",
  "bg-emerald-500/20 text-emerald-200 ring-emerald-500/30",
  "bg-rose-500/20 text-rose-200 ring-rose-500/30",
  "bg-sky-500/20 text-sky-200 ring-sky-400/30",
];

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const seriesId = parseInt(id, 10);
  if (!Number.isFinite(seriesId)) return { title: "Dizi Bulunamadı" };
  const series = await getCachedSeriesById(seriesId);
  if (!series) return { title: "Dizi Bulunamadı" };

  const canonical = `${getSiteUrl()}/dizi/${series.id}`;
  return {
    title: `${series.title} (${series.releaseYear}) — IMDb ${series.imdbRating.toFixed(1)} Dizi`,
    description: series.overview,
    alternates: { canonical },
    openGraph: {
      title: `${series.title} (${series.releaseYear}) | FilmRehberi`,
      description: series.overview,
      url: canonical,
      type: "video.tv_show",
    },
  };
}

export default async function SeriesDetailPage({ params }: PageProps) {
  const { id } = await params;
  const seriesId = parseInt(id, 10);
  if (!Number.isFinite(seriesId)) notFound();

  const series = await getCachedSeriesById(seriesId);
  if (!series) notFound();

  const [similarSeries, sessionUser, ratingGroups, creatorRows] = await Promise.all([
    getSimilarMovies(series),
    getSessionUser(),
    prisma.comment.groupBy({
      by: ["rating"],
      where: {
        movieId: series.id,
        parentId: null,
        isHidden: false,
        rating: { not: null },
      },
      _count: { id: true },
    }),
    series.director &&
    series.director !== "IMDb Kayıtlı" &&
    series.director !== "Bilinmiyor"
      ? prisma.movieCache.findMany({
          where: {
            director: series.director,
            id: { not: series.id },
            posterUrl: { not: "" },
          },
          orderBy: { imdbRating: "desc" },
          take: 4,
        })
      : Promise.resolve([]),
  ]);

  const creatorWorks = creatorRows.map(mapCacheToDTO);

  const ratingDistribution = ratingGroups
    .filter((g): g is typeof g & { rating: number } => typeof g.rating === "number")
    .map((g) => ({ rating: g.rating, count: g._count.id }));

  const rootComments = await prisma.comment.findMany({
    where: { movieId: series.id, parentId: null, isHidden: false },
    orderBy: [{ upvotesCount: "desc" }, { createdAt: "desc" }],
    include: {
      user: { select: { id: true, username: true, avatarUrl: true } },
      votes: sessionUser
        ? { where: { userId: sessionUser.id }, select: { id: true } }
        : false,
      replies: {
        where: { isHidden: false },
        orderBy: { createdAt: "asc" },
        include: {
          user: { select: { id: true, username: true, avatarUrl: true } },
          votes: sessionUser
            ? { where: { userId: sessionUser.id }, select: { id: true } }
            : false,
        },
      },
    },
  });

  const initialComments: CommentDTO[] = rootComments.map((c) => ({
    id: c.id,
    movieId: c.movieId,
    parentId: c.parentId,
    rating: c.rating,
    content: c.content,
    isSpoiler: c.isSpoiler,
    upvotesCount: c.upvotesCount,
    userHasUpvoted: Array.isArray(c.votes) && c.votes.length > 0,
    createdAt: c.createdAt.toISOString(),
    user: c.user,
    replies: c.replies.map((r) => ({
      id: r.id,
      movieId: r.movieId,
      parentId: r.parentId,
      rating: r.rating,
      content: r.content,
      isSpoiler: r.isSpoiler,
      upvotesCount: r.upvotesCount,
      userHasUpvoted: Array.isArray(r.votes) && r.votes.length > 0,
      createdAt: r.createdAt.toISOString(),
      user: r.user,
      replies: [],
    })),
  }));

  const seriesJsonLd = buildMovieJsonLd(series, initialComments);
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "Ana Sayfa", path: "/" },
    { name: "Diziler", path: "/diziler" },
    { name: series.title, path: `/dizi/${series.id}` },
  ]);

  const creatorNames =
    series.director &&
    series.director !== "IMDb Kayıtlı" &&
    series.director !== "Bilinmiyor"
      ? series.director
          .split(",")
          .map((d) => d.trim())
          .filter(Boolean)
      : [];

  const isMini = series.mediaType === "MINI_SERIES";
  const statusLabel = isMini
    ? "Mini Dizi (Tek Sezon)"
    : series.endYear
      ? `Final Yaptı (${series.endYear})`
      : "Devam Ediyor";

  const statusTone = isMini
    ? "border-purple-400/35 bg-purple-500/15 text-purple-200"
    : series.endYear
      ? "border-white/15 bg-white/10 text-zinc-200"
      : "border-emerald-500/35 bg-emerald-500/15 text-emerald-300";

  const totalEpisodes = series.episodesCount ?? (series.seasonsCount ? series.seasonsCount * 8 : null);
  const totalMinutes = totalEpisodes ? totalEpisodes * (series.runtime || 45) : null;
  const totalHours = totalMinutes ? Math.round(totalMinutes / 60) : null;
  const daysAtTwoPerDay = totalEpisodes ? Math.ceil(totalEpisodes / 2) : null;

  return (
    <div className="space-y-10">
      <StickyMovieBar movie={series} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(seriesJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd) }}
      />

      <Link
        href="/diziler"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-400 transition hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        Tüm Dizilere Dön
      </Link>

      {/* Sinematik Dizi Başlık Kartı */}
      <section className="relative overflow-hidden rounded-3xl border border-indigo-500/20 bg-[#121218] shadow-2xl">
        <div className="absolute inset-0">
          <MoviePoster
            src={series.backdropUrl || series.posterUrl}
            alt={series.title}
            className="h-full w-full object-cover opacity-30"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-indigo-950/30 via-[#121218]/85 to-[#121218]/50" />
        </div>

        <div className="relative z-10 grid gap-8 p-6 sm:p-10 lg:grid-cols-12">
          <div className="lg:col-span-3 flex justify-center lg:justify-start">
            <PosterLightbox
              src={series.posterUrl}
              alt={series.title}
              year={series.releaseYear}
              haloClass="from-indigo-500/35 via-rose-500/25 to-amber-400/20"
            />
          </div>

          <div className="lg:col-span-9 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`rounded-lg border px-3 py-1 text-xs font-bold ${statusTone}`}>
                  {statusLabel}
                </span>
                {series.genres.map((g) => (
                  <Link
                    key={g}
                    href={`/diziler?genres=${encodeURIComponent(g)}#dizi-kesfet`}
                    className="rounded-lg border border-white/15 bg-white/5 px-3 py-1 text-xs font-semibold text-zinc-200 transition hover:border-amber-400/50 hover:text-amber-300"
                  >
                    {g}
                  </Link>
                ))}
              </div>

              <div>
                <h1 className="font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                  {series.title}
                </h1>
                {series.originalTitle !== series.title && (
                  <p className="mt-1 text-sm text-zinc-400">
                    Orijinal Adı: {series.originalTitle}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-4 text-sm text-zinc-300">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-amber-400" />
                  {formatSeriesSpan(series)}
                </span>
                {series.seasonsCount && (
                  <span className="inline-flex items-center gap-1.5 font-semibold text-indigo-300">
                    <Layers className="h-4 w-4" />
                    {series.seasonsCount} Sezon
                    {series.episodesCount ? ` • ${series.episodesCount} Bölüm` : ""}
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-amber-400" />
                  ~{series.runtime} dk/bölüm
                </span>
                {creatorNames.length > 0 && (
                  <span>
                    Yaratıcı / Yönetmen:{" "}
                    {creatorNames.map((dir, i) => (
                      <React.Fragment key={dir}>
                        {i > 0 && ", "}
                        <Link
                          href={`/kisi/${encodeURIComponent(dir)}`}
                          className="font-bold text-white transition hover:text-amber-400 hover:underline"
                        >
                          {dir}
                        </Link>
                      </React.Fragment>
                    ))}
                  </span>
                )}
              </div>

              <p className="max-w-3xl text-sm leading-relaxed text-zinc-200 sm:text-base">
                {series.overview}
              </p>

              <MovieDetailActions movie={series} />
            </div>

            {/* Puan & Bitirme Süresi Paneli */}
            <div className="grid grid-cols-2 gap-3 pt-4 sm:grid-cols-4">
              <div className="rounded-2xl border border-[#F5C518]/30 bg-[#F5C518]/10 p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#F5C518]">
                  IMDb Puanı
                </p>
                <p className="mt-1 flex items-center gap-1.5 text-2xl font-extrabold text-white">
                  <Star className="h-5 w-5 fill-[#F5C518] text-[#F5C518]" />
                  {series.imdbRating.toFixed(1)}
                  <span className="text-xs font-normal text-zinc-400">/10</span>
                </p>
                <p className="mt-0.5 text-[11px] text-zinc-400">
                  {formatVotes(series.imdbVotes)} oy
                </p>
              </div>

              <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/10 p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                  FilmRehberi Topluluğu
                </p>
                <p className="mt-1 text-2xl font-extrabold text-white">
                  {series.communityRating > 0 ? series.communityRating.toFixed(1) : "—"}
                  {series.communityRating > 0 && (
                    <span className="text-xs font-normal text-zinc-400">/10</span>
                  )}
                </p>
                <p className="mt-0.5 text-[11px] text-zinc-400">
                  {series.commentCount} yorum
                </p>
              </div>

              <div className="rounded-2xl border border-indigo-500/25 bg-indigo-500/10 p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-300">
                  Sezon &amp; Bölüm
                </p>
                <p className="mt-1 text-2xl font-extrabold text-white">
                  {series.seasonsCount ?? 1}
                  <span className="ml-1 text-xs font-normal text-zinc-300">Sezon</span>
                </p>
                <p className="mt-0.5 text-[11px] text-zinc-400">
                  {series.episodesCount ? `${series.episodesCount} toplam bölüm` : "Bölüm bilgisi"}
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3.5">
                <p className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-sky-300">
                  <Timer className="h-3.5 w-3.5" />
                  Bitirme Süresi
                </p>
                <p className="mt-1 text-2xl font-extrabold text-white">
                  {totalHours ? `${totalHours} sa` : "—"}
                </p>
                <p className="mt-0.5 text-[11px] text-zinc-400">
                  {daysAtTwoPerDay
                    ? `Günde 2 bölüm: ~${daysAtTwoPerDay} gün`
                    : "Bölüm başına ~45 dk"}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Fragman + Puan Analizi & Sağ Künye */}
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8 space-y-6">
          <InlineTrailerPlayer
            movieId={series.id}
            title={series.title}
            originalTitle={series.originalTitle}
            releaseYear={series.releaseYear}
            trailers={series.trailers}
            backdropUrl={series.backdropUrl || series.posterUrl}
          />

          <RatingBreakdown
            imdbRating={series.imdbRating}
            imdbVotes={series.imdbVotes}
            communityRating={series.communityRating}
            commentCount={series.commentCount}
            distribution={ratingDistribution}
          />
        </div>

        <aside className="lg:col-span-4 space-y-5">
          {/* Yayın Platformu */}
          <div className="rounded-3xl border border-white/10 bg-[#121218] p-5 space-y-3">
            <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-zinc-300">
              <Tv className="h-4 w-4 text-emerald-400" />
              Nerede İzlenir?
            </h2>
            {series.providers.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {series.providers.map((p) => (
                  <span
                    key={p}
                    className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-200"
                  >
                    {p}
                  </span>
                ))}
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                <a
                  href={`https://www.justwatch.com/tr/arama?q=${encodeURIComponent(series.originalTitle)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/20"
                >
                  JustWatch TR →
                </a>
                {series.imdbId && (
                  <a
                    href={`https://www.imdb.com/title/${series.imdbId}/`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-xl border border-[#F5C518]/30 bg-[#F5C518]/10 px-3 py-1.5 text-xs font-semibold text-[#F5C518] transition hover:bg-[#F5C518]/20"
                  >
                    IMDb Dizi Sayfası →
                  </a>
                )}
              </div>
            )}
          </div>

          {/* İnteraktif İzleme & Bitirme Planlayıcısı */}
          <BingePlannerCard
            seasonsCount={series.seasonsCount ?? null}
            episodesCount={series.episodesCount ?? null}
            episodeRuntime={series.runtime}
          />

          <WatchGuideCard movie={series} />

          {/* Oyuncu Kadrosu */}
          <div className="rounded-3xl border border-white/10 bg-[#121218] p-5 space-y-3">
            <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-zinc-300">
              <Users className="h-4 w-4 text-amber-400" />
              {series.cast.length > 0 ? "Oyuncu Kadrosu" : "Dizi Künyesi"}
            </h2>
            {series.cast.length > 0 ? (
              <ul className="space-y-2">
                {series.cast.map((actor, idx) => (
                  <li key={actor.name}>
                    <Link
                      href={`/kisi/${encodeURIComponent(actor.name)}`}
                      className="group flex items-center gap-3 rounded-2xl border border-white/5 bg-white/[0.02] p-2.5 transition hover:border-amber-400/35 hover:bg-white/[0.06]"
                    >
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ring-1 ${
                          AVATAR_TONES[idx % AVATAR_TONES.length]
                        }`}
                      >
                        {getActorInitials(actor.name)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-bold text-white transition group-hover:text-amber-300">
                          {actor.name}
                        </p>
                        <p className="truncate text-[11px] text-zinc-400">
                          {actor.character}
                        </p>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <ul className="divide-y divide-white/5 text-xs">
                <li className="flex items-center justify-between py-2.5">
                  <span className="text-zinc-400">Orijinal Adı</span>
                  <span className="font-semibold text-white text-right">{series.originalTitle}</span>
                </li>
                <li className="flex items-center justify-between py-2.5">
                  <span className="text-zinc-400">Yayın Dönemi</span>
                  <span className="font-semibold text-white">{formatSeriesSpan(series)}</span>
                </li>
                <li className="flex items-center justify-between py-2.5">
                  <span className="text-zinc-400">Bölüm Süresi</span>
                  <span className="font-semibold text-white">~{series.runtime} dk</span>
                </li>
                {series.imdbId && (
                  <li className="flex items-center justify-between py-2.5">
                    <span className="text-zinc-400">IMDb Kodu</span>
                    <span className="font-mono text-amber-300">{series.imdbId}</span>
                  </li>
                )}
              </ul>
            )}
          </div>
        </aside>
      </div>

      {/* Yorumlar */}
      <CommentSection
        movieId={series.id}
        initialComments={initialComments}
        mediaType="series"
      />

      {/* Yaratıcının / Yönetmenin Diğer Yapımları */}
      {creatorWorks.length > 0 && (
        <section className="space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-xl font-extrabold text-white">
              <Tv className="h-5 w-5 text-indigo-400" />
              {series.director} İmzalı Diğer Yapımlar
            </h2>
            <Link
              href={`/kisi/${encodeURIComponent(creatorNames[0] ?? series.director)}`}
              className="text-xs font-semibold text-amber-400 hover:text-amber-300"
            >
              Tüm Filmografiyi Gör →
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {creatorWorks.map((cw) => (
              <MovieCard key={`cw-${cw.id}`} movie={cw} />
            ))}
          </div>
        </section>
      )}

      {/* Benzer Diziler */}
      {similarSeries.length > 0 && (
        <section className="space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-xl font-extrabold text-white">
              <Sparkles className="h-5 w-5 text-amber-400" />
              Bunu Sevenler Şu Dizileri de İzledi
            </h2>
            <Link
              href="/diziler"
              className="text-xs font-semibold text-amber-400 hover:text-amber-300"
            >
              Tüm Dizileri Keşfet →
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {similarSeries.map((sim) => (
              <MovieCard key={sim.id} movie={sim} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
