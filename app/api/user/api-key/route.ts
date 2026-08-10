import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.email) {
      return NextResponse.json(
        { success: false, message: "Unauthorized." },
        { status: 401 },
      );
    }

    const rows = await prisma.$queryRaw<Array<{ customGeminiApiKey: string | null }>>`
      SELECT "customGeminiApiKey"
      FROM "User"
      WHERE "email" = ${session.user.email}
      LIMIT 1
    `;

    const user = rows[0] ?? null;
    const apiKey = user?.customGeminiApiKey?.trim();
    const hasKey = Boolean(apiKey && apiKey.length > 5);
    const maskedKey = hasKey
      ? `${apiKey!.slice(0, 4)}...${apiKey!.slice(-4)}`
      : null;

    return NextResponse.json({
      success: true,
      hasKey,
      maskedKey,
    });
  } catch (error) {
    console.error("Failed to fetch user API key info:", error);
    return NextResponse.json(
      { success: false, message: "Server error." },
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

    const body = await request.json();
    const apiKey = (body.apiKey as string | undefined)?.trim();

    if (!apiKey || apiKey.length < 10) {
      return NextResponse.json(
        {
          success: false,
          message: "Please enter a valid Gemini API Key (at least 10 characters).",
        },
        { status: 400 },
      );
    }

    await prisma.$executeRaw`
      UPDATE "User"
      SET "customGeminiApiKey" = ${apiKey}
      WHERE "email" = ${session.user.email}
    `;

    const maskedKey = `${apiKey.slice(0, 4)}...${apiKey.slice(-4)}`;

    return NextResponse.json({
      success: true,
      message: "Gemini API Key saved into database successfully! Unlimited ATS analysis unlocked.",
      hasKey: true,
      maskedKey,
    });
  } catch (error) {
    console.error("Failed to save user API key in database:", error);
    return NextResponse.json(
      { success: false, message: "Unable to save API key into database right now." },
      { status: 500 },
    );
  }
}

export async function DELETE() {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.email) {
      return NextResponse.json(
        { success: false, message: "Unauthorized." },
        { status: 401 },
      );
    }

    await prisma.$executeRaw`
      UPDATE "User"
      SET "customGeminiApiKey" = NULL
      WHERE "email" = ${session.user.email}
    `;

    return NextResponse.json({
      success: true,
      message: "Custom API key removed from database.",
      hasKey: false,
      maskedKey: null,
    });
  } catch (error) {
    console.error("Failed to remove user API key from database:", error);
    return NextResponse.json(
      { success: false, message: "Server error." },
      { status: 500 },
    );
  }
}
