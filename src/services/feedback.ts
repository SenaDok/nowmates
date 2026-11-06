import { z } from "zod";
import { prisma } from "../db";
import { ApiError } from "../errors";

export const FEEDBACK_WINDOW_MS = 24 * 60 * 60 * 1000;
const MIN_PARTICIPANTS = 2;

const feedbackSchema = z.object({ met: z.boolean() });

export async function submitFeedback(userId: string, hangoutId: string, rawBody: unknown) {
  const { met } = feedbackSchema.parse(rawBody ?? {});

  const hangout = await prisma.hangout.findUnique({
    where: { id: hangoutId },
    include: {
      _count: { select: { participants: true } },
      participants: { where: { userId }, select: { userId: true } },
    },
  });
  if (!hangout || hangout.participants.length === 0) {
    throw new ApiError(403, "FORBIDDEN", "Only participants can give feedback");
  }

  const now = Date.now();
  const notEligible = new ApiError(
    409,
    "NOT_ELIGIBLE",
    "Feedback is only possible for hangouts with at least 2 participants that were not cancelled"
  );
  if (hangout.status === "CANCELLED") throw notEligible;
  if (hangout.expiresAt.getTime() > now) {
    throw new ApiError(409, "NOT_ENDED", "Feedback opens when the hangout has ended");
  }
  if (hangout._count.participants < MIN_PARTICIPANTS) throw notEligible;
  if (now - hangout.expiresAt.getTime() > FEEDBACK_WINDOW_MS) {
    throw new ApiError(409, "FEEDBACK_CLOSED", "The feedback window for this hangout has closed");
  }

  await prisma.meetupFeedback.upsert({
    where: { hangoutId_userId: { hangoutId, userId } },
    update: { met },
    create: { hangoutId, userId, met },
  });
  return { hangoutId, met };
}

// Ended hangouts the user took part in and has not answered yet
export async function listPendingFeedback(userId: string) {
  const now = Date.now();
  const rows = await prisma.hangout.findMany({
    where: {
      status: { not: "CANCELLED" },
      expiresAt: { lte: new Date(now), gt: new Date(now - FEEDBACK_WINDOW_MS) },
      participants: { some: { userId } },
      feedback: { none: { userId } },
    },
    orderBy: { expiresAt: "desc" },
    take: 20,
    include: {
      interest: { select: { id: true, slug: true, name: true } },
      _count: { select: { participants: true } },
    },
  });
  return rows
    .filter((h) => h._count.participants >= MIN_PARTICIPANTS)
    .map((h) => ({
      id: h.id,
      title: h.title,
      expiresAt: h.expiresAt,
      interest: h.interest,
      participantCount: h._count.participants,
    }));
}