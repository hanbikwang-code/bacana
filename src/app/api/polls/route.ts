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

  const memberships = await prisma.groupMember.findMany({
    where: { userId: user.id },
    select: { groupId: true },
  });
  const allowedGroupIds = memberships.map((m) => m.groupId);

  if (groupId && !allowedGroupIds.includes(groupId)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const polls = await prisma.schedulePoll.findMany({
    where: {
      groupId: groupId ? groupId : { in: allowedGroupIds },
    },
    include: {
      group: { select: { id: true, name: true, color: true } },
      creator: { select: { id: true, name: true } },
      options: {
        include: {
          votes: {
            include: {
              user: { select: { id: true, name: true, avatarColor: true } },
            },
          },
        },
        orderBy: { date: "asc" },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ polls });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const groupId = String(body.groupId || "");
    const title = String(body.title || "").trim();
    const description = String(body.description || "").trim();
    const category = String(body.category || "GENERAL");
    const options: Array<{ date: string; startTime?: string; endTime?: string }> =
      Array.isArray(body.options) ? body.options : [];

    if (!groupId || !title || options.length < 2) {
      return NextResponse.json(
        { error: "Grup, judul, dan minimal 2 opsi tanggal wajib diisi." },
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
        { error: "Anda tidak memiliki izin membuat polling di grup ini." },
        { status: 403 }
      );
    }

    const poll = await prisma.schedulePoll.create({
      data: {
        groupId,
        creatorId: user.id,
        title,
        description,
        category,
        options: {
          create: options.map((opt) => ({
            date: String(opt.date),
            startTime: opt.startTime ? String(opt.startTime) : null,
            endTime: opt.endTime ? String(opt.endTime) : null,
          })),
        },
      },
      include: {
        group: { select: { id: true, name: true, color: true } },
        creator: { select: { id: true, name: true } },
        options: {
          include: {
            votes: {
              include: {
                user: { select: { id: true, name: true, avatarColor: true } },
              },
            },
          },
        },
      },
    });

    return NextResponse.json({ poll }, { status: 201 });
  } catch (err) {
    console.error("Create poll error:", err);
    return NextResponse.json(
      { error: "Gagal membuat polling." },
      { status: 500 }
    );
  }
}
