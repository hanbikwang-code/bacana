import crypto from "crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { GROUP_COLORS } from "@/lib/constants";

function generateInviteCode(): string {
  return crypto.randomBytes(3).toString("hex").toUpperCase();
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const memberships = await prisma.groupMember.findMany({
    where: { userId: user.id },
    include: {
      group: {
        include: {
          members: {
            include: {
              user: {
                select: { id: true, name: true, email: true, avatarColor: true },
              },
            },
            orderBy: { joinedAt: "asc" },
          },
        },
      },
    },
    orderBy: { joinedAt: "asc" },
  });

  const groups = memberships.map((m) => ({
    ...m.group,
    myRole: m.role,
  }));

  return NextResponse.json({ groups });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const name = String(body.name || "").trim();
    const description = String(body.description || "").trim();
    const color = String(body.color || GROUP_COLORS[0]);

    if (!name) {
      return NextResponse.json(
        { error: "Nama grup wajib diisi." },
        { status: 400 }
      );
    }

    let inviteCode = generateInviteCode();
    while (await prisma.group.findUnique({ where: { inviteCode } })) {
      inviteCode = generateInviteCode();
    }

    const group = await prisma.group.create({
      data: {
        name,
        description,
        color,
        inviteCode,
        members: {
          create: {
            userId: user.id,
            role: "ADMIN",
          },
        },
      },
      include: {
        members: {
          include: {
            user: {
              select: { id: true, name: true, email: true, avatarColor: true },
            },
          },
        },
      },
    });

    return NextResponse.json(
      { group: { ...group, myRole: "ADMIN" } },
      { status: 201 }
    );
  } catch (err) {
    console.error("Create group error:", err);
    return NextResponse.json(
      { error: "Gagal membuat grup." },
      { status: 500 }
    );
  }
}
