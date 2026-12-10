import React from "react";
import { Compass, Users, Zap, Sparkles } from "lucide-react";
import type { MovieDTO } from "@/types/movie";

const MOOD_LABELS: Record<string, string> = {
  "zihin-acici": "Zihin Açıcı",
  gerilimli: "Yüksek Gerilim",
  duygusal: "Duygusal & Derin",
  epik: "Epik Görsel Şölen",
  eglenceli: "Keyifli & Akıcı",
  karanlik: "Karanlık Atmosfer",
  ilham: "İlham Verici",
  nostaljik: "Klasik & Nostaljik",
  aksiyon: "Soluksuz Tempo",
  gizemli: "Merak Uyandırıcı",
};

const AUDIENCE_LABELS: Record<string, string> = {
  tek: "Tek Başına İzlemelik",
  arkadas: "Arkadaş Grubuyla",
  cift: "Çift / Sevgiliyle",
  aile: "Ailece İzlenebilir",
};

function deriveMoods(movie: MovieDTO): string[] {
  if (movie.moodTags.length > 0) {
    return movie.moodTags.slice(0, 4).map((m) => MOOD_LABELS[m] ?? m);
  }
  const tags: string[] = [];
  if (movie.genres.includes("Bilim Kurgu") || movie.genres.includes("Gizem")) {
    tags.push("Zihin Açıcı");
  }
  if (movie.genres.includes("Gerilim") || movie.genres.includes("Korku")) {
    tags.push("Yüksek Gerilim");
  }
  if (movie.genres.includes("Dram") || movie.genres.includes("Romantik")) {
    tags.push("Duygusal & Derin");
  }
  if (movie.genres.includes("Aksiyon") || movie.genres.includes("Macera")) {
    tags.push("Soluksuz Tempo");
  }
  if (movie.genres.includes("Komedi") || movie.genres.includes("Animasyon")) {
    tags.push("Keyifli & Akıcı");
  }
  if (movie.genres.includes("Tarih") || movie.genres.includes("Fantastik")) {
    tags.push("Epik Atmosfer");
  }
  if (tags.length === 0) tags.push("Özenli Anlatım");
  if (movie.imdbRating >= 8.2) tags.push("Eleştirmen Favorisi");
  return tags.slice(0, 4);
}

function deriveAudience(movie: MovieDTO): string[] {
  if (movie.audience.length > 0) {
    return movie.audience.map((a) => AUDIENCE_LABELS[a] ?? a);
  }
  if (movie.genres.includes("Animasyon")) {
    return ["Ailece İzlenebilir", "Keyifli Akşam"];
  }
  if (movie.genres.includes("Korku") || movie.genres.includes("Gerilim")) {
    return ["Arkadaş Grubuyla", "Gece İzlemelik"];
  }
  if (movie.genres.includes("Romantik")) {
    return ["Çift / Sevgiliyle", "Sakin Akşam"];
  }
  return ["Tek Başına İzlemelik", "Arkadaş Grubuyla"];
}

export function WatchGuideCard({ movie }: { movie: MovieDTO }) {
  const moods = deriveMoods(movie);
  const audiences = deriveAudience(movie);
  const pacingLabel =
    movie.runtime <= 105
      ? "Kısa & Akıcı (Tek Oturuşta)"
      : movie.runtime <= 145
        ? "İdeal Sinema Temposu"
        : "Uzun Soluklu Epik Maraton";

  return (
    <div className="rounded-3xl border border-white/10 bg-[#121218] p-5 space-y-4">
      <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-zinc-300">
        <Compass className="h-4 w-4 text-rose-400" />
        İzleme Rehberi &amp; Atmosfer
      </h2>

      <div className="space-y-3 text-xs">
        <div>
          <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-zinc-400">
            <Sparkles className="h-3 w-3 text-amber-400" />
            Ruh Hali &amp; Ton
          </p>
          <div className="flex flex-wrap gap-1.5">
            {moods.map((m) => (
              <span
                key={m}
                className="rounded-lg border border-amber-400/25 bg-amber-400/10 px-2.5 py-1 text-[11px] font-semibold text-amber-200"
              >
                {m}
              </span>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-zinc-400">
            <Users className="h-3 w-3 text-sky-400" />
            Kiminle İzlenir?
          </p>
          <div className="flex flex-wrap gap-1.5">
            {audiences.map((a) => (
              <span
                key={a}
                className="rounded-lg border border-sky-400/25 bg-sky-500/10 px-2.5 py-1 text-[11px] font-semibold text-sky-200"
              >
                {a}
              </span>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-white/5 bg-white/[0.03] px-3 py-2.5">
          <span className="inline-flex items-center gap-1.5 text-[11px] text-zinc-400">
            <Zap className="h-3.5 w-3.5 text-emerald-400" />
            Tempo
          </span>
          <span className="font-semibold text-zinc-100">{pacingLabel}</span>
        </div>
      </div>
    </div>
  );
}
