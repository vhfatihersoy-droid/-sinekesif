import React, { cache } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import {
  ArrowLeft,
  Award,
  Calendar,
  Clapperboard,
  Film,
  Star,
  Users,
} from "lucide-react";
import { getPersonFilmography } from "@/lib/services/person-service";
import { MovieCard } from "@/components/movies/MovieCard";
import {
  buildBreadcrumbJsonLd,
  buildPersonJsonLd,
  getSiteUrl,
  serializeJsonLd,
} from "@/lib/seo";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ name: string }>;
}

const getCachedPerson = cache(async (decodedName: string) =>
  getPersonFilmography(decodedName)
);

function decodeSafe(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { name } = await params;
  const decoded = decodeSafe(name);
  const person = await getCachedPerson(decoded);

  if (!person) {
    return { title: "Kişi Bulunamadı" };
  }

  const roleText = person.roles.join(" ve ");
  const siteUrl = getSiteUrl();
  const canonical = `${siteUrl}/kisi/${encodeURIComponent(person.name)}`;

  return {
    title: `${person.name} Filmleri — ${roleText} Filmografisi`,
    description: `${person.name} (${roleText}) filmografisi: ${person.totalMovies} film, ortalama IMDb ${person.avgImdb.toFixed(1)}. En yüksek puanlı yapımları, fragmanları ve topluluk incelemeleri.`,
    alternates: { canonical },
    openGraph: {
      title: `${person.name} Filmleri | FilmRehberi`,
      description: `${person.totalMovies} film, ortalama IMDb ${person.avgImdb.toFixed(1)} puanıyla ${person.name} filmografisini keşfet.`,
      type: "profile",
      url: canonical,
      ...(person.profileUrl ? { images: [{ url: person.profileUrl }] } : {}),
    },
  };
}

export default async function PersonDetailPage({ params }: PageProps) {
  const { name } = await params;
  const decoded = decodeSafe(name);
  const person = await getCachedPerson(decoded);

  if (!person) {
    notFound();
  }

  const personJsonLd = buildPersonJsonLd(person);
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "Ana Sayfa", path: "/" },
    { name: person.name, path: `/kisi/${encodeURIComponent(person.name)}` },
  ]);

  const initials = person.name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join("");

  return (
    <div className="space-y-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(personJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd) }}
      />

      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-400 transition hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        Film Kataloğuna Dön
      </Link>

      {/* Kişi Üst Bilgi Kartı */}
      <section className="rounded-3xl border border-white/10 bg-gradient-to-br from-[#171724] via-[#121218] to-[#0e0e14] p-6 sm:p-8 shadow-2xl space-y-6">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-5">
            {person.profileUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={person.profileUrl}
                alt={person.name}
                className="h-20 w-20 rounded-2xl border border-white/15 object-cover shadow-xl"
              />
            ) : (
              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-600 to-amber-500 text-2xl font-extrabold text-white shadow-xl">
                {initials}
              </div>
            )}

            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                {person.roles.map((role) => (
                  <span
                    key={role}
                    className="inline-flex items-center gap-1 rounded-full border border-amber-400/35 bg-amber-400/10 px-3 py-0.5 text-xs font-bold text-amber-300"
                  >
                    {role === "Yönetmen" ? (
                      <Clapperboard className="h-3 w-3" />
                    ) : (
                      <Users className="h-3 w-3" />
                    )}
                    {role}
                  </span>
                ))}
                {person.yearSpan && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-xs text-zinc-300">
                    <Calendar className="h-3 w-3 text-zinc-400" />
                    {person.yearSpan}
                  </span>
                )}
              </div>

              <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                {person.name}
              </h1>

              {person.topGenres.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {person.topGenres.map((genre) => (
                    <Link
                      key={genre}
                      href={`/?genres=${encodeURIComponent(genre)}#kesfet`}
                      className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-0.5 text-xs font-medium text-zinc-300 transition hover:border-amber-400/40 hover:text-amber-300"
                    >
                      {genre}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* İstatistik Kartları */}
        <div className="grid grid-cols-2 gap-3 border-t border-white/10 pt-6 sm:grid-cols-4">
          <div className="rounded-2xl border border-white/5 bg-white/[0.03] p-4">
            <p className="flex items-center gap-1.5 text-xs text-zinc-400">
              <Film className="h-3.5 w-3.5 text-rose-400" />
              Katalogdaki Film
            </p>
            <p className="mt-1 text-2xl font-extrabold text-white">
              {person.totalMovies}
            </p>
          </div>

          <div className="rounded-2xl border border-white/5 bg-white/[0.03] p-4">
            <p className="flex items-center gap-1.5 text-xs text-zinc-400">
              <Star className="h-3.5 w-3.5 fill-[#F5C518] text-[#F5C518]" />
              Ortalama IMDb
            </p>
            <p className="mt-1 text-2xl font-extrabold text-[#F5C518]">
              {person.avgImdb > 0 ? person.avgImdb.toFixed(1) : "—"}
            </p>
          </div>

          <div className="rounded-2xl border border-white/5 bg-white/[0.03] p-4">
            <p className="flex items-center gap-1.5 text-xs text-zinc-400">
              <Clapperboard className="h-3.5 w-3.5 text-sky-400" />
              Yönetmen / Oyuncu
            </p>
            <p className="mt-1 text-lg font-extrabold text-white">
              {person.directedMovies.length} / {person.actedMovies.length}
            </p>
          </div>

          {person.bestMovie && (
            <Link
              href={`/film/${person.bestMovie.id}`}
              className="rounded-2xl border border-amber-400/20 bg-amber-400/5 p-4 transition hover:border-amber-400/50"
            >
              <p className="flex items-center gap-1.5 text-xs text-amber-300">
                <Award className="h-3.5 w-3.5" />
                En Yüksek Puanlı
              </p>
              <p className="mt-1 truncate text-sm font-bold text-white">
                {person.bestMovie.title}
              </p>
              <p className="text-[11px] text-zinc-400">
                IMDb {person.bestMovie.imdbRating.toFixed(1)} • {person.bestMovie.releaseYear}
              </p>
            </Link>
          )}
        </div>

        {/* Sık Birlikte Çalıştığı İsimler */}
        {person.collaborators.length > 0 && (
          <div className="border-t border-white/10 pt-5 space-y-2.5">
            <p className="text-xs font-bold uppercase tracking-wider text-zinc-400">
              Sık Birlikte Çalıştığı İsimler
            </p>
            <div className="flex flex-wrap gap-2">
              {person.collaborators.map((collab) => (
                <Link
                  key={collab.name}
                  href={`/kisi/${encodeURIComponent(collab.name)}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium text-zinc-200 transition hover:border-amber-400/50 hover:text-amber-300"
                >
                  <span>{collab.name}</span>
                  <span className="text-[10px] text-zinc-500">
                    ({collab.count} film)
                  </span>
                </Link>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Yönettiği Filmler */}
      {person.directedMovies.length > 0 && (
        <section className="space-y-4">
          <h2 className="flex items-center gap-2 text-xl font-extrabold text-white">
            <Clapperboard className="h-5 w-5 text-rose-500" />
            Yönettiği Filmler ({person.directedMovies.length})
          </h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {person.directedMovies.map((movie) => (
              <MovieCard key={`dir-${movie.id}`} movie={movie} />
            ))}
          </div>
        </section>
      )}

      {/* Oynadığı Filmler */}
      {person.actedMovies.length > 0 && (
        <section className="space-y-4">
          <h2 className="flex items-center gap-2 text-xl font-extrabold text-white">
            <Users className="h-5 w-5 text-amber-400" />
            Oynadığı Filmler ({person.actedMovies.length})
          </h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {person.actedMovies.map((movie) => (
              <MovieCard key={`act-${movie.id}`} movie={movie} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
