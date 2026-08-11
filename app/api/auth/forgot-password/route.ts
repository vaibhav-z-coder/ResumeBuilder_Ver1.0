import { NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const forgotPasswordSchema = z.object({
  email: z.string().trim().email().transform((val) => val.toLowerCase()),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = forgotPasswordSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: "Please provide a valid email address." },
        { status: 400 },
      );
    }

    const { email } = parsed.data;

    const userRows = await prisma.$queryRaw<Array<{ id: string; email: string }>>`
      SELECT "id", "email"
      FROM "User"
      WHERE LOWER("email") = LOWER(${email})
      LIMIT 1
    `;
    const user = userRows[0] ?? null;

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          message: "No account found with this email address.",
        },
        { status: 404 },
      );
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes from now
    const now = new Date();

    // Send 6-digit OTP via Resend API
    const rawKey = process.env.RESEND_API_KEY || "";
    const resendApiKey = rawKey.replace(/[;,\s'"]+$/g, "").replace(/^[;,\s'"]+/g, "").trim();

    if (!resendApiKey) {
      return NextResponse.json(
        {
          success: false,
          message: "RESEND_API_KEY is missing from environment variables.",
        },
        { status: 500 },
      );
    }

    const resendRes = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "AI Resume Builder <onboarding@resend.dev>",
        to: [user.email],
        subject: "Your Password Reset OTP Code — AI Resume Builder",
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto; padding: 20px; background-color: #111; color: #fff; border-radius: 12px; border: 1px solid #333;">
            <h2 style="color: #fff; margin-bottom: 8px;">Reset Your Password</h2>
            <p style="color: #aaa; font-size: 14px; line-height: 1.5;">
              You requested a password reset for your AI Resume Builder account. Use the 6-digit OTP code below to continue.
            </p>
            <div style="background-color: #1c1c1e; border: 1px dashed #555; padding: 18px; text-align: center; border-radius: 10px; margin: 24px 0;">
              <span style="font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #38bdf8;">${otp}</span>
            </div>
            <p style="color: #888; font-size: 12px;">
              This OTP code will expire in 10 minutes. If you did not request a password reset, please ignore this email.
            </p>
          </div>
        `,
      }),
    });

    const resendData = await resendRes.json();

    // STRICT CHECK: If Resend API returns an error response, DO NOT tell the user that OTP was sent!
    if (!resendRes.ok || resendData.error) {
      console.error("Resend API error response during forgot-password:", resendData);
      return NextResponse.json(
        {
          success: false,
          message: `Resend Email Delivery Failed: ${resendData.error?.message || resendData.message || "Unable to send email via Resend."}`,
        },
        { status: resendRes.status || 500 },
      );
    }

    // Save OTP to database only when Resend succeeds
    await prisma.$executeRaw`
      DELETE FROM "PasswordResetOtp"
      WHERE LOWER("email") = LOWER(${email})
    `;

    const otpId = `otp_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    await prisma.$executeRaw`
      INSERT INTO "PasswordResetOtp" ("id", "email", "otp", "expiresAt", "createdAt")
      VALUES (${otpId}, ${user.email}, ${otp}, ${expiresAt}, ${now})
    `;

    return NextResponse.json({
      success: true,
      email: user.email,
      resendId: resendData.id,
      message: `A 6-digit OTP code has been sent to ${user.email} via Resend.`,
    });
  } catch (error) {
    console.error("Failed to generate OTP:", error);
    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Unable to process password reset request right now.",
      },
      { status: 500 },
    );
  }
}
