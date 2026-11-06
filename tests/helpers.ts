import request from "supertest";
import bcrypt from "bcrypt";
import { app } from "../src/app";
import { prisma } from "../src/db";
import { signToken } from "../src/middleware/auth";

export { prisma };
export const PASSWORD = "password123";
const HASH = bcrypt.hashSync(PASSWORD, 4); // low cost keeps tests fast, production uses 12

export const api = () => request(app);
export const auth = (user: { token: string }) => ({ Authorization: `Bearer ${user.token}` });

export async function resetDb() {
  if (!process.env.DATABASE_URL?.includes("_test")) {
    throw new Error("Refusing to wipe a database whose name does not contain '_test'");
  }
  await prisma.$executeRawUnsafe(
    `TRUNCATE TABLE "MeetupFeedback", "Report", "Block", "Notification", "Message", "Participant", "Hangout", "UserInterest", "Interest", "User" CASCADE`
  );
}

export async function createInterests() {
  const cafe = await prisma.interest.create({ data: { slug: "cafe", name: "Café" } });
  const gaming = await prisma.interest.create({ data: { slug: "gaming", name: "Gaming" } });
  return { cafe, gaming };
}

let counter = 0;
export async function createUser(
  opts: { name?: string; interestIds?: string[]; paused?: boolean } = {}
) {
  const n = ++counter;
  const user = await prisma.user.create({
    data: {
      email: `user${n}@test.example`,
      passwordHash: HASH,
      displayName: opts.name ?? `User ${n}`,
      notificationsPaused: opts.paused ?? false,
      interests: { create: (opts.interestIds ?? []).map((interestId) => ({ interestId })) },
    },
  });
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    token: signToken(user.id),
  };
}
export type TestUser = Awaited<ReturnType<typeof createUser>>;

// Creates a hangout directly in the database (the host is always a participant).
// Use this for states the API cannot produce, such as already-expired hangouts.
export function createHangoutDb(
  hostId: string,
  interestId: string,
  opts: {
    title?: string;
    expiresInMinutes?: number;
    status?: "ACTIVE" | "CANCELLED" | "EXPIRED";
    maxParticipants?: number;
    participantIds?: string[];
  } = {}
) {
  const members = [...new Set([hostId, ...(opts.participantIds ?? [])])];
  return prisma.hangout.create({
    data: {
      hostId,
      interestId,
      title: opts.title ?? "Test hangout",
      status: opts.status ?? "ACTIVE",
      maxParticipants: opts.maxParticipants ?? 6,
      expiresAt: new Date(Date.now() + (opts.expiresInMinutes ?? 60) * 60_000),
      participants: { create: members.map((userId) => ({ userId })) },
    },
  });
}

export const postHangout = (
  host: TestUser,
  interestId: string,
  extra: Record<string, unknown> = {}
) =>
  api()
    .post("/hangouts")
    .set(auth(host))
    .send({ interestId, title: "Test hangout", ...extra });