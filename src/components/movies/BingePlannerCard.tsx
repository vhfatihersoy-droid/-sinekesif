"use client";

import React, { useMemo, useState } from "react";
import { Timer, CalendarCheck, Flame } from "lucide-react";

interface BingePlannerCardProps {
  seasonsCount: number | null;
  episodesCount: number | null;
  episodeRuntime: number;
}

export function BingePlannerCard({
  seasonsCount,
  episodesCount,
  episodeRuntime,
}: BingePlannerCardProps) {
  const [episodesPerDay, setEpisodesPerDay] = useState(2);

  const totalEpisodes = episodesCount || (seasonsCount ? seasonsCount * 8 : 10);
  const avgMin = episodeRuntime > 10 ? episodeRuntime : 45;
  const totalMinutes = totalEpisodes * avgMin;
  const totalHours = Math.floor(totalMinutes / 60);
  const remMinutes = totalMinutes % 60;

  const { daysToFinish, finishDateLabel, dailyMinutes } = useMemo(() => {
    const days = Math.max(1, Math.ceil(totalEpisodes / episodesPerDay));
    const finishDate = new Date(Date.now() + days * 86400_000);
    const label = finishDate.toLocaleDateString("tr-TR", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
    return {
      daysToFinish: days,
      finishDateLabel: label,
      dailyMinutes: episodesPerDay * avgMin,
    };
  }, [totalEpisodes, episodesPerDay, avgMin]);

  const paceTag =
    daysToFinish <= 3
      ? "Bir Hafta Sonunda Biter!"
      : daysToFinish <= 10
        ? "Kısa ve Akıcı Maraton"
        : daysToFinish <= 30
          ? "1 Ay İçinde Tamamlanır"
          : "Uzun Soluklu Keyifli Yolculuk";

  return (
    <div className="rounded-3xl border border-indigo-500/25 bg-gradient-to-br from-[#171628] via-[#121218] to-[#121218] p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-indigo-300">
          <Timer className="h-4 w-4 text-amber-400" />
          İzleme &amp; Bitirme Planlayıcısı
        </h2>
        <span className="rounded-full bg-indigo-500/20 px-2.5 py-0.5 text-[10px] font-bold text-indigo-200">
          {totalEpisodes} Bölüm
        </span>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="text-zinc-300">Günde kaç bölüm izlersin?</span>
          <strong className="text-amber-300">
            {episodesPerDay} bölüm/gün (~{Math.round(dailyMinutes / 60 * 10) / 10} sa)
          </strong>
        </div>

        <input
          type="range"
          min={1}
          max={6}
          value={episodesPerDay}
          onChange={(e) => setEpisodesPerDay(Number(e.target.value))}
          aria-label="Günde izlenecek bölüm sayısı"
          className="w-full cursor-pointer"
        />

        <div className="flex items-center gap-1.5">
          {[
            { n: 1, label: "Sakin (1/gün)" },
            { n: 2, label: "Dengeli (2/gün)" },
            { n: 4, label: "Maraton (4/gün)" },
          ].map((p) => (
            <button
              key={p.n}
              type="button"
              onClick={() => setEpisodesPerDay(p.n)}
              className={`flex-1 rounded-lg py-1.5 text-[11px] font-semibold transition ${
                episodesPerDay === p.n
                  ? "bg-amber-400 text-black"
                  : "border border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5 pt-1 text-xs">
        <div className="rounded-2xl border border-white/5 bg-black/35 p-3">
          <p className="text-[11px] text-zinc-400">Tahmini Bitiş</p>
          <p className="mt-1 font-display text-lg font-extrabold text-white">
            {daysToFinish} gün
          </p>
          <p className="mt-0.5 inline-flex items-center gap-1 text-[10px] text-emerald-300">
            <CalendarCheck className="h-3 w-3" />
            {finishDateLabel}
          </p>
        </div>

        <div className="rounded-2xl border border-white/5 bg-black/35 p-3">
          <p className="text-[11px] text-zinc-400">Toplam Süre</p>
          <p className="mt-1 font-display text-lg font-extrabold text-white">
            {totalHours} sa {remMinutes} dk
          </p>
          <p className="mt-0.5 inline-flex items-center gap-1 text-[10px] text-amber-300">
            <Flame className="h-3 w-3" />
            {paceTag}
          </p>
        </div>
      </div>
    </div>
  );
}
