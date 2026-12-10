import React from "react";
import Link from "next/link";
import { Clock, Clapperboard, Calendar, Sparkles, BarChart3 } from "lucide-react";
import { isSeriesItem, type MovieDTO } from "@/types/movie";

interface CinemaStatsCardProps {
  movies: MovieDTO[];
  title?: string;
}

export function CinemaStatsCard({
  movies,
  title = "Sinema Karnesi & Zevk Analizi",
}: CinemaStatsCardProps) {
  if (movies.length === 0) return null;

  // Benzersiz filmler üzerinden hesapla
  const uniqueMap = new Map<number, MovieDTO>();
  for (const m of movies) uniqueMap.set(m.id, m);
  const uniqueMovies = Array.from(uniqueMap.values());
  const seriesCount = uniqueMovies.filter((m) => isSeriesItem(m)).length;
  const filmCount = uniqueMovies.length - seriesCount;

  const totalMinutes = uniqueMovies.reduce((sum, m) => sum + (m.runtime || 110), 0);
  const totalHours = Math.floor(totalMinutes / 60);
  const remMinutes = totalMinutes % 60;

  const avgImdb =
    uniqueMovies.reduce((sum, m) => sum + m.imdbRating, 0) / uniqueMovies.length;

  // Tür dağılımı
  const genreCounts = new Map<string, number>();
  for (const m of uniqueMovies) {
    for (const g of m.genres) {
      genreCounts.set(g, (genreCounts.get(g) ?? 0) + 1);
    }
  }
  const topGenres = Array.from(genreCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);
  const maxGenreCount = Math.max(1, topGenres[0]?.[1] ?? 1);

  // En çok izlenen yönetmen
  const directorCounts = new Map<string, number>();
  for (const m of uniqueMovies) {
    if (
      m.director &&
      m.director !== "IMDb Kayıtlı" &&
      m.director !== "Bilinmiyor"
    ) {
      const dir = m.director.split(",")[0].trim();
      if (dir) directorCounts.set(dir, (directorCounts.get(dir) ?? 0) + 1);
    }
  }
  const topDirector = Array.from(directorCounts.entries()).sort(
    (a, b) => b[1] - a[1]
  )[0];

  // En sevilen dönem
  const decadeCounts = new Map<string, number>();
  for (const m of uniqueMovies) {
    const decade = `${Math.floor(m.releaseYear / 10) * 10}'ler`;
    decadeCounts.set(decade, (decadeCounts.get(decade) ?? 0) + 1);
  }
  const topDecade = Array.from(decadeCounts.entries()).sort(
    (a, b) => b[1] - a[1]
  )[0];

  return (
    <section className="rounded-3xl border border-white/10 bg-gradient-to-br from-[#161622] via-[#121218] to-[#0e0e14] p-5 sm:p-7 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-display text-lg font-extrabold text-white">
          <BarChart3 className="h-5 w-5 text-amber-400" />
          {title}
        </h2>
        <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-semibold text-zinc-300">
          {seriesCount > 0
            ? `${filmCount} film • ${seriesCount} dizi analiz edildi`
            : `${uniqueMovies.length} benzersiz film analiz edildi`}
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-white/5 bg-white/[0.03] p-4">
          <p className="flex items-center gap-1.5 text-xs text-zinc-400">
            <Clock className="h-3.5 w-3.5 text-amber-400" />
            Toplam Sinema Süresi
          </p>
          <p className="mt-1.5 font-display text-xl font-extrabold text-white">
            {totalHours} sa {remMinutes} dk
          </p>
          <p className="mt-0.5 text-[11px] text-zinc-500">
            ≈ {(totalMinutes / 60 / 24).toFixed(1)} gün kesintisiz film
          </p>
        </div>

        <div className="rounded-2xl border border-white/5 bg-white/[0.03] p-4">
          <p className="flex items-center gap-1.5 text-xs text-zinc-400">
            <Sparkles className="h-3.5 w-3.5 text-[#F5C518]" />
            Seçki Ortalama IMDb
          </p>
          <p className="mt-1.5 font-display text-xl font-extrabold text-[#F5C518]">
            {avgImdb.toFixed(2)} <span className="text-xs font-normal text-zinc-400">/10</span>
          </p>
          <p className="mt-0.5 text-[11px] text-zinc-500">
            {avgImdb >= 8.2
              ? "Tam bir başyapıt avcısı"
              : avgImdb >= 7.5
                ? "Seçici sinemasever"
                : "Geniş spektrumlu izleyici"}
          </p>
        </div>

        <div className="rounded-2xl border border-white/5 bg-white/[0.03] p-4">
          <p className="flex items-center gap-1.5 text-xs text-zinc-400">
            <Clapperboard className="h-3.5 w-3.5 text-rose-400" />
            En Çok İzlenen Yönetmen
          </p>
          {topDirector ? (
            <>
              <Link
                href={`/kisi/${encodeURIComponent(topDirector[0])}`}
                className="mt-1.5 block truncate font-display text-lg font-extrabold text-white transition hover:text-amber-400"
              >
                {topDirector[0]}
              </Link>
              <p className="mt-0.5 text-[11px] text-zinc-500">
                {topDirector[1]} film ile zirvede
              </p>
            </>
          ) : (
            <p className="mt-1.5 text-sm font-bold text-zinc-400">Henüz veri yok</p>
          )}
        </div>

        <div className="rounded-2xl border border-white/5 bg-white/[0.03] p-4">
          <p className="flex items-center gap-1.5 text-xs text-zinc-400">
            <Calendar className="h-3.5 w-3.5 text-sky-400" />
            Favori Sinema Dönemi
          </p>
          <p className="mt-1.5 font-display text-xl font-extrabold text-white">
            {topDecade?.[0] ?? "—"}
          </p>
          <p className="mt-0.5 text-[11px] text-zinc-500">
            {topDecade ? `${topDecade[1]} film bu dönemden` : "Henüz veri yok"}
          </p>
        </div>
      </div>

      {/* Tür DNA Grafiği */}
      {topGenres.length > 0 && (
        <div className="space-y-2.5 pt-1">
          <p className="text-xs font-bold uppercase tracking-wider text-zinc-400">
            Tür DNA&apos;sı (En Çok Tercih Edilenler)
          </p>
          <div className="space-y-2">
            {topGenres.map(([genre, count]) => {
              const pct = Math.max(10, Math.round((count / maxGenreCount) * 100));
              return (
                <div key={genre} className="flex items-center gap-3 text-xs">
                  <Link
                    href={`/?genres=${encodeURIComponent(genre)}#kesfet`}
                    className="w-28 shrink-0 truncate font-semibold text-zinc-200 hover:text-amber-400"
                  >
                    {genre}
                  </Link>
                  <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-rose-600 via-amber-400 to-yellow-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-12 text-right font-bold text-zinc-300">
                    {count} film
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
