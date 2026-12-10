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
  Award,
  Sparkles,
} from "lucide-react";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { getMovieById, getSimilarMovies, mapCacheToDTO } from "@/lib/services/movie-service";
import { formatRuntime, formatVotes } from "@/lib/utils";
import { MoviePoster } from "@/components/movies/MoviePoster";
import { MovieDetailActions } from "@/components/movies/MovieDetailActions";
import { InlineTrailerPlayer } from "@/components/movies/InlineTrailerPlayer";
import { RatingBreakdown } from "@/components/movies/RatingBreakdown";
import { StickyMovieBar } from "@/components/movies/StickyMovieBar";
import { PosterLightbox } from "@/components/movies/PosterLightbox";
import { WatchGuideCard } from "@/components/movies/WatchGuideCard";
import { CommentSection } from "@/components/comments/CommentSection";
import { MovieCard } from "@/components/movies/MovieCard";
import {
  buildBreadcrumbJsonLd,
  buildMovieJsonLd,
  getSiteUrl,
  serializeJsonLd,
} from "@/lib/seo";
import type { CommentDTO } from "@/types/movie";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ id: string }>;
}

const getCachedMovieById = cache(async (movieId: number) => getMovieById(movieId));

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const movieId = parseInt(id, 10);
  if (!Number.isFinite(movieId)) {
    return { title: "Film Bulunamadı" };
  }
  const movie = await getCachedMovieById(movieId);
  if (!movie) {
    return { title: "Film Bulunamadı" };
  }

  const canonical = `${getSiteUrl()}/film/${movie.id}`;

  return {
    title: `${movie.title} (${movie.releaseYear}) — IMDb ${movie.imdbRating.toFixed(1)}`,
    description: movie.overview,
    alternates: { canonical },
    openGraph: {
      title: `${movie.title} (${movie.releaseYear}) | FilmRehberi`,
      description: movie.overview,
      url: canonical,
      images: movie.backdropUrl
        ? [{ url: movie.backdropUrl }]
        : movie.posterUrl
          ? [{ url: movie.posterUrl }]
          : undefined,
      type: "video.movie",
    },
  };
}

function getGenreAtmosphere(genres: string[]): {
  halo: string;
  tint: string;
  border: string;
} {
  const primary = genres[0] ?? "";
  if (primary === "Bilim Kurgu" || primary === "Fantastik") {
    return {
      halo: "from-cyan-500/35 via-indigo-500/25 to-purple-500/30",
      tint: "from-cyan-950/30 via-[#121218]/85 to-[#121218]/50",
      border: "border-cyan-500/20",
    };
  }
  if (primary === "Korku" || primary === "Gerilim" || primary === "Suç") {
    return {
      halo: "from-rose-700/40 via-red-600/25 to-zinc-700/20",
      tint: "from-rose-950/35 via-[#121218]/85 to-[#121218]/50",
      border: "border-rose-500/20",
    };
  }
  if (primary === "Komedi" || primary === "Animasyon" || primary === "Macera") {
    return {
      halo: "from-amber-500/35 via-orange-500/25 to-rose-500/20",
      tint: "from-amber-950/25 via-[#121218]/85 to-[#121218]/50",
      border: "border-amber-400/20",
    };
  }
  if (primary === "Romantik" || primary === "Dram" || primary === "Tarih") {
    return {
      halo: "from-amber-400/30 via-rose-500/20 to-purple-500/20",
      tint: "from-amber-950/20 via-[#121218]/85 to-[#121218]/50",
      border: "border-amber-400/15",
    };
  }
  return {
    halo: "from-rose-600/30 via-amber-400/20 to-indigo-500/20",
    tint: "from-[#121218] via-[#121218]/85 to-[#121218]/50",
    border: "border-white/10",
  };
}

function getActorInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

const AVATAR_TONES = [
  "bg-rose-500/20 text-rose-200 ring-rose-500/30",
  "bg-amber-500/20 text-amber-200 ring-amber-400/30",
  "bg-emerald-500/20 text-emerald-200 ring-emerald-500/30",
  "bg-sky-500/20 text-sky-200 ring-sky-400/30",
  "bg-purple-500/20 text-purple-200 ring-purple-400/30",
];

export default async function MovieDetailPage({ params }: PageProps) {
  const { id } = await params;
  const movieId = parseInt(id, 10);
  if (!Number.isFinite(movieId)) notFound();

  const movie = await getCachedMovieById(movieId);
  if (!movie) notFound();

  const [similarMovies, sessionUser, directorRows, ratingGroups] = await Promise.all([
    getSimilarMovies(movie),
    getSessionUser(),
    movie.director && movie.director !== "IMDb Kayıtlı" && movie.director !== "Bilinmiyor"
      ? prisma.movieCache.findMany({
          where: {
            director: movie.director,
            id: { not: movie.id },
            posterUrl: { not: "" },
          },
          orderBy: { imdbRating: "desc" },
          take: 4,
        })
      : Promise.resolve([]),
    prisma.comment.groupBy({
      by: ["rating"],
      where: {
        movieId: movie.id,
        parentId: null,
        isHidden: false,
        rating: { not: null },
      },
      _count: { id: true },
    }),
  ]);

  const ratingDistribution = ratingGroups
    .filter((g): g is typeof g & { rating: number } => typeof g.rating === "number")
    .map((g) => ({ rating: g.rating, count: g._count.id }));

  const directorMovies = directorRows.map(mapCacheToDTO);

  const rootComments = await prisma.comment.findMany({
    where: { movieId: movie.id, parentId: null, isHidden: false },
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

  const movieJsonLd = buildMovieJsonLd(movie, initialComments);
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "Ana Sayfa", path: "/" },
    { name: movie.title, path: `/film/${movie.id}` },
  ]);

  const directorNames =
    movie.director &&
    movie.director !== "IMDb Kayıtlı" &&
    movie.director !== "Bilinmiyor"
      ? movie.director
          .split(",")
          .map((d) => d.trim())
          .filter(Boolean)
      : [];

  const atmosphere = getGenreAtmosphere(movie.genres);

  return (
    <div className="space-y-10">
      <StickyMovieBar movie={movie} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(movieJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd) }}
      />
      {/* Geri Dön */}
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-400 transition hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        Tüm Filmlere Dön
      </Link>

      {/* Sinematik Film Başlık Kartı (Türe Göre Dinamik Atmosfer) */}
      <section className={`relative overflow-hidden rounded-3xl border ${atmosphere.border} bg-[#121218] shadow-2xl`}>
        <div className="absolute inset-0">
          <MoviePoster
            src={movie.backdropUrl || movie.posterUrl}
            alt={movie.title}
            className="h-full w-full object-cover opacity-30"
          />
          <div className={`absolute inset-0 bg-gradient-to-t ${atmosphere.tint}`} />
        </div>

        <div className="relative z-10 grid gap-8 p-6 sm:p-10 lg:grid-cols-12">
          {/* Sol Poster + Ambient Halo + Tam Ekran Lightbox */}
          <div className="lg:col-span-3 flex justify-center lg:justify-start">
            <PosterLightbox
              src={movie.posterUrl}
              alt={movie.title}
              year={movie.releaseYear}
              haloClass={atmosphere.halo}
            />
          </div>

          {/* Sağ Bilgiler */}
          <div className="lg:col-span-9 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                {movie.genres.map((g) => (
                  <Link
                    key={g}
                    href={`/?genres=${encodeURIComponent(g)}#kesfet`}
                    className="rounded-lg border border-white/15 bg-white/5 px-3 py-1 text-xs font-semibold text-zinc-200 transition hover:border-amber-400/50 hover:text-amber-300"
                  >
                    {g}
                  </Link>
                ))}
              </div>

              <div>
                <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                  {movie.title}
                </h1>
                {movie.originalTitle !== movie.title && (
                  <p className="mt-1 text-sm text-zinc-400">
                    Orijinal Adı: {movie.originalTitle}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-4 text-sm text-zinc-300">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-amber-400" />
                  {movie.releaseYear}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-amber-400" />
                  {formatRuntime(movie.runtime)}
                </span>
                {directorNames.length > 0 && (
                  <span>
                    Yönetmen:{" "}
                    {directorNames.map((dir, i) => (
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
                {movie.overview}
              </p>

              {/* Aksiyon Butonları */}
              <MovieDetailActions movie={movie} />
            </div>

            {/* Puan Karşılaştırma Paneli */}
            <div className="grid grid-cols-2 gap-3 pt-4 sm:grid-cols-4">
              <div className="rounded-2xl border border-[#F5C518]/30 bg-[#F5C518]/10 p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#F5C518]">
                  IMDb Puanı
                </p>
                <p className="mt-1 flex items-center gap-1.5 text-2xl font-extrabold text-white">
                  <Star className="h-5 w-5 fill-[#F5C518] text-[#F5C518]" />
                  {movie.imdbRating.toFixed(1)}
                  <span className="text-xs font-normal text-zinc-400">/10</span>
                </p>
                <p className="mt-0.5 text-[11px] text-zinc-400">
                  {formatVotes(movie.imdbVotes)} oy
                </p>
              </div>

              <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/10 p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                  FilmRehberi Topluluğu
                </p>
                <p className="mt-1 text-2xl font-extrabold text-white">
                  {movie.communityRating > 0
                    ? movie.communityRating.toFixed(1)
                    : "—"}
                  {movie.communityRating > 0 && (
                    <span className="text-xs font-normal text-zinc-400">/10</span>
                  )}
                </p>
                <p className="mt-0.5 text-[11px] text-zinc-400">
                  {movie.commentCount} yorum
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
                  TMDB Skoru
                </p>
                <p className="mt-1 text-2xl font-extrabold text-white">
                  {movie.tmdbRating.toFixed(1)}
                  <span className="text-xs font-normal text-zinc-400">/10</span>
                </p>
                <p className="mt-0.5 text-[11px] text-zinc-400">Küresel ortalama</p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-purple-300 flex items-center gap-1">
                  <Award className="h-3.5 w-3.5" />
                  Metacritic
                </p>
                <p className="mt-1 text-2xl font-extrabold text-white">
                  {movie.metacriticScore ?? "—"}
                  {movie.metacriticScore && (
                    <span className="text-xs font-normal text-zinc-400">/100</span>
                  )}
                </p>
                <p className="mt-0.5 text-[11px] text-zinc-400">Eleştirmen skoru</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Fragman & Puan Analizi + Kadro & Platformlar */}
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8 space-y-6">
          <InlineTrailerPlayer
            movieId={movie.id}
            title={movie.title}
            originalTitle={movie.originalTitle}
            releaseYear={movie.releaseYear}
            trailers={movie.trailers}
            backdropUrl={movie.backdropUrl || movie.posterUrl}
          />

          <RatingBreakdown
            imdbRating={movie.imdbRating}
            imdbVotes={movie.imdbVotes}
            communityRating={movie.communityRating}
            commentCount={movie.commentCount}
            distribution={ratingDistribution}
          />
        </div>

        <aside className="lg:col-span-4 space-y-5">
          {/* İzleme Platformları */}
          <div className="rounded-3xl border border-white/10 bg-[#121218] p-5 space-y-3">
            <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-zinc-300">
              <Tv className="h-4 w-4 text-emerald-400" />
              Nerede İzlenir?
            </h2>
            {movie.providers.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {movie.providers.map((p) => (
                  <span
                    key={p}
                    className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-200"
                  >
                    {p}
                  </span>
                ))}
              </div>
            ) : (
              <div className="space-y-2.5">
                <p className="text-xs text-zinc-400">
                  Türkiye dijital yayın haklarını anlık kontrol et:
                </p>
                <div className="flex flex-wrap gap-2">
                  <a
                    href={`https://www.justwatch.com/tr/arama?q=${encodeURIComponent(movie.originalTitle)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/20"
                  >
                    JustWatch TR →
                  </a>
                  {movie.imdbId && (
                    <a
                      href={`https://www.imdb.com/title/${movie.imdbId}/`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-xl border border-[#F5C518]/30 bg-[#F5C518]/10 px-3 py-1.5 text-xs font-semibold text-[#F5C518] transition hover:bg-[#F5C518]/20"
                    >
                      IMDb Yayın Bilgisi →
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* İzleme Rehberi & Atmosfer */}
          <WatchGuideCard movie={movie} />

          {/* Oyuncu Kadrosu & Teknik Künye */}
          <div className="rounded-3xl border border-white/10 bg-[#121218] p-5 space-y-3">
            <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-zinc-300">
              <Users className="h-4 w-4 text-amber-400" />
              {movie.cast.length > 0 ? "Oyuncu Kadrosu" : "Film Künyesi"}
            </h2>
            {movie.cast.length > 0 ? (
              <ul className="space-y-2">
                {movie.cast.map((actor, idx) => (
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
                {directorNames.length > 0 && (
                  <li className="flex items-center justify-between py-2.5">
                    <span className="text-zinc-400">Yönetmen</span>
                    <span className="font-semibold text-white text-right">
                      {directorNames.map((dir, i) => (
                        <React.Fragment key={dir}>
                          {i > 0 && ", "}
                          <Link
                            href={`/kisi/${encodeURIComponent(dir)}`}
                            className="transition hover:text-amber-400 hover:underline"
                          >
                            {dir}
                          </Link>
                        </React.Fragment>
                      ))}
                    </span>
                  </li>
                )}
                <li className="flex items-center justify-between py-2.5">
                  <span className="text-zinc-400">Orijinal Adı</span>
                  <span className="font-semibold text-white text-right">{movie.originalTitle}</span>
                </li>
                <li className="flex items-center justify-between py-2.5">
                  <span className="text-zinc-400">Vizyon Yılı</span>
                  <span className="font-semibold text-white">{movie.releaseYear}</span>
                </li>
                <li className="flex items-center justify-between py-2.5">
                  <span className="text-zinc-400">Süre</span>
                  <span className="font-semibold text-white">{formatRuntime(movie.runtime)}</span>
                </li>
                {movie.imdbId && (
                  <li className="flex items-center justify-between py-2.5">
                    <span className="text-zinc-400">IMDb Kodu</span>
                    <span className="font-mono text-amber-300">{movie.imdbId}</span>
                  </li>
                )}
              </ul>
            )}
          </div>
        </aside>
      </div>

      {/* Yorumlar ve Değerlendirmeler */}
      <CommentSection movieId={movie.id} initialComments={initialComments} />

      {/* Yönetmenin Diğer Filmleri */}
      {directorMovies.length > 0 && (
        <section className="space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-xl font-extrabold text-white">
              <Award className="h-5 w-5 text-rose-500" />
              {movie.director} Yönetmenliğindeki Diğer Filmler
            </h2>
            <Link
              href={`/kisi/${encodeURIComponent(directorNames[0] ?? movie.director)}`}
              className="text-xs font-semibold text-amber-400 hover:text-amber-300"
            >
              Tüm Filmografiyi Gör →
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {directorMovies.map((dm) => (
              <MovieCard key={`dir-${dm.id}`} movie={dm} />
            ))}
          </div>
        </section>
      )}

      {/* Benzer Film Önerileri */}
      {similarMovies.length > 0 && (
        <section className="space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-xl font-extrabold text-white">
              <Sparkles className="h-5 w-5 text-amber-400" />
              Bunu Sevenler Şunları da İzledi
            </h2>
            <Link
              href="/ne-izlesem"
              className="text-xs font-semibold text-amber-400 hover:text-amber-300"
            >
              Kişisel Tavsiye Al →
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {similarMovies.map((sim) => (
              <MovieCard key={sim.id} movie={sim} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
