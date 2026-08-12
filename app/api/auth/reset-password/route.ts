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
      WHERE TRIM(LOWER("email")) = TRIM(LOWER(${email})) AND "otp" = ${otp}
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

    const cleanPassword = newPassword.trim();
    const hashedPassword = await hash(cleanPassword, 10);
    const now = new Date();

    // 1. Fetch user by email to ensure account exists
    const userRows = await prisma.$queryRaw<Array<{ id: string; email: string }>>`
      SELECT "id", "email"
      FROM "User"
      WHERE TRIM(LOWER("email")) = TRIM(LOWER(${email}))
      LIMIT 1
    `;
    const user = userRows[0] ?? null;

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          message: "No account found matching this email address to update.",
        },
        { status: 404 },
      );
    }

    // 2. Instantly overwrite and replace the old password with the new hashed password
    await prisma.$executeRaw`
      UPDATE "User"
      SET "password" = ${hashedPassword}, "updatedAt" = ${now}
      WHERE "id" = ${user.id}
    `;

    // 3. Instantly revoke and delete any active session tokens for this user
    await prisma.$executeRaw`
      DELETE FROM "Session"
      WHERE "userId" = ${user.id}
    `;

    // 4. Instantly delete all OTP records for this email after successful password replacement
    await prisma.$executeRaw`
      DELETE FROM "PasswordResetOtp"
      WHERE TRIM(LOWER("email")) = TRIM(LOWER(${email}))
    `;

    return NextResponse.json({
      success: true,
      message: "Password updated successfully! Your new password has replaced the old one instantly.",
    });
  } catch (error) {
    console.error("Failed to reset password:", error);
    return NextResponse.json(
      { success: false, message: "Unable to reset password right now." },
      { status: 500 },
    );
  }
}
