import { NextResponse } from "next/server";

/**
 * Temporary debug endpoint to verify environment variables on Vercel.
 * Reports which variables are set without exposing their values.
 *
 * DELETE THIS FILE before going live to real users.
 */
export async function GET() {
  const safeVars = {
    GEMINI_API_KEY: process.env.GEMINI_API_KEY ? "✅ set" : "❌ missing",
    GEMINI_MODEL: process.env.GEMINI_MODEL || "❌ missing (will default to gemini-3-flash-preview)",
    DATABASE_URL: process.env.DATABASE_URL ? "✅ set" : "❌ missing",
    NEXTAUTH_SECRET: process.env.NEXTAUTH_SECRET ? "✅ set" : "❌ missing",
    NEXTAUTH_URL: process.env.NEXTAUTH_URL || "❌ missing",
    AUTH_SECRET: process.env.AUTH_SECRET ? "✅ set" : "❌ missing",
    NODE_ENV: process.env.NODE_ENV || "unknown",
    VERCEL: process.env.VERCEL ? "true" : "false",
  };

  return NextResponse.json({
    message: "Environment variable diagnostic (delete this endpoint before production)",
    timestamp: new Date().toISOString(),
    variables: safeVars,
  });
}
