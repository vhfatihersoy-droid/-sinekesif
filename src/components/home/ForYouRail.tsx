"use client";

import React, { useEffect, useState } from "react";
import { useApp } from "@/components/providers/AppProvider";
import type { MovieDTO } from "@/types/movie";
import { HorizontalMovieRail } from "@/components/movies/HorizontalMovieRail";

export function ForYouRail() {
  const { user, userLists } = useApp();
  const [movies, setMovies] = useState<MovieDTO[]>([]);
  const [reason, setReason] = useState<string>("");

  useEffect(() => {
    if (!user) {
      setMovies([]);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/for-you", { cache: "no-store" });
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as { items?: MovieDTO[]; reason?: string };
        if (!cancelled) {
          setMovies(data.items ?? []);
          setReason(data.reason ?? "İzleme geçmişine ve puanlarına göre seçildi");
        }
      } catch {
        // sessizce geç
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [user, userLists]);

  if (!user || movies.length === 0) return null;

  return (
    <HorizontalMovieRail
      title={`${user.username} İçin Özel Öneriler`}
      subtitle={reason}
      movies={movies}
      href="/ne-izlesem"
      icon="sparkles"
    />
  );
}
