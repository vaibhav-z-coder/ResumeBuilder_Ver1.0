import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const verifyEmailOtpSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Please enter a valid email address.")
    .transform((val) => val.toLowerCase()),
  otp: z.string().trim().length(6, "Please enter the 6-digit OTP code."),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = verifyEmailOtpSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: parsed.error.issues[0]?.message || "Invalid OTP code format.",
        },
        { status: 400 },
      );
    }

    const { email, otp } = parsed.data;

    const rows = await prisma.$queryRaw<Array<{ id: string; expiresAt: Date }>>`
      SELECT "id", "expiresAt"
      FROM "PasswordResetOtp"
      WHERE LOWER("email") = LOWER(${email}) AND "otp" = ${otp}
      ORDER BY "createdAt" DESC
      LIMIT 1
    `;
    const record = rows[0] ?? null;

    if (!record) {
      return NextResponse.json(
        { success: false, message: "Invalid OTP code. Please check your email and try again." },
        { status: 400 },
      );
    }

    if (new Date() > record.expiresAt) {
      return NextResponse.json(
        {
          success: false,
          message: "This OTP code has expired. Please generate a new OTP.",
        },
        { status: 400 },
      );
    }

    return NextResponse.json({
      success: true,
      message: "Email OTP code verified successfully.",
    });
  } catch (error) {
    console.error("Failed to verify email OTP:", error);
    return NextResponse.json(
      { success: false, message: "Unable to verify OTP right now." },
      { status: 500 },
    );
  }
}
