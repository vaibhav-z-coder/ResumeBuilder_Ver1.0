"use client";

import { Check, X as XIcon } from "lucide-react";

type SkillMatchProps = {
  matchedKeywords: string[];
  missingKeywords: string[];
  onSkillSelect?: (skill: string) => void;
};

export const SkillMatch: React.FC<SkillMatchProps> = ({
  matchedKeywords,
  missingKeywords,
  onSkillSelect,
}) => {
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <div className="rounded-3xl border border-emerald-400/15 bg-emerald-400/[0.03] p-5 sm:p-6">
        <div className="flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-emerald-200">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-emerald-400/25 bg-emerald-400/10">
              <Check className="h-3.5 w-3.5" />
            </span>
            Matched Keywords
          </h3>
          <span className="rounded-full border border-emerald-400/20 bg-emerald-400/10 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-emerald-200">
            {matchedKeywords.length}
          </span>
        </div>

        {matchedKeywords.length > 0 ? (
          <div className="mt-4 flex flex-wrap gap-2">
            {matchedKeywords.map((skill, idx) => (
              <button
                key={`${skill}-${idx}`}
                type="button"
                onClick={() => onSkillSelect?.(skill)}
                style={{ animationDelay: `${idx * 30}ms` }}
                className="skill-chip-in rounded-full border border-emerald-400/20 bg-emerald-400/[0.07] px-3.5 py-1.5 text-xs font-medium text-emerald-100 transition hover:-translate-y-0.5 hover:border-emerald-400/40 hover:bg-emerald-400/[0.14]"
              >
                {skill}
              </button>
            ))}
          </div>
        ) : (
          <p className="mt-4 text-sm text-zinc-500">No keyword overlap found yet.</p>
        )}
      </div>

      <div className="rounded-3xl border border-rose-400/15 bg-rose-400/[0.03] p-5 sm:p-6">
        <div className="flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-rose-200">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-rose-400/25 bg-rose-400/10">
              <XIcon className="h-3.5 w-3.5" />
            </span>
            Missing Keywords
          </h3>
          <span className="rounded-full border border-rose-400/20 bg-rose-400/10 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-rose-200">
            {missingKeywords.length}
          </span>
        </div>

        {missingKeywords.length > 0 ? (
          <div className="mt-4 flex flex-wrap gap-2">
            {missingKeywords.map((skill, idx) => (
              <span
                key={`${skill}-${idx}`}
                style={{ animationDelay: `${idx * 30}ms` }}
                className="skill-chip-in rounded-full border border-rose-400/20 bg-rose-400/[0.06] px-3.5 py-1.5 text-xs font-medium text-rose-100"
              >
                {skill}
              </span>
            ))}
          </div>
        ) : (
          <p className="mt-4 text-sm text-zinc-500">Nothing missing — great coverage.</p>
        )}
      </div>
    </div>
  );
};