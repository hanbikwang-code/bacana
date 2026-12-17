import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { canParticipateInGroup, GroupRole } from "@/lib/permissions";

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
  });
  if (!poll || poll.status !== "OPEN") {
    return NextResponse.json(
      { error: "Polling tidak ditemukan atau sudah ditutup." },
      { status: 400 }
    );
  }

  const membership = await prisma.groupMember.findUnique({
    where: {
      groupId_userId: { groupId: poll.groupId, userId: user.id },
    },
  });
  if (!membership || !canParticipateInGroup(membership.role as GroupRole)) {
    return NextResponse.json(
      { error: "Viewer tidak dapat memberikan suara pada polling." },
      { status: 403 }
    );
  }

  const body = await req.json();
  const optionId = String(body.optionId || "");

  const existing = await prisma.pollVote.findUnique({
    where: {
      optionId_userId: { optionId, userId: user.id },
    },
  });

  if (existing) {
    await prisma.pollVote.delete({ where: { id: existing.id } });
    return NextResponse.json({ voted: false });
  } else {
    await prisma.pollVote.create({
      data: { optionId, userId: user.id },
    });
    return NextResponse.json({ voted: true });
  }
}
