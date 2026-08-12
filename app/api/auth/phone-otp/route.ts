import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const phoneOtpSchema = z.object({
  phone: z
    .string()
    .trim()
    .min(10, "Please enter a valid mobile number (at least 10 digits).")
    .max(15)
    .regex(/^[0-9+\-\s]+$/, "Please enter a valid mobile number."),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = phoneOtpSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: parsed.error.issues[0]?.message || "Invalid mobile number.",
        },
        { status: 400 },
      );
    }

    const cleanPhone = parsed.data.phone.replace(/[^0-9]/g, "");

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes from now
    const now = new Date();

    // Delete existing OTPs for this mobile number using raw SQL
    await prisma.$executeRaw`
      DELETE FROM "PhoneOtp"
      WHERE "phone" = ${cleanPhone}
    `;

    const otpId = `potp_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    await prisma.$executeRaw`
      INSERT INTO "PhoneOtp" ("id", "phone", "otp", "expiresAt", "createdAt")
      VALUES (${otpId}, ${cleanPhone}, ${otp}, ${expiresAt}, ${now})
    `;

    return NextResponse.json({
      success: true,
      message: `A 6-digit OTP code has been generated for ${cleanPhone}. Check your registered email.`,
    });
  } catch (error) {
    console.error("Failed to generate mobile OTP:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Unable to generate OTP right now. Please try again.",
      },
      { status: 500 },
    );
  }
}
