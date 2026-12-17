import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const memberships = await prisma.groupMember.findMany({
    where: { userId: user.id },
    select: { groupId: true },
  });
  const groupIds = memberships.map((m) => m.groupId);

  // Track last-seen timestamps per data type per group, starting from now
  // so only NEW changes after connection are emitted
  const lastChatAt: Record<string, Date> = {};
  const lastPollAt: Record<string, Date> = {};
  const lastEventAt: Record<string, Date> = {};
  const startTime = new Date();
  for (const gid of groupIds) {
    lastChatAt[gid] = startTime;
    lastPollAt[gid] = startTime;
    lastEventAt[gid] = startTime;
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: string, data: unknown) => {
        controller.enqueue(
          encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
        );
      };

      // Send initial connected event
      send("connected", {});

      let heartbeatTick = 0;

      while (!request.signal.aborted) {
        await new Promise<void>((resolve) => setTimeout(resolve, 3000));
        if (request.signal.aborted) break;

        heartbeatTick++;
        // Heartbeat every ~25 seconds (every ~8th tick at 3s interval)
        if (heartbeatTick % 9 === 0) {
          send("ping", {});
        }

        if (groupIds.length === 0) continue;

        try {
          for (const gid of groupIds) {
            // --- Chat: new messages ---
            const newMessages = await prisma.chatMessage.findMany({
              where: {
                groupId: gid,
                eventId: null,
                createdAt: { gt: lastChatAt[gid] },
              },
              include: {
                user: { select: { id: true, name: true, avatarColor: true } },
              },
              orderBy: { createdAt: "asc" },
            });
            if (newMessages.length > 0) {
              lastChatAt[gid] = newMessages[newMessages.length - 1].createdAt;
              send("chat", { groupId: gid, messages: newMessages });
            }

            // --- Polls: new poll, new vote, or status change ---
            const pollCreatedOrUpdated = await prisma.schedulePoll.findFirst({
              where: {
                groupId: gid,
                OR: [
                  { updatedAt: { gt: lastPollAt[gid] } },
                  { createdAt: { gt: lastPollAt[gid] } },
                ],
              },
              select: { id: true },
            });
            const voteAdded = await prisma.pollVote.findFirst({
              where: {
                createdAt: { gt: lastPollAt[gid] },
                option: { poll: { groupId: gid } },
              },
              select: { id: true },
            });
            if (pollCreatedOrUpdated || voteAdded) {
              lastPollAt[gid] = new Date();
              send("poll", { groupId: gid });
            }

            // --- Events / RSVPs: new or updated ---
            const eventChanged = await prisma.event.findFirst({
              where: {
                groupId: gid,
                updatedAt: { gt: lastEventAt[gid] },
              },
              select: { id: true },
            });
            const rsvpChanged = await prisma.eventRSVP.findFirst({
              where: {
                updatedAt: { gt: lastEventAt[gid] },
                event: { groupId: gid },
              },
              select: { id: true },
            });
            if (eventChanged || rsvpChanged) {
              lastEventAt[gid] = new Date();
              send("events", { groupId: gid });
            }
          }
        } catch {
          // DB error — don't crash the stream, just skip this tick
        }
      }

      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
