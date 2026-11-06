import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db";
import { ApiError } from "../errors";
import { requireAuth } from "../middleware/auth";
import { blockedUserIds } from "../services/blocks";


export const notificationsRouter = Router();
notificationsRouter.use(requireAuth);

const WINDOW_MS = 24 * 60 * 60 * 1000;

const listSchema = z.object({
  unread: z.enum(["true", "false"]).default("false"),
});

notificationsRouter.get("/", async (req, res, next) => {
  try {
    const userId = req.userId!;
    const { unread } = listSchema.parse(req.query);
    const now = new Date();
    const blocked = await blockedUserIds(userId);

    const rows = await prisma.notification.findMany({
      where: {
        userId,
        createdAt: { gt: new Date(now.getTime() - WINDOW_MS) },
        ...(unread === "true" ? { readAt: null } : {}),
        hangout: { hostId: { notIn: blocked } },
      },
      orderBy: { createdAt: "desc" },
      take: 50,
      include: {
        hangout: {
          include: {
            interest: { select: { id: true, slug: true, name: true } },
            host: { select: { id: true, displayName: true } },
            _count: { select: { participants: true } },
            participants: { where: { userId }, select: { userId: true } },
          },
        },
      },
    });

    res.json(
      rows.map((n) => {
        const h = n.hangout;
        const status =
          h.status === "ACTIVE" && h.expiresAt <= now ? "EXPIRED" : h.status;
        const joined = h.participants.length > 0;
        const full = h._count.participants >= h.maxParticipants;
        return {
          id: n.id,
          type: n.type,
          createdAt: n.createdAt,
          readAt: n.readAt,
          actionable: status === "ACTIVE" && !joined && !full,
          hangout: {
            id: h.id,
            title: h.title,
            meetingPoint: h.meetingPoint,
            expiresAt: h.expiresAt,
            status,
            participantCount: h._count.participants,
            maxParticipants: h.maxParticipants,
            interest: h.interest,
            host: h.host,
            joined,
          },
        };
      })
    );
  } catch (err) {
    next(err);
  }
});

notificationsRouter.get("/unread-count", async (req, res, next) => {
  try {
    const count = await prisma.notification.count({
      where: {
        userId: req.userId!,
        readAt: null,
        createdAt: { gt: new Date(Date.now() - WINDOW_MS) },
      },
    });
    res.json({ unread: count });
  } catch (err) {
    next(err);
  }
});

notificationsRouter.post("/read-all", async (req, res, next) => {
  try {
    const result = await prisma.notification.updateMany({
      where: { userId: req.userId!, readAt: null },
      data: { readAt: new Date() },
    });
    res.json({ updated: result.count });
  } catch (err) {
    next(err);
  }
});

const idSchema = z.string().uuid();

notificationsRouter.post("/:id/read", async (req, res, next) => {
  try {
    const parsed = idSchema.safeParse(req.params.id);
    if (!parsed.success) throw new ApiError(404, "NOT_FOUND", "Notification not found");

    const n = await prisma.notification.findFirst({
      where: { id: parsed.data, userId: req.userId! },
    });
    if (!n) throw new ApiError(404, "NOT_FOUND", "Notification not found");

    const readAt = n.readAt ?? new Date();
    if (!n.readAt) {
      await prisma.notification.update({ where: { id: n.id }, data: { readAt } });
    }
    res.json({ id: n.id, readAt });
  } catch (err) {
    next(err);
  }
});