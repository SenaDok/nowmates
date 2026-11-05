import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db";
import { ApiError } from "../errors";
import { requireAuth } from "../middleware/auth";

export const blocksRouter = Router();
blocksRouter.use(requireAuth);

blocksRouter.get("/", async (req, res, next) => {
  try {
    const rows = await prisma.block.findMany({
      where: { blockerId: req.userId! },
      orderBy: { createdAt: "desc" },
      include: { blocked: { select: { id: true, displayName: true } } },
    });
    res.json(
      rows.map((b) => ({
        id: b.blocked.id,
        displayName: b.blocked.displayName,
        blockedAt: b.createdAt,
      }))
    );
  } catch (err) {
    next(err);
  }
});

const blockSchema = z.object({ userId: z.string().uuid() });

blocksRouter.post("/", async (req, res, next) => {
  try {
    const blockerId = req.userId!;
    const { userId: blockedId } = blockSchema.parse(req.body ?? {});
    if (blockedId === blockerId) {
      throw new ApiError(400, "CANNOT_BLOCK_SELF", "You cannot block yourself");
    }
    const target = await prisma.user.findUnique({
      where: { id: blockedId },
      select: { id: true, displayName: true },
    });
    if (!target) throw new ApiError(404, "NOT_FOUND", "User not found");

    await prisma.block.upsert({
      where: { blockerId_blockedId: { blockerId, blockedId } },
      update: {},
      create: { blockerId, blockedId },
    });
    res.status(201).json(target);
  } catch (err) {
    next(err);
  }
});

blocksRouter.delete("/:userId", async (req, res, next) => {
  try {
    const parsed = z.string().uuid().safeParse(req.params.userId);
    if (!parsed.success) throw new ApiError(404, "NOT_FOUND", "User not found");
    await prisma.block.deleteMany({
      where: { blockerId: req.userId!, blockedId: parsed.data },
    });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});