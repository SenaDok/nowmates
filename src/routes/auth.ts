import { Router } from "express";
import bcrypt from "bcrypt";
import { z } from "zod";
import { prisma } from "../db";
import { ApiError } from "../errors";
import { signToken } from "../middleware/auth";
import { loginLimiter, registerLimiter } from "../middleware/rateLimit";

export const authRouter = Router();

const registerSchema = z.object({
  email: z.string().email().max(254).transform((v) => v.toLowerCase()),
  password: z.string().min(8).max(72),
  displayName: z.string().trim().min(1).max(50),
});

const loginSchema = z.object({
  email: z.string().email().transform((v) => v.toLowerCase()),
  password: z.string().min(1),
});

authRouter.post("/register", registerLimiter, async (req, res, next) => {
  try {
    const data = registerSchema.parse(req.body);
    const existing = await prisma.user.findUnique({ where: { email: data.email } });
    if (existing) throw new ApiError(409, "EMAIL_TAKEN", "An account with this email already exists");

    const passwordHash = await bcrypt.hash(data.password, 12);
    const user = await prisma.user.create({
      data: { email: data.email, passwordHash, displayName: data.displayName },
    });
    res.status(201).json({
      token: signToken(user.id),
      user: { id: user.id, email: user.email, displayName: user.displayName },
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post("/login", loginLimiter, async (req, res, next) => {
  try {
    const data = loginSchema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { email: data.email } });
    const ok = user && (await bcrypt.compare(data.password, user.passwordHash));
    if (!user || !ok) throw new ApiError(401, "INVALID_CREDENTIALS", "Email or password is incorrect");

    res.json({
      token: signToken(user.id),
      user: { id: user.id, email: user.email, displayName: user.displayName },
    });
  } catch (err) {
    next(err);
  }
});