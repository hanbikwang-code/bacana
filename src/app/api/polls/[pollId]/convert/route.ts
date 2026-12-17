import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { GroupRole } from "@/lib/permissions";

export async function POST(
  req: Request,
  { params }: { params: { pollId: string } }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const poll = await prisma.schedulePoll.findUnique({
    where: { id: params.pollId },
    include: { options: true },
  });

  if (!poll || poll.status !== "OPEN") {
    return NextResponse.json(
      { error: "Polling tidak ditemukan atau sudah dikonversi." },
      { status: 400 }
    );
  }

  const membership = await prisma.groupMember.findUnique({
    where: {
      groupId_userId: { groupId: poll.groupId, userId: user.id },
    },
  });

  const role = membership?.role as GroupRole | undefined;
  if (role !== "ADMIN" && poll.creatorId !== user.id) {
    return NextResponse.json(
      { error: "Hanya Admin Grup atau pembuat polling yang dapat mengonversi ke agenda." },
      { status: 403 }
    );
  }

  const body = await req.json();
  const optionId = String(body.optionId || "");
  const selectedOption = poll.options.find((o) => o.id === optionId);
  if (!selectedOption) {
    return NextResponse.json({ error: "Opsi tanggal tidak ditemukan." }, { status: 404 });
  }

  const event = await prisma.event.create({
    data: {
      title: poll.title,
      description: poll.description,
      date: selectedOption.date,
      startTime: selectedOption.startTime,
      endTime: selectedOption.endTime,
      visibility: "GROUP_SHARED",
      category: poll.category,
      creatorId: user.id,
      groupId: poll.groupId,
    },
  });

  await prisma.schedulePoll.update({
    where: { id: poll.id },
    data: {
      status: "CONVERTED",
      convertedEventId: event.id,
    },
  });

  return NextResponse.json({ event });
}
