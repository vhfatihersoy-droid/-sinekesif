"use client";

import React, { useState } from "react";
import { Play, Film, ExternalLink, Loader2 } from "lucide-react";
import type { TrailerItem } from "@/types/movie";

interface InlineTrailerPlayerProps {
  movieId?: number;
  title: string;
  originalTitle?: string;
  releaseYear?: number;
  trailers: TrailerItem[];
  backdropUrl: string;
}

export function InlineTrailerPlayer({
  movieId,
  title,
  releaseYear,
  trailers: initialTrailers,
  backdropUrl,
}: InlineTrailerPlayerProps) {
  const [trailers, setTrailers] = useState<TrailerItem[]>(initialTrailers ?? []);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [resolving, setResolving] = useState(false);
  const [resolveFailed, setResolveFailed] = useState(false);

  const hasEmbedded = trailers.length > 0;
  const active = hasEmbedded ? trailers[selectedIdx] : null;
  const youtubeSearchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(
    `${title} ${releaseYear ?? ""} türkçe fragman`.trim()
  )}`;

  const handleResolveAndPlay = async () => {
    if (!movieId || resolving) return;
    setResolving(true);
    setResolveFailed(false);
    try {
      const res = await fetch(`/api/movies/${movieId}/trailer`);
      if (res.ok) {
        const data = (await res.json()) as { trailers?: TrailerItem[] };
        if (Array.isArray(data.trailers) && data.trailers.length > 0) {
          setTrailers(data.trailers);
          setSelectedIdx(0);
          setPlaying(true);
          return;
        }
      }
      setResolveFailed(true);
    } catch {
      setResolveFailed(true);
    } finally {
      setResolving(false);
    }
  };

  return (
    <section className="rounded-3xl border border-white/10 bg-[#121218] p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Film className="h-5 w-5 text-rose-500" />
            Fragmanlar ve Klipler
          </h2>
          <p className="text-xs text-zinc-400">
            Yüksek kalitede sayfa içinde anında izlemek için oynat butonuna tıklayın.
          </p>
        </div>

        {hasEmbedded && trailers.length > 1 && (
          <div className="flex flex-wrap gap-2">
            {trailers.map((t, idx) => (
              <button
                key={t.key}
                type="button"
                onClick={() => {
                  setSelectedIdx(idx);
                  setPlaying(true);
                }}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  idx === selectedIdx
                    ? "bg-rose-600 text-white"
                    : "border border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10"
                }`}
              >
                {t.name}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-white/10 bg-black">
        {active && playing ? (
          <iframe
            key={active.key}
            src={`https://www.youtube-nocookie.com/embed/${active.key}?autoplay=1&rel=0&modestbranding=1`}
            title={`${title} - ${active.name}`}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="h-full w-full border-0"
          />
        ) : active ? (
          <button
            type="button"
            onClick={() => setPlaying(true)}
            className="group relative flex h-full w-full items-center justify-center overflow-hidden text-left"
            aria-label={`${title} fragmanını oynat`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`https://img.youtube.com/vi/${active.key}/hqdefault.jpg`}
              onError={(e) => {
                if (backdropUrl) e.currentTarget.src = backdropUrl;
              }}
              alt={`${title} fragman önizlemesi`}
              className="h-full w-full object-cover opacity-70 transition duration-500 group-hover:scale-105 group-hover:opacity-85"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
            <div className="relative z-10 flex flex-col items-center gap-3">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-rose-600 text-white shadow-2xl shadow-rose-900/60 transition group-hover:scale-110 group-hover:bg-rose-500">
                <Play className="h-7 w-7 fill-current ml-0.5" />
              </div>
              <span className="rounded-full bg-black/70 px-4 py-1.5 text-xs font-semibold text-white backdrop-blur-md">
                {active.name} • Oynat
              </span>
            </div>
          </button>
        ) : resolveFailed || !movieId ? (
          <a
            href={youtubeSearchUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="group relative flex h-full w-full items-center justify-center overflow-hidden bg-gradient-to-br from-zinc-900 via-[#161622] to-rose-950/40"
          >
            {backdropUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={backdropUrl}
                alt={`${title} fragman önizlemesi`}
                className="absolute inset-0 h-full w-full object-cover opacity-35 transition duration-500 group-hover:scale-105 group-hover:opacity-50"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
            <div className="relative z-10 flex flex-col items-center gap-3 px-4 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-rose-600 text-white shadow-2xl shadow-rose-900/60 transition group-hover:scale-110 group-hover:bg-rose-500">
                <Play className="h-7 w-7 fill-current ml-0.5" />
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-black/75 px-4 py-1.5 text-xs font-semibold text-white backdrop-blur-md">
                {title} — YouTube&apos;da Resmi Fragmanı İzle
                <ExternalLink className="h-3.5 w-3.5" />
              </span>
            </div>
          </a>
        ) : (
          <button
            type="button"
            onClick={() => void handleResolveAndPlay()}
            disabled={resolving}
            className="group relative flex h-full w-full items-center justify-center overflow-hidden bg-gradient-to-br from-zinc-900 via-[#161622] to-rose-950/40"
            aria-label={`${title} fragmanını sayfa içinde oynat`}
          >
            {backdropUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={backdropUrl}
                alt={`${title} fragman önizlemesi`}
                className="absolute inset-0 h-full w-full object-cover opacity-40 transition duration-500 group-hover:scale-105 group-hover:opacity-55"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
            <div className="relative z-10 flex flex-col items-center gap-3 px-4 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-rose-600 text-white shadow-2xl shadow-rose-900/60 transition group-hover:scale-110 group-hover:bg-rose-500">
                {resolving ? (
                  <Loader2 className="h-7 w-7 animate-spin" />
                ) : (
                  <Play className="h-7 w-7 fill-current ml-0.5" />
                )}
              </div>
              <span className="rounded-full bg-black/75 px-4 py-1.5 text-xs font-semibold text-white backdrop-blur-md">
                {resolving
                  ? "Resmi fragman yükleniyor..."
                  : "Resmi Fragman • Oynat"}
              </span>
            </div>
          </button>
        )}
      </div>
    </section>
  );
}
