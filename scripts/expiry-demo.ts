import { prisma } from "../src/db";
import { runExpiryJob } from "../src/jobs/expiry";

async function main() {
  const host = await prisma.user.findUniqueOrThrow({ where: { email: "test@example.com" } });
  const interest = await prisma.interest.findFirstOrThrow();

  const make = (title: string, minutesAgo: number, status: "ACTIVE" | "CANCELLED") =>
    prisma.hangout.create({
      data: {
        hostId: host.id,
        interestId: interest.id,
        title,
        status,
        expiresAt: new Date(Date.now() - minutesAgo * 60_000),
        participants: { create: { userId: host.id } },
        messages: { create: { senderId: host.id, body: "test message" } },
      },
    });

  const a = await make("DEMO expired 10 min ago", 10, "ACTIVE");
  const b = await make("DEMO expired 2 hours ago", 120, "ACTIVE");
  const c = await make("DEMO cancelled", -60, "CANCELLED");
  const ids = [a.id, b.id, c.id];

  console.log("Job result:", await runExpiryJob());

  const rows = await prisma.hangout.findMany({
    where: { id: { in: ids } },
    select: { title: true, status: true, _count: { select: { messages: true } } },
  });
  console.table(rows.map((r) => ({ title: r.title, status: r.status, messages: r._count.messages })));

  await prisma.hangout.deleteMany({ where: { id: { in: ids } } });
}

main().finally(() => prisma.$disconnect());