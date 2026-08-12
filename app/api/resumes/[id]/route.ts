

import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { z } from "zod";

import { authOptions } from "@/auth";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";

const resumeSchema = z.object({
  title: z.string().trim().min(1).max(120),
  fullName: z.string().trim().max(120),
  jobTitle: z.string().trim().max(120),
  email: z.string().trim().max(160),
  phone: z.string().trim().max(40),
  summary: z.string().max(5000),
  education: z.array(z.unknown()),
  experience: z.array(z.unknown()),
  projects: z.array(z.unknown()),
  skills: z.array(z.unknown()),
  certifications: z.array(z.unknown()),
});

async function getAuthenticatedUser() {
  const session = await getServerSession(authOptions);
  const email = session?.user?.email?.trim().toLowerCase();

  if (!email) {
    return null;
  }

  const rows = await prisma.$queryRaw<Array<{ id: string }>>`
    SELECT "id"
    FROM "User"
    WHERE LOWER("email") = LOWER(${email})
    LIMIT 1
  `;
  return rows[0] ?? null;
}

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function GET(_request: Request, context: RouteContext) {
  try {
    const user = await getAuthenticatedUser();

    if (!user) {
      return NextResponse.json(
        { success: false, message: "You must be signed in to view this resume." },
        { status: 401 },
      );
    }

    const { id } = await context.params;

    const resume = await prisma.resume.findFirst({
      where: {
        id,
        userId: user.id,
      },
    });

    if (!resume) {
      return NextResponse.json(
        { success: false, message: "Resume not found." },
        { status: 404 },
      );
    }

    return NextResponse.json({
      success: true,
      resume,
    });
  } catch (error) {
    console.error("Failed to load resume:", error);

    return NextResponse.json(
      { success: false, message: "Unable to load the resume right now." },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const user = await getAuthenticatedUser();

    if (!user) {
      return NextResponse.json(
        { success: false, message: "You must be signed in to update this resume." },
        { status: 401 },
      );
    }

    const { id } = await context.params;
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

    const existingResume = await prisma.resume.findFirst({
      where: {
        id,
        userId: user.id,
      },
      select: { id: true },
    });

    if (!existingResume) {
      return NextResponse.json(
        { success: false, message: "Resume not found." },
        { status: 404 },
      );
    }

    const resume = await prisma.resume.update({
      where: { id: existingResume.id },
      data: {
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
    });

    return NextResponse.json({
      success: true,
      message: "Resume updated successfully.",
      resume,
    });
  } catch (error) {
    console.error("Failed to update resume:", error);

    return NextResponse.json(
      { success: false, message: "Unable to update the resume right now." },
      { status: 500 },
    );
  }
}