import { Router } from "express";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "../db";
import { ApiError } from "../errors";
import { requireAuth } from "../middleware/auth";
import { notifyMatchingUsers, notifyCancelled } from "../services/notifications";
import { getHistory, sendMessage } from "../services/chat";
import { emitToHangout, removeUserFromHangoutRoom } from "../io";
import { blockedUserIds } from "../services/blocks";
import { logger } from "../logger";
import { submitFeedback } from "../services/feedback";

export const hangoutsRouter = Router();
hangoutsRouter.use(requireAuth);

const MAX_ACTIVE_PER_HOST = 3;

const hangoutInclude = (userId: string) => ({
  interest: { select: { id: true, slug: true, name: true } },
  host: { select: { id: true, displayName: true } },
  _count: { select: { participants: true } },
  participants: { where: { userId }, select: { userId: true } },
});

type HangoutRow = Prisma.HangoutGetPayload<{
  include: ReturnType<typeof hangoutInclude>;
}>;

function format(h: HangoutRow, userId: string) {
  const status =
    h.status === "ACTIVE" && h.expiresAt <= new Date() ? "EXPIRED" : h.status;
  return {
    id: h.id,
    title: h.title,
    description: h.description,
    meetingPoint: h.meetingPoint,
    maxParticipants: h.maxParticipants,
    participantCount: h._count.participants,
    status,
    createdAt: h.createdAt,
    expiresAt: h.expiresAt,
    interest: h.interest,
    host: h.host,
    isHost: h.hostId === userId,
    joined: h.participants.length > 0,
  };
}

const createSchema = z.object({
  interestId: z.string().uuid(),
  title: z.string().trim().min(1).max(80),
  description: z.string().trim().max(500).optional(),
  meetingPoint: z.string().trim().max(100).optional(),
  maxParticipants: z.number().int().min(2).max(20).default(6),
  durationMinutes: z.number().int().min(15).max(180).default(120),
});

hangoutsRouter.post("/", async (req, res, next) => {
  try {
    const data = createSchema.parse(req.body ?? {});
    const userId = req.userId!;

    const interest = await prisma.interest.findUnique({ where: { id: data.interestId } });
    if (!interest) throw new ApiError(400, "INVALID_INTEREST", "Interest does not exist");

    const activeCount = await prisma.hangout.count({
      where: { hostId: userId, status: "ACTIVE", expiresAt: { gt: new Date() } },
    });
    if (activeCount >= MAX_ACTIVE_PER_HOST) {
      throw new ApiError(
        429,
        "TOO_MANY_HANGOUTS",
        `You can have at most ${MAX_ACTIVE_PER_HOST} active hangouts at once`
      );
    }

        const lastHour = await prisma.hangout.count({
      where: { hostId: userId, createdAt: { gt: new Date(Date.now() - 60 * 60_000) } },
    });
    if (lastHour >= 10) {
      throw new ApiError(429, "RATE_LIMITED", "You have created too many hangouts in the last hour");
    }

    const hangout = await prisma.hangout.create({
      data: {
        hostId: userId,
        interestId: data.interestId,
        title: data.title,
        description: data.description,
        meetingPoint: data.meetingPoint,
        maxParticipants: data.maxParticipants,
        expiresAt: new Date(Date.now() + data.durationMinutes * 60_000),
        participants: { create: { userId } },
      },
      include: hangoutInclude(userId),
    });
        try {
      await notifyMatchingUsers(hangout.id);
    } catch (err) {
          logger.error({ err, hangoutId: hangout.id }, "Failed to create notifications");
    }
        logger.info(
      { event: "hangout_created", hangoutId: hangout.id, hostId: userId, interest: interest.slug },
      "Hangout created"
    );
    res.status(201).json(format(hangout, userId));
  } catch (err) {
    next(err);
  }
});

const listSchema = z.object({
  scope: z.enum(["relevant", "all"]).default("relevant"),
});

hangoutsRouter.get("/", async (req, res, next) => {
  try {
    const userId = req.userId!;
    const { scope } = listSchema.parse(req.query);
    const blocked = await blockedUserIds(userId);

    const where: Prisma.HangoutWhereInput = {
      status: "ACTIVE",
      expiresAt: { gt: new Date() },
      hostId: { notIn: blocked },
    };
    if (scope === "relevant") {
      where.OR = [
        { interest: { users: { some: { userId } } } },
        { participants: { some: { userId } } },
      ];
    }

    const hangouts = await prisma.hangout.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 50,
      include: hangoutInclude(userId),
    });
    res.json(hangouts.map((h) => format(h, userId)));
  } catch (err) {
    next(err);
  }
});

const idSchema = z.string().uuid();

hangoutsRouter.get("/:id", async (req, res, next) => {
  try {
    const userId = req.userId!;
    const parsed = idSchema.safeParse(req.params.id);
    if (!parsed.success) throw new ApiError(404, "NOT_FOUND", "Hangout not found");

    const hangout = await prisma.hangout.findUnique({
      where: { id: parsed.data },
      include: hangoutInclude(userId),
    });
    if (!hangout) throw new ApiError(404, "NOT_FOUND", "Hangout not found");

    const blocked = await blockedUserIds(userId);
    if (blocked.includes(hangout.hostId)) {
      throw new ApiError(404, "NOT_FOUND", "Hangout not found");
    }

    const result = format(hangout, userId);
    // Cancelled or expired hangouts are only visible to people who joined
    if (result.status !== "ACTIVE" && !result.joined) {
      throw new ApiError(404, "NOT_FOUND", "Hangout not found");
    }
    res.json(result);
  } catch (err) {
    next(err);
  }
});

hangoutsRouter.post("/:id/cancel", async (req, res, next) => {
  try {
    const userId = req.userId!;
    const parsed = idSchema.safeParse(req.params.id);
    if (!parsed.success) throw new ApiError(404, "NOT_FOUND", "Hangout not found");

    const hangout = await prisma.hangout.findUnique({ where: { id: parsed.data } });
    if (!hangout) throw new ApiError(404, "NOT_FOUND", "Hangout not found");
    if (hangout.hostId !== userId) {
      throw new ApiError(403, "FORBIDDEN", "Only the host can cancel this hangout");
    }
    if (hangout.status !== "ACTIVE" || hangout.expiresAt <= new Date()) {
      throw new ApiError(409, "NOT_ACTIVE", "This hangout is no longer active");
    }

    const updated = await prisma.hangout.update({
      where: { id: hangout.id },
      data: { status: "CANCELLED" },
      include: hangoutInclude(userId),
    });
        try {
      await notifyCancelled(updated.id, userId);
    } catch (err) {
          logger.error({ err, hangoutId: updated.id }, "Failed to create cancellation notifications");
    }
      emitToHangout(updated.id, "chat:closed", { hangoutId: updated.id, reason: "cancelled" });
    res.json(format(updated, userId));
  } catch (err) {
    next(err);
  }
});

hangoutsRouter.post("/:id/join", async (req, res, next) => {
  try {
    const userId = req.userId!;
    const parsed = idSchema.safeParse(req.params.id);
    if (!parsed.success) throw new ApiError(404, "NOT_FOUND", "Hangout not found");
    const hangoutId = parsed.data;

    await prisma.$transaction(async (tx) => {
      // Lock the hangout row so concurrent joins are processed one at a time
      const locked = await tx.$queryRaw<{ id: string }[]>`
        SELECT id FROM "Hangout" WHERE id = ${hangoutId} FOR UPDATE
      `;
      if (locked.length === 0) throw new ApiError(404, "NOT_FOUND", "Hangout not found");

      const hangout = await tx.hangout.findUniqueOrThrow({
        where: { id: hangoutId },
        include: { _count: { select: { participants: true } } },
      });

      const blocks = await tx.block.count({
        where: {
          OR: [
            { blockerId: userId, blockedId: hangout.hostId },
            { blockerId: hangout.hostId, blockedId: userId },
          ],
        },
      });
      if (blocks > 0) throw new ApiError(404, "NOT_FOUND", "Hangout not found");

      if (hangout.status !== "ACTIVE" || hangout.expiresAt <= new Date()) {
        throw new ApiError(409, "NOT_ACTIVE", "This hangout is no longer active");
      }

      const already = await tx.participant.findUnique({
        where: { hangoutId_userId: { hangoutId, userId } },
      });
      if (already) return;

      if (hangout._count.participants >= hangout.maxParticipants) {
        throw new ApiError(409, "HANGOUT_FULL", "This hangout is full");
      }

      await tx.participant.create({ data: { hangoutId, userId } });

      // Record the outcome for metrics: this notification led to a join
      await tx.notification.updateMany({
        where: { userId, hangoutId, joinedAt: null },
        data: { joinedAt: new Date() },
      });
    });

    const updated = await prisma.hangout.findUniqueOrThrow({
      where: { id: hangoutId },
      include: hangoutInclude(userId),
    });
    res.json(format(updated, userId));
  } catch (err) {
    next(err);
  }
});

hangoutsRouter.post("/:id/leave", async (req, res, next) => {
  try {
    const userId = req.userId!;
    const parsed = idSchema.safeParse(req.params.id);
    if (!parsed.success) throw new ApiError(404, "NOT_FOUND", "Hangout not found");

    const hangout = await prisma.hangout.findUnique({ where: { id: parsed.data } });
    if (!hangout) throw new ApiError(404, "NOT_FOUND", "Hangout not found");

    if (hangout.hostId === userId) {
      throw new ApiError(
        409,
        "HOST_CANNOT_LEAVE",
        "The host cannot leave. Cancel the hangout instead"
      );
    }
    if (hangout.status !== "ACTIVE" || hangout.expiresAt <= new Date()) {
      throw new ApiError(409, "NOT_ACTIVE", "This hangout is no longer active");
    }

    const result = await prisma.participant.deleteMany({
      where: { hangoutId: hangout.id, userId },
    });
    if (result.count === 0) {
      throw new ApiError(409, "NOT_JOINED", "You have not joined this hangout");
    }
    removeUserFromHangoutRoom(userId, hangout.id);
    

    const updated = await prisma.hangout.findUniqueOrThrow({
      where: { id: hangout.id },
      include: hangoutInclude(userId),
    });
    res.json(format(updated, userId));
  } catch (err) {
    next(err);
  }
});

hangoutsRouter.get("/:id/participants", async (req, res, next) => {
  try {
    const userId = req.userId!;
    const parsed = idSchema.safeParse(req.params.id);
    if (!parsed.success) throw new ApiError(404, "NOT_FOUND", "Hangout not found");

    const participants = await prisma.participant.findMany({
      where: { hangoutId: parsed.data },
      orderBy: { joinedAt: "asc" },
      include: { user: { select: { id: true, displayName: true } } },
    });
    if (!participants.some((p) => p.userId === userId)) {
      throw new ApiError(403, "FORBIDDEN", "Only participants can see who joined");
    }
    res.json(
      participants.map((p) => ({
        id: p.user.id,
        displayName: p.user.displayName,
        joinedAt: p.joinedAt,
      }))
    );
  } catch (err) {
    next(err);
  }
});
const historySchema = z.object({
  before: z.coerce.date().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

hangoutsRouter.get("/:id/messages", async (req, res, next) => {
  try {
    const parsed = idSchema.safeParse(req.params.id);
    if (!parsed.success) throw new ApiError(404, "NOT_FOUND", "Hangout not found");
    const { before, limit } = historySchema.parse(req.query);
    res.json(await getHistory(req.userId!, parsed.data, before, limit));
  } catch (err) {
    next(err);
  }
});

const messageSchema = z.object({ body: z.string() });

hangoutsRouter.post("/:id/messages", async (req, res, next) => {
  try {
    const parsed = idSchema.safeParse(req.params.id);
    if (!parsed.success) throw new ApiError(404, "NOT_FOUND", "Hangout not found");
    const { body } = messageSchema.parse(req.body ?? {});
    res.status(201).json(await sendMessage(req.userId!, parsed.data, body));
  } catch (err) {
    next(err);
  }
});

hangoutsRouter.post("/:id/feedback", async (req, res, next) => {
  try {
    const parsed = idSchema.safeParse(req.params.id);
    if (!parsed.success) throw new ApiError(404, "NOT_FOUND", "Hangout not found");
    res.json(await submitFeedback(req.userId!, parsed.data, req.body));
  } catch (err) {
    next(err);
  }
});