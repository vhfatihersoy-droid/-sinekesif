import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { BookOpen, Clock, ArrowRight, User } from "lucide-react";
import { prisma } from "@/lib/db";
import { CINEMA_GUIDES } from "@/lib/collections";
import { MoviePoster } from "@/components/movies/MoviePoster";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Film & Dizi Rehberi — Editör Yazıları ve Dosyalar",
  description:
    "Yönetmen dosyaları, mini dizi seçkileri, tür incelemeleri ve film-dizi öneri rehberleri.",
};

export default async function RehberPage() {
  const coverIds = CINEMA_GUIDES.map((g) => g.coverMovieId);
  const covers = await prisma.movieCache.findMany({
    where: { id: { in: coverIds } },
    select: { id: true, backdropUrl: true, posterUrl: true, title: true },
  });
  const coverMap = new Map(covers.map((c) => [c.id, c]));

  return (
    <div className="space-y-10">
      <div className="max-w-3xl space-y-3">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/35 bg-rose-500/15 px-3.5 py-1 text-xs font-bold text-rose-300">
          <BookOpen className="h-3.5 w-3.5" />
          Film &amp; Dizi Dergisi
        </span>
        <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          Film &amp; Dizi Rehberi ve Analizler
        </h1>
        <p className="text-sm text-zinc-400 sm:text-base">
          Yönetmen dosyaları, mini dizi incelemeleri ve tür rehberleriyle izlediğin
          film ve dizileri daha derinlemesine keşfet.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {CINEMA_GUIDES.map((guide) => {
          const cover = coverMap.get(guide.coverMovieId);
          return (
            <Link
              key={guide.slug}
              href={`/rehber/${guide.slug}`}
              className="group flex flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#121218] transition duration-300 hover:-translate-y-1 hover:border-amber-400/40 hover:shadow-2xl"
            >
              <div className="relative h-56 overflow-hidden bg-zinc-900">
                <MoviePoster
                  src={cover?.backdropUrl || cover?.posterUrl || ""}
                  alt={guide.title}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#121218] via-black/35 to-transparent" />
                <span className="absolute left-4 top-4 rounded-full bg-rose-600/90 px-3 py-1 text-[11px] font-bold text-white backdrop-blur-md">
                  {guide.category}
                </span>
              </div>

              <div className="flex flex-1 flex-col p-6 space-y-3">
                <h2 className="text-xl font-extrabold text-white transition group-hover:text-amber-300">
                  {guide.title}
                </h2>
                <p className="text-xs leading-relaxed text-zinc-400">
                  {guide.subtitle}
                </p>

                <div className="mt-auto flex items-center justify-between border-t border-white/10 pt-4 text-xs text-zinc-400">
                  <div className="flex items-center gap-3">
                    <span className="inline-flex items-center gap-1">
                      <User className="h-3.5 w-3.5 text-amber-400" />
                      @{guide.author}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {guide.readMinutes} dk okuma
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 font-bold text-amber-400">
                    Oku
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
