"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getSession } from "next-auth/react";
import {
  ArrowLeft,
  Download,
  Eye,
  FileText,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";

/**
 * ──────────────────────────────────────────────────────────────────────────────
 * TYPE DEFINITIONS
 * ──────────────────────────────────────────────────────────────────────────────
 */

type SavedResume = {
  id: string;
  title: string;
  fullName: string;
  jobTitle: string;
  email: string;
  phone: string;
  summary: string;
  createdAt: string;
  updatedAt: string;
};

type ResumesResponse = {
  success: boolean;
  message?: string;
  resumes?: SavedResume[];
};

/**
 * ──────────────────────────────────────────────────────────────────────────────
 * PAGE COMPONENT: Saved Resumes Dashboard
 * ──────────────────────────────────────────────────────────────────────────────
 */
export default function ResumesPage() {
  const [resumes, setResumes] = useState<SavedResume[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const router = useRouter();

  /**
   * Fetches all saved resumes associated with the authenticated user account.
   */
  const loadResumes = async () => {
    setIsLoading(true);
    setError("");

    try {
      const response = await fetch("/api/resumes", {
        method: "GET",
        cache: "no-store",
      });

      const rawResponse = await response.text();

      if (!rawResponse) {
        throw new Error("The resumes API returned an empty response.");
      }

      const data = JSON.parse(rawResponse) as ResumesResponse;

      if (!response.ok) {
        setError(data.message || "Unable to load your resumes.");
        return;
      }

      setResumes(data.resumes || []);
    } catch (error) {
      console.error("Failed to load resumes:", error);
      setError(
        error instanceof Error
          ? error.message
          : "Unable to connect to the server.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Requests deletion of a specific resume item after confirmation.
   */
  const handleDeleteResume = async (resumeId: string) => {
    const shouldDelete = window.confirm(
      "Are you sure you want to delete this resume? This action cannot be undone.",
    );

    if (!shouldDelete) {
      return;
    }

    setDeletingId(resumeId);
    setError("");

    try {
      const response = await fetch(
        `/api/resumes?id=${encodeURIComponent(resumeId)}`,
        { method: "DELETE" },
      );

      const rawResponse = await response.text();

      if (!rawResponse) {
        throw new Error("The delete API returned an empty response.");
      }

      const data = JSON.parse(rawResponse) as {
        success: boolean;
        message?: string;
      };

      if (!response.ok) {
        setError(data.message || "Unable to delete the resume.");
        return;
      }

      // Optimistically update the UI by filtering out deleted resume
      setResumes((currentResumes) =>
        currentResumes.filter((resume) => resume.id !== resumeId),
      );
    } catch (error) {
      console.error("Failed to delete resume:", error);
      setError(
        error instanceof Error
          ? error.message
          : "Unable to connect to the server.",
      );
    } finally {
      setDeletingId(null);
    }
  };

  // Load user resumes on component mount
  useEffect(() => {
  const checkSessionAndLoad = async () => {
    const session = await getSession();

    if (!session) {
      router.replace("/login");
      return;
    }

    await loadResumes();
  };

  void checkSessionAndLoad();
}, [router]);

  return (
    <main className="relative min-h-screen overflow-hidden bg-zinc-950 px-5 py-8 text-white">
      {/* Decorative ambient background blur and float items */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute left-[-8rem] top-20 h-72 w-72 rounded-full bg-violet-500/[0.08] blur-[110px]" />
        <div className="absolute right-[-6rem] top-1/3 h-80 w-80 rounded-full bg-sky-500/[0.07] blur-[120px]" />
        <div className="absolute bottom-[-8rem] left-1/3 h-72 w-72 rounded-full bg-emerald-500/[0.05] blur-[120px]" />

        {/* Floating preview cards decoration */}
        <div className="resume-float absolute left-[6%] top-[18%] hidden rotate-[-8deg] rounded-2xl border border-white/[0.08] bg-zinc-900/80 p-4 shadow-2xl shadow-black/30 lg:block">
          <div className="h-2 w-20 rounded-full bg-zinc-700" />
          <div className="mt-3 h-1.5 w-28 rounded-full bg-zinc-800" />
          <div className="mt-2 h-1.5 w-24 rounded-full bg-zinc-800" />
          <div className="mt-4 grid grid-cols-2 gap-2">
            <div className="h-8 rounded-lg bg-violet-400/10" />
            <div className="h-8 rounded-lg bg-sky-400/10" />
          </div>
        </div>

        <div className="resume-float-delayed absolute bottom-[16%] right-[7%] hidden rotate-[7deg] rounded-2xl border border-white/[0.08] bg-zinc-900/80 p-4 shadow-2xl shadow-black/30 lg:block">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-black">
              <FileText className="h-4 w-4" />
            </div>
            <div>
              <div className="h-2 w-20 rounded-full bg-zinc-700" />
              <div className="mt-2 h-1.5 w-14 rounded-full bg-zinc-800" />
            </div>
          </div>
          <div className="mt-4 h-1.5 w-32 rounded-full bg-zinc-800" />
          <div className="mt-2 h-1.5 w-24 rounded-full bg-zinc-800" />
        </div>
      </div>
      
      <div className="relative z-10 mx-auto max-w-6xl">
        {/* Navigation header toolbar */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/builder"
            className="group inline-flex h-11 items-center gap-2 rounded-2xl border border-zinc-800 bg-zinc-900/70 px-4 text-sm font-semibold text-zinc-300 transition duration-200 hover:-translate-y-0.5 hover:border-violet-400/30 hover:bg-violet-400/10 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4 transition-transform duration-200 group-hover:-translate-x-1" />
            Back to Builder
          </Link>

          <Link
            href="/analyzer"
            className="inline-flex h-11 items-center gap-2 rounded-2xl border border-zinc-800 bg-zinc-900/70 px-4 text-sm font-semibold text-zinc-300 transition duration-200 hover:-translate-y-0.5 hover:border-sky-400/30 hover:bg-sky-400/10 hover:text-white"
          >
            Analyze Resume
          </Link>
        </div>

        {/* Dashboard Title Section */}
        <div className="flex flex-col gap-5 border-b border-zinc-800 pb-7 sm:flex-row sm:items-end sm:justify-between animate-fade-in-up">
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.22em] text-zinc-500">
              Resume Workspace
            </p>
            <h1 className="mt-3 text-4xl font-semibold tracking-tight">
              Your saved resumes
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-zinc-400">
              Review every resume saved to your account and continue building new versions.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={loadResumes}
              disabled={isLoading}
              className="inline-flex items-center gap-2 rounded-xl border border-zinc-700 px-4 py-2.5 text-sm font-medium text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-900 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
              Refresh
            </button>

             <Link
              href="/builder/new"
              className="shimmer-btn inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-500 to-sky-500 px-4 py-2.5 text-sm font-semibold text-white transition-all duration-300 hover:shadow-[0_0_25px_rgba(139,92,246,0.3)] hover:-translate-y-0.5"
            >
              <Plus className="h-4 w-4" />
              New resume
            </Link>
          </div>
        </div>

        {/* List content states (Loading / Error / Empty / Grid) */}
        {isLoading ? (
  <section
    aria-label="Loading saved resumes"
    aria-busy="true"
    className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3"
  >
    {Array.from({ length: 6 }).map((_, index) => (
      <article
        key={index}
        className="animate-pulse rounded-[28px] border border-white/[0.08] bg-[linear-gradient(145deg,rgba(24,24,27,0.98),rgba(9,9,11,0.96))] p-5"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1">
            <div className="mb-4 h-5 w-20 rounded-full bg-zinc-800" />
            <div className="h-6 w-3/4 rounded-lg bg-zinc-800" />
            <div className="mt-3 h-4 w-1/2 rounded-lg bg-zinc-900" />
          </div>
          <div className="h-11 w-11 rounded-2xl bg-zinc-800" />
        </div>

        <div className="mt-7 grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-white/[0.06] bg-white/[0.025] p-3.5">
            <div className="h-3 w-16 rounded bg-zinc-800" />
            <div className="mt-4 h-4 w-full rounded bg-zinc-800" />
          </div>
          <div className="rounded-2xl border border-white/[0.06] bg-white/[0.025] p-3.5">
            <div className="h-3 w-16 rounded bg-zinc-800" />
            <div className="mt-4 h-4 w-full rounded bg-zinc-800" />
          </div>
        </div>

        <div className="mt-4 rounded-2xl border border-white/[0.06] bg-black/20 p-4">
          <div className="h-3 w-32 rounded bg-zinc-800" />
          <div className="mt-4 h-3 w-full rounded bg-zinc-800" />
          <div className="mt-3 h-3 w-4/5 rounded bg-zinc-800" />
          <div className="mt-3 h-3 w-3/5 rounded bg-zinc-800" />
        </div>

        <div className="mt-5 border-t border-white/[0.07] pt-4">
          <div className="grid grid-cols-2 gap-2">
            <div className="h-9 rounded-xl bg-zinc-800" />
            <div className="h-9 rounded-xl bg-zinc-800" />
            <div className="h-9 rounded-xl bg-zinc-800" />
            <div className="h-9 rounded-xl bg-zinc-800" />
          </div>
        </div>
      </article>
    ))}
  </section>
) : error ? (
          <div className="mt-8 rounded-2xl border border-red-500/30 bg-red-500/10 p-5 text-sm text-red-300">
            {error}
          </div>
        ) : resumes.length === 0 ? (
          <div className="mt-8 rounded-3xl border border-dashed border-zinc-700 bg-zinc-900/40 px-6 py-16 text-center animate-fade-in-up">
            <FileText className="mx-auto h-10 w-10 text-zinc-600" />
            <h2 className="mt-5 text-xl font-semibold">No resumes saved yet</h2>
            <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-zinc-500">
              Create your first resume and save it to your account. It will appear here automatically.
            </p>
            <Link
              href="/builder/new"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-black transition hover:bg-zinc-200"
            >
              <Plus className="h-4 w-4" />
              Build your first resume
            </Link>
            <div className="mx-auto mt-8 flex justify-center gap-3">
              <div className="h-2 w-2 animate-float rounded-full bg-violet-400/40" style={{ animationDelay: '0ms' }} />
              <div className="h-2 w-2 animate-float rounded-full bg-sky-400/40" style={{ animationDelay: '200ms' }} />
              <div className="h-2 w-2 animate-float rounded-full bg-emerald-400/40" style={{ animationDelay: '400ms' }} />
            </div>
          </div>
        ) : (
          <section className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {resumes.map((resume, index) => (
              <article
                key={resume.id}
                className="group gradient-border relative overflow-hidden rounded-[28px] border border-white/[0.08] bg-[linear-gradient(145deg,rgba(24,24,27,0.98),rgba(9,9,11,0.96))] p-5 shadow-[0_22px_70px_rgba(0,0,0,0.34)] backdrop-blur-xl transition-all duration-500 hover:-translate-y-2 hover:border-violet-400/25 hover:shadow-[0_30px_90px_rgba(0,0,0,0.5),0_0_40px_rgba(139,92,246,0.08)] animate-fade-in-up"
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent" />
                <div className="pointer-events-none absolute -right-16 -top-16 h-36 w-36 rounded-full bg-violet-500/[0.08] blur-3xl transition duration-500 group-hover:bg-violet-500/[0.14]" />

                <div className="relative flex items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="mb-3 flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center rounded-full border border-emerald-400/20 bg-emerald-400/[0.08] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-emerald-300">
                        Saved
                      </span>
                      <span className="inline-flex items-center rounded-full border border-white/[0.08] bg-white/[0.035] px-2.5 py-1 text-[10px] font-medium text-zinc-500">
                        Updated {new Date(resume.updatedAt).toLocaleDateString()}
                      </span>
                    </div>

                    <p className="truncate text-xl font-semibold tracking-tight text-white">
                      {resume.title || "Untitled Resume"}
                    </p>
                    <p className="mt-1.5 truncate text-sm font-medium text-violet-300/80">
                      {resume.jobTitle || "No job title added"}
                    </p>
                  </div>

                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/[0.08] bg-white/[0.045] text-zinc-300 shadow-inner shadow-white/[0.03] transition duration-300 group-hover:scale-105 group-hover:border-violet-400/30 group-hover:bg-violet-400/[0.12] group-hover:text-violet-200">
                    <FileText className="h-5 w-5" />
                  </div>
                </div>

                <div className="relative mt-5 grid grid-cols-2 gap-3">
                  <div className="rounded-2xl border border-white/[0.06] bg-white/[0.025] p-3.5">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-600">
                      Candidate
                    </p>
                    <p className="mt-2 truncate text-sm font-medium text-zinc-200">
                      {resume.fullName || "Not added"}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-white/[0.06] bg-white/[0.025] p-3.5">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-600">
                      Contact
                    </p>
                    <p className="mt-2 truncate text-sm font-medium text-zinc-200">
                      {resume.email || "Not added"}
                    </p>
                  </div>
                </div>

                <div className="relative mt-4 rounded-2xl border border-white/[0.06] bg-black/20 p-4">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-600">
                    Professional Summary
                  </p>
                  <p className="mt-2 line-clamp-3 min-h-[66px] text-sm leading-6 text-zinc-400">
                    {resume.summary || "No professional summary added yet."}
                  </p>
                </div>

                {/* Individual card actions */}
                <div className="relative mt-5 border-t border-white/[0.07] pt-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/resumes/${resume.id}/preview`}
                      className="inline-flex h-9 flex-1 items-center justify-center gap-2 rounded-xl border border-sky-400/20 bg-sky-400/[0.08] px-3 text-xs font-semibold text-sky-200 transition hover:border-sky-300/35 hover:bg-sky-400/[0.14]"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Preview
                    </Link>

                    <Link
                      href={`/builder/${resume.id}`}
                      className="inline-flex h-9 flex-1 items-center justify-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.035] px-3 text-xs font-semibold text-zinc-200 transition hover:border-violet-400/25 hover:bg-violet-400/[0.08] hover:text-violet-200"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </Link>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <Link
                      href={`/resumes/${resume.id}/preview`}
                      className="inline-flex h-9 flex-1 items-center justify-center gap-2 rounded-xl border border-emerald-400/20 bg-emerald-400/[0.07] px-3 text-xs font-semibold text-emerald-200 transition hover:border-emerald-300/35 hover:bg-emerald-400/[0.13]"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download
                    </Link>

                    <button
                      type="button"
                      onClick={() => handleDeleteResume(resume.id)}
                      disabled={deletingId === resume.id}
                      className="inline-flex h-9 flex-1 items-center justify-center gap-2 rounded-xl border border-red-500/20 bg-red-500/[0.07] px-3 text-xs font-semibold text-red-300 transition hover:border-red-400/30 hover:bg-red-500/[0.13] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {deletingId === resume.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5" />
                      )}
                      {deletingId === resume.id ? "Deleting..." : "Delete"}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </section>
        )}
      </div>
      
      {/* Dynamic float animation keyframes */}
      <style jsx>{`
        @keyframes resumeFloat {
          0%, 100% {
            transform: translateY(0) rotate(-8deg);
          }
          50% {
            transform: translateY(-14px) rotate(-5deg);
          }
        }

        @keyframes resumeFloatDelayed {
          0%, 100% {
            transform: translateY(0) rotate(7deg);
          }
          50% {
            transform: translateY(12px) rotate(4deg);
          }
        }

        .resume-float {
          animation: resumeFloat 6s ease-in-out infinite;
        }

        .resume-float-delayed {
          animation: resumeFloatDelayed 7s ease-in-out infinite;
        }

        @media (prefers-reduced-motion: reduce) {
          .resume-float,
          .resume-float-delayed {
            animation: none;
          }
        }
      `}</style>
    </main>
  );
}