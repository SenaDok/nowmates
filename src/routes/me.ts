import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db";
import { ApiError } from "../errors";
import { requireAuth } from "../middleware/auth";

export const meRouter = Router();
meRouter.use(requireAuth);

async function loadMe(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { interests: { include: { interest: true } } },
  });
  if (!user) throw new ApiError(404, "NOT_FOUND", "User not found");
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    notificationsPaused: user.notificationsPaused,
    interests: user.interests.map((ui) => ({
      id: ui.interest.id,
      slug: ui.interest.slug,
      name: ui.interest.name,
    })),
  };
}

meRouter.get("/", async (req, res, next) => {
  try {
    res.json(await loadMe(req.userId!));
  } catch (err) {
    next(err);
  }
});

const interestsSchema = z.object({
  interestIds: z.array(z.string().uuid()).max(20),
});

meRouter.put("/interests", async (req, res, next) => {
  try {
    const { interestIds } = interestsSchema.parse(req.body);
    const unique = [...new Set(interestIds)];

    const found = await prisma.interest.count({ where: { id: { in: unique } } });
    if (found !== unique.length) {
      throw new ApiError(400, "INVALID_INTEREST", "One or more interests do not exist");
    }

    await prisma.$transaction([
      prisma.userInterest.deleteMany({ where: { userId: req.userId! } }),
      prisma.userInterest.createMany({
        data: unique.map((interestId) => ({ userId: req.userId!, interestId })),
      }),
    ]);
    res.json(await loadMe(req.userId!));
  } catch (err) {
    next(err);
  }
});
const settingsSchema = z.object({ paused: z.boolean() });

meRouter.put("/notifications", async (req, res, next) => {
  try {
    const { paused } = settingsSchema.parse(req.body ?? {});
    await prisma.user.update({
      where: { id: req.userId! },
      data: { notificationsPaused: paused },
    });
    res.json(await loadMe(req.userId!));
  } catch (err) {
    next(err);
  }
});