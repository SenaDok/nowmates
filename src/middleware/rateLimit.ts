import rateLimit from "express-rate-limit";
import type { Request, Response } from "express";
import { config } from "../config";

function limiter(opts: {
  windowMs: number;
  max: number;
  message: string;
  skipSuccessfulRequests?: boolean;
  key?: (req: Request) => string;
}) {
  return rateLimit({
    windowMs: opts.windowMs,
    limit: opts.max,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    skipSuccessfulRequests: opts.skipSuccessfulRequests ?? false,
    skip: () => config.NODE_ENV === "test",
    ...(opts.key ? { keyGenerator: opts.key } : {}),
    handler: (_req: Request, res: Response) => {
      res.status(429).json({ error: { code: "RATE_LIMITED", message: opts.message } });
    },
  });
}

// Only failed logins count, and the limit is per email so students on the same Wi-Fi don't block each other
export const loginLimiter = limiter({
  windowMs: 15 * 60_000,
  max: 10,
  skipSuccessfulRequests: true,
  message: "Too many failed login attempts. Try again in 15 minutes",
  key: (req) => String(req.body?.email ?? "").toLowerCase() || req.ip || "unknown",
});

export const registerLimiter = limiter({
  windowMs: 60 * 60_000,
  max: 20,
  message: "Too many sign-ups from this network. Try again later",
});