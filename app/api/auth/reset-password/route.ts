import { NextResponse } from "next/server";
import { hash } from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const resetPasswordSchema = z.object({
  email: z.string().trim().email().transform((val) => val.toLowerCase()),
  otp: z.string().trim().length(6),
  newPassword: z.string().min(8, "Password must be at least 8 characters."),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = resetPasswordSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: parsed.error.issues[0]?.message || "Invalid input data.",
        },
        { status: 400 },
      );
    }

    const { email, otp, newPassword } = parsed.data;

    const rows = await prisma.$queryRaw<Array<{ id: string; expiresAt: Date }>>`
      SELECT "id", "expiresAt"
      FROM "PasswordResetOtp"
      WHERE LOWER("email") = LOWER(${email}) AND "otp" = ${otp}
      ORDER BY "createdAt" DESC
      LIMIT 1
    `;
    const record = rows[0] ?? null;

    if (!record || new Date() > record.expiresAt) {
      return NextResponse.json(
        {
          success: false,
          message: "Expired or invalid OTP. Please request a new OTP code.",
        },
        { status: 400 },
      );
    }

    const hashedPassword = await hash(newPassword, 10);
    const now = new Date();

    await prisma.$executeRaw`
      UPDATE "User"
      SET "password" = ${hashedPassword}, "updatedAt" = ${now}
      WHERE LOWER("email") = LOWER(${email})
    `;

    // Invalidate OTP after successful reset using raw SQL
    await prisma.$executeRaw`
      DELETE FROM "PasswordResetOtp"
      WHERE LOWER("email") = LOWER(${email})
    `;

    return NextResponse.json({
      success: true,
      message: "Password reset successfully. You can now sign in with your new password.",
    });
  } catch (error) {
    console.error("Failed to reset password:", error);
    return NextResponse.json(
      { success: false, message: "Unable to reset password right now." },
      { status: 500 },
    );
  }
}
