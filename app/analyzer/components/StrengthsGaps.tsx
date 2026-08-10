"use client";

import { CheckCircle2, TrendingUp } from "lucide-react";

type StrengthsGapsProps = {
  strengths: string[];
  improvements: string[];
};

export const StrengthsGaps: React.FC<StrengthsGapsProps> = ({
  strengths,
  improvements,
}) => {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Strengths Card */}
      <div className="group relative overflow-hidden rounded-[26px] border border-sky-400/20 bg-gradient-to-b from-sky-500/[0.06] via-sky-500/[0.02] to-transparent p-6 shadow-[0_16px_40px_rgba(0,0,0,0.25)] backdrop-blur-xl transition-all duration-300 hover:border-sky-400/35">
        <div className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-sky-400/10 blur-2xl transition duration-500 group-hover:bg-sky-400/20" />
        
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-sky-400/25 bg-sky-400/10 text-sky-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold tracking-tight text-white">
                Key Strengths
              </h3>
              <p className="text-xs text-sky-200/70">
                Found in your resume alignment
              </p>
            </div>
          </div>
          <span className="rounded-full border border-sky-400/20 bg-sky-400/10 px-3 py-1 text-xs font-semibold tabular-nums text-sky-200">
            {strengths.length} Highlights
          </span>
        </div>

        <div className="mt-5 space-y-3">
          {strengths.length > 0 ? (
            strengths.map((item, idx) => (
              <div
                key={idx}
                className="group/item flex items-start gap-3.5 rounded-2xl border border-white/[0.07] bg-black/25 px-4 py-3.5 text-sm leading-6 text-zinc-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)] transition duration-200 hover:-translate-y-0.5 hover:border-sky-400/30 hover:bg-sky-500/[0.06]"
              >
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-sky-400/20 bg-sky-400/10 text-[11px] font-bold tabular-nums text-sky-300">
                  {idx + 1}
                </span>
                <p className="flex-1 text-[13.5px] leading-6 text-zinc-300 transition group-hover/item:text-white">
                  {item}
                </p>
              </div>
            ))
          ) : (
            <p className="py-4 text-center text-sm text-zinc-500">
              No specific strengths highlighted yet.
            </p>
          )}
        </div>
      </div>

      {/* Improvements Card */}
      <div className="group relative overflow-hidden rounded-[26px] border border-amber-400/20 bg-gradient-to-b from-amber-500/[0.06] via-amber-500/[0.02] to-transparent p-6 shadow-[0_16px_40px_rgba(0,0,0,0.25)] backdrop-blur-xl transition-all duration-300 hover:border-amber-400/35">
        <div className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-amber-400/10 blur-2xl transition duration-500 group-hover:bg-amber-400/20" />

        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-400/25 bg-amber-400/10 text-amber-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]">
              <TrendingUp className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold tracking-tight text-white">
                Actionable Improvements
              </h3>
              <p className="text-xs text-amber-200/70">
                Recommendations to boost your ATS match
              </p>
            </div>
          </div>
          <span className="rounded-full border border-amber-400/20 bg-amber-400/10 px-3 py-1 text-xs font-semibold tabular-nums text-amber-200">
            {improvements.length} Action Items
          </span>
        </div>

        <div className="mt-5 space-y-3">
          {improvements.length > 0 ? (
            improvements.map((item, idx) => (
              <div
                key={idx}
                className="group/item flex items-start gap-3.5 rounded-2xl border border-white/[0.07] bg-black/25 px-4 py-3.5 text-sm leading-6 text-zinc-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)] transition duration-200 hover:-translate-y-0.5 hover:border-amber-400/30 hover:bg-amber-500/[0.06]"
              >
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-amber-400/20 bg-amber-400/10 text-[11px] font-bold tabular-nums text-amber-300">
                  {idx + 1}
                </span>
                <p className="flex-1 text-[13.5px] leading-6 text-zinc-300 transition group-hover/item:text-white">
                  {item}
                </p>
              </div>
            ))
          ) : (
            <p className="py-4 text-center text-sm text-zinc-500">
              No improvements needed — excellent match!
            </p>
          )}
        </div>
      </div>
    </div>
  );
};