import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { z } from "zod";

import { authOptions } from "@/auth";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";

const resumeSchema = z.object({
  title: z.string().trim().min(1).max(120).default("Untitled Resume"),
  fullName: z.string().trim().max(120).default(""),
  jobTitle: z.string().trim().max(120).default(""),
  email: z.string().trim().max(160).default(""),
  phone: z.string().trim().max(40).default(""),
  summary: z.string().max(5000).default(""),
  education: z.array(z.unknown()).default([]),
  experience: z.array(z.unknown()).default([]),
  projects: z.array(z.unknown()).default([]),
  skills: z.array(z.unknown()).default([]),
  certifications: z.array(z.unknown()).default([]),
});

async function getAuthenticatedUser() {
  const session = await getServerSession(authOptions);
  const email = session?.user?.email?.trim().toLowerCase();

  if (!email) {
    return null;
  }

  const rows = await prisma.$queryRaw<Array<{ id: string; name: string; email: string }>>`
    SELECT "id", "name", "email"
    FROM "User"
    WHERE LOWER("email") = LOWER(${email})
    LIMIT 1
  `;
  return rows[0] ?? null;
}

export async function GET() {
  try {
    const user = await getAuthenticatedUser();

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          message: "You must be signed in to view resumes.",
        },
        { status: 401 },
      );
    }

    const resumes = await prisma.resume.findMany({
      where: {
        userId: user.id,
      },
      orderBy: {
        updatedAt: "desc",
      },
      select: {
        id: true,
        title: true,
        fullName: true,
        jobTitle: true,
        email: true,
        phone: true,
        summary: true,
        education: true,
        experience: true,
        projects: true,
        skills: true,
        certifications: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return NextResponse.json({
      success: true,
      resumes,
    });
  } catch (error) {
    console.error("Failed to load resumes:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to load resumes right now.",
      },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const user = await getAuthenticatedUser();

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          message: "You must be signed in to save a resume.",
        },
        { status: 401 },
      );
    }

    const body = await request.json();
    const result = resumeSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Please correct the resume details.",
          errors: result.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    const resume = await prisma.resume.create({
      data: {
        userId: user.id,
        title: result.data.title,
        fullName: result.data.fullName,
        jobTitle: result.data.jobTitle,
        email: result.data.email,
        phone: result.data.phone,
        summary: result.data.summary,
        education: result.data.education as Prisma.InputJsonValue,
        experience: result.data.experience as Prisma.InputJsonValue,
        projects: result.data.projects as Prisma.InputJsonValue,
        skills: result.data.skills as Prisma.InputJsonValue,
        certifications: result.data.certifications as Prisma.InputJsonValue,
      },
      select: {
        id: true,
        title: true,
        fullName: true,
        jobTitle: true,
        email: true,
        phone: true,
        summary: true,
        education: true,
        experience: true,
        projects: true,
        skills: true,
        certifications: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return NextResponse.json(
      {
        success: true,
        message: "Resume saved successfully.",
        resume,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Failed to save resume:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to save the resume right now.",
      },
      { status: 500 },
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const user = await getAuthenticatedUser();

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          message: "You must be signed in to delete a resume.",
        },
        { status: 401 },
      );
    }

    const { searchParams } = new URL(request.url);
    const resumeId = searchParams.get("id");

    if (!resumeId) {
      return NextResponse.json(
        {
          success: false,
          message: "Resume ID is required.",
        },
        { status: 400 },
      );
    }

    const resume = await prisma.resume.findFirst({
      where: {
        id: resumeId,
        userId: user.id,
      },
      select: {
        id: true,
      },
    });

    if (!resume) {
      return NextResponse.json(
        {
          success: false,
          message: "Resume not found.",
        },
        { status: 404 },
      );
    }

    await prisma.resume.delete({
      where: {
        id: resume.id,
      },
    });

    return NextResponse.json({
      success: true,
      message: "Resume deleted successfully.",
    });
  } catch (error) {
    console.error("Failed to delete resume:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to delete the resume right now.",
      },
      { status: 500 },
    );
  }
}