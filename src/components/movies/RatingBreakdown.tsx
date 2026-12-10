import React from "react";
import { BarChart3, Star } from "lucide-react";

interface RatingBucket {
  rating: number;
  count: number;
}

interface RatingBreakdownProps {
  imdbRating: number;
  imdbVotes: number;
  communityRating: number;
  commentCount: number;
  distribution: RatingBucket[];
}

function CircularGauge({
  value,
  max = 10,
  color,
  label,
  sublabel,
}: {
  value: number;
  max?: number;
  color: string;
  label: string;
  sublabel: string;
}) {
  const radius = 30;
  const circumference = 2 * Math.PI * radius;
  const ratio = Math.max(0, Math.min(1, value / max));
  const strokeDashoffset = circumference * (1 - ratio);

  return (
    <div className="flex items-center gap-3.5 rounded-2xl border border-white/10 bg-zinc-950/60 p-3.5">
      <div className="relative h-[72px] w-[72px] shrink-0">
        <svg className="h-full w-full -rotate-90" viewBox="0 0 72 72">
          <circle
            cx="36"
            cy="36"
            r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.08)"
            strokeWidth="6"
          />
          <circle
            cx="36"
            cy="36"
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-base font-extrabold text-white">
            {value > 0 ? value.toFixed(1) : "—"}
          </span>
        </div>
      </div>
      <div className="min-w-0">
        <p className="text-xs font-bold uppercase tracking-wider text-zinc-300">
          {label}
        </p>
        <p className="mt-0.5 text-[11px] text-zinc-400">{sublabel}</p>
      </div>
    </div>
  );
}

export function RatingBreakdown({
  imdbRating,
  imdbVotes,
  communityRating,
  commentCount,
  distribution,
}: RatingBreakdownProps) {
  const countsByScore = new Map<number, number>(
    distribution.map((d) => [d.rating, d.count])
  );
  const totalRated = distribution.reduce((sum, d) => sum + d.count, 0);
  const maxCount = Math.max(1, ...distribution.map((d) => d.count));

  const scores = [10, 9, 8, 7, 6, 5, 4, 3, 2, 1];

  return (
    <section className="rounded-3xl border border-white/10 bg-[#121218] p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-display text-base font-extrabold text-white">
          <BarChart3 className="h-4 w-4 text-amber-400" />
          Puan Analizi &amp; Topluluk Dağılımı
        </h2>
        <span className="text-xs text-zinc-400">
          {totalRated} puanlı değerlendirme
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <CircularGauge
          value={imdbRating}
          color="#F5C518"
          label="IMDb Puanı"
          sublabel={`${imdbVotes.toLocaleString("tr-TR")} oy`}
        />
        <CircularGauge
          value={communityRating}
          color="#34D399"
          label="FilmRehberi Topluluğu"
          sublabel={`${commentCount} yorum`}
        />
      </div>

      {totalRated > 0 && (
        <div className="space-y-1.5 pt-1">
          {scores.map((score) => {
            const count = countsByScore.get(score) ?? 0;
            const widthPct = count > 0 ? Math.max(5, Math.round((count / maxCount) * 100)) : 0;
            const barColor =
              score >= 8
                ? "from-amber-400 to-yellow-300"
                : score >= 6
                  ? "from-emerald-500 to-teal-400"
                  : "from-rose-600 to-orange-500";

            return (
              <div key={score} className="flex items-center gap-2.5 text-xs">
                <span className="inline-flex w-8 items-center justify-end gap-0.5 font-bold text-zinc-300">
                  {score}
                  <Star className="h-2.5 w-2.5 fill-[#F5C518] text-[#F5C518]" />
                </span>
                <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
                  {widthPct > 0 && (
                    <div
                      className={`h-full rounded-full bg-gradient-to-r ${barColor} transition-all duration-500`}
                      style={{ width: `${widthPct}%` }}
                    />
                  )}
                </div>
                <span className="w-7 text-right text-[11px] font-medium text-zinc-400">
                  {count}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
