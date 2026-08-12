import { createHash, randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/auth";
import { prisma } from "@/lib/prisma";

type AnalysisPayload = {
  resumeId?: string | null;
  resumeFileName?: string;
  jobFileName?: string;
  resumeText?: string;
  jobDescription?: string;
  atsScore?: number;
  summary?: string;
  matchedKeywords?: unknown[];
  missingKeywords?: unknown[];
  strengths?: unknown[];
  improvements?: unknown[];
};

const cleanStringArray = (value: unknown) =>
  Array.isArray(value)
    ? value
        .map((item) => (typeof item === "string" ? item.trim() : ""))
        .filter(Boolean)
    : [];

const createInputHash = (userId: string, resumeText: string, jobDescription: string) =>
  createHash("sha256")
    .update(userId)
    .update("\u0000")
    .update(resumeText)
    .update("\u0000")
    .update(jobDescription)
    .digest("hex");

export async function GET() {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.email) {
      return NextResponse.json(
        { success: false, message: "Unauthorized." },
        { status: 401 },
      );
    }

    const email = session.user.email.trim().toLowerCase();
    const userRows = await prisma.$queryRaw<Array<{ id: string }>>` 
      SELECT "id" FROM "User" WHERE LOWER("email") = LOWER(${email}) LIMIT 1
    `;
    const user = userRows[0] ?? null;

    if (!user) {
      return NextResponse.json(
        { success: false, message: "User account not found." },
        { status: 404 },
      );
    }

    const analyses = await prisma.resumeAnalysis.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ success: true, analyses });
  } catch (error) {
    console.error("Unable to fetch ATS analyses:", error);

    return NextResponse.json(
      { success: false, message: "Unable to load analysis history." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.email) {
      return NextResponse.json(
        { success: false, message: "Unauthorized." },
        { status: 401 },
      );
    }

    const email2 = session.user.email.trim().toLowerCase();
    const userRows2 = await prisma.$queryRaw<Array<{ id: string }>>` 
      SELECT "id" FROM "User" WHERE LOWER("email") = LOWER(${email2}) LIMIT 1
    `;
    const user = userRows2[0] ?? null;

    if (!user) {
      return NextResponse.json(
        { success: false, message: "User account not found." },
        { status: 404 },
      );
    }

    const body = (await request.json()) as AnalysisPayload;
    const resumeText = body.resumeText?.trim() ?? "";
    const jobDescription = body.jobDescription?.trim() ?? "";
    const atsScore = Number.isFinite(body.atsScore)
      ? Math.max(0, Math.min(100, Math.round(body.atsScore ?? 0)))
      : 0;

    if (!resumeText || !jobDescription) {
      return NextResponse.json(
        {
          success: false,
          message: "Resume text and job description are required.",
        },
        { status: 400 },
      );
    }

    const inputHash = createInputHash(user.id, resumeText, jobDescription);
    const now = new Date();

    const analysis = await prisma.resumeAnalysis.upsert({
      where: {
        userId_inputHash: {
          userId: user.id,
          inputHash,
        },
      },
      update: {
        resumeId: body.resumeId || null,
        resumeFileName: body.resumeFileName?.trim() ?? "",
        jobFileName: body.jobFileName?.trim() ?? "",
        resumeText,
        jobDescription,
        atsScore,
        summary: body.summary?.trim() ?? "",
        matchedKeywords: cleanStringArray(body.matchedKeywords),
        missingKeywords: cleanStringArray(body.missingKeywords),
        strengths: cleanStringArray(body.strengths),
        improvements: cleanStringArray(body.improvements),
        updatedAt: now,
      },
      create: {
        id: randomUUID(),
        userId: user.id,
        resumeId: body.resumeId || null,
        resumeFileName: body.resumeFileName?.trim() ?? "",
        jobFileName: body.jobFileName?.trim() ?? "",
        resumeText,
        jobDescription,
        inputHash,
        atsScore,
        summary: body.summary?.trim() ?? "",
        matchedKeywords: cleanStringArray(body.matchedKeywords),
        missingKeywords: cleanStringArray(body.missingKeywords),
        strengths: cleanStringArray(body.strengths),
        improvements: cleanStringArray(body.improvements),
        createdAt: now,
        updatedAt: now,
      },
    });

    return NextResponse.json({ success: true, analysis });
  } catch (error) {
    console.error("Unable to save ATS analysis:", error);

    return NextResponse.json(
      { success: false, message: "Unable to save ATS analysis." },
      { status: 500 },
    );
  }
}