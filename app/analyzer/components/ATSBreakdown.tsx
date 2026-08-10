"use client";

import { useEffect, useState } from "react";

type ATSBreakdownProps = {
  atsScore: number;
  summary: string;
  matchedKeywords: string[];
  missingKeywords: string[];
};

function getTier(score: number) {
  if (score >= 85) {
    return {
      label: "Excellent match",
      chip: "border-amber-400/25 bg-amber-400/10 text-amber-200",
      glow: "shadow-[0_0_60px_rgba(251,191,36,0.25)]",
      stroke: ["#FCD34D", "#F59E0B", "#EA580C"],
    };
  }
  if (score >= 70) {
    return {
      label: "Good match",
      chip: "border-emerald-400/25 bg-emerald-400/10 text-emerald-200",
      glow: "shadow-[0_0_55px_rgba(16,185,129,0.22)]",
      stroke: ["#6EE7B7", "#10B981", "#0D9488"],
    };
  }
  if (score >= 50) {
    return {
      label: "Moderate match",
      chip: "border-yellow-400/25 bg-yellow-400/10 text-yellow-200",
      glow: "shadow-[0_0_50px_rgba(234,179,8,0.2)]",
      stroke: ["#FDE68A", "#EAB308", "#CA8A04"],
    };
  }
  return {
    label: "Needs improvement",
    chip: "border-rose-400/25 bg-rose-400/10 text-rose-200",
    glow: "shadow-[0_0_50px_rgba(244,63,94,0.2)]",
    stroke: ["#FDA4AF", "#F43F5E", "#BE123C"],
  };
}

export const ATSBreakdown: React.FC<ATSBreakdownProps> = ({
  atsScore,
  summary,
  matchedKeywords,
  missingKeywords,
}) => {
  const tier = getTier(atsScore);
  const [displayScore, setDisplayScore] = useState(0);

  useEffect(() => {
    let frame: number;
    const duration = 1100;
    const start = performance.now();

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayScore(Math.round(eased * atsScore));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [atsScore]);

  const radius = 78;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (displayScore / 100) * circumference;

  return (
    <section className="relative overflow-hidden rounded-[28px] border border-white/[0.08] bg-[linear-gradient(160deg,rgba(24,24,27,0.9),rgba(9,9,11,0.96))] p-6 sm:p-8">
      <div className="pointer-events-none absolute -top-24 right-[-4rem] h-64 w-64 rounded-full bg-white/[0.03] blur-3xl" />

      <div className="relative flex flex-col items-center gap-8 sm:flex-row sm:items-center">
        <div
          className={`relative flex h-[200px] w-[200px] shrink-0 items-center justify-center rounded-full ${tier.glow}`}
        >
          <svg viewBox="0 0 200 200" className="h-full w-full -rotate-90">
            <defs>
              <linearGradient id="ats-score-ring" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor={tier.stroke[0]} />
                <stop offset="50%" stopColor={tier.stroke[1]} />
                <stop offset="100%" stopColor={tier.stroke[2]} />
              </linearGradient>
            </defs>
            <circle cx="100" cy="100" r={radius} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="14" />
            <circle
              cx="100"
              cy="100"
              r={radius}
              fill="none"
              stroke="url(#ats-score-ring)"
              strokeWidth="14"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              style={{ transition: "stroke-dashoffset 0.3s ease-out" }}
            />
          </svg>
          <div className="absolute flex flex-col items-center">
            <span className="text-5xl font-bold tabular-nums tracking-tight text-white">
              {displayScore}
            </span>
            <span className="mt-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-zinc-500">
              ATS Score
            </span>
          </div>
        </div>

        <div className="min-w-0 flex-1 text-center sm:text-left">
          <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${tier.chip}`}>
            {tier.label}
          </span>
          <p className="mt-3 text-[15px] leading-7 text-zinc-300">{summary}</p>

          <div className="mt-5 flex flex-wrap justify-center gap-3 sm:justify-start">
            <div className="flex items-center gap-2 rounded-2xl border border-emerald-400/20 bg-emerald-400/[0.06] px-4 py-2.5">
              <span className="text-lg font-bold tabular-nums text-emerald-300">
                {matchedKeywords.length}
              </span>
              <span className="text-xs font-medium text-emerald-200/80">keywords matched</span>
            </div>
            <div className="flex items-center gap-2 rounded-2xl border border-rose-400/20 bg-rose-400/[0.06] px-4 py-2.5">
              <span className="text-lg font-bold tabular-nums text-rose-300">
                {missingKeywords.length}
              </span>
              <span className="text-xs font-medium text-rose-200/80">keywords missing</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};