import { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { config } from "../config";
import { ApiError } from "../errors";
import { prisma } from "../db";

declare global {
  namespace Express {
    interface Request {
      userId?: string;
    }
  }
}

export function signToken(userId: string): string {
  return jwt.sign({ sub: userId }, config.JWT_SECRET, { expiresIn: "7d" });
}

export async function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return next(new ApiError(401, "UNAUTHORIZED", "Missing or invalid token"));
  }
  let sub: string;
  try {
    sub = (jwt.verify(header.slice(7), config.JWT_SECRET) as { sub: string }).sub;
  } catch {
    return next(new ApiError(401, "UNAUTHORIZED", "Missing or invalid token"));
  }
  try {
    // The account may have been deleted since the token was issued
    const user = await prisma.user.findUnique({ where: { id: sub }, select: { id: true } });
    if (!user) return next(new ApiError(401, "UNAUTHORIZED", "Missing or invalid token"));
    req.userId = user.id;
    req.log.setBindings({ userId: user.id });
    next();
  } catch (err) {
    next(err);
  }
}