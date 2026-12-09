"use client";

import React, { useEffect, useState } from "react";
import { Maximize2, X } from "lucide-react";
import { MoviePoster } from "@/components/movies/MoviePoster";

interface PosterLightboxProps {
  src: string;
  alt: string;
  year: number;
  haloClass?: string;
}

export function PosterLightbox({
  src,
  alt,
  year,
  haloClass = "from-rose-600/30 via-amber-400/20 to-indigo-500/20",
}: PosterLightboxProps) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`${alt} afişini büyüt`}
        className="group relative block w-56 lg:w-full text-left focus:outline-none"
      >
        <div
          className={`pointer-events-none absolute -inset-3 rounded-3xl bg-gradient-to-tr ${haloClass} blur-2xl opacity-80 transition duration-500 group-hover:opacity-100`}
        />
        <div className="relative overflow-hidden rounded-2xl border border-white/20 shadow-2xl shadow-black/70">
          <MoviePoster
            src={src}
            alt={alt}
            year={year}
            priority
            className="aspect-[2/3] w-full object-cover transition duration-500 group-hover:scale-[1.03]"
          />
          <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-lg bg-black/75 px-2.5 py-1 text-[11px] font-semibold text-zinc-200 ring-1 ring-white/15 opacity-0 backdrop-blur-md transition group-hover:opacity-100">
            <Maximize2 className="h-3 w-3 text-amber-400" />
            Büyüt
          </span>
        </div>
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${alt} tam ekran afiş`}
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-md"
        >
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Afiş önizlemesini kapat"
            className="absolute right-5 top-5 rounded-full border border-white/15 bg-black/70 p-2.5 text-zinc-200 transition hover:bg-white/15 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>

          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[90vh] max-w-[min(90vw,520px)] overflow-hidden rounded-2xl border border-white/20 shadow-2xl"
          >
            <MoviePoster
              src={src}
              alt={alt}
              year={year}
              priority
              className="max-h-[85vh] w-auto object-contain"
            />
            <div className="border-t border-white/10 bg-[#09090B]/95 px-4 py-2.5 text-center">
              <p className="text-sm font-bold text-white">
                {alt} <span className="font-normal text-zinc-400">({year})</span>
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
