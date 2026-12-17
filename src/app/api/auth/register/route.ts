import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, setSessionCookie } from "@/lib/auth";
import { AVATAR_COLORS } from "@/lib/constants";
import { RegisterSchema } from "@/lib/validation";
import { handleValidationError, handleServerError } from "@/lib/apiUtils";
import { rateLimit } from "@/lib/rateLimiter";

export async function POST(req: Request) {
  try {
    const body = await req.json();

    // Rate limit registration (10 per hour)
    if (!rateLimit("register", 10, 60 * 60 * 1000)) {
      return NextResponse.json(
        { error: "Terlalu banyak percobaan registrasi. Coba lagi nanti." },
        { status: 429 }
      );
    }

    const validation = RegisterSchema.safeParse(body);

    if (!validation.success) {
      return handleValidationError(validation.error);
    }

    const { name, email, password } = validation.data;
    const existing = await prisma.user.findUnique({ where: { email } });

    if (existing) {
      return NextResponse.json(
        { error: "Email sudah terdaftar. Silakan login." },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);
    const avatarColor =
      AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];

    const user = await prisma.user.create({
      data: { name, email, passwordHash, avatarColor },
      select: { id: true, name: true, email: true, avatarColor: true },
    });

    setSessionCookie(user.id);
    return NextResponse.json({ user }, { status: 201 });
  } catch (err) {
    return handleServerError(err);
  }
}
