

import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";

import { authOptions } from "@/auth";
import { prisma } from "@/lib/prisma";

type AnalysisHistoryRow = {
  id: string;
  resumeFileName: string;
  jobFileName: string;
  atsScore: number;
  summary: string;
  matchedKeywords: unknown;
  missingKeywords: unknown;
  strengths: unknown;
  improvements: unknown;
  createdAt: Date;
  updatedAt: Date;
};

type CountRow = {
  count: bigint;
};

function normalizeStringArray(value: unknown) {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}

function parsePositiveInteger(
  value: string | null,
  fallback: number,
  maximum?: number,
) {
  const parsed = Number.parseInt(value ?? "", 10);

  if (!Number.isFinite(parsed) || parsed < 1) {
    return fallback;
  }

  return maximum ? Math.min(parsed, maximum) : parsed;
}

async function getAuthenticatedUserId() {
  const session = await getServerSession(authOptions);

  if (!session?.user?.email) {
    return null;
  }

  const email = session.user.email.trim().toLowerCase();
  const rows = await prisma.$queryRaw<Array<{ id: string }>>`
    SELECT "id"
    FROM "User"
    WHERE LOWER("email") = LOWER(${email})
    LIMIT 1
  `;
  return rows[0]?.id ?? null;
}

export async function GET(request: Request) {
  try {
    const userId = await getAuthenticatedUserId();

    if (!userId) {
      return NextResponse.json(
        {
          success: false,
          message: "You must be signed in to view analysis history.",
        },
        { status: 401 },
      );
    }

    const { searchParams } = new URL(request.url);
    const page = parsePositiveInteger(searchParams.get("page"), 1);
    const limit = parsePositiveInteger(searchParams.get("limit"), 10, 50);
    const offset = (page - 1) * limit;

    const [rows, countRows] = await Promise.all([
      prisma.$queryRaw<AnalysisHistoryRow[]>`
        SELECT
          "id",
          "resumeFileName",
          "jobFileName",
          "atsScore",
          "summary",
          "matchedKeywords",
          "missingKeywords",
          "strengths",
          "improvements",
          "createdAt",
          "updatedAt"
        FROM "ResumeAnalysis"
        WHERE "userId" = ${userId}
        ORDER BY "createdAt" DESC
        LIMIT ${limit}
        OFFSET ${offset}
      `,
      prisma.$queryRaw<CountRow[]>`
        SELECT COUNT(*)::bigint AS "count"
        FROM "ResumeAnalysis"
        WHERE "userId" = ${userId}
      `,
    ]);

    const total = Number(countRows[0]?.count ?? BigInt(0));
    const totalPages = Math.max(1, Math.ceil(total / limit));

    return NextResponse.json({
      success: true,
      page,
      limit,
      total,
      totalPages,
      analyses: rows.map((row) => ({
        id: row.id,
        resumeFileName: row.resumeFileName,
        jobFileName: row.jobFileName,
        atsScore: row.atsScore,
        summary: row.summary,
        matchedKeywords: normalizeStringArray(row.matchedKeywords),
        missingKeywords: normalizeStringArray(row.missingKeywords),
        strengths: normalizeStringArray(row.strengths),
        improvements: normalizeStringArray(row.improvements),
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
      })),
    });
  } catch (error) {
    console.error("Failed to load analysis history:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to load analysis history right now.",
      },
      { status: 500 },
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const userId = await getAuthenticatedUserId();

    if (!userId) {
      return NextResponse.json(
        {
          success: false,
          message: "You must be signed in to delete an analysis.",
        },
        { status: 401 },
      );
    }

    const { searchParams } = new URL(request.url);
    const analysisId = searchParams.get("id")?.trim();

    if (!analysisId) {
      return NextResponse.json(
        {
          success: false,
          message: "Analysis id is required.",
        },
        { status: 400 },
      );
    }

    const deletedRows = await prisma.$queryRaw<Array<{ id: string }>>`
      DELETE FROM "ResumeAnalysis"
      WHERE "id" = ${analysisId}
        AND "userId" = ${userId}
      RETURNING "id"
    `;

    if (deletedRows.length === 0) {
      return NextResponse.json(
        {
          success: false,
          message: "Analysis not found.",
        },
        { status: 404 },
      );
    }

    return NextResponse.json({
      success: true,
      deletedId: deletedRows[0].id,
      message: "Analysis deleted successfully.",
    });
  } catch (error) {
    console.error("Failed to delete analysis:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to delete this analysis right now.",
      },
      { status: 500 },
    );
  }
}