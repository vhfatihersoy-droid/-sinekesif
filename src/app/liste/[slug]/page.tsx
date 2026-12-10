import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeft, Layers, Star, Clock, User } from "lucide-react";
import { prisma } from "@/lib/db";
import { mapCacheToDTO } from "@/lib/services/movie-service";
import { MovieCard } from "@/components/movies/MovieCard";
import { CinemaStatsCard } from "@/components/profile/CinemaStatsCard";
import { getSiteUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const list = await prisma.customList.findUnique({
    where: { slug },
    include: { user: { select: { username: true } }, _count: { select: { items: true } } },
  });
  if (!list || !list.isPublic) return { title: "Liste Bulunamadı" };
  const canonical = `${getSiteUrl()}/liste/${list.slug}`;
  return {
    title: `${list.title} — @${list.user.username} Film Listesi`,
    description:
      list.description ||
      `@${list.user.username} tarafından hazırlanan ${list._count.items} filmlik FilmRehberi özel seçkisi.`,
    alternates: { canonical },
  };
}

export default async function PublicCustomListPage({ params }: PageProps) {
  const { slug } = await params;
  const list = await prisma.customList.findUnique({
    where: { slug },
    include: {
      user: { select: { username: true } },
      items: {
        orderBy: { createdAt: "desc" },
        include: { movie: true },
      },
    },
  });

  if (!list || !list.isPublic) notFound();

  const movies = list.items.map((it) => mapCacheToDTO(it.movie));
  const avgImdb =
    movies.length > 0
      ? (movies.reduce((s, m) => s + m.imdbRating, 0) / movies.length).toFixed(1)
      : "—";
  const totalMinutes = movies.reduce((s, m) => s + (m.runtime || 110), 0);

  return (
    <div className="space-y-8">
      <Link
        href="/listelerim"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-400 transition hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        Listelerime Dön
      </Link>

      <header className="rounded-3xl border border-white/10 bg-gradient-to-br from-[#191522] via-[#121218] to-[#0e0e14] p-6 sm:p-8 space-y-4 shadow-2xl">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/35 bg-rose-500/15 px-3 py-1 text-xs font-bold text-rose-300">
          <Layers className="h-3.5 w-3.5" />
          Üye Seçkisi
        </span>
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          {list.title}
        </h1>
        {list.description && (
          <p className="max-w-2xl text-sm leading-relaxed text-zinc-300">
            {list.description}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-zinc-300">
          <Link
            href={`/profil/${encodeURIComponent(list.user.username)}`}
            className="inline-flex items-center gap-1.5 font-bold text-amber-400 hover:underline"
          >
            <User className="h-3.5 w-3.5" />
            @{list.user.username}
          </Link>
          <span>•</span>
          <span>{movies.length} film</span>
          <span>•</span>
          <span className="inline-flex items-center gap-1 font-bold text-[#F5C518]">
            <Star className="h-3.5 w-3.5 fill-[#F5C518]" />
            Ortalama {avgImdb} IMDb
          </span>
          <span>•</span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5 text-zinc-400" />
            {Math.floor(totalMinutes / 60)} sa {totalMinutes % 60} dk
          </span>
        </div>
      </header>

      {movies.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-white/15 bg-[#121218]/60 p-12 text-center text-sm text-zinc-400">
          Bu listeye henüz film eklenmemiş.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {movies.map((m) => (
              <MovieCard key={m.id} movie={m} />
            ))}
          </div>
          <CinemaStatsCard movies={movies} title="Bu Listenin Sinema DNA'sı" />
        </>
      )}
    </div>
  );
}
