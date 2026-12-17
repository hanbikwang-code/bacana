import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { canModifyEvent, GroupRole } from "@/lib/permissions";

export async function PATCH(
  req: Request,
  { params }: { params: { eventId: string } }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const existing = await prisma.event.findUnique({
    where: { id: params.eventId },
  });
  if (!existing) {
    return NextResponse.json({ error: "Agenda tidak ditemukan." }, { status: 404 });
  }

  let groupRole: GroupRole | null = null;
  if (existing.groupId) {
    const membership = await prisma.groupMember.findUnique({
      where: {
        groupId_userId: { groupId: existing.groupId, userId: user.id },
      },
    });
    groupRole = (membership?.role as GroupRole) ?? null;
  }

  if (
    !canModifyEvent({
      userId: user.id,
      eventCreatorId: existing.creatorId,
      groupId: existing.groupId,
      groupRole,
    })
  ) {
    return NextResponse.json(
      { error: "Anda tidak memiliki izin mengubah agenda ini." },
      { status: 403 }
    );
  }

  const body = await req.json();
  const updated = await prisma.event.update({
    where: { id: params.eventId },
    data: {
      title: body.title !== undefined ? String(body.title).trim() : existing.title,
      description:
        body.description !== undefined
          ? String(body.description).trim()
          : existing.description,
      date: body.date !== undefined ? String(body.date).trim() : existing.date,
      startTime:
        body.startTime !== undefined
          ? body.startTime
            ? String(body.startTime).trim()
            : null
          : existing.startTime,
      endTime:
        body.endTime !== undefined
          ? body.endTime
            ? String(body.endTime).trim()
            : null
          : existing.endTime,
      location:
        body.location !== undefined
          ? String(body.location).trim()
          : existing.location,
      category:
        body.category !== undefined ? String(body.category) : existing.category,
      visibility:
        body.visibility !== undefined
          ? String(body.visibility)
          : existing.visibility,
    },
  });

  return NextResponse.json({ event: updated });
}

export async function DELETE(
  _req: Request,
  { params }: { params: { eventId: string } }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const existing = await prisma.event.findUnique({
    where: { id: params.eventId },
  });
  if (!existing) {
    return NextResponse.json({ error: "Agenda tidak ditemukan." }, { status: 404 });
  }

  let groupRole: GroupRole | null = null;
  if (existing.groupId) {
    const membership = await prisma.groupMember.findUnique({
      where: {
        groupId_userId: { groupId: existing.groupId, userId: user.id },
      },
    });
    groupRole = (membership?.role as GroupRole) ?? null;
  }

  if (
    !canModifyEvent({
      userId: user.id,
      eventCreatorId: existing.creatorId,
      groupId: existing.groupId,
      groupRole,
    })
  ) {
    return NextResponse.json(
      { error: "Anda tidak memiliki izin menghapus agenda ini." },
      { status: 403 }
    );
  }

  await prisma.event.delete({ where: { id: params.eventId } });
  return NextResponse.json({ ok: true });
}
