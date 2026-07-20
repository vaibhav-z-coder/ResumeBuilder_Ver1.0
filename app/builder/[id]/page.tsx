"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { getSession } from "next-auth/react";
import { useEffect, useState } from "react";
import { ArrowLeft, Loader2, Save } from "lucide-react";

type ResumeForm = {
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
  resume?: ResumeForm & {
    id: string;
  };
};

const emptyResume: ResumeForm = {
  title: "Untitled Resume",
  fullName: "",
  jobTitle: "",
  email: "",
  phone: "",
  summary: "",
  education: [],
  experience: [],
  projects: [],
  skills: [],
  certifications: [],
};

const extractReadableItem = (item: unknown): string => {
  if (typeof item === "string") {
    const trimmedItem = item.trim();

    if (!trimmedItem) {
      return "";
    }

    if (
      (trimmedItem.startsWith("{") && trimmedItem.endsWith("}")) ||
      (trimmedItem.startsWith("[") && trimmedItem.endsWith("]"))
    ) {
      try {
        const parsedItem = JSON.parse(trimmedItem) as unknown;

        if (Array.isArray(parsedItem)) {
          return parsedItem
            .map((nestedItem) => extractReadableItem(nestedItem))
            .filter(Boolean)
            .join("\n");
        }

        return extractReadableItem(parsedItem);
      } catch {
        // Keep the original text when it only resembles JSON.
      }
    }

    return trimmedItem
      .replace(/^\{?\s*["']?description["']?\s*:\s*["']?/, "")
      .replace(/["']?\s*\}?$/, "")
      .replace(/\\n/g, "\n")
      .trim();
  }

  if (item && typeof item === "object") {
    if (
      "description" in item &&
      typeof item.description === "string"
    ) {
      return extractReadableItem(item.description);
    }

    if ("title" in item && typeof item.title === "string") {
      return item.title.trim();
    }
  }

  return "";
};

const formatArrayField = (value: unknown) => {
  if (!Array.isArray(value)) {
    return extractReadableItem(value);
  }

  return value
    .map((item) => extractReadableItem(item))
    .filter(Boolean)
    .join("\n");
};

export default function EditResumePage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const resumeId = params.id;

  const [form, setForm] = useState<ResumeForm>(emptyResume);
  const [educationText, setEducationText] = useState("");
  const [experienceText, setExperienceText] = useState("");
  const [projectsText, setProjectsText] = useState("");
  const [skillsText, setSkillsText] = useState("");
  const [certificationsText, setCertificationsText] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);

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

        const data = (await response.json()) as ResumeResponse;

        if (!response.ok || !data.resume) {
          throw new Error(data.message || "Unable to load this resume.");
        }

        if (!isMounted) {
          return;
        }

        const loadedResume = data.resume;

        setForm({
          title: loadedResume.title || "Untitled Resume",
          fullName: loadedResume.fullName || "",
          jobTitle: loadedResume.jobTitle || "",
          email: loadedResume.email || "",
          phone: loadedResume.phone || "",
          summary: loadedResume.summary || "",
          education: Array.isArray(loadedResume.education)
            ? loadedResume.education
            : [],
          experience: Array.isArray(loadedResume.experience)
            ? loadedResume.experience
            : [],
          projects: Array.isArray(loadedResume.projects)
            ? loadedResume.projects
            : [],
          skills: Array.isArray(loadedResume.skills) ? loadedResume.skills : [],
          certifications: Array.isArray(loadedResume.certifications)
            ? loadedResume.certifications
            : [],
        });

        setEducationText(formatArrayField(loadedResume.education));
        setExperienceText(formatArrayField(loadedResume.experience));
        setProjectsText(formatArrayField(loadedResume.projects));
        setSkillsText(formatArrayField(loadedResume.skills));
        setCertificationsText(formatArrayField(loadedResume.certifications));
      } catch (error) {
        console.error("Failed to load resume:", error);

        if (isMounted) {
          setIsError(true);
          setMessage(
            error instanceof Error
              ? error.message
              : "Unable to load this resume.",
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

  const updateField = (field: keyof ResumeForm, value: string) => {
    setForm((currentForm) => ({
      ...currentForm,
      [field]: value,
    }));
  };

  const parseArrayField = (value: string) =>
    value
      .split("\n")
      .map((item) => item.trim())
      .filter(Boolean);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSaving(true);
    setMessage("");
    setIsError(false);

    const requiredFields = [
      ["Resume title", form.title],
      ["Full name", form.fullName],
      ["Email", form.email],
      ["Phone", form.phone],
    ] as const;

    const missingField = requiredFields.find(([, value]) => !value.trim());

    if (missingField) {
      setIsSaving(false);
      setIsError(true);
      setMessage(`${missingField[0]} is required.`);
      return;
    }

    try {
      const payload: ResumeForm = {
        ...form,
        title: form.title.trim() || "Untitled Resume",
        fullName: form.fullName.trim(),
        jobTitle: form.jobTitle.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        summary: form.summary.trim(),
        education: parseArrayField(educationText),
        experience: parseArrayField(experienceText),
        projects: parseArrayField(projectsText),
        skills: parseArrayField(skillsText),
        certifications: parseArrayField(certificationsText),
      };

      const response = await fetch(`/api/resumes/${encodeURIComponent(resumeId)}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = (await response.json()) as ResumeResponse;

      if (!response.ok) {
        throw new Error(data.message || "Unable to update this resume.");
      }

      setMessage("Resume updated successfully.");
      setIsError(false);

      window.setTimeout(() => {
        router.push("/resumes");
        router.refresh();
      }, 700);
    } catch (error) {
      console.error("Failed to update resume:", error);
      setIsError(true);
      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to update this resume.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-zinc-950 text-white">
        <div className="flex items-center gap-3 text-sm text-zinc-400">
          <Loader2 className="h-5 w-5 animate-spin" />
          Loading resume...
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-zinc-950 px-5 py-8 text-white">
      <div className="mx-auto max-w-5xl">
        <div className="flex flex-col gap-5 border-b border-zinc-800 pb-7 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <Link
              href="/resumes"
              className="inline-flex items-center gap-2 text-sm text-zinc-400 transition hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to resumes
            </Link>
            <h1 className="mt-4 text-4xl font-semibold tracking-tight">
              Edit resume
            </h1>
            <p className="mt-3 text-sm leading-6 text-zinc-400">
              Update the saved information and keep the same database record.
            </p>
          </div>
        </div>

        {message && (
          <div
            className={`mt-6 rounded-2xl border px-4 py-3 text-sm ${
              isError
                ? "border-red-500/30 bg-red-500/10 text-red-300"
                : "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
            }`}
          >
            {message}
          </div>
        )}

        <p className="mt-6 text-xs text-zinc-500">
          Fields marked with <span className="font-semibold text-red-400">*</span> are mandatory.
        </p>

        <form onSubmit={handleSubmit} className="mt-8 space-y-6">
          <section className="grid gap-5 rounded-3xl border border-zinc-800 bg-zinc-900/70 p-6 md:grid-cols-2">
            <label className="block md:col-span-2">
              <span className="mb-2 block text-sm font-medium text-zinc-300">
                Resume title <span className="text-red-400">*</span>
              </span>
              <input
                required
                value={form.title}
                onChange={(event) => updateField("title", event.target.value)}
                className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 outline-none transition focus:border-zinc-400"
              />
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-medium text-zinc-300">
                Full name <span className="text-red-400">*</span>
              </span>
              <input
                required
                value={form.fullName}
                onChange={(event) => updateField("fullName", event.target.value)}
                className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 outline-none transition focus:border-zinc-400"
              />
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-medium text-zinc-300">
                Job title
              </span>
              <input
                value={form.jobTitle}
                onChange={(event) => updateField("jobTitle", event.target.value)}
                className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 outline-none transition focus:border-zinc-400"
              />
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-medium text-zinc-300">
                Email <span className="text-red-400">*</span>
              </span>
              <input
                required
                type="email"
                value={form.email}
                onChange={(event) => updateField("email", event.target.value)}
                className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 outline-none transition focus:border-zinc-400"
              />
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-medium text-zinc-300">
                Phone <span className="text-red-400">*</span>
              </span>
              <input
                required
                value={form.phone}
                onChange={(event) => updateField("phone", event.target.value)}
                className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 outline-none transition focus:border-zinc-400"
              />
            </label>

            <label className="block md:col-span-2">
              <span className="mb-2 block text-sm font-medium text-zinc-300">
                Professional summary
              </span>
              <textarea
                rows={6}
                value={form.summary}
                onChange={(event) => updateField("summary", event.target.value)}
                className="w-full resize-y rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 outline-none transition focus:border-zinc-400"
              />
            </label>
          </section>

          <section className="grid gap-5 rounded-3xl border border-zinc-800 bg-zinc-900/70 p-6 md:grid-cols-2">
            {[
              {
                label: "Education",
                value: educationText,
                setter: setEducationText,
                placeholder: "B.Tech CSE, PW IOI",
                rows: 4,
                fullWidth: true,
              },
              {
                label: "Experience",
                value: experienceText,
                setter: setExperienceText,
                placeholder: "Frontend Intern at Company",
                rows: 6,
                fullWidth: true,
              },
              {
                label: "Projects",
                value: projectsText,
                setter: setProjectsText,
                placeholder: "Resume Builder, Expense Tracker",
                rows: 7,
                fullWidth: true,
              },
              {
                label: "Skills",
                value: skillsText,
                setter: setSkillsText,
                placeholder: "JavaScript, React, Node.js",
                rows: 3,
                fullWidth: false,
              },
              {
                label: "Certifications",
                value: certificationsText,
                setter: setCertificationsText,
                placeholder: "UI/UX Design, JavaScript",
                rows: 3,
                fullWidth: false,
              },
            ].map(({ label, value, setter, placeholder, rows, fullWidth }) => (
              <label
                key={label}
                className={`block ${fullWidth ? "md:col-span-2" : ""}`}
              >
                <span className="mb-2 block text-sm font-medium text-zinc-300">
                  {label}
                </span>
                <textarea
                  rows={rows}
                  value={value}
                  onChange={(event) => setter(event.target.value)}
                  placeholder={placeholder}
                  className="w-full resize-y rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-sm leading-6 outline-none transition placeholder:text-zinc-600 focus:border-zinc-400"
                />
                <p className="mt-2 text-xs text-zinc-600">
                  Add each item on a new line.
                </p>
              </label>
            ))}
          </section>

          <div className="flex justify-end gap-3">
            <Link
              href="/resumes"
              className="rounded-xl border border-zinc-700 px-5 py-3 text-sm font-medium text-zinc-300 transition hover:border-zinc-500 hover:bg-zinc-900"
            >
              Cancel
            </Link>

            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-black transition hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSaving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              {isSaving ? "Updating..." : "Update resume"}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}