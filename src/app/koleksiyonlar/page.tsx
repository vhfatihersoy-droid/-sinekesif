import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { Layers, ArrowRight, Star } from "lucide-react";
import { prisma } from "@/lib/db";
import { EDITORIAL_COLLECTIONS } from "@/lib/collections";
import { MoviePoster } from "@/components/movies/MoviePoster";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Editör Seçkileri ve Film Koleksiyonları",
  description:
    "Ruh haline, türe ve temaya göre özenle hazırlanmış küratörlü film listeleri ve koleksiyonları.",
};

export default async function KoleksiyonlarPage() {
  const allIds = Array.from(
    new Set(EDITORIAL_COLLECTIONS.flatMap((c) => c.movieIds))
  );

  const movies = await prisma.movieCache.findMany({
    where: { id: { in: allIds } },
    select: {
      id: true,
      title: true,
      posterUrl: true,
      releaseYear: true,
      imdbRating: true,
    },
  });

  const movieMap = new Map(movies.map((m) => [m.id, m]));

  return (
    <div className="space-y-10">
      <div className="max-w-3xl space-y-3">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-400/10 px-3.5 py-1 text-xs font-bold text-amber-300">
          <Layers className="h-3.5 w-3.5" />
          Küratör Koleksiyonları
        </span>
        <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          Editör Seçkileri &amp; Tematik Listeler
        </h1>
        <p className="text-sm text-zinc-400 sm:text-base">
          Ne izleyeceğine karar veremediğinde tek tek aramak yerine sinema
          editörlerimizin temalara göre derlediği özel koleksiyonlara göz at.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {EDITORIAL_COLLECTIONS.map((col) => {
          const items = col.movieIds
            .map((id) => movieMap.get(id))
            .filter((m): m is NonNullable<typeof m> => Boolean(m));

          const avgImdb =
            items.length > 0
              ? (
                  items.reduce((acc, m) => acc + m.imdbRating, 0) / items.length
                ).toFixed(1)
              : "8.0";

          return (
            <Link
              key={col.slug}
              href={`/koleksiyonlar/${col.slug}`}
              className={`group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br ${col.accent} p-6 transition duration-300 hover:-translate-y-1 hover:border-amber-400/40 hover:shadow-2xl`}
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full border border-white/15 bg-black/40 px-3 py-1 text-[11px] font-bold text-amber-300">
                    {col.badge}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-lg bg-black/50 px-2.5 py-1 text-xs font-bold text-[#F5C518]">
                    <Star className="h-3.5 w-3.5 fill-[#F5C518]" />
                    Ort. {avgImdb} IMDb
                  </span>
                </div>

                <div>
                  <h2 className="text-2xl font-extrabold text-white transition group-hover:text-amber-300">
                    {col.title}
                  </h2>
                  <p className="mt-1 text-xs font-medium text-zinc-300">
                    {col.subtitle}
                  </p>
                </div>

                <p className="text-xs leading-relaxed text-zinc-400 line-clamp-2">
                  {col.description}
                </p>

                {/* Afiş Kolajı */}
                <div className="grid grid-cols-5 gap-2 pt-2">
                  {items.slice(0, 5).map((m) => (
                    <div
                      key={m.id}
                      className="overflow-hidden rounded-xl border border-white/15 bg-zinc-900 shadow-lg"
                    >
                      <MoviePoster
                        src={m.posterUrl}
                        alt={m.title}
                        year={m.releaseYear}
                        className="aspect-[2/3] w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4 text-xs">
                <span className="font-semibold text-zinc-300">
                  {items.length} seçkin film
                </span>
                <span className="inline-flex items-center gap-1 font-bold text-amber-400 transition group-hover:translate-x-1">
                  Koleksiyonu İncele
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
