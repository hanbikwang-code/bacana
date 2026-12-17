import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { canParticipateInGroup, GroupRole } from "@/lib/permissions";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const groupId = searchParams.get("groupId");
  const eventId = searchParams.get("eventId"); // null => General Chat

  if (!groupId) {
    return NextResponse.json({ error: "groupId wajib diisi." }, { status: 400 });
  }

  const membership = await prisma.groupMember.findUnique({
    where: {
      groupId_userId: { groupId, userId: user.id },
    },
  });
  if (!membership) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const messages = await prisma.chatMessage.findMany({
    where: {
      groupId,
      eventId: eventId ? eventId : null,
    },
    include: {
      user: { select: { id: true, name: true, avatarColor: true } },
    },
    orderBy: { createdAt: "asc" },
    take: 100,
  });

  return NextResponse.json({ messages });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const groupId = String(body.groupId || "");
    const eventId = body.eventId ? String(body.eventId) : null;
    const content = String(body.content || "").trim();

    if (!groupId || !content) {
      return NextResponse.json(
        { error: "Pesan tidak boleh kosong." },
        { status: 400 }
      );
    }

    const membership = await prisma.groupMember.findUnique({
      where: {
        groupId_userId: { groupId, userId: user.id },
      },
    });
    if (!membership || !canParticipateInGroup(membership.role as GroupRole)) {
      return NextResponse.json(
        { error: "Viewer hanya dapat membaca chat." },
        { status: 403 }
      );
    }

    const message = await prisma.chatMessage.create({
      data: {
        groupId,
        eventId,
        userId: user.id,
        content,
      },
      include: {
        user: { select: { id: true, name: true, avatarColor: true } },
      },
    });

    return NextResponse.json({ message }, { status: 201 });
  } catch (err) {
    console.error("Chat POST error:", err);
    return NextResponse.json(
      { error: "Gagal mengirim pesan." },
      { status: 500 }
    );
  }
}
