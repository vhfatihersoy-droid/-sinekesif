"use client";

import React from "react";
import Link from "next/link";
import {
  Layers,
  BookOpen,
  MessageSquare,
  Star,
  ArrowRight,
  Play,
  Sparkles,
  AlertTriangle,
  Clock,
} from "lucide-react";
import type { MovieDTO } from "@/types/movie";
import type { CinemaGuideArticle, EditorialCollection } from "@/lib/collections";
import { useApp } from "@/components/providers/AppProvider";
import { MoviePoster } from "@/components/movies/MoviePoster";
import { formatRelativeDate, formatRuntime } from "@/lib/utils";

export interface CommunityReviewSnippet {
  id: string;
  movieId: number;
  mediaType?: string;
  movieTitle: string;
  movieYear: number;
  username: string;
  rating: number | null;
  content: string;
  isSpoiler: boolean;
  upvotesCount: number;
  createdAt: string;
}

interface EditorialShowcaseProps {
  movieOfTheDay: MovieDTO | null;
  collections: (EditorialCollection & {
    posters: { id: number; title: string; posterUrl: string; releaseYear: number }[];
    avgImdb: string;
    count: number;
  })[];
  guides: (CinemaGuideArticle & { coverUrl: string })[];
  recentReviews: CommunityReviewSnippet[];
}

export function EditorialShowcase({
  movieOfTheDay,
  collections,
  guides,
  recentReviews,
}: EditorialShowcaseProps) {
  const { openTrailer } = useApp();

  return (
    <div className="space-y-12">
      {/* 1. Editör Seçkileri & Koleksiyonlar */}
      <section className="space-y-5">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="flex items-center gap-2 text-xl font-extrabold tracking-tight text-white">
              <Layers className="h-5 w-5 text-amber-400" />
              Editör Seçkileri &amp; Koleksiyonlar
            </h2>
            <p className="text-xs text-zinc-400">
              Temaya ve ruh haline göre küratörlerimizin hazırladığı özel film listeleri.
            </p>
          </div>
          <Link
            href="/koleksiyonlar"
            className="inline-flex items-center gap-1 text-xs font-bold text-amber-400 transition hover:text-amber-300 shrink-0"
          >
            Tüm 8 Koleksiyon
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {collections.map((col) => (
            <Link
              key={col.slug}
              href={`/koleksiyonlar/${col.slug}`}
              className={`group flex flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br ${col.accent} p-4 transition duration-300 hover:-translate-y-1 hover:border-amber-400/45 hover:shadow-xl`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="rounded-full bg-black/45 px-2.5 py-0.5 font-bold text-amber-300">
                    {col.badge}
                  </span>
                  <span className="inline-flex items-center gap-1 font-bold text-[#F5C518]">
                    <Star className="h-3 w-3 fill-[#F5C518]" />
                    {col.avgImdb}
                  </span>
                </div>

                <div>
                  <h3 className="text-base font-extrabold text-white transition group-hover:text-amber-300">
                    {col.title}
                  </h3>
                  <p className="mt-1 text-xs text-zinc-400 line-clamp-2">
                    {col.subtitle}
                  </p>
                </div>

                {/* Yelpaze (Fan-Out) Sinematik Poster Dizilimi */}
                <div className="relative flex h-36 items-center justify-center pt-2">
                  {col.posters.slice(0, 3).map((p, idx) => {
                    const fanStyles = [
                      "-translate-x-9 -rotate-6 z-10 group-hover:-translate-x-12 group-hover:-rotate-12",
                      "z-20 -translate-y-1 scale-105 group-hover:-translate-y-2.5 group-hover:scale-110",
                      "translate-x-9 rotate-6 z-10 group-hover:translate-x-12 group-hover:rotate-12",
                    ][idx] ?? "";
                    return (
                      <div
                        key={p.id}
                        className={`absolute w-[74px] overflow-hidden rounded-xl border border-white/20 bg-zinc-900 shadow-xl shadow-black/70 transition-all duration-300 ${fanStyles}`}
                      >
                        <MoviePoster
                          src={p.posterUrl}
                          alt={p.title}
                          year={p.releaseYear}
                          className="aspect-[2/3] w-full object-cover"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2.5 text-[11px] text-zinc-300">
                <span>{col.count} film</span>
                <span className="font-bold text-amber-400">Keşfet →</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 2. Günün Filmi + Sinema Rehberi */}
      <section className="grid gap-6 lg:grid-cols-12">
        {/* Sol: Günün Önerisi */}
        {movieOfTheDay && (
          <div className="lg:col-span-5 flex flex-col justify-between overflow-hidden rounded-3xl border border-[#F5C518]/30 bg-gradient-to-br from-[#19150c] via-[#121218] to-[#121218] p-6 shadow-xl">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F5C518]/15 px-3 py-1 text-xs font-bold text-[#F5C518]">
                  <Sparkles className="h-3.5 w-3.5" />
                  Günün Film Önerisi
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#F5C518]">
                  <Star className="h-3.5 w-3.5 fill-[#F5C518]" />
                  {movieOfTheDay.imdbRating.toFixed(1)} IMDb
                </span>
              </div>

              <div className="flex gap-4">
                <Link
                  href={`/film/${movieOfTheDay.id}`}
                  className="w-28 shrink-0 overflow-hidden rounded-xl border border-white/15 shadow-lg"
                >
                  <MoviePoster
                    src={movieOfTheDay.posterUrl}
                    alt={movieOfTheDay.title}
                    year={movieOfTheDay.releaseYear}
                    className="aspect-[2/3] w-full object-cover"
                  />
                </Link>
                <div className="min-w-0 space-y-2">
                  <Link
                    href={`/film/${movieOfTheDay.id}`}
                    className="block text-xl font-extrabold text-white hover:text-amber-300 transition"
                  >
                    {movieOfTheDay.title}
                  </Link>
                  <p className="text-xs text-zinc-400">
                    {movieOfTheDay.releaseYear} • {formatRuntime(movieOfTheDay.runtime)}
                    {movieOfTheDay.director &&
                    movieOfTheDay.director !== "IMDb Kayıtlı" &&
                    movieOfTheDay.director !== "Bilinmiyor" && (
                      <>
                        {" • "}
                        <Link
                          href={`/kisi/${encodeURIComponent(movieOfTheDay.director.split(",")[0].trim())}`}
                          className="text-zinc-300 transition hover:text-amber-300 hover:underline"
                        >
                          {movieOfTheDay.director}
                        </Link>
                      </>
                    )}
                  </p>
                  <p className="text-xs leading-relaxed text-zinc-300 line-clamp-4">
                    {movieOfTheDay.overview}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-2 border-t border-white/10 pt-4">
              <button
                type="button"
                onClick={() => openTrailer(movieOfTheDay)}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-rose-500"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                Fragmanı İzle
              </button>
              <Link
                href={`/film/${movieOfTheDay.id}`}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-bold text-zinc-100 transition hover:bg-white/10"
              >
                İncele &amp; Yorumlar
              </Link>
            </div>
          </div>
        )}

        {/* Sağ: Sinema Rehberi & Analizler */}
        <div className="lg:col-span-7 flex flex-col justify-between rounded-3xl border border-white/10 bg-[#121218] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-extrabold text-white">
                <BookOpen className="h-5 w-5 text-rose-500" />
                Sinema Rehberi &amp; Editör Yazıları
              </h2>
              <p className="text-xs text-zinc-400">
                Yönetmen dosyaları, tür analizleri ve derinlemesine incelemeler.
              </p>
            </div>
            <Link
              href="/rehber"
              className="text-xs font-bold text-amber-400 hover:text-amber-300 shrink-0"
            >
              Tüm Yazılar →
            </Link>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {guides.map((g) => (
              <Link
                key={g.slug}
                href={`/rehber/${g.slug}`}
                className="group overflow-hidden rounded-2xl border border-white/10 bg-zinc-950/70 transition hover:border-amber-400/40"
              >
                <div className="relative h-32 w-full overflow-hidden bg-zinc-900">
                  <MoviePoster
                    src={g.coverUrl}
                    alt={g.title}
                    className="h-full w-full object-cover opacity-75 transition duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-transparent to-transparent" />
                  <span className="absolute left-3 top-3 rounded-full bg-rose-600/90 px-2.5 py-0.5 text-[10px] font-bold text-white">
                    {g.category}
                  </span>
                </div>
                <div className="p-4 space-y-1.5">
                  <h3 className="line-clamp-2 text-sm font-bold text-white transition group-hover:text-amber-300">
                    {g.title}
                  </h3>
                  <p className="line-clamp-2 text-xs text-zinc-400">{g.subtitle}</p>
                  <p className="pt-1 inline-flex items-center gap-1.5 text-[11px] text-zinc-500">
                    <Clock className="h-3 w-3" />
                    {g.readMinutes} dk okuma • @{g.author}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Topluluktan Son İncelemeler */}
      {recentReviews.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-end justify-between">
            <div>
              <h2 className="flex items-center gap-2 text-xl font-extrabold tracking-tight text-white">
                <MessageSquare className="h-5 w-5 text-emerald-400" />
                Topluluktan Öne Çıkan İncelemeler
              </h2>
              <p className="text-xs text-zinc-400">
                FilmRehberi üyelerinin en çok beğenilen film ve dizi değerlendirmeleri.
              </p>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {recentReviews.map((rev) => (
              <div
                key={rev.id}
                className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#121218] p-5 space-y-3"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      href={`${
                        rev.mediaType === "SERIES" || rev.mediaType === "MINI_SERIES"
                          ? "/dizi/"
                          : "/film/"
                      }${rev.movieId}#yorumlar`}
                      className="text-sm font-extrabold text-white transition hover:text-amber-400 line-clamp-1"
                    >
                      {rev.movieTitle}{" "}
                      <span className="font-normal text-zinc-500">
                        ({rev.movieYear})
                      </span>
                    </Link>
                    {rev.rating !== null && (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-[#F5C518]/15 px-2 py-0.5 text-xs font-extrabold text-[#F5C518]">
                        <Star className="h-3 w-3 fill-[#F5C518]" />
                        {rev.rating}/10
                      </span>
                    )}
                  </div>

                  {rev.isSpoiler ? (
                    <Link
                      href={`/film/${rev.movieId}#yorumlar`}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-950/30 px-3 py-2 text-xs font-semibold text-amber-300"
                    >
                      <AlertTriangle className="h-3.5 w-3.5" />
                      Spoiler içerir — Film sayfasında oku →
                    </Link>
                  ) : (
                    <p className="text-xs leading-relaxed text-zinc-300 line-clamp-3">
                      &ldquo;{rev.content}&rdquo;
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between border-t border-white/5 pt-3 text-[11px] text-zinc-400">
                  <Link
                    href={`/profil/${encodeURIComponent(rev.username)}`}
                    className="font-bold text-zinc-200 hover:text-amber-400"
                  >
                    @{rev.username}
                  </Link>
                  <span>
                    👍 {rev.upvotesCount} • {formatRelativeDate(rev.createdAt)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
