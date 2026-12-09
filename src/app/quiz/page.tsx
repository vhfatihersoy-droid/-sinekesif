import React from "react";
import type { Metadata } from "next";
import { Gamepad2 } from "lucide-react";
import { queryMovies } from "@/lib/services/movie-service";
import { SineQuizClient } from "@/components/quiz/SineQuizClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "SineYarışma — IMDb Puan Düellosu ve Sinema Bilgi Yarışması",
  description:
    "Hangi filmin IMDb puanı daha yüksek? Yönetmen ve vizyon yılı sorularıyla sinema bilgini test et!",
};

export default async function QuizPage() {
  const { items } = await queryMovies({
    sort: "popular",
    limit: 48,
    onlyWithPoster: true,
    minVotes: 50000,
  });

  return (
    <div className="space-y-8">
      <div className="max-w-3xl space-y-3">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/40 bg-rose-500/15 px-3.5 py-1 text-xs font-bold text-rose-300">
          <Gamepad2 className="h-3.5 w-3.5" />
          İnteraktif Sinema Oyunu
        </span>
        <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          SineYarışma — Sinema Bilgini Test Et
        </h1>
        <p className="text-sm text-zinc-400 sm:text-base">
          IMDb Alt/Üst düellosunda seri rekorunu kır ya da yönetmen ve vizyon yılı
          sorularıyla sinefil seviyeni ölç!
        </p>
      </div>

      <SineQuizClient pool={items} />
    </div>
  );
}
