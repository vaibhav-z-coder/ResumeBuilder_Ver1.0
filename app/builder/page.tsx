"use client";

import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";

import {
  ArrowLeft,
  ArrowRight,
  Bot,
  FileText,
  FolderOpen,
  Plus,
  Send,
  Sparkles,
  X,
} from "lucide-react";

type ChatMessage = {
  role: "assistant" | "user";
  content: string;
};

type ResumeAnswers = {
  fullName: string;
  resumeTitle: string;
  email: string;
  phone: string;
  location: string;
  website: string;
  targetRole: string;
  summary: string;
  education: string;
  educationInstitution: string;
  educationPeriod: string;
  educationResult: string;
  experience: string;
  experienceCompany: string;
  experiencePeriod: string;
  projects: string;
  projectLinks: string;
  skills: string;
  certifications: string;
  certificationIssuerAndYear: string;
  linkedin: string;
  github: string;
  achievements: string;
  languagesAndStrengths: string;
};

const resumeQuestions: Array<{
  key: keyof ResumeAnswers;
  question: string;
  placeholder: string;
  maxWords: number;
  maxChars: number;
}> = [
  {
    key: "fullName",
    question: "Let’s build your resume. What is your full name?",
    placeholder: "Example: Vaibhav Singh",
    maxWords: 6,
    maxChars: 60,
  },
  {
    key: "resumeTitle",
    question: "What title should this resume use in your dashboard?",
    placeholder: "Example: Frontend Internship Resume",
    maxWords: 10,
    maxChars: 100,
  },
  {
    key: "email",
    question: "What professional email address should appear on your resume?",
    placeholder: "Example: vaibhav@example.com",
    maxWords: 1,
    maxChars: 120,
  },
  {
    key: "phone",
    question: "What phone number should recruiters use to contact you?",
    placeholder: "Example: +91 98765 43210",
    maxWords: 4,
    maxChars: 24,
  },
  {
    key: "location",
    question: "Where are you currently based? City and state are enough.",
    placeholder: "Example: Prayagraj, Uttar Pradesh",
    maxWords: 10,
    maxChars: 100,
  },
  {
    key: "website",
    question: "Add your portfolio or personal website URL. Write ‘None’ if unavailable.",
    placeholder: "Example: yourname.dev",
    maxWords: 1,
    maxChars: 160,
  },
  {
    key: "targetRole",
    question: "Which role are you targeting with this resume?",
    placeholder: "Example: Frontend Developer Intern",
    maxWords: 10,
    maxChars: 80,
  },
  {
    key: "summary",
    question: "Tell me about yourself in 2–4 lines. Mention your current education or work status, strongest skills, and career goal.",
    placeholder: "Write naturally. I will refine it into a professional summary.",
    maxWords: 80,
    maxChars: 600,
  },
  {
    key: "education",
    question: "Share your education details: degree, institution, current year or graduation year, and any strong academic result.",
    placeholder: "Example: B.Tech CSE, XYZ University, 2026–2030",
    maxWords: 60,
    maxChars: 500,
  },
  {
    key: "educationInstitution",
    question: "What is the name and location of your college, university, or school?",
    placeholder: "Example: Medhavi Skills University, Sikkim",
    maxWords: 20,
    maxChars: 180,
  },
  {
    key: "educationPeriod",
    question: "What is your education period or expected graduation year?",
    placeholder: "Example: 2025–2029 or Expected 2029",
    maxWords: 8,
    maxChars: 80,
  },
  {
    key: "educationResult",
    question: "Add your CGPA, percentage, coursework, or academic achievement. Write ‘None’ if not applicable.",
    placeholder: "Example: CGPA 8.4/10, DSA and web development coursework",
    maxWords: 40,
    maxChars: 320,
  },
  {
    key: "experience",
    question: "Describe your work, internship, freelance, or practical experience. Mention what you built, tools used, and measurable outcomes. Write ‘Fresher’ if you have none.",
    placeholder: "Example: Built responsive UI for... using React and Tailwind...",
    maxWords: 120,
    maxChars: 1000,
  },
  {
    key: "experienceCompany",
    question: "Mention the company or organization and location for your main experience. Write ‘None’ if you are a fresher.",
    placeholder: "Example: LeapX, Remote",
    maxWords: 20,
    maxChars: 180,
  },
  {
    key: "experiencePeriod",
    question: "What was the duration of that experience? Write ‘None’ if not applicable.",
    placeholder: "Example: June 2026 – August 2026",
    maxWords: 10,
    maxChars: 100,
  },
  {
    key: "projects",
    question: "List your strongest 2–4 projects. Mention the problem, your contribution, technologies, and result.",
    placeholder: "Example: Expense Tracker — built with JavaScript and localStorage...",
    maxWords: 180,
    maxChars: 1500,
  },
  {
    key: "projectLinks",
    question: "Add live demo or GitHub links for your strongest projects. Separate multiple links with commas. Write ‘None’ if unavailable.",
    placeholder: "Example: github.com/username/project, project.vercel.app",
    maxWords: 8,
    maxChars: 400,
  },
  {
    key: "skills",
    question: "List your technical and professional skills. Separate them with commas.",
    placeholder: "Example: JavaScript, React, SQL, Git, communication",
    maxWords: 40,
    maxChars: 400,
  },
  {
    key: "certifications",
    question: "Add certifications, achievements, hackathons, or awards. Write ‘None’ if not applicable.",
    placeholder: "Example: UI/UX Design Certificate, Hackathon finalist",
    maxWords: 80,
    maxChars: 600,
  },
  {
    key: "certificationIssuerAndYear",
    question: "Mention the issuer and completion year for your certifications or awards. Write ‘None’ if not applicable.",
    placeholder: "Example: Coursera, 2026",
    maxWords: 30,
    maxChars: 240,
  },
  {
    key: "linkedin",
    question: "Add your LinkedIn profile URL. Write ‘None’ if you do not have one.",
    placeholder: "Example: linkedin.com/in/your-name",
    maxWords: 1,
    maxChars: 160,
  },
  {
    key: "github",
    question: "Add your GitHub or portfolio URL. Write ‘None’ if not applicable.",
    placeholder: "Example: github.com/your-username",
    maxWords: 1,
    maxChars: 160,
  },
  {
    key: "achievements",
    question: "Mention your strongest achievements, hackathons, leadership work, awards, or measurable accomplishments.",
    placeholder: "Example: Advanced to the final round of... Led a team of...",
    maxWords: 100,
    maxChars: 800,
  },
  {
    key: "languagesAndStrengths",
    question: "List the languages you speak and 3–5 professional strengths.",
    placeholder: "Example: English, Hindi | Problem solving, teamwork, adaptability",
    maxWords: 40,
    maxChars: 350,
  },
];

const emptyResumeAnswers: ResumeAnswers = {
  fullName: "",
  resumeTitle: "",
  email: "",
  phone: "",
  location: "",
  website: "",
  targetRole: "",
  summary: "",
  education: "",
  educationInstitution: "",
  educationPeriod: "",
  educationResult: "",
  experience: "",
  experienceCompany: "",
  experiencePeriod: "",
  projects: "",
  projectLinks: "",
  skills: "",
  certifications: "",
  certificationIssuerAndYear: "",
  linkedin: "",
  github: "",
  achievements: "",
  languagesAndStrengths: "",
};

const countWords = (value: string) =>
  value.trim() ? value.trim().split(/\s+/).length : 0;

type DensityMode = "comfortable" | "compact" | "dense" | "minimum";
type ResumeLayoutMode = "strict" | "balanced" | "multi";

type DensityConfig = {
  bodyFont: number;
  headingFont: number;
  lineHeight: number;
  sectionGap: number;
  entryGap: number;
  bulletGap: number;
  pagePaddingX: number;
  pagePaddingY: number;
};

const densityOrder: DensityMode[] = [
  "comfortable",
  "compact",
  "dense",
  "minimum",
];

const densityConfig: Record<DensityMode, DensityConfig> = {
  comfortable: {
    bodyFont: 9,
    headingFont: 10.5,
    lineHeight: 1.34,
    sectionGap: 8,
    entryGap: 5,
    bulletGap: 3,
    pagePaddingX: 38,
    pagePaddingY: 34,
  },
  compact: {
    bodyFont: 8.8,
    headingFont: 10.2,
    lineHeight: 1.29,
    sectionGap: 6.5,
    entryGap: 4,
    bulletGap: 2.5,
    pagePaddingX: 36,
    pagePaddingY: 31,
  },
  dense: {
    bodyFont: 8.5,
    headingFont: 10,
    lineHeight: 1.24,
    sectionGap: 5,
    entryGap: 3,
    bulletGap: 2,
    pagePaddingX: 34,
    pagePaddingY: 29,
  },
  minimum: {
    bodyFont: 8.2,
    headingFont: 9.8,
    lineHeight: 1.2,
    sectionGap: 4,
    entryGap: 2.5,
    bulletGap: 1.5,
    pagePaddingX: 32,
    pagePaddingY: 27,
  },
};

const splitResumeItems = (value: string) =>
  value
    .split(/\n|•|\u2022/)
    .map((item) => item.trim())
    .filter(Boolean);

function SectionHeading({ children }: { children: React.ReactNode }) {
  return (
    <h4 className="resume-section-heading border-b border-[#c9d7e2] border-l-[3px] border-l-[#123e61] pb-[2px] pl-[7px] font-bold leading-[1.2] text-[#123e61]">
      {children}
    </h4>
  );
}

function EntryHeader({
  title,
  date,
}: {
  title: string;
  date?: string;
}) {
  return (
    <div className="resume-entry-header grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4 font-semibold text-[#202735]">
      <span className="min-w-0 break-words [overflow-wrap:anywhere]">{title}</span>
      {date ? <span className="whitespace-nowrap text-[#697483]">{date}</span> : null}
    </div>
  );
}

function BulletList({
  items,
  limit,
}: {
  items: string[];
  limit: number;
}) {
  return (
    <ul className="resume-bullet-list list-disc pl-[16px] text-[#202a3a]">
      {items.slice(0, limit).map((item, index) => (
        <li key={`${item}-${index}`} className="break-words [overflow-wrap:anywhere]">
          {item}
        </li>
      ))}
    </ul>
  );
}

function SkillRows({ value }: { value: string }) {
  const skills = value
    .split(",")
    .map((skill) => skill.trim())
    .filter(Boolean);

  return (
    <div className="resume-skill-grid grid grid-cols-[72px_minmax(0,1fr)] gap-x-3">
      <span className="font-bold text-[#202735]">Core Skills</span>
      <span className="break-words text-[#202a3a] [overflow-wrap:anywhere]">
        {skills.join(", ")}
      </span>
    </div>
  );
}

function ContactInformation({ answers }: { answers: ResumeAnswers }) {
  const contactItems = [
    answers.email,
    answers.phone,
    answers.location,
    answers.linkedin.toLowerCase() === "none" ? "" : answers.linkedin,
    answers.github.toLowerCase() === "none" ? "" : answers.github,
  ].filter(Boolean);

  return (
    <div className="resume-contact-row mt-[5px] flex flex-wrap items-center justify-center gap-x-[7px] gap-y-[2px] text-[#697483]">
      {contactItems.map((item, index) => (
        <span
          key={`${item}-${index}`}
          className="break-words [overflow-wrap:anywhere]"
        >
          {item}
          {index < contactItems.length - 1 ? " |" : ""}
        </span>
      ))}
    </div>
  );
}

export default function BuilderPage() {
  const router = useRouter();

  const [isAiModalOpen, setIsAiModalOpen] = useState(false);

  const [chatInput, setChatInput] = useState("");
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    { role: "assistant", content: resumeQuestions[0].question },
  ]);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [resumeAnswers, setResumeAnswers] =
    useState<ResumeAnswers>(emptyResumeAnswers);
  const [isResumeReady, setIsResumeReady] = useState(false);
  const [isDraftSaved, setIsDraftSaved] = useState(false);
  const [isSavingResume, setIsSavingResume] = useState(false);
  const [saveResumeError, setSaveResumeError] = useState("");
  const [layoutMode, setLayoutMode] =
    useState<ResumeLayoutMode>("balanced");
  const [densityMode, setDensityMode] =
    useState<DensityMode>("comfortable");
  const [resolvedBodyFont, setResolvedBodyFont] = useState(
    densityConfig.comfortable.bodyFont,
  );
  const [resumePageCount, setResumePageCount] = useState<1 | 2>(1);
  const [limitOptionalContent, setLimitOptionalContent] = useState(false);
  const measurementPageRef = useRef<HTMLElement | null>(null);

  const currentQuestion = resumeQuestions[questionIndex];
  const currentWordCount = countWords(chatInput);
  const currentCharacterCount = chatInput.length;
  const isOverWordLimit = currentWordCount > currentQuestion.maxWords;
  const isOverCharacterLimit =
    currentCharacterCount > currentQuestion.maxChars;
  const hasInputLimitError = isOverWordLimit || isOverCharacterLimit;


  const experienceItems = useMemo(
    () => splitResumeItems(resumeAnswers.experience),
    [resumeAnswers.experience],
  );

  const projectItems = useMemo(
    () => splitResumeItems(resumeAnswers.projects),
    [resumeAnswers.projects],
  );

  const certificationItems = useMemo(
    () => splitResumeItems(resumeAnswers.certifications),
    [resumeAnswers.certifications],
  );

  const buildProfessionalSummary = (answers: ResumeAnswers) => {
    const skillList = answers.skills
      .split(",")
      .map((skill) => skill.trim())
      .filter(Boolean)
      .slice(0, 5)
      .join(", ");

    const baseSummary = answers.summary.trim().replace(/\s+/g, " ");
    const role = answers.targetRole.trim();

    return `${baseSummary}${baseSummary.endsWith(".") ? "" : "."} Targeting ${role} opportunities with practical strengths in ${skillList || "relevant technical and professional skills"}.`;
  };

  const waitForLayout = () =>
    new Promise<void>((resolve) => {
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => resolve());
      });
    });

  useLayoutEffect(() => {
    if (!isResumeReady) {
      return;
    }

    let cancelled = false;

    const measure = () => {
      const page = measurementPageRef.current;

      if (!page) {
        return { fits: true, ratio: 1 };
      }

      return {
        fits: page.scrollHeight <= page.clientHeight + 1,
        ratio: page.scrollHeight / Math.max(page.clientHeight, 1),
      };
    };

    const resolveResumeLayout = async () => {
      setResumePageCount(1);
      setLimitOptionalContent(false);

      if (layoutMode === "multi") {
        setDensityMode("comfortable");
        setResolvedBodyFont(densityConfig.comfortable.bodyFont);
        await waitForLayout();

        if (!cancelled) {
          setResumePageCount(measure().fits ? 1 : 2);
        }
        return;
      }

      const allowedModes =
        layoutMode === "strict"
          ? densityOrder
          : (["comfortable", "compact", "dense"] as DensityMode[]);

      for (const mode of allowedModes) {
        setDensityMode(mode);
        setResolvedBodyFont(densityConfig[mode].bodyFont);
        await waitForLayout();

        if (cancelled) {
          return;
        }

        const result = measure();

        if (result.fits) {
          setResumePageCount(1);
          return;
        }

        if (layoutMode === "balanced" && result.ratio > 1.08) {
          setResumePageCount(2);
          return;
        }
      }

      setLimitOptionalContent(true);
      await waitForLayout();

      if (cancelled) {
        return;
      }

      if (measure().fits) {
        setResumePageCount(1);
        return;
      }

      setDensityMode("minimum");

      const minimumReadableFont = 7.8;
      let low = minimumReadableFont;
      let high = densityConfig.minimum.bodyFont;
      let bestFit: number | null = null;

      for (let iteration = 0; iteration < 7; iteration += 1) {
        const middle = Number(((low + high) / 2).toFixed(2));
        setResolvedBodyFont(middle);
        await waitForLayout();

        if (cancelled) {
          return;
        }

        if (measure().fits) {
          bestFit = middle;
          low = middle;
        } else {
          high = middle;
        }
      }

      if (bestFit !== null) {
        setResolvedBodyFont(bestFit);
        setResumePageCount(1);
        return;
      }

      setResolvedBodyFont(densityConfig.minimum.bodyFont);
      setResumePageCount(2);
    };

    void resolveResumeLayout();

    return () => {
      cancelled = true;
    };
  }, [
    isResumeReady,
    layoutMode,
    resumeAnswers,
    experienceItems.length,
    projectItems.length,
    certificationItems.length,
  ]);

  const activeDensity = densityConfig[densityMode];
  const resumeCssVariables = {
    "--resume-body-font": `${resolvedBodyFont}px`,
    "--resume-heading-font": `${activeDensity.headingFont}px`,
    "--resume-line-height": activeDensity.lineHeight,
    "--resume-section-gap": `${activeDensity.sectionGap}px`,
    "--resume-entry-gap": `${activeDensity.entryGap}px`,
    "--resume-bullet-gap": `${activeDensity.bulletGap}px`,
    "--resume-padding-x": `${activeDensity.pagePaddingX}px`,
    "--resume-padding-y": `${activeDensity.pagePaddingY}px`,
  } as React.CSSProperties;

  const buildResumeDraft = (answers: ResumeAnswers) => ({
    id: `ai-${Date.now()}`,
    title: answers.resumeTitle || `${answers.fullName} - ${answers.targetRole}`,
    fullName: answers.fullName,
    email: answers.email,
    phone: answers.phone,
    location: answers.location,
    website: answers.website.toLowerCase() === "none" ? "" : answers.website,
    jobTitle: answers.targetRole,
    summary: buildProfessionalSummary(answers),
    personalDetails: {
      fullName: answers.fullName,
      email: answers.email,
      phone: answers.phone,
      location: answers.location,
      website: answers.website.toLowerCase() === "none" ? "" : answers.website,
    },
    targetRole: answers.targetRole,
    professionalSummary: buildProfessionalSummary(answers),
    education: [
      answers.education,
      answers.educationInstitution,
      answers.educationPeriod,
      answers.educationResult.toLowerCase() === "none" ? "" : answers.educationResult,
    ]
      .filter(Boolean)
      .join(" · "),
    experience:
      answers.experience.toLowerCase() === "fresher"
        ? ""
        : [
            answers.experienceCompany.toLowerCase() === "none"
              ? ""
              : answers.experienceCompany,
            answers.experiencePeriod.toLowerCase() === "none"
              ? ""
              : answers.experiencePeriod,
            answers.experience,
          ]
            .filter(Boolean)
            .join(" · "),
    projects: [
      answers.projects,
      answers.projectLinks.toLowerCase() === "none"
        ? ""
        : `Links: ${answers.projectLinks}`,
    ]
      .filter(Boolean)
      .join("\n"),
    skills: answers.skills
      .split(",")
      .map((skill) => skill.trim())
      .filter(Boolean),
    certifications:
      answers.certifications.toLowerCase() === "none"
        ? ""
        : [
            answers.certifications,
            answers.certificationIssuerAndYear.toLowerCase() === "none"
              ? ""
              : answers.certificationIssuerAndYear,
          ]
            .filter(Boolean)
            .join(" · "),
    linkedin: answers.linkedin.toLowerCase() === "none" ? "" : answers.linkedin,
    github: answers.github.toLowerCase() === "none" ? "" : answers.github,
    achievements: answers.achievements,
    languagesAndStrengths: answers.languagesAndStrengths,
    source: "ai-conversation",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  const buildAtsResumeText = (answers: ResumeAnswers) => {
    const draft = buildResumeDraft(answers);

    return [
      draft.fullName,
      draft.jobTitle,
      [draft.email, draft.phone, draft.location, draft.website]
        .filter(Boolean)
        .join(" | "),
      draft.linkedin ? `LinkedIn: ${draft.linkedin}` : "",
      draft.github ? `GitHub: ${draft.github}` : "",
      "",
      "PROFESSIONAL SUMMARY",
      draft.summary,
      "",
      "EDUCATION",
      draft.education,
      "",
      draft.experience ? "EXPERIENCE" : "",
      draft.experience,
      "",
      "PROJECTS",
      draft.projects,
      "",
      "SKILLS",
      Array.isArray(draft.skills) ? draft.skills.join(", ") : draft.skills,
      "",
      draft.certifications ? "CERTIFICATIONS" : "",
      draft.certifications,
      "",
      draft.achievements ? "ACHIEVEMENTS" : "",
      draft.achievements,
      "",
      draft.languagesAndStrengths ? "LANGUAGES & STRENGTHS" : "",
      draft.languagesAndStrengths,
    ]
      .filter((line, index, lines) => {
        if (line !== "") {
          return true;
        }

        return index > 0 && lines[index - 1] !== "";
      })
      .join("\n")
      .trim();
  };

  const persistGeneratedResumeDraft = (answers: ResumeAnswers) => {
    const draft = buildResumeDraft(answers);
    const existingDrafts = JSON.parse(
      window.localStorage.getItem("aiGeneratedResumes") || "[]",
    );

    window.localStorage.setItem(
      "aiGeneratedResumes",
      JSON.stringify([draft, ...existingDrafts]),
    );
    window.localStorage.setItem("pendingAiResumeDraft", JSON.stringify(draft));

    return draft;
  };

  const resetAiResumeConversation = () => {
    setChatInput("");
    setChatMessages([
      { role: "assistant", content: resumeQuestions[0].question },
    ]);
    setQuestionIndex(0);
    setResumeAnswers(emptyResumeAnswers);
    setIsResumeReady(false);
    setIsDraftSaved(false);
    setSaveResumeError("");
  };

  const sendChatMessage = () => {
    const message = chatInput.trim();

    if (!message || isResumeReady || hasInputLimitError) {
      return;
    }

    const updatedAnswers = {
      ...resumeAnswers,
      [currentQuestion.key]: message,
    };

    setResumeAnswers(updatedAnswers);
    setChatMessages((current) => [
      ...current,
      { role: "user", content: message },
    ]);
    setChatInput("");

    const nextIndex = questionIndex + 1;

    if (nextIndex < resumeQuestions.length) {
      setQuestionIndex(nextIndex);
      window.setTimeout(() => {
        setChatMessages((current) => [
          ...current,
          { role: "assistant", content: resumeQuestions[nextIndex].question },
        ]);
      }, 280);
      return;
    }

    setIsResumeReady(true);
    window.localStorage.setItem(
      "pendingAiResumeDraft",
      JSON.stringify(buildResumeDraft(updatedAnswers)),
    );
    window.setTimeout(() => {
      setChatMessages((current) => [
        ...current,
        {
          role: "assistant",
          content:
            "Your resume draft is ready. I converted your answers into a structured, keyword-focused resume draft. Review the preview below, then save it.",
        },
      ]);
    }, 320);
  };

  const saveGeneratedResume = async () => {
    if (isSavingResume) {
      return null;
    }

    setIsSavingResume(true);
    setSaveResumeError("");
    const structuredDraft = buildResumeDraft(resumeAnswers);

    try {
      const response = await fetch("/api/resumes", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: structuredDraft.title,
          fullName: resumeAnswers.fullName,
          jobTitle: resumeAnswers.targetRole,
          email: resumeAnswers.email,
          phone: resumeAnswers.phone,
          summary: buildProfessionalSummary(resumeAnswers),
          education: structuredDraft.education
            ? [{ description: structuredDraft.education }]
            : [],
          experience: structuredDraft.experience
            ? [{ description: structuredDraft.experience }]
            : [],
          projects: structuredDraft.projects
            ? [{ description: structuredDraft.projects }]
            : [],
          skills: resumeAnswers.skills
            .split(",")
            .map((skill) => skill.trim())
            .filter(Boolean),
          certifications: structuredDraft.certifications
            ? [{ description: structuredDraft.certifications }]
            : [],
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to save the resume.");
      }

      window.localStorage.setItem(
        "pendingAiResumeDraft",
        JSON.stringify(data.resume),
      );
      setIsDraftSaved(true);

      return data.resume as { id: string };
    } catch (error) {
      setSaveResumeError(
        error instanceof Error
          ? error.message
          : "Unable to save the resume right now.",
      );
      return null;
    } finally {
      setIsSavingResume(false);
    }
  };

  const openAiAssistance = () => {
    resetAiResumeConversation();
    window.history.pushState({}, "", "/builder/ai-assistance");
    setIsAiModalOpen(true);
  };

  const closeAiAssistance = () => {
    window.history.pushState({}, "", "/builder");
    setIsAiModalOpen(false);
  };

  useEffect(() => {
    const syncModalWithRoute = () => {
      setIsAiModalOpen(window.location.pathname === "/builder/ai-assistance");
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (
        event.key === "Escape" &&
        window.location.pathname === "/builder/ai-assistance"
      ) {
        closeAiAssistance();
      }
    };

    syncModalWithRoute();
    window.addEventListener("popstate", syncModalWithRoute);
    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("popstate", syncModalWithRoute);
      window.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const navigateWithTransition = (href: string, direction: "forward" | "back") => {
    const root = document.documentElement;
    root.dataset.routeDirection = direction;

    const navigate = () => router.push(href);

    if ("startViewTransition" in document) {
      document.startViewTransition(navigate);
    } else {
      root.classList.add("route-transition-fallback");
      window.setTimeout(() => {
        navigate();
        window.setTimeout(() => {
          root.classList.remove("route-transition-fallback");
        }, 280);
      }, 140);
    }
  };

  return (
    <main className="min-h-screen bg-[#070708] px-4 py-6 text-white sm:px-6 lg:px-8">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute left-1/2 top-[-14rem] h-[32rem] w-[32rem] -translate-x-1/2 rounded-full bg-violet-500/[0.08] blur-[120px]" />
        <div className="absolute bottom-[-12rem] right-[-8rem] h-[28rem] w-[28rem] rounded-full bg-sky-500/[0.05] blur-[110px]" />
      </div>

      <div className="relative z-10 mx-auto max-w-6xl">
        <button
          type="button"
          onClick={() => navigateWithTransition("/", "back")}
          className="group inline-flex h-11 items-center gap-2 rounded-2xl border border-white/[0.09] bg-white/[0.035] px-4 text-sm font-semibold text-zinc-300 shadow-[0_12px_30px_rgba(0,0,0,0.18)] transition duration-200 hover:-translate-y-0.5 hover:border-violet-400/25 hover:bg-violet-400/[0.07] hover:text-white"
        >
          <ArrowLeft className="h-4 w-4 text-violet-300 transition-transform duration-200 group-hover:-translate-x-1" />
          Back to Home
        </button>

        <section className="mt-8 overflow-hidden rounded-[30px] border border-white/[0.08] bg-[linear-gradient(145deg,rgba(24,24,27,0.95),rgba(9,9,11,0.94))] p-6 shadow-[0_30px_90px_rgba(0,0,0,0.34)] sm:p-10 lg:p-12">
          <div className="flex flex-col gap-8 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-violet-400/20 bg-violet-400/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
                <FileText className="h-7 w-7 text-violet-300" />
              </div>

              <p className="mt-7 text-xs font-semibold uppercase tracking-[0.22em] text-violet-300/80">
                AI Resume Builder
              </p>

              <h1 className="mt-3 max-w-3xl text-4xl font-semibold tracking-[-0.03em] sm:text-5xl">
                Create a professional resume from scratch.
              </h1>

              <p className="mt-5 max-w-2xl text-base leading-7 text-zinc-400 sm:text-lg">
                Add your profile, education, experience, projects, skills,
                certifications, achievements, and other important resume sections.
              </p>
            </div>

            <button
              type="button"
              onClick={() => navigateWithTransition("/resumes", "forward")}
              className="group inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-2xl border border-white/[0.09] bg-white/[0.035] px-5 text-sm font-semibold text-zinc-200 transition duration-200 hover:-translate-y-0.5 hover:border-emerald-400/25 hover:bg-emerald-400/[0.07] hover:text-white"
            >
              <FolderOpen className="h-4 w-4 text-emerald-300" />
              My Resumes
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </button>
          </div>

          <div className="mt-10 grid auto-rows-fr gap-5 md:grid-cols-2">
            <article className="group flex h-full flex-col rounded-[26px] border border-white/[0.08] bg-white/[0.025] p-6 transition duration-300 hover:-translate-y-1 hover:border-violet-400/20 hover:bg-violet-400/[0.04]">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-black shadow-[0_12px_30px_rgba(255,255,255,0.08)] transition duration-200 group-hover:scale-105">
                <Plus className="h-5 w-5" />
              </div>

              <h2 className="mt-6 text-xl font-semibold tracking-tight">
                Start a new resume
              </h2>

              <p className="mt-3 text-sm leading-6 text-zinc-400">
                Build your resume section by section with a live A4 preview and
                structured inputs.
              </p>

              <button
                type="button"
                onClick={() => navigateWithTransition("/builder/new", "forward")}
                className="group/button mt-auto inline-flex min-h-13 items-center justify-center gap-3 rounded-2xl bg-white px-6 py-3.5 text-base font-semibold text-black shadow-[0_16px_40px_rgba(255,255,255,0.08)] transition duration-200 hover:-translate-y-0.5 hover:bg-zinc-200 hover:shadow-[0_20px_50px_rgba(255,255,255,0.12)]"
              >
                Create Resume
                <ArrowRight className="h-5 w-5 transition-transform duration-200 group-hover/button:translate-x-1" />
              </button>
            </article>

            <article className="group flex h-full flex-col rounded-[26px] border border-white/[0.08] bg-white/[0.025] p-6 transition duration-300 hover:-translate-y-1 hover:border-sky-400/20 hover:bg-sky-400/[0.04]">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-sky-400/20 bg-sky-400/[0.08]">
                <Sparkles className="h-5 w-5 text-sky-300" />
              </div>

              <h2 className="mt-6 text-xl font-semibold tracking-tight">
                Build with AI assistance
              </h2>

              <p className="mt-3 text-sm leading-6 text-zinc-400">
                Improve summaries, bullet points, grammar, achievements, and role
                impact while editing your resume.
              </p>

              <button
                type="button"
                onClick={openAiAssistance}
                className="group/button mt-auto inline-flex min-h-13 items-center justify-center gap-3 rounded-2xl border border-sky-400/25 bg-sky-400/[0.08] px-6 py-3.5 text-base font-semibold text-sky-100 shadow-[0_16px_40px_rgba(14,165,233,0.08)] transition duration-200 hover:-translate-y-0.5 hover:border-sky-300/40 hover:bg-sky-400/[0.14] hover:shadow-[0_20px_50px_rgba(14,165,233,0.14)]"
              >
                Explore AI Tools
                <ArrowRight className="h-5 w-5 transition-transform duration-200 group-hover/button:translate-x-1" />
              </button>
            </article>
          </div>
        </section>
      </div>
      {isAiModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4 py-6 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ai-chat-title"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeAiAssistance();
            }
          }}
        >
          <section className="ai-chat-window relative flex h-[min(760px,88vh)] w-full max-w-4xl flex-col overflow-hidden border border-white/[0.1] bg-[#0b0b0e] shadow-[0_35px_120px_rgba(0,0,0,0.72)]">
            <div className="ai-chat-bot-mark pointer-events-none absolute inset-0 z-30 flex items-center justify-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full border border-sky-300/30 bg-[radial-gradient(circle_at_35%_30%,rgba(186,230,253,0.32),rgba(14,165,233,0.14)_48%,rgba(9,9,11,0.96)_72%)] shadow-[0_0_55px_rgba(56,189,248,0.3)]">
                <Bot className="h-8 w-8 text-sky-200" />
              </div>
            </div>
            <div className="pointer-events-none absolute -right-24 -top-28 h-72 w-72 rounded-full bg-sky-500/[0.08] blur-[110px]" />
            <div className="pointer-events-none absolute -bottom-28 -left-24 h-72 w-72 rounded-full bg-violet-500/[0.07] blur-[110px]" />

            <header className="relative flex items-center justify-between border-b border-white/[0.08] bg-white/[0.025] px-5 py-4 sm:px-6">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-sky-400/20 bg-sky-400/[0.09]">
                  <Sparkles className="h-5 w-5 text-sky-300" />
                </div>
                <div className="min-w-0">
                  <h2 id="ai-chat-title" className="truncate text-base font-semibold text-white sm:text-lg">
                    Resume AI Assistant
                  </h2>
                  <p className="mt-0.5 text-xs text-zinc-500">
                    Guided resume interview · Question {Math.min(questionIndex + 1, resumeQuestions.length)} of {resumeQuestions.length}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={resetAiResumeConversation}
                  className="inline-flex h-10 items-center justify-center rounded-xl border border-sky-400/20 bg-sky-400/[0.07] px-4 text-xs font-semibold text-sky-200 transition hover:border-sky-300/35 hover:bg-sky-400/[0.12] hover:text-white"
                >
                  Start Over
                </button>
                <button
                  type="button"
                  onClick={closeAiAssistance}
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.035] text-zinc-400 transition hover:rotate-90 hover:border-red-400/25 hover:bg-red-400/[0.08] hover:text-red-300"
                  aria-label="Close AI assistant"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </header>

            <div className="relative flex-1 overflow-y-auto px-4 py-5 sm:px-6 sm:py-6">
              <div className="mx-auto flex max-w-3xl flex-col gap-4">
                {chatMessages.map((message, index) => (
                  <div
                    key={`${message.role}-${index}`}
                    className={`flex min-w-0 ${
                      message.role === "user" ? "justify-end" : "justify-start"
                    }`}
                  >
                    <div
                      className={`min-w-0 max-w-[86%] overflow-hidden break-words rounded-2xl px-4 py-3 text-sm leading-6 shadow-[0_12px_30px_rgba(0,0,0,0.16)] [overflow-wrap:anywhere] sm:max-w-[74%] ${
                        message.role === "user"
                          ? "rounded-br-md bg-white text-black"
                          : "rounded-bl-md border border-white/[0.08] bg-white/[0.045] text-zinc-200"
                      }`}
                    >
                      {message.content}
                    </div>
                  </div>
                ))}

                {isResumeReady && (
                  <div className="mt-2 space-y-4">
                    <div className="mx-auto grid w-full max-w-[700px] gap-3 sm:grid-cols-3">
                      <button
                        type="button"
                        onClick={async () => {
                          window.localStorage.setItem(
                            "pendingAiResumeLayout",
                            JSON.stringify({
                              layoutMode,
                              densityMode,
                              resolvedBodyFont,
                              resumePageCount,
                              limitOptionalContent,
                            }),
                          );

                          const savedResume = await saveGeneratedResume();

                          if (!savedResume) {
                            return;
                          }

                          closeAiAssistance();
                          navigateWithTransition("/resumes", "forward");
                        }}
                        disabled={isSavingResume}
                        className="inline-flex h-12 items-center justify-center rounded-xl bg-white px-4 text-sm font-semibold text-black transition hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {isSavingResume
                          ? "Saving..."
                          : isDraftSaved
                            ? "Open Saved Resume"
                            : "Save Your Resume"}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          const draft = persistGeneratedResumeDraft(resumeAnswers);

                          window.localStorage.setItem(
                            "pendingAiResumeDraft",
                            JSON.stringify(draft),
                          );
                          window.localStorage.setItem(
                            "pendingAiResumeLayout",
                            JSON.stringify({
                              layoutMode,
                              densityMode,
                              resolvedBodyFont,
                              resumePageCount,
                              limitOptionalContent,
                            }),
                          );

                          setIsAiModalOpen(false);
                          navigateWithTransition(
                            "/builder/new?source=ai-assistant",
                            "forward",
                          );
                        }}
                        className="inline-flex h-12 items-center justify-center rounded-xl border border-sky-400/25 bg-sky-400/[0.08] px-4 text-sm font-semibold text-sky-200 transition hover:bg-sky-400/[0.14]"
                      >
                        Edit in Builder
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          const draft = buildResumeDraft(resumeAnswers);
                          const resumeText = buildAtsResumeText(resumeAnswers);

                          window.localStorage.setItem(
                            "pendingAtsResumeDraft",
                            JSON.stringify(draft),
                          );
                          window.localStorage.setItem(
                            "pendingAtsResumeText",
                            resumeText,
                          );
                          window.localStorage.setItem(
                            "pendingAiResumeDraft",
                            JSON.stringify(draft),
                          );
                          window.localStorage.setItem(
                            "pendingAiResumeLayout",
                            JSON.stringify({
                              layoutMode,
                              densityMode,
                              resolvedBodyFont,
                              resumePageCount,
                              limitOptionalContent,
                            }),
                          );

                          setIsAiModalOpen(false);
                          navigateWithTransition(
                            "/analyzer?source=ai-resume",
                            "forward",
                          );
                        }}
                        className="inline-flex h-12 items-center justify-center rounded-xl border border-violet-400/25 bg-violet-400/[0.08] px-4 text-sm font-semibold text-violet-200 transition hover:bg-violet-400/[0.14]"
                      >
                        Check ATS Score
                      </button>
                    </div>

                    {saveResumeError && (
                      <p className="mx-auto w-full max-w-[700px] rounded-xl border border-red-500/20 bg-red-500/[0.08] px-4 py-3 text-sm text-red-300">
                        {saveResumeError}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="relative border-t border-white/[0.08] bg-[#0d0d11]/95 p-4 sm:p-5">
              <form
                className="mx-auto flex max-w-3xl items-end gap-3 rounded-[22px] border border-white/[0.1] bg-white/[0.04] p-2.5 shadow-[0_16px_45px_rgba(0,0,0,0.28)] transition focus-within:border-sky-400/30 focus-within:bg-white/[0.055]"
                onSubmit={(event) => {
                  event.preventDefault();
                  sendChatMessage();
                }}
              >
                <textarea
                  value={chatInput}
                  onChange={(event) => setChatInput(event.target.value)}
                  maxLength={currentQuestion.maxChars}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.shiftKey) {
                      event.preventDefault();
                      sendChatMessage();
                    }
                  }}
                  rows={1}
                  disabled={isResumeReady}
                  placeholder={
                    isResumeReady
                      ? "Resume draft is ready"
                      : resumeQuestions[questionIndex]?.placeholder
                  }
                  className="max-h-32 min-h-11 flex-1 resize-none bg-transparent px-3 py-2.5 text-sm leading-6 text-white outline-none placeholder:text-zinc-600 disabled:cursor-not-allowed disabled:opacity-60"
                />

                <button
                  type="submit"
                  disabled={!chatInput.trim() || isResumeReady || hasInputLimitError}
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white text-black transition hover:scale-105 hover:bg-sky-100 disabled:cursor-not-allowed disabled:opacity-35"
                  aria-label="Send message"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>

              <div className="mt-2 flex items-start justify-between gap-3 px-1 text-[11px]">
                <p className={hasInputLimitError ? "text-red-400" : "text-zinc-600"}>
                  {isResumeReady
                    ? "Your structured resume draft is ready to save"
                    : isOverWordLimit
                      ? `Reduce your answer by ${currentWordCount - currentQuestion.maxWords} word${currentWordCount - currentQuestion.maxWords === 1 ? "" : "s"}`
                      : isOverCharacterLimit
                        ? `Reduce your answer by ${currentCharacterCount - currentQuestion.maxChars} character${currentCharacterCount - currentQuestion.maxChars === 1 ? "" : "s"}`
                        : "Answer naturally · Press Enter to continue · Shift + Enter for a new line"}
                </p>
                {!isResumeReady && (
                  <div
                    className={`shrink-0 text-right font-medium ${
                      hasInputLimitError ? "text-red-400" : "text-zinc-500"
                    }`}
                  >
                    <div>
                      {currentWordCount}/{currentQuestion.maxWords} words
                    </div>
                    <div>
                      {currentCharacterCount}/{currentQuestion.maxChars} characters
                    </div>
                  </div>
                )}
              </div>
            </div>
          </section>
        </div>
      )}
      <style jsx>{`
        .resume-page {
          box-sizing: border-box;
          padding: var(--resume-padding-y) var(--resume-padding-x);
          font-size: var(--resume-body-font);
          line-height: var(--resume-line-height);
          overflow: visible;
        }

        .resume-section {
          margin-top: var(--resume-section-gap);
        }

        .resume-section-heading {
          font-size: var(--resume-heading-font);
        }

        .resume-paragraph {
          margin-top: var(--resume-entry-gap);
        }

        .resume-entry {
          margin-top: var(--resume-entry-gap);
        }

        .resume-entry-header {
          font-size: var(--resume-body-font);
        }

        .resume-bullet-list {
          margin-top: var(--resume-entry-gap);
        }

        .resume-bullet-list li + li {
          margin-top: var(--resume-bullet-gap);
        }

        .resume-skill-grid {
          row-gap: var(--resume-bullet-gap);
        }

        .resume-contact-row {
          font-size: calc(var(--resume-body-font) - 0.4px);
          line-height: 1.3;
        }
        @keyframes aiChatExpand {
          0% {
            opacity: 0;
            clip-path: inset(46% 46% 46% 46% round 999px);
            transform: scale(0.82);
            filter: blur(7px);
          }
          18% {
            opacity: 1;
            clip-path: inset(40% 40% 40% 40% round 999px);
            transform: scale(0.88);
            filter: blur(3px);
          }
          48% {
            opacity: 1;
            clip-path: inset(24% 20% 24% 20% round 120px);
            transform: scale(0.94);
            filter: blur(1px);
          }
          76% {
            opacity: 1;
            clip-path: inset(7% 5% 7% 5% round 48px);
            transform: scale(0.985);
            filter: blur(0);
          }
          100% {
            opacity: 1;
            clip-path: inset(0 round 30px);
            transform: scale(1);
            filter: blur(0);
          }
        }

        .ai-chat-window {
          animation: aiChatExpand 880ms cubic-bezier(0.12, 0.72, 0.18, 1) both;
          border-radius: 30px;
          transform-origin: center;
          will-change: transform, opacity, clip-path, filter;
          backface-visibility: hidden;
        }

        @keyframes aiBotMarkReveal {
          0% {
            opacity: 0;
            transform: scale(0.55) rotate(-10deg);
          }
          16% {
            opacity: 1;
            transform: scale(1) rotate(0deg);
          }
          42% {
            opacity: 1;
            transform: scale(1.04) rotate(0deg);
          }
          62% {
            opacity: 0;
            transform: scale(0.82) rotate(5deg);
          }
          100% {
            opacity: 0;
            transform: scale(0.7) rotate(5deg);
          }
        }

        .ai-chat-bot-mark {
          animation: aiBotMarkReveal 880ms cubic-bezier(0.12, 0.72, 0.18, 1) both;
          will-change: transform, opacity;
        }

        @media (prefers-reduced-motion: reduce) {
          .ai-chat-window,
          .ai-chat-bot-mark {
            animation: none;
          }
        }
      `}</style>
    </main>
  );
}