import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db";
import { ApiError } from "../errors";
import { requireAuth } from "../middleware/auth";
import { logger } from "../logger";

export const reportsRouter = Router();
reportsRouter.use(requireAuth);

const MAX_REPORTS_PER_HOUR = 10;

const reportSchema = z.object({
  targetType: z.enum(["USER", "HANGOUT", "MESSAGE"]),
  targetId: z.string().uuid(),
  reason: z.string().trim().min(5).max(500),
});

reportsRouter.post("/", async (req, res, next) => {
  try {
    const userId = req.userId!;
    const data = reportSchema.parse(req.body ?? {});

    const recent = await prisma.report.count({
      where: { reporterId: userId, createdAt: { gt: new Date(Date.now() - 60 * 60_000) } },
    });
    if (recent >= MAX_REPORTS_PER_HOUR) {
      throw new ApiError(429, "RATE_LIMITED", "You have sent too many reports. Try again later");
    }

    let snapshot: string | null = null;

    if (data.targetType === "USER") {
      if (data.targetId === userId) {
        throw new ApiError(400, "CANNOT_REPORT_SELF", "You cannot report yourself");
      }
      const target = await prisma.user.findUnique({
        where: { id: data.targetId },
        select: { id: true },
      });
      if (!target) throw new ApiError(404, "NOT_FOUND", "Target not found");
    } else if (data.targetType === "HANGOUT") {
      const h = await prisma.hangout.findUnique({ where: { id: data.targetId } });
      if (!h) throw new ApiError(404, "NOT_FOUND", "Target not found");
      if (h.hostId === userId) {
        throw new ApiError(400, "CANNOT_REPORT_SELF", "You cannot report your own hangout");
      }
      snapshot = [h.title, h.description].filter(Boolean).join(" - ");
    } else {
      // Only participants of the hangout can report its messages
      const m = await prisma.message.findUnique({
        where: { id: data.targetId },
        include: {
          hangout: {
            include: { participants: { where: { userId }, select: { userId: true } } },
          },
        },
      });
      if (!m || m.hangout.participants.length === 0) {
        throw new ApiError(404, "NOT_FOUND", "Target not found");
      }
      if (m.senderId === userId) {
        throw new ApiError(400, "CANNOT_REPORT_SELF", "You cannot report your own message");
      }
      snapshot = m.body;
    }

    const duplicate = await prisma.report.findFirst({
      where: {
        reporterId: userId,
        targetType: data.targetType,
        targetId: data.targetId,
        status: "OPEN",
      },
    });
    if (duplicate) {
      throw new ApiError(409, "ALREADY_REPORTED", "You have already reported this");
    }

    const report = await prisma.report.create({
      data: { reporterId: userId, ...data, snapshot },
    });
    logger.info({ event: "report_created", reportId: report.id, targetType: data.targetType }, "Report created");
    res.status(201).json({ id: report.id, status: report.status, createdAt: report.createdAt });
  } catch (err) {
    next(err);
  }
  
});