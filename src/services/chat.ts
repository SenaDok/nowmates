import { z } from "zod";
import { prisma } from "../db";
import { ApiError } from "../errors";
import { emitToHangout } from "../io";
import { blockedUserIds } from "./blocks";

const RATE_WINDOW_MS = 10_000;
const RATE_MAX = 10;

const bodySchema = z.string().trim().min(1, "Message cannot be empty").max(1000);

type MessageRow = {
  id: string;
  hangoutId: string;
  body: string;
  createdAt: Date;
  sender: { id: string; displayName: string };
};

function format(m: MessageRow) {
  return {
    id: m.id,
    hangoutId: m.hangoutId,
    body: m.body,
    createdAt: m.createdAt,
    sender: m.sender,
  };
}

export async function assertCanChat(userId: string, hangoutId: string) {
  const hangout = await prisma.hangout.findUnique({
    where: { id: hangoutId },
    include: { participants: { where: { userId }, select: { userId: true } } },
  });
  if (!hangout || hangout.participants.length === 0) {
    throw new ApiError(403, "FORBIDDEN", "Only participants can use this chat");
  }
  if (hangout.status !== "ACTIVE" || hangout.expiresAt <= new Date()) {
    throw new ApiError(409, "CHAT_CLOSED", "This chat is closed");
  }
  return hangout;
}

export async function sendMessage(userId: string, hangoutId: string, rawBody: unknown) {
  const body = bodySchema.parse(rawBody);
  await assertCanChat(userId, hangoutId);

  const recent = await prisma.message.count({
    where: { senderId: userId, createdAt: { gt: new Date(Date.now() - RATE_WINDOW_MS) } },
  });
  if (recent >= RATE_MAX) {
    throw new ApiError(429, "RATE_LIMITED", "You are sending messages too fast");
  }

  const row = await prisma.message.create({
    data: { hangoutId, senderId: userId, body },
    include: { sender: { select: { id: true, displayName: true } } },
  });
  const message = format(row);
    const blocked = await blockedUserIds(userId);
  emitToHangout(hangoutId, "chat:message", message, blocked);
  return message;
}

export async function getHistory(
  userId: string,
  hangoutId: string,
  before: Date | undefined,
  limit: number
) {
  await assertCanChat(userId, hangoutId);
  const blocked = await blockedUserIds(userId);
  const rows = await prisma.message.findMany({
    where: {
      hangoutId,
      senderId: { notIn: blocked },
      ...(before ? { createdAt: { lt: before } } : {}),
    },
    orderBy: { createdAt: "desc" },
    take: limit,
    include: { sender: { select: { id: true, displayName: true } } },
  });
  return rows.reverse().map(format); // oldest first
}