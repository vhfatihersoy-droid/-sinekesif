import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeft, Clock, User, BookOpen, Film } from "lucide-react";
import { prisma } from "@/lib/db";
import { getGuideBySlug } from "@/lib/collections";
import { mapCacheToDTO } from "@/lib/services/movie-service";
import { MoviePoster } from "@/components/movies/MoviePoster";
import { MovieCard } from "@/components/movies/MovieCard";
import { ReadingProgressBar } from "@/components/layout/ReadingProgressBar";
import {
  buildArticleJsonLd,
  buildBreadcrumbJsonLd,
  getSiteUrl,
  serializeJsonLd,
} from "@/lib/seo";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const guide = getGuideBySlug(slug);
  if (!guide) return { title: "Yazı Bulunamadı" };
  const canonical = `${getSiteUrl()}/rehber/${guide.slug}`;
  return {
    title: `${guide.title} — Sinema Rehberi`,
    description: guide.subtitle,
    alternates: { canonical },
    openGraph: {
      title: `${guide.title} | FilmRehberi`,
      description: guide.subtitle,
      type: "article",
      url: canonical,
      publishedTime: guide.publishedAt,
    },
  };
}

export default async function RehberDetayPage({ params }: PageProps) {
  const { slug } = await params;
  const guide = getGuideBySlug(slug);
  if (!guide) notFound();

  const movieRows = await prisma.movieCache.findMany({
    where: {
      id: { in: Array.from(new Set([guide.coverMovieId, ...guide.featuredMovieIds])) },
    },
  });
  const byId = new Map(movieRows.map((r) => [r.id, mapCacheToDTO(r)]));
  const cover = byId.get(guide.coverMovieId);
  const featuredMovies = guide.featuredMovieIds
    .map((id) => byId.get(id))
    .filter((m): m is NonNullable<typeof m> => Boolean(m));

  const articleJsonLd = buildArticleJsonLd(
    guide,
    cover?.backdropUrl || cover?.posterUrl || undefined
  );
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "Ana Sayfa", path: "/" },
    { name: "Sinema Rehberi", path: "/rehber" },
    { name: guide.title, path: `/rehber/${guide.slug}` },
  ]);

  return (
    <article className="mx-auto max-w-4xl space-y-10">
      <ReadingProgressBar />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(articleJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd) }}
      />
      <Link
        href="/rehber"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-400 transition hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        Tüm Sinema Rehberlerine Dön
      </Link>

      {/* Kapak ve Başlık */}
      <header className="overflow-hidden rounded-3xl border border-white/10 bg-[#121218] shadow-2xl">
        <div className="relative h-64 sm:h-80 w-full bg-zinc-900">
          <MoviePoster
            src={cover?.backdropUrl || cover?.posterUrl || ""}
            alt={guide.title}
            className="h-full w-full object-cover opacity-65"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#121218] via-[#121218]/40 to-transparent" />
          <div className="absolute bottom-6 left-6 right-6 space-y-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-600/90 px-3 py-1 text-xs font-bold text-white">
              <BookOpen className="h-3.5 w-3.5" />
              {guide.category}
            </span>
            <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-4xl">
              {guide.title}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 px-6 py-4 text-xs text-zinc-400">
          <p className="max-w-2xl text-zinc-300">{guide.subtitle}</p>
          <div className="flex items-center gap-4 shrink-0">
            <Link
              href={`/profil/${encodeURIComponent(guide.author)}`}
              className="inline-flex items-center gap-1 font-semibold text-amber-400 hover:underline"
            >
              <User className="h-3.5 w-3.5" />
              @{guide.author}
            </Link>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              {guide.readMinutes} dk okuma
            </span>
          </div>
        </div>
      </header>

      {/* Makale Metni */}
      <div className="rounded-3xl border border-white/10 bg-[#121218] p-6 sm:p-10 space-y-8">
        {guide.sections.map((section) => (
          <section key={section.heading} className="space-y-3">
            <h2 className="text-xl font-extrabold text-amber-300">
              {section.heading}
            </h2>
            {section.paragraphs.map((p, idx) => (
              <p
                key={idx}
                className="text-sm leading-7 text-zinc-200 sm:text-base sm:leading-8"
              >
                {p}
              </p>
            ))}
          </section>
        ))}
      </div>

      {/* Yazıda Geçen Filmler */}
      {featuredMovies.length > 0 && (
        <section className="space-y-4">
          <h2 className="flex items-center gap-2 text-xl font-extrabold text-white">
            <Film className="h-5 w-5 text-rose-500" />
            Bu Rehberde Geçen Filmler
          </h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            {featuredMovies.map((movie) => (
              <MovieCard key={movie.id} movie={movie} />
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
