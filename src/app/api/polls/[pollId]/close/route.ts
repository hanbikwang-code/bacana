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

  const role = membership?.role as GroupRole | undefined;
  if (role !== "ADMIN" && poll.creatorId !== user.id) {
    return NextResponse.json(
      { error: "Hanya Admin Grup atau pembuat polling yang dapat menutup polling." },
      { status: 403 }
    );
  }

  await prisma.schedulePoll.update({
    where: { id: poll.id },
    data: { status: "CLOSED" },
  });

  return NextResponse.json({ ok: true });
}
