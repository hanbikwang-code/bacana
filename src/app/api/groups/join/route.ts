import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const inviteCode = String(body.inviteCode || "").trim().toUpperCase();

    if (!inviteCode) {
      return NextResponse.json(
        { error: "Kode undangan wajib diisi." },
        { status: 400 }
      );
    }

    const group = await prisma.group.findUnique({ where: { inviteCode } });
    if (!group) {
      return NextResponse.json(
        { error: "Grup dengan kode tersebut tidak ditemukan." },
        { status: 404 }
      );
    }

    const existing = await prisma.groupMember.findUnique({
      where: {
        groupId_userId: { groupId: group.id, userId: user.id },
      },
    });

    if (existing) {
      return NextResponse.json(
        { error: "Anda sudah tergabung di grup ini." },
        { status: 409 }
      );
    }

    await prisma.groupMember.create({
      data: {
        groupId: group.id,
        userId: user.id,
        role: "MEMBER",
      },
    });

    return NextResponse.json({ ok: true, groupId: group.id });
  } catch (err) {
    console.error("Join group error:", err);
    return NextResponse.json(
      { error: "Gagal bergabung ke grup." },
      { status: 500 }
    );
  }
}
