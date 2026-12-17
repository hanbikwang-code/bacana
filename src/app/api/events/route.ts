import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import {
  canCreateGroupEvent,
  GroupRole,
  maskEventForViewer,
} from "@/lib/permissions";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const month = searchParams.get("month"); // YYYY-MM

  const memberships = await prisma.groupMember.findMany({
    where: { userId: user.id },
    select: { groupId: true, role: true },
  });
  const groupIds = memberships.map((m) => m.groupId);

  const dateFilter = month ? { startsWith: month } : undefined;

  const rawEvents = await prisma.event.findMany({
    where: {
      ...(dateFilter ? { date: dateFilter } : {}),
      OR: [
        { creatorId: user.id },
        ...(groupIds.length > 0 ? [{ groupId: { in: groupIds } }] : []),
      ],
    },
    include: {
      creator: {
        select: { id: true, name: true, avatarColor: true },
      },
      group: {
        select: { id: true, name: true, color: true },
      },
      rsvps: {
        include: {
          user: {
            select: { id: true, name: true, avatarColor: true },
          },
        },
      },
      _count: {
        select: { messages: true },
      },
    },
    orderBy: [{ date: "asc" }, { startTime: "asc" }],
  });

  const events = rawEvents
    .map((ev) => maskEventForViewer(ev, user.id))
    .filter((ev): ev is NonNullable<typeof ev> => ev !== null);

  return NextResponse.json({ events });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const title = String(body.title || "").trim();
    const description = String(body.description || "").trim();
    const date = String(body.date || "").trim(); // YYYY-MM-DD
    const startTime = body.startTime ? String(body.startTime).trim() : null;
    const endTime = body.endTime ? String(body.endTime).trim() : null;
    const location = String(body.location || "").trim();
    const category = String(body.category || "GENERAL");
    const groupId = body.groupId ? String(body.groupId) : null;
    let visibility = String(body.visibility || (groupId ? "GROUP_SHARED" : "PRIVATE"));

    if (!title || !date) {
      return NextResponse.json(
        { error: "Judul dan tanggal wajib diisi." },
        { status: 400 }
      );
    }

    if (groupId) {
      const membership = await prisma.groupMember.findUnique({
        where: {
          groupId_userId: { groupId, userId: user.id },
        },
      });
      if (!membership || !canCreateGroupEvent(membership.role as GroupRole)) {
        return NextResponse.json(
          { error: "Anda tidak memiliki izin membuat agenda di grup ini." },
          { status: 403 }
        );
      }
      if (visibility === "PRIVATE") {
        visibility = "GROUP_SHARED";
      }
    } else {
      visibility = "PRIVATE";
    }

    const event = await prisma.event.create({
      data: {
        title,
        description,
        date,
        startTime,
        endTime,
        location,
        visibility,
        category,
        creatorId: user.id,
        groupId,
      },
      include: {
        creator: { select: { id: true, name: true, avatarColor: true } },
        group: { select: { id: true, name: true, color: true } },
        rsvps: {
          include: {
            user: { select: { id: true, name: true, avatarColor: true } },
          },
        },
        _count: { select: { messages: true } },
      },
    });

    return NextResponse.json({ event }, { status: 201 });
  } catch (err) {
    console.error("Create event error:", err);
    return NextResponse.json(
      { error: "Gagal membuat agenda." },
      { status: 500 }
    );
  }
}
