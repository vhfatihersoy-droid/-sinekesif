"use client";

import React, { useEffect, useState } from "react";
import { Film } from "lucide-react";

interface MoviePosterProps {
  src: string;
  alt: string;
  year?: number;
  className?: string;
  priority?: boolean;
}

export function MoviePoster({
  src,
  alt,
  year,
  className = "",
  priority = false,
}: MoviePosterProps) {
  const [failed, setFailed] = useState(!src);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setFailed(!src);
    setLoaded(false);
  }, [src]);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-zinc-900 via-[#171724] to-rose-950/60 p-4 text-center ${className}`}
      >
        <div className="mb-3 rounded-full border border-white/10 bg-white/5 p-3">
          <Film className="h-7 w-7 text-amber-400" />
        </div>
        <p className="line-clamp-3 text-sm font-semibold text-zinc-100">{alt}</p>
        {year && <span className="mt-1 text-xs text-zinc-400">{year}</span>}
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      onLoad={() => setLoaded(true)}
      onError={() => setFailed(true)}
      className={`${!loaded ? "poster-shimmer" : ""} ${className}`}
    />
  );
}
