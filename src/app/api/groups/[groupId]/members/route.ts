import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { canManageGroup, GroupRole } from "@/lib/permissions";

export async function PATCH(
  req: Request,
  { params }: { params: { groupId: string } }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const myMembership = await prisma.groupMember.findUnique({
    where: {
      groupId_userId: { groupId: params.groupId, userId: user.id },
    },
  });

  if (!canManageGroup(myMembership?.role as GroupRole)) {
    return NextResponse.json(
      { error: "Hanya Admin Grup yang dapat mengubah role anggota." },
      { status: 403 }
    );
  }

  const body = await req.json();
  const targetUserId = String(body.userId || "");
  const role = String(body.role || "");

  if (!["ADMIN", "MEMBER", "VIEWER"].includes(role)) {
    return NextResponse.json({ error: "Role tidak valid." }, { status: 400 });
  }

  if (targetUserId === user.id && role !== "ADMIN") {
    const adminCount = await prisma.groupMember.count({
      where: { groupId: params.groupId, role: "ADMIN" },
    });
    if (adminCount <= 1) {
      return NextResponse.json(
        { error: "Minimal harus ada satu Admin di dalam grup." },
        { status: 400 }
      );
    }
  }

  const updated = await prisma.groupMember.update({
    where: {
      groupId_userId: { groupId: params.groupId, userId: targetUserId },
    },
    data: { role },
  });

  return NextResponse.json({ member: updated });
}

export async function DELETE(
  req: Request,
  { params }: { params: { groupId: string } }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const targetUserId = searchParams.get("userId") || user.id;

  const myMembership = await prisma.groupMember.findUnique({
    where: {
      groupId_userId: { groupId: params.groupId, userId: user.id },
    },
  });

  if (targetUserId !== user.id && !canManageGroup(myMembership?.role as GroupRole)) {
    return NextResponse.json(
      { error: "Hanya Admin Grup yang dapat mengeluarkan anggota lain." },
      { status: 403 }
    );
  }

  await prisma.groupMember.delete({
    where: {
      groupId_userId: { groupId: params.groupId, userId: targetUserId },
    },
  });

  return NextResponse.json({ ok: true });
}
