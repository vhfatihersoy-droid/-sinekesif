"use client";

import React, { useEffect, useState } from "react";
import { X, Play, ExternalLink, Film } from "lucide-react";
import type { MovieDTO } from "@/types/movie";

interface TrailerModalProps {
  movie: MovieDTO;
  onClose: () => void;
}

export function TrailerModal({ movie, onClose }: TrailerModalProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const trailers = movie.trailers ?? [];
  const active = trailers[selectedIndex];

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${movie.title} Fragman`}
    >
      <div
        className="w-full max-w-4xl overflow-hidden rounded-2xl border border-white/15 bg-[#121218] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Başlık */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="min-w-0">
            <h3 className="truncate text-lg font-bold text-white">
              {movie.title}{" "}
              <span className="font-normal text-zinc-400">({movie.releaseYear})</span>
            </h3>
            <p className="text-xs text-zinc-400">
              {active ? `${active.type} • ${active.name}` : "Fragman Önizlemesi"}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {active && (
              <a
                href={`https://www.youtube.com/watch?v=${active.key}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-white/10"
              >
                YouTube&apos;da Aç
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
            <button
              onClick={onClose}
              className="rounded-lg p-2 text-zinc-400 transition hover:bg-white/10 hover:text-white"
              aria-label="Kapat"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Video Alanı */}
        <div className="relative aspect-video w-full bg-black">
          {active ? (
            <iframe
              key={active.key}
              src={`https://www.youtube-nocookie.com/embed/${active.key}?autoplay=1&rel=0&modestbranding=1`}
              title={`${movie.title} - ${active.name}`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="h-full w-full border-0"
            />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-3 text-zinc-400">
              <Film className="h-10 w-10 text-zinc-600" />
              <p className="text-sm">Bu film için kayıtlı fragman bulunamadı.</p>
            </div>
          )}
        </div>

        {/* Çoklu Fragman Seçici */}
        {trailers.length > 1 && (
          <div className="flex flex-wrap items-center gap-2 border-t border-white/10 bg-zinc-950/60 px-5 py-3">
            <span className="text-xs font-medium text-zinc-400 mr-1">
              Videolar:
            </span>
            {trailers.map((t, idx) => (
              <button
                key={t.key}
                onClick={() => setSelectedIndex(idx)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  idx === selectedIndex
                    ? "bg-rose-600 text-white"
                    : "border border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10"
                }`}
              >
                <Play className="h-3 w-3 fill-current" />
                {t.name}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
