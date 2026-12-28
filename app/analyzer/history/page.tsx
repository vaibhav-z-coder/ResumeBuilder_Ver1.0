

"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getSession } from "next-auth/react";
import {
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Copy,
  Eye,
  FileSearch,
  ImageDown,
  Loader2,
  RotateCcw,
  Share2,
  Target,
  Trash2,
  TriangleAlert,
  X,
} from "lucide-react";

type AnalysisItem = {
  id: string;
  resumeFileName: string;
  jobFileName: string;
  atsScore: number;
  summary: string;
  matchedKeywords: string[];
  missingKeywords: string[];
  strengths: string[];
  improvements: string[];
  createdAt: string;
  updatedAt: string;
};

type AnalysisHistoryResponse = {
  success: boolean;
  message?: string;
  page?: number;
  limit?: number;
  total?: number;
  totalPages?: number;
  analyses?: AnalysisItem[];
};

const PAGE_LIMIT = 6;

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

function getScoreTone(score: number) {
  if (score >= 80) {
    return "border-emerald-400/20 bg-emerald-400/10 text-emerald-300";
  }

  if (score >= 60) {
    return "border-amber-400/20 bg-amber-400/10 text-amber-300";
  }

  return "border-rose-400/20 bg-rose-400/10 text-rose-300";
}

function wrapCanvasText(
  context: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
) {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let currentLine = "";

  for (const word of words) {
    const testLine = currentLine ? `${currentLine} ${word}` : word;

    if (context.measureText(testLine).width <= maxWidth) {
      currentLine = testLine;
    } else {
      if (currentLine) lines.push(currentLine);
      currentLine = word;
    }
  }

  if (currentLine) lines.push(currentLine);
  return lines;
}

function drawRoundedRect(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
  fillStyle: string,
  strokeStyle?: string,
) {
  context.beginPath();
  context.roundRect(x, y, width, height, radius);
  context.fillStyle = fillStyle;
  context.fill();

  if (strokeStyle) {
    context.strokeStyle = strokeStyle;
    context.lineWidth = 2;
    context.stroke();
  }
}

async function createAnalysisImage(analysis: AnalysisItem) {
  const canvas = document.createElement("canvas");
  canvas.width = 1400;
  canvas.height = 1900;

  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("Unable to create analysis image.");
  }

  const background = context.createLinearGradient(0, 0, 1400, 1900);
  background.addColorStop(0, "#070708");
  background.addColorStop(0.55, "#111118");
  background.addColorStop(1, "#09090B");
  context.fillStyle = background;
  context.fillRect(0, 0, canvas.width, canvas.height);

  const cardX = 70;
  const cardY = 70;
  const cardWidth = 1260;
  const cardHeight = 1760;
  drawRoundedRect(
    context,
    cardX,
    cardY,
    cardWidth,
    cardHeight,
    42,
    "rgba(14, 14, 20, 0.97)",
    "rgba(255,255,255,0.11)",
  );

  context.fillStyle = "#C4B5FD";
  context.font = "700 28px Arial";
  context.fillText("SAVED ATS REPORT", 120, 145);

  context.fillStyle = "#FFFFFF";
  context.font = "700 48px Arial";
  context.fillText(
    analysis.resumeFileName || "Resume Analysis",
    120,
    215,
    880,
  );

  context.fillStyle = "#8B8B97";
  context.font = "400 24px Arial";
  context.fillText(
    analysis.jobFileName || "Pasted job description",
    120,
    260,
    880,
  );

  const scoreColor =
    analysis.atsScore >= 80
      ? "#6EE7B7"
      : analysis.atsScore >= 60
        ? "#FCD34D"
        : "#FDA4AF";

  drawRoundedRect(
    context,
    1040,
    115,
    220,
    175,
    28,
    "rgba(255,255,255,0.045)",
    "rgba(255,255,255,0.10)",
  );
  context.textAlign = "center";
  context.fillStyle = scoreColor;
  context.font = "700 26px Arial";
  context.fillText("ATS SCORE", 1150, 165);
  context.font = "800 72px Arial";
  context.fillText(String(analysis.atsScore), 1150, 245);
  context.textAlign = "left";

  let cursorY = 345;

  const drawSection = (
    title: string,
    bodyLines: string[],
    accent: string,
    minimumHeight = 180,
  ) => {
    context.font = "400 25px Arial";
    const wrappedLines = bodyLines.flatMap((line) =>
      wrapCanvasText(context, line, 1120),
    );
    const sectionHeight = Math.max(
      minimumHeight,
      95 + wrappedLines.length * 38,
    );

    drawRoundedRect(
      context,
      110,
      cursorY,
      1180,
      sectionHeight,
      28,
      "rgba(255,255,255,0.035)",
      "rgba(255,255,255,0.08)",
    );

    context.fillStyle = accent;
    context.font = "700 28px Arial";
    context.fillText(title, 150, cursorY + 52);

    context.fillStyle = "#D4D4D8";
    context.font = "400 25px Arial";
    let textY = cursorY + 100;

    for (const line of wrappedLines) {
      context.fillText(line, 150, textY);
      textY += 38;
    }

    cursorY += sectionHeight + 28;
  };

  drawSection(
    "Analysis Summary",
    [analysis.summary || "No summary was recorded."],
    "#C4B5FD",
    230,
  );

  drawSection(
    "Matched Keywords",
    [
      analysis.matchedKeywords.length > 0
        ? analysis.matchedKeywords.join("  •  ")
        : "No matched keywords were recorded.",
    ],
    "#6EE7B7",
  );

  drawSection(
    "Missing Keywords",
    [
      analysis.missingKeywords.length > 0
        ? analysis.missingKeywords.join("  •  ")
        : "No missing keywords were recorded.",
    ],
    "#FCD34D",
  );

  drawSection(
    "Strengths",
    analysis.strengths.length > 0
      ? analysis.strengths.map((item) => `• ${item}`)
      : ["No strengths were recorded."],
    "#6EE7B7",
  );

  drawSection(
    "Improvements",
    analysis.improvements.length > 0
      ? analysis.improvements.map((item) => `• ${item}`)
      : ["No improvements were recorded."],
    "#C4B5FD",
  );

  context.fillStyle = "#71717A";
  context.font = "400 21px Arial";
  context.fillText(`Created ${formatDate(analysis.createdAt)}`, 120, 1780);
  context.textAlign = "right";
  context.fillText(`Updated ${formatDate(analysis.updatedAt)}`, 1280, 1780);
  context.textAlign = "left";

  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Unable to generate analysis image."));
    }, "image/png");
  });
}

export default function AnalysisHistoryPage() {
  const router = useRouter();
  const [analyses, setAnalyses] = useState<AnalysisItem[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [selectedAnalysis, setSelectedAnalysis] = useState<AnalysisItem | null>(
    null,
  );
  const [message, setMessage] = useState("");

  const pageLabel = useMemo(
    () => `Page ${page} of ${Math.max(totalPages, 1)}`,
    [page, totalPages],
  );

  const loadAnalyses = useCallback(async () => {
    setIsLoading(true);
    setMessage("");

    try {
      const response = await fetch(
        `/api/analyses?page=${page}&limit=${PAGE_LIMIT}`,
        { cache: "no-store" },
      );
      const data = (await response.json()) as AnalysisHistoryResponse;

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load analysis history.");
      }

      setAnalyses(data.analyses ?? []);
      setTotal(data.total ?? 0);
      setTotalPages(Math.max(data.totalPages ?? 1, 1));
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to load analysis history.",
      );
    } finally {
      setIsLoading(false);
    }
  }, [page]);

  useEffect(() => {
  let isActive = true;

  const checkSession = async () => {
    try {
      const session = await getSession();

      if (!isActive) return;

      if (!session) {
        router.replace("/login");
        setIsLoading(false);
        return;
      }

      setIsAuthenticated(true);
    } catch (error) {
      console.error("Failed to verify session:", error);

      if (isActive) {
        router.replace("/login");
        setIsLoading(false);
      }
    }
  };

  void checkSession();

  return () => {
    isActive = false;
  };
}, [router]);

  useEffect(() => {
  if (!isAuthenticated) return;

  const runLoad = async () => {
    await loadAnalyses();
  };

  void runLoad();
}, [isAuthenticated, loadAnalyses]);

  const handleDelete = async (analysisId: string) => {
    const confirmed = window.confirm(
      "Delete this saved analysis? This action cannot be undone.",
    );

    if (!confirmed) return;

    setDeletingId(analysisId);
    setMessage("");

    try {
      const response = await fetch(
        `/api/analyses?id=${encodeURIComponent(analysisId)}`,
        { method: "DELETE" },
      );
      const data = (await response.json()) as AnalysisHistoryResponse;

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to delete this analysis.");
      }

      setAnalyses((current) =>
        current.filter((analysis) => analysis.id !== analysisId),
      );
      setTotal((current) => Math.max(0, current - 1));
      setMessage("Analysis deleted successfully.");

      if (analyses.length === 1 && page > 1) {
        setPage((current) => current - 1);
      }
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to delete this analysis.",
      );
    } finally {
      setDeletingId(null);
    }
  };

  const handleShare = async (analysis: AnalysisItem) => {
    try {
      setMessage("Preparing full ATS report image...");
      const imageBlob = await createAnalysisImage(analysis);
      const imageFile = new File(
        [imageBlob],
        `ats-analysis-${analysis.atsScore}.png`,
        { type: "image/png" },
      );

      const isMobileDevice = /Android|iPhone|iPad|iPod/i.test(
        navigator.userAgent,
      );

      if (
        isMobileDevice &&
        navigator.share &&
        navigator.canShare?.({ files: [imageFile] })
      ) {
        await navigator.share({
          files: [imageFile],
        });
        setMessage("Full ATS report shared successfully.");
        return;
      }

      if (navigator.clipboard && "ClipboardItem" in window) {
        await navigator.clipboard.write([
          new ClipboardItem({ "image/png": imageBlob }),
        ]);
        setMessage(
          "One ATS report image copied. Paste it directly into WhatsApp or another app.",
        );
        return;
      }

      const imageUrl = URL.createObjectURL(imageBlob);
      const anchor = document.createElement("a");
      anchor.href = imageUrl;
      anchor.download = `ats-analysis-${analysis.atsScore}.png`;
      anchor.click();
      URL.revokeObjectURL(imageUrl);
      setMessage("Sharing is unsupported, so the ATS report image was downloaded.");
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        setMessage("");
        return;
      }

      setMessage("Unable to prepare the full ATS report image.");
    }
  };

  const handleCopyReport = async (analysis: AnalysisItem) => {
    try {
      setMessage("Preparing colored ATS report...");
      const imageBlob = await createAnalysisImage(analysis);

      if (navigator.clipboard && "ClipboardItem" in window) {
        await navigator.clipboard.write([
          new ClipboardItem({ "image/png": imageBlob }),
        ]);
        setMessage("Full colored ATS report copied. Paste it as an image.");
        return;
      }

      const completeText = [
        `ATS Score: ${analysis.atsScore}/100`,
        `Resume: ${analysis.resumeFileName || "Resume analysis"}`,
        `Job Description: ${analysis.jobFileName || "Pasted job description"}`,
        "",
        "Analysis Summary",
        analysis.summary,
        "",
        "Matched Keywords",
        analysis.matchedKeywords.join(", ") || "None",
        "",
        "Missing Keywords",
        analysis.missingKeywords.join(", ") || "None",
        "",
        "Strengths",
        analysis.strengths.map((item) => `• ${item}`).join("\n") || "None",
        "",
        "Improvements",
        analysis.improvements.map((item) => `• ${item}`).join("\n") || "None",
      ].join("\n");

      await navigator.clipboard.writeText(completeText);
      setMessage("Full ATS report copied as text.");
    } catch {
      setMessage("Unable to copy this ATS report.");
    }
  };

  return (
    <main className="min-h-screen bg-[#070708] px-4 py-6 text-white sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex flex-col gap-5 border-b border-white/[0.08] pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <Link
              href="/analyzer"
              className="mb-4 inline-flex items-center gap-2 text-sm text-zinc-400 transition hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Analyzer
            </Link>

            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.22em] text-violet-300/80">
              ATS Workspace
            </p>
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              Analysis History
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-zinc-400">
              Review saved ATS reports, compare past scores, and remove records you
              no longer need.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.035] px-4 py-3">
              <p className="text-xs uppercase tracking-[0.16em] text-zinc-500">
                Saved reports
              </p>
              <p className="mt-1 text-2xl font-semibold text-white">{total}</p>
            </div>

            <button
              type="button"
              onClick={() => void loadAnalyses()}
              disabled={isLoading}
              className="inline-flex h-12 items-center gap-2 rounded-2xl border border-white/[0.08] bg-white/[0.035] px-4 text-sm font-medium text-zinc-200 transition hover:border-white/[0.16] hover:bg-white/[0.06]"
            >
              <RotateCcw className="h-4 w-4" />
              Refresh
            </button>
          </div>
        </div>

        {message && (
          <div className="mb-6 rounded-2xl border border-white/[0.08] bg-white/[0.035] px-4 py-3 text-sm text-zinc-300">
            {message}
          </div>
        )}

        {isLoading ? (
          <div
            aria-label="Loading saved analyses"
            aria-busy="true"
            className="grid gap-5 lg:grid-cols-2"
          >
            {Array.from({ length: PAGE_LIMIT }).map((_, index) => (
              <article
                key={index}
                className="min-h-[430px] animate-pulse rounded-[26px] border border-white/[0.08] bg-[#0D0D10] p-5"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="h-3 w-28 rounded bg-zinc-800" />
                    <div className="mt-5 h-5 w-3/4 rounded bg-zinc-800" />
                    <div className="mt-3 h-4 w-1/2 rounded bg-zinc-900" />
                  </div>
                  <div className="h-16 w-16 rounded-2xl bg-zinc-800" />
                </div>
                <div className="mt-8 space-y-3">
                  <div className="h-3 w-full rounded bg-zinc-800" />
                  <div className="h-3 w-full rounded bg-zinc-800" />
                  <div className="h-3 w-2/3 rounded bg-zinc-800" />
                </div>
                <div className="mt-8 grid grid-cols-2 gap-3">
                  <div className="h-20 rounded-2xl bg-zinc-900" />
                  <div className="h-20 rounded-2xl bg-zinc-900" />
                </div>
                <div className="mt-8 flex justify-end gap-2 border-t border-white/[0.07] pt-4">
                  <div className="h-10 w-24 rounded-xl bg-zinc-800" />
                  <div className="h-10 w-20 rounded-xl bg-zinc-800" />
                  <div className="h-10 w-20 rounded-xl bg-zinc-800" />
                </div>
              </article>
            ))}
          </div>
        ) : analyses.length === 0 ? (
          <div className="flex min-h-[420px] flex-col items-center justify-center rounded-[28px] border border-dashed border-white/[0.12] bg-white/[0.02] px-6 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-violet-400/20 bg-violet-400/10">
              <FileSearch className="h-7 w-7 text-violet-300" />
            </div>
            <h2 className="mt-6 text-xl font-semibold">No saved analyses yet</h2>
            <p className="mt-2 max-w-md text-sm leading-6 text-zinc-400">
              Run your first ATS analysis. Successful reports will appear here
              automatically.
            </p>
            <Link
              href="/analyzer"
              className="mt-6 inline-flex h-11 items-center justify-center rounded-2xl bg-white px-5 text-sm font-semibold text-black transition hover:bg-zinc-200"
            >
              Analyze a Resume
            </Link>
          </div>
        ) : (
          <>
            <div className="grid auto-rows-fr gap-5 lg:grid-cols-2">
              {analyses.map((analysis) => (
                <article
                  key={analysis.id}
                  className="group flex h-full min-h-[430px] flex-col rounded-[26px] border border-white/[0.08] bg-[#0D0D10] p-5 shadow-[0_18px_50px_rgba(0,0,0,0.22)] transition hover:-translate-y-0.5 hover:border-white/[0.14]"
                >
                  <div className="flex min-h-[88px] items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs text-zinc-500">
                        <Clock3 className="h-3.5 w-3.5" />
                        {formatDate(analysis.createdAt)}
                      </div>
                      <h2 className="mt-3 truncate text-lg font-semibold text-white">
                        {analysis.resumeFileName || "Resume analysis"}
                      </h2>
                      <p className="mt-1 truncate text-sm text-zinc-500">
                        {analysis.jobFileName || "Pasted job description"}
                      </p>
                    </div>

                    <div
                      className={`shrink-0 rounded-2xl border px-3 py-2 text-center ${getScoreTone(
                        analysis.atsScore,
                      )}`}
                    >
                      <p className="text-[10px] font-semibold uppercase tracking-[0.14em] opacity-75">
                        ATS
                      </p>
                      <p className="text-xl font-bold">{analysis.atsScore}</p>
                    </div>
                  </div>

                  <p className="mt-5 min-h-[96px] line-clamp-4 text-sm leading-6 text-zinc-300">
                    {analysis.summary}
                  </p>

                  <div className="mt-5 grid gap-3 sm:grid-cols-2">
                    <div className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4">
                      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-emerald-300/80">
                        Matched
                      </p>
                      <p className="mt-2 text-sm text-zinc-300">
                        {analysis.matchedKeywords.length} keywords
                      </p>
                    </div>
                    <div className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4">
                      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-amber-300/80">
                        Missing
                      </p>
                      <p className="mt-2 text-sm text-zinc-300">
                        {analysis.missingKeywords.length} keywords
                      </p>
                    </div>
                  </div>

                  <div className="mt-auto flex flex-col gap-3 border-t border-white/[0.07] pt-4 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-xs text-zinc-600">
                      Updated {formatDate(analysis.updatedAt)}
                    </p>

                    <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                      <button
                        type="button"
                        onClick={() => setSelectedAnalysis(analysis)}
                        className="inline-flex h-10 items-center gap-2 rounded-xl border border-violet-400/15 bg-violet-400/[0.07] px-3 text-sm font-medium text-violet-200 transition hover:border-violet-400/25 hover:bg-violet-400/[0.11]"
                      >
                        <Eye className="h-4 w-4" />
                        View Details
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleShare(analysis)}
                        className="inline-flex h-10 items-center gap-2 rounded-xl border border-sky-400/15 bg-sky-400/[0.07] px-3 text-sm font-medium text-sky-200 transition hover:border-sky-400/25 hover:bg-sky-400/[0.11]"
                      >
                        <Share2 className="h-4 w-4" />
                        Share
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleDelete(analysis.id)}
                        disabled={deletingId === analysis.id}
                        className="inline-flex h-10 items-center gap-2 rounded-xl border border-rose-400/15 bg-rose-400/[0.07] px-3 text-sm font-medium text-rose-300 transition hover:border-rose-400/25 hover:bg-rose-400/[0.11] disabled:cursor-wait disabled:opacity-60"
                      >
                        {deletingId === analysis.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Trash2 className="h-4 w-4" />
                        )}
                        Delete
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            <div className="mt-8 flex flex-col items-center justify-between gap-4 rounded-2xl border border-white/[0.08] bg-white/[0.025] px-4 py-4 sm:flex-row">
              <p className="text-sm text-zinc-500">{pageLabel}</p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  disabled={page <= 1 || isLoading}
                  className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.035] px-3 text-sm text-zinc-300 transition hover:bg-white/[0.06] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setPage((current) => Math.min(totalPages, current + 1))
                  }
                  disabled={page >= totalPages || isLoading}
                  className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.035] px-3 text-sm text-zinc-300 transition hover:bg-white/[0.06] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
      {selectedAnalysis && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-4 py-6 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="analysis-details-title"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedAnalysis(null);
            }
          }}
        >
          <div className="max-h-[90vh] w-full max-w-5xl overflow-y-auto rounded-[30px] border border-white/[0.1] bg-[#0B0B0E] shadow-[0_30px_100px_rgba(0,0,0,0.65)]">
            <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-white/[0.08] bg-[#0B0B0E]/95 px-5 py-5 backdrop-blur-xl sm:px-7">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-violet-300/80">
                  Saved ATS Report
                </p>
                <h2
                  id="analysis-details-title"
                  className="mt-2 text-2xl font-semibold tracking-tight text-white"
                >
                  {selectedAnalysis.resumeFileName || "Resume analysis"}
                </h2>
                <p className="mt-1 text-sm text-zinc-500">
                  {selectedAnalysis.jobFileName || "Pasted job description"}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleCopyReport(selectedAnalysis)}
                  className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.04] px-3 text-sm font-medium text-zinc-200 transition hover:border-violet-400/25 hover:bg-violet-400/[0.08]"
                >
                  <Copy className="h-4 w-4 text-violet-300" />
                  Copy Report
                </button>

                <button
                  type="button"
                  onClick={() => void handleShare(selectedAnalysis)}
                  className="inline-flex h-10 items-center gap-2 rounded-xl border border-sky-400/15 bg-sky-400/[0.07] px-3 text-sm font-medium text-sky-200 transition hover:border-sky-400/25 hover:bg-sky-400/[0.11]"
                >
                  <ImageDown className="h-4 w-4" />
                  Share Image
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedAnalysis(null)}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.04] text-zinc-400 transition hover:bg-white/[0.08] hover:text-white"
                  aria-label="Close analysis details"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="space-y-6 p-5 sm:p-7">
              <div className="grid gap-4 lg:grid-cols-[180px_1fr]">
                <div
                  className={`flex min-h-[150px] flex-col items-center justify-center rounded-3xl border ${getScoreTone(
                    selectedAnalysis.atsScore,
                  )}`}
                >
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] opacity-75">
                    ATS Score
                  </p>
                  <p className="mt-2 text-5xl font-bold">
                    {selectedAnalysis.atsScore}
                  </p>
                  <p className="mt-1 text-sm opacity-70">out of 100</p>
                </div>

                <section className="rounded-3xl border border-white/[0.08] bg-white/[0.025] p-5">
                  <div className="flex items-center gap-2 text-violet-300">
                    <Target className="h-5 w-5" />
                    <h3 className="font-semibold">Analysis Summary</h3>
                  </div>
                  <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-zinc-300">
                    {selectedAnalysis.summary}
                  </p>
                </section>
              </div>

              <div className="grid gap-5 lg:grid-cols-2">
                <section className="rounded-3xl border border-emerald-400/15 bg-emerald-400/[0.045] p-5">
                  <div className="flex items-center gap-2 text-emerald-300">
                    <CheckCircle2 className="h-5 w-5" />
                    <h3 className="font-semibold">Matched Keywords</h3>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {selectedAnalysis.matchedKeywords.length > 0 ? (
                      selectedAnalysis.matchedKeywords.map((keyword) => (
                        <span
                          key={keyword}
                          className="rounded-full border border-emerald-400/15 bg-emerald-400/[0.08] px-3 py-1.5 text-xs text-emerald-200"
                        >
                          {keyword}
                        </span>
                      ))
                    ) : (
                      <p className="text-sm text-zinc-500">
                        No matched keywords were recorded.
                      </p>
                    )}
                  </div>
                </section>

                <section className="rounded-3xl border border-amber-400/15 bg-amber-400/[0.045] p-5">
                  <div className="flex items-center gap-2 text-amber-300">
                    <TriangleAlert className="h-5 w-5" />
                    <h3 className="font-semibold">Missing Keywords</h3>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {selectedAnalysis.missingKeywords.length > 0 ? (
                      selectedAnalysis.missingKeywords.map((keyword) => (
                        <span
                          key={keyword}
                          className="rounded-full border border-amber-400/15 bg-amber-400/[0.08] px-3 py-1.5 text-xs text-amber-200"
                        >
                          {keyword}
                        </span>
                      ))
                    ) : (
                      <p className="text-sm text-zinc-500">
                        No missing keywords were recorded.
                      </p>
                    )}
                  </div>
                </section>
              </div>

              <div className="grid gap-5 lg:grid-cols-2">
                <section className="rounded-3xl border border-white/[0.08] bg-white/[0.025] p-5">
                  <h3 className="font-semibold text-white">Strengths</h3>
                  <ul className="mt-4 space-y-3">
                    {selectedAnalysis.strengths.length > 0 ? (
                      selectedAnalysis.strengths.map((strength) => (
                        <li
                          key={strength}
                          className="flex gap-3 text-sm leading-6 text-zinc-300"
                        >
                          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-300" />
                          {strength}
                        </li>
                      ))
                    ) : (
                      <li className="text-sm text-zinc-500">
                        No strengths were recorded.
                      </li>
                    )}
                  </ul>
                </section>

                <section className="rounded-3xl border border-white/[0.08] bg-white/[0.025] p-5">
                  <h3 className="font-semibold text-white">Improvements</h3>
                  <ul className="mt-4 space-y-3">
                    {selectedAnalysis.improvements.length > 0 ? (
                      selectedAnalysis.improvements.map((improvement) => (
                        <li
                          key={improvement}
                          className="flex gap-3 text-sm leading-6 text-zinc-300"
                        >
                          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-violet-300" />
                          {improvement}
                        </li>
                      ))
                    ) : (
                      <li className="text-sm text-zinc-500">
                        No improvements were recorded.
                      </li>
                    )}
                  </ul>
                </section>
              </div>

              <div className="flex flex-col gap-2 border-t border-white/[0.08] pt-5 text-xs text-zinc-600 sm:flex-row sm:items-center sm:justify-between">
                <span>Created {formatDate(selectedAnalysis.createdAt)}</span>
                <span>Updated {formatDate(selectedAnalysis.updatedAt)}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}