import React from "react";
import type { Metadata } from "next";
import { Sparkles } from "lucide-react";
import { RecommendationWizard } from "@/components/wizard/RecommendationWizard";

export const metadata: Metadata = {
  title: "Bugün Ne İzlesem? — Akıllı Film & Dizi Tavsiye Sihirbazı",
  description:
    "Ruh haline, formatına (Film, Dizi, Mini Dizi), tür tercihine ve dönemine göre binlerce yapım arasından sana özel tavsiyeler al.",
};

export default function NeIzlesemPage() {
  return (
    <div className="space-y-8">
      <div className="text-center max-w-2xl mx-auto space-y-3">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-400/10 px-3.5 py-1 text-xs font-bold text-amber-300">
          <Sparkles className="h-3.5 w-3.5" />
          Akıllı Film &amp; Dizi Tavsiye Sihirbazı
        </span>
        <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          Bugün Ne İzlesem?
        </h1>
        <p className="text-sm text-zinc-400 sm:text-base">
          Hazır senaryolardan birini tek tıkla seç ya da film/dizi tercihine, ruh halin, tür ve
          dönemine göre sana özel 3 yapımı gerekçeleriyle keşfet.
        </p>
      </div>

      <RecommendationWizard />
    </div>
  );
}
