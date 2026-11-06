import { prisma } from "../db";
import { logger } from "../logger";

const MAX_NEW_HANGOUT_PER_HOUR = 10;

export async function notifyMatchingUsers(hangoutId: string): Promise<number> {
  const hangout = await prisma.hangout.findUnique({ where: { id: hangoutId } });
  if (!hangout || hangout.status !== "ACTIVE") return 0;

  // Users with a block in either direction with the host are skipped
  const blocks = await prisma.block.findMany({
    where: { OR: [{ blockerId: hangout.hostId }, { blockedId: hangout.hostId }] },
  });
  const blockedIds = blocks.map((b) =>
    b.blockerId === hangout.hostId ? b.blockedId : b.blockerId
  );

  const candidates = await prisma.user.findMany({
    where: {
      id: { notIn: [hangout.hostId, ...blockedIds] },
      notificationsPaused: false,
      interests: { some: { interestId: hangout.interestId } },
    },
    select: { id: true },
  });
    if (candidates.length === 0) {
    logger.info(
      { event: "notifications_sent", hangoutId, candidates: 0, created: 0 },
      "No matching users to notify"
    );
    return 0;
  }

  // Rate limit: skip users who already got too many in the last hour
  const since = new Date(Date.now() - 60 * 60 * 1000);
  const recent = await prisma.notification.groupBy({
    by: ["userId"],
    where: {
      type: "NEW_HANGOUT",
      createdAt: { gt: since },
      userId: { in: candidates.map((c) => c.id) },
    },
    _count: { _all: true },
  });
  const overLimit = new Set(
    recent.filter((r) => r._count._all >= MAX_NEW_HANGOUT_PER_HOUR).map((r) => r.userId)
  );
  const recipients = candidates.filter((c) => !overLimit.has(c.id));

  const result = await prisma.notification.createMany({
    data: recipients.map((r) => ({
      userId: r.id,
      hangoutId,
      type: "NEW_HANGOUT" as const,
    })),
    skipDuplicates: true,
  });
    logger.info(
    {
      event: "notifications_sent",
      hangoutId,
      candidates: candidates.length,
      skippedRateLimited: overLimit.size,
      created: result.count,
    },
    "New-hangout notifications created"
  );
  return result.count;
}

export async function notifyCancelled(hangoutId: string, hostId: string): Promise<number> {
  const participants = await prisma.participant.findMany({
    where: { hangoutId, userId: { not: hostId } },
    select: { userId: true },
  });
  if (participants.length === 0) return 0;

  const result = await prisma.notification.createMany({
    data: participants.map((p) => ({
      userId: p.userId,
      hangoutId,
      type: "HANGOUT_CANCELLED" as const,
    })),
    skipDuplicates: true,
  });
  return result.count;
}