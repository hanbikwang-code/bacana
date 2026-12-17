import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function POST(
  req: Request,
  { params }: { params: { eventId: string } }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const event = await prisma.event.findUnique({
    where: { id: params.eventId },
  });
  if (!event || !event.groupId) {
    return NextResponse.json(
      { error: "RSVP hanya tersedia untuk agenda grup." },
      { status: 400 }
    );
  }

  const membership = await prisma.groupMember.findUnique({
    where: {
      groupId_userId: { groupId: event.groupId, userId: user.id },
    },
  });
  if (!membership) {
    return NextResponse.json(
      { error: "Anda bukan anggota grup ini." },
      { status: 403 }
    );
  }

  const body = await req.json();
  const status = String(body.status || "");
  if (!["GOING", "MAYBE", "NOT_GOING"].includes(status)) {
    return NextResponse.json({ error: "Status RSVP tidak valid." }, { status: 400 });
  }

  const rsvp = await prisma.eventRSVP.upsert({
    where: {
      eventId_userId: { eventId: params.eventId, userId: user.id },
    },
    update: { status },
    create: {
      eventId: params.eventId,
      userId: user.id,
      status,
    },
    include: {
      user: { select: { id: true, name: true, avatarColor: true } },
    },
  });

  return NextResponse.json({ rsvp });
}
