import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeft, Star, Clock, Film, Sparkles } from "lucide-react";
import { prisma } from "@/lib/db";
import { getCollectionBySlug, EDITORIAL_COLLECTIONS } from "@/lib/collections";
import { mapCacheToDTO } from "@/lib/services/movie-service";
import { MovieCard } from "@/components/movies/MovieCard";
import { formatRuntime } from "@/lib/utils";
import {
  buildBreadcrumbJsonLd,
  buildCollectionJsonLd,
  getSiteUrl,
  serializeJsonLd,
} from "@/lib/seo";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const col = getCollectionBySlug(slug);
  if (!col) return { title: "Koleksiyon Bulunamadı" };
  const canonical = `${getSiteUrl()}/koleksiyonlar/${col.slug}`;
  return {
    title: `${col.title} — Film Koleksiyonu`,
    description: col.description,
    alternates: { canonical },
    openGraph: {
      title: `${col.title} | FilmRehberi`,
      description: col.description,
      url: canonical,
      type: "website",
    },
  };
}

export default async function KoleksiyonDetayPage({ params }: PageProps) {
  const { slug } = await params;
  const col = getCollectionBySlug(slug);
  if (!col) notFound();

  const rows = await prisma.movieCache.findMany({
    where: { id: { in: col.movieIds } },
  });

  const byId = new Map(rows.map((r) => [r.id, mapCacheToDTO(r)]));
  const movies = col.movieIds
    .map((id) => byId.get(id))
    .filter((m): m is NonNullable<typeof m> => Boolean(m));

  const avgImdb =
    movies.length > 0
      ? (
          movies.reduce((sum, m) => sum + m.imdbRating, 0) / movies.length
        ).toFixed(1)
      : "—";
  const totalMinutes = movies.reduce((sum, m) => sum + m.runtime, 0);

  const otherCollections = EDITORIAL_COLLECTIONS.filter(
    (c) => c.slug !== col.slug
  ).slice(0, 3);

  const collectionJsonLd = buildCollectionJsonLd(col, movies);
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "Ana Sayfa", path: "/" },
    { name: "Koleksiyonlar", path: "/koleksiyonlar" },
    { name: col.title, path: `/koleksiyonlar/${col.slug}` },
  ]);

  return (
    <div className="space-y-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(collectionJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd) }}
      />
      <Link
        href="/koleksiyonlar"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-400 transition hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        Tüm Koleksiyonlara Dön
      </Link>

      {/* Koleksiyon Başlık Kartı */}
      <section
        className={`rounded-3xl border border-white/10 bg-gradient-to-br ${col.accent} p-7 sm:p-10 shadow-2xl space-y-6`}
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full border border-white/15 bg-black/40 px-3 py-1 text-xs font-bold text-amber-300">
            {col.badge}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-black/40 px-3 py-1 text-xs font-semibold text-zinc-200">
            <Film className="h-3.5 w-3.5 text-rose-400" />
            {movies.length} Film
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#F5C518]/15 px-3 py-1 text-xs font-bold text-[#F5C518]">
            <Star className="h-3.5 w-3.5 fill-[#F5C518]" />
            Ortalama IMDb {avgImdb}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-black/40 px-3 py-1 text-xs font-semibold text-zinc-300">
            <Clock className="h-3.5 w-3.5 text-sky-400" />
            Toplam {formatRuntime(totalMinutes)}
          </span>
        </div>

        <div className="space-y-2 max-w-3xl">
          <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
            {col.title}
          </h1>
          <p className="text-base font-medium text-zinc-200">{col.subtitle}</p>
          <p className="text-sm leading-relaxed text-zinc-300">
            {col.description}
          </p>
        </div>

        <div className="rounded-2xl border border-amber-400/25 bg-black/35 p-4 backdrop-blur-md">
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-400">
            <Sparkles className="h-3.5 w-3.5" />
            Editör Notu
          </p>
          <p className="mt-1 text-sm text-zinc-200">{col.curatorNote}</p>
        </div>
      </section>

      {/* Koleksiyon Filmleri */}
      <section className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {movies.map((movie) => (
          <MovieCard key={movie.id} movie={movie} />
        ))}
      </section>

      {/* Diğer Koleksiyonlar */}
      <section className="space-y-4 border-t border-white/10 pt-8">
        <h2 className="text-lg font-extrabold text-white">
          Diğer Editör Seçkileri
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          {otherCollections.map((other) => (
            <Link
              key={other.slug}
              href={`/koleksiyonlar/${other.slug}`}
              className="rounded-2xl border border-white/10 bg-[#121218] p-5 transition hover:border-amber-400/40"
            >
              <span className="text-[11px] font-bold text-amber-400">
                {other.badge}
              </span>
              <h3 className="mt-1 text-base font-bold text-white">
                {other.title}
              </h3>
              <p className="mt-1 text-xs text-zinc-400 line-clamp-2">
                {other.subtitle}
              </p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
