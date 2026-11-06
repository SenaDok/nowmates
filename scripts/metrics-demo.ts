import { prisma } from "../src/db";
import { getMetrics } from "../src/services/metrics";

const base = "http://localhost:3000";

async function call(path: string, token?: string, method = "GET", body?: unknown) {
  const res = await fetch(base + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : null };
}
const code = (r: { status: number; body: any }) =>
  r.status < 400 ? `ok (${r.status})` : r.body.error.code;
const login = async (email: string) =>
  (await call("/auth/login", undefined, "POST", { email, password: "password123" })).body;

async function main() {
  const [a, b, c] = await Promise.all([
    login("test@example.com"),
    login("test2@example.com"),
    login("test3@example.com"),
  ]);
  const interest = await prisma.interest.findFirstOrThrow();

  const mk = (title: string, expiresInMinutes: number, userIds: string[]) =>
    prisma.hangout.create({
      data: {
        hostId: a.user.id,
        interestId: interest.id,
        title,
        expiresAt: new Date(Date.now() + expiresInMinutes * 60_000),
        participants: { create: userIds.map((userId) => ({ userId })) },
      },
    });

  const ended = await mk("DEMO ended 10 min ago", -10, [a.user.id, b.user.id]);
  const active = await mk("DEMO still active", 60, [a.user.id, b.user.id]);
  const solo = await mk("DEMO ended, host only", -10, [a.user.id]);
  const old = await mk("DEMO ended 25 hours ago", -25 * 60, [a.user.id, b.user.id]);
  const ids = [ended.id, active.id, solo.id, old.id];

  try {
    const fb = (id: string, token: string, body: unknown = { met: true }) =>
      call(`/hangouts/${id}/feedback`, token, "POST", body);
    const pendingIncludes = async (token: string) =>
      (await call("/me/pending-feedback", token)).body.some((h: any) => h.id === ended.id);

    console.log("B pending list includes the ended hangout:", await pendingIncludes(b.token), "(expected true)");
    console.log("B answers yes:", code(await fb(ended.id, b.token)));
    console.log("B pending list afterwards:", await pendingIncludes(b.token), "(expected false)");
    console.log("A answers no:", code(await fb(ended.id, a.token, { met: false })));
    console.log("A changes answer to yes:", code(await fb(ended.id, a.token)));
    console.log("C, not a participant:", code(await fb(ended.id, c.token)), "(expected FORBIDDEN)");
    console.log("Hangout still active:", code(await fb(active.id, b.token)), "(expected NOT_ENDED)");
    console.log("Ended, host only:", code(await fb(solo.id, a.token)), "(expected NOT_ELIGIBLE)");
    console.log("Ended 25 hours ago:", code(await fb(old.id, b.token)), "(expected FEEDBACK_CLOSED)");
    console.log("Invalid body:", code(await fb(ended.id, b.token, { met: "yes" })), "(expected VALIDATION_ERROR)");

    const rows = await prisma.meetupFeedback.findMany({ where: { hangoutId: ended.id } });
    console.log("Stored answers for the demo hangout:", rows.map((r) => r.met), "(expected [true, true])");

    const m = await getMetrics(1);
    console.log("Meetup metrics (include your other test data):", m.meetups);
  } finally {
    await prisma.hangout.deleteMany({ where: { id: { in: ids } } });
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());