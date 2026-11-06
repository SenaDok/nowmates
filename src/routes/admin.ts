import { Router } from "express";
import { timingSafeEqual } from "crypto";
import { z } from "zod";
import { config } from "../config";
import { ApiError } from "../errors";
import { getMetrics } from "../services/metrics";

export const adminRouter = Router();

function safeEqual(a: string, b: string) {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}

adminRouter.use((req, _res, next) => {
  // Without a configured key the admin routes simply do not exist
  if (!config.ADMIN_API_KEY) return next(new ApiError(404, "NOT_FOUND", "Route not found"));
  const key = req.header("x-admin-key");
  if (!key || !safeEqual(key, config.ADMIN_API_KEY)) {
    return next(new ApiError(401, "UNAUTHORIZED", "Missing or invalid admin key"));
  }
  next();
});

const querySchema = z.object({ days: z.coerce.number().int().min(1).max(365).default(7) });

adminRouter.get("/metrics", async (req, res, next) => {
  try {
    const { days } = querySchema.parse(req.query);
    res.json(await getMetrics(days));
  } catch (err) {
    next(err);
  }
});