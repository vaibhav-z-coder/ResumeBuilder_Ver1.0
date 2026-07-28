"use client";

import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { getSession } from "next-auth/react";
import { toJpeg, toPng } from "html-to-image";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Download,
  Edit3,
  FileImage,
  Loader2,
  Printer,
} from "lucide-react";

type Resume = {
  id: string;
  title: string;
  fullName: string;
  jobTitle: string;
  email: string;
  phone: string;
  summary: string;
  education: unknown[];
  experience: unknown[];
  projects: unknown[];
  skills: unknown[];
  certifications: unknown[];
};

type ResumeResponse = {
  success: boolean;
  message?: string;
  resume?: Resume;
};

const normalizeItems = (value: unknown) => {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((item) => {
      if (typeof item === "string") {
        return item.trim();
      }

      if (item && typeof item === "object") {
        return Object.values(item)
          .filter((entry) => typeof entry === "string" || typeof entry === "number")
          .join(" · ");
      }

      return "";
    })
    .filter(Boolean);
};


const downloadBlob = (blob: Blob, filename: string) => {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
};

const dataUrlToBlob = async (dataUrl: string) => {
  const response = await fetch(dataUrl);

  if (!response.ok) {
    throw new Error("Unable to prepare the downloaded file.");
  }

  return response.blob();
};


const createPdfFromJpeg = async (
  jpegBlob: Blob,
  imageWidth: number,
  imageHeight: number,
) => {
  const jpegBytes = new Uint8Array(await jpegBlob.arrayBuffer());
  const pageWidth = 595.28;
  const pageHeight = 841.89;
  const scale = Math.min(pageWidth / imageWidth, pageHeight / imageHeight);
  const drawWidth = imageWidth * scale;
  const drawHeight = imageHeight * scale;
  const offsetX = (pageWidth - drawWidth) / 2;
  const offsetY = (pageHeight - drawHeight) / 2;

  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [0];
  let byteLength = 0;

  const pushText = (value: string) => {
    const bytes = encoder.encode(value);
    chunks.push(bytes);
    byteLength += bytes.length;
  };

  const pushBytes = (value: Uint8Array) => {
    chunks.push(value);
    byteLength += value.length;
  };

  const startObject = (id: number) => {
    offsets[id] = byteLength;
    pushText(`${id} 0 obj\n`);
  };

  pushText("%PDF-1.4\n");

  startObject(1);
  pushText("<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");

  startObject(2);
  pushText("<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n");

  startObject(3);
  pushText(
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`,
  );

  startObject(4);
  pushText(
    `<< /Type /XObject /Subtype /Image /Width ${imageWidth} /Height ${imageHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`,
  );
  pushBytes(jpegBytes);
  pushText("\nendstream\nendobj\n");

  const content = `q\n${drawWidth.toFixed(2)} 0 0 ${drawHeight.toFixed(2)} ${offsetX.toFixed(2)} ${offsetY.toFixed(2)} cm\n/Im0 Do\nQ\n`;
  const contentBytes = encoder.encode(content);

  startObject(5);
  pushText(`<< /Length ${contentBytes.length} >>\nstream\n`);
  pushBytes(contentBytes);
  pushText("endstream\nendobj\n");

  const xrefOffset = byteLength;
  pushText("xref\n0 6\n0000000000 65535 f \n");
  for (let index = 1; index <= 5; index += 1) {
    pushText(`${String(offsets[index]).padStart(10, "0")} 00000 n \n`);
  }

  pushText(
    `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`,
  );

  return new Blob(chunks.map((chunk) => Uint8Array.from(chunk)), {
    type: "application/pdf",
  });
};

export default function ResumePreviewPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const previewRef = useRef<HTMLElement | null>(null);
  const autoDownloadStartedRef = useRef(false);
  const resumeId = params.id;

  const [resume, setResume] = useState<Resume | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [isDownloading, setIsDownloading] = useState(false);

  const handleBack = () => {
    if (window.history.length > 1) {
      router.back();
      return;
    }

    router.push("/resumes");
  };

  useEffect(() => {
    let isMounted = true;

    const loadResume = async () => {
      try {
        const session = await getSession();

        if (!session) {
          router.replace("/login");
          return;
        }

        const response = await fetch(`/api/resumes/${encodeURIComponent(resumeId)}`, {
          method: "GET",
          cache: "no-store",
        });

        const rawResponse = await response.text();

        if (!rawResponse) {
          throw new Error("The resume API returned an empty response.");
        }

        const data = JSON.parse(rawResponse) as ResumeResponse;

        if (!response.ok || !data.resume) {
          throw new Error(data.message || "Unable to load this resume.");
        }

        if (isMounted) {
          setResume(data.resume);
        }
      } catch (error) {
        console.error("Failed to load resume preview:", error);

        if (isMounted) {
          setMessage(
            error instanceof Error
              ? error.message
              : "Unable to load this resume preview.",
          );
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    void loadResume();

    return () => {
      isMounted = false;
    };
  }, [resumeId, router]);

  const downloadResume = async (format: "png" | "pdf") => {
    if (!previewRef.current || !resume || isDownloading) {
      return;
    }

    try {
      setIsDownloading(true);
      setMessage("");

      await document.fonts.ready;

      const element = previewRef.current;
      const exportWidth = element.scrollWidth;
      const exportHeight = element.scrollHeight;
      const exportOptions = {
        backgroundColor: "#ffffff",
        cacheBust: true,
        pixelRatio: 2,
        skipFonts: true,
        width: exportWidth,
        height: exportHeight,
        style: {
          margin: "0",
          boxShadow: "none",
        },
      };
      const safeTitle = (resume.title || resume.fullName || "resume")
        .trim()
        .replace(/[^a-z0-9]+/gi, "-")
        .replace(/^-+|-+$/g, "")
        .toLowerCase();

      if (format === "png") {
        const pngDataUrl = await toPng(element, exportOptions);
        const pngBlob = await dataUrlToBlob(pngDataUrl);
        downloadBlob(pngBlob, `${safeTitle || "resume"}.png`);
        return;
      }

      const jpegDataUrl = await toJpeg(element, {
        ...exportOptions,
        quality: 0.95,
      });
      const jpegBlob = await dataUrlToBlob(jpegDataUrl);

      const pdfBlob = await createPdfFromJpeg(
        jpegBlob,
        exportWidth * 2,
        exportHeight * 2,
      );
      downloadBlob(pdfBlob, `${safeTitle || "resume"}.pdf`);
    } catch (error) {
      console.error("Resume download failed:", error);
      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to download this resume.",
      );
    } finally {
      setIsDownloading(false);
    }
  };

  useEffect(() => {
    const requestedFormat = searchParams.get("download");

    if (
      !resume ||
      autoDownloadStartedRef.current ||
      (requestedFormat !== "png" && requestedFormat !== "pdf")
    ) {
      return;
    }

    autoDownloadStartedRef.current = true;
    const timer = window.setTimeout(() => {
      void downloadResume(requestedFormat);
      router.replace(`/resumes/${encodeURIComponent(resume.id)}/preview`);
    }, 250);

    return () => window.clearTimeout(timer);
  }, [resume, router, searchParams]);

  const sections = useMemo(() => {
    if (!resume) {
      return [];
    }

    return [
      ["Experience", normalizeItems(resume.experience)],
      ["Education", normalizeItems(resume.education)],
      ["Projects", normalizeItems(resume.projects)],
      ["Skills", normalizeItems(resume.skills)],
      ["Certifications", normalizeItems(resume.certifications)],
    ] as const;
  }, [resume]);

  if (isLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-zinc-950 text-white">
        <div className="flex items-center gap-3 text-sm text-zinc-400">
          <Loader2 className="h-5 w-5 animate-spin" />
          Loading resume preview...
        </div>
      </main>
    );
  }

  if (!resume) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-zinc-950 px-5 text-white">
        <div className="w-full max-w-lg rounded-3xl border border-red-500/20 bg-red-500/10 p-6 text-center">
          <p className="text-sm text-red-300">
            {message || "Resume not found."}
          </p>
          <button
            type="button"
            onClick={handleBack}
            className="mt-5 inline-flex items-center gap-2 rounded-xl border border-zinc-700 px-4 py-2 text-sm text-zinc-200 transition hover:bg-zinc-900"
          >
            <ArrowLeft className="h-4 w-4" />
            Go back
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-zinc-950 px-4 py-6 text-white print:bg-white print:p-0">
      <div className="mx-auto max-w-5xl">
        <div className="mb-6 flex flex-col gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/80 p-4 sm:flex-row sm:items-center sm:justify-between print:hidden">
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex items-center gap-2 text-sm text-zinc-400 transition hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Go back
          </button>

          <div className="flex flex-wrap gap-2">
            <Link
              href={`/builder/${resume.id}`}
              className="inline-flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-2 text-sm font-medium text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-900"
            >
              <Edit3 className="h-4 w-4" />
              Edit
            </Link>
            <button
              type="button"
              onClick={() => void downloadResume("png")}
              disabled={isDownloading}
              className="inline-flex items-center gap-2 rounded-xl border border-violet-400/25 bg-violet-400/10 px-4 py-2 text-sm font-medium text-violet-100 transition hover:border-violet-300/40 hover:bg-violet-400/20 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isDownloading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <FileImage className="h-4 w-4" />
              )}
              Download PNG
            </button>

            <button
              type="button"
              onClick={() => void downloadResume("pdf")}
              disabled={isDownloading}
              className="inline-flex items-center gap-2 rounded-xl border border-sky-400/25 bg-sky-400/10 px-4 py-2 text-sm font-medium text-sky-100 transition hover:border-sky-300/40 hover:bg-sky-400/20 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isDownloading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              Download PDF
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-semibold text-black transition hover:bg-zinc-200"
            >
              <Printer className="h-4 w-4" />
              Print / Save PDF
            </button>
          </div>
        </div>
        {message && (
          <div className="mx-auto mb-4 max-w-[820px] rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-300 print:hidden">
            {message}
          </div>
        )}
        <article
          ref={previewRef}
          className="resume-preview mx-auto min-h-[1120px] max-w-[820px] bg-white px-12 py-11 text-zinc-900 shadow-[0_4px_40px_rgba(0,0,0,0.4)] print:min-h-0 print:max-w-none print:shadow-none sm:px-14 sm:py-12"
        >
          <header className="border-b-2 border-[#1a365d] pb-5">
            <h1 className="text-[28px] font-bold leading-tight tracking-[-0.01em] text-[#1a365d]" style={{ fontFamily: 'var(--font-playfair), Georgia, serif' }}>
              {resume.fullName || "Unnamed Candidate"}
            </h1>
            {resume.jobTitle && (
              <p className="mt-1.5 text-[13px] font-medium uppercase tracking-[0.08em] text-zinc-500">
                {resume.jobTitle}
              </p>
            )}
            <div className="mt-3 flex flex-wrap items-center gap-x-1.5 text-[10.5px] text-zinc-600">
              {resume.email && <span>{resume.email}</span>}
              {resume.phone && <><span className="text-zinc-300">|</span><span>{resume.phone}</span></>}
            </div>
          </header>

          {resume.summary && (
            <section className="mt-5">
              <h2 className="border-b-[1.5px] border-[#1a365d] pb-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[#1a365d]">
                Professional Summary
              </h2>
              <p className="mt-3 whitespace-pre-line text-[11.5px] leading-[1.55] text-zinc-700">
                {resume.summary}
              </p>
            </section>
          )}

          <div className="mt-2 space-y-1">
            {sections.map(([label, items]) =>
              items.length > 0 ? (
                <section key={label} className="mt-5">
                  <h2 className="border-b-[1.5px] border-[#1a365d] pb-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[#1a365d]">
                    {label}
                  </h2>

                  {label === "Skills" ? (
                    <p className="mt-3 text-[11.5px] leading-[1.6] text-zinc-700">
                      {items.join('  \u2022  ')}
                    </p>
                  ) : (
                    <div className="mt-3 space-y-2">
                      {items.map((item, index) => (
                        <div
                          key={`${label}-${index}`}
                          className="flex gap-2 text-[11.5px] leading-[1.55] text-zinc-700"
                        >
                          <span className="mt-[6px] h-[4px] w-[4px] shrink-0 rounded-full bg-zinc-500" />
                          <span className="min-w-0 break-words [overflow-wrap:anywhere]">
                            {item}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              ) : null,
            )}
          </div>
        </article>
      </div>
    </main>
  );
}
