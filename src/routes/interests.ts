import { Router } from "express";
import { prisma } from "../db";

export const interestsRouter = Router();

interestsRouter.get("/", async (_req, res, next) => {
  try {
    const interests = await prisma.interest.findMany({
      orderBy: { name: "asc" },
      select: { id: true, slug: true, name: true },
    });
    res.json(interests);
  } catch (err) {
    next(err);
  }
});