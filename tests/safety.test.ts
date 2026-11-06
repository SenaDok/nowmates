import { describe, expect, it } from "vitest";
import {
  api,
  auth,
  createHangoutDb,
  createInterests,
  createUser,
  PASSWORD,
  prisma,
} from "./helpers";

describe("blocking", () => {
  it("blocks, lists and unblocks a user", async () => {
    const a = await createUser();
    const b = await createUser({ name: "Bee" });

    const blocked = await api().post("/blocks").set(auth(a)).send({ userId: b.id });
    expect(blocked.status).toBe(201);
    expect(blocked.body).toEqual({ id: b.id, displayName: "Bee" });

    // blocking twice is harmless
    expect((await api().post("/blocks").set(auth(a)).send({ userId: b.id })).status).toBe(201);
    const listed = await api().get("/blocks").set(auth(a));
    expect(listed.body.map((x: { id: string }) => x.id)).toEqual([b.id]);

    expect((await api().delete(`/blocks/${b.id}`).set(auth(a))).status).toBe(204);
    expect((await api().get("/blocks").set(auth(a))).body).toEqual([]);
  });

  it("rejects blocking yourself or a user that does not exist", async () => {
    const a = await createUser();
    const self = await api().post("/blocks").set(auth(a)).send({ userId: a.id });
    expect(self.status).toBe(400);
    expect(self.body.error.code).toBe("CANNOT_BLOCK_SELF");
    const unknown = await api()
      .post("/blocks")
      .set(auth(a))
      .send({ userId: "00000000-0000-4000-8000-000000000000" });
    expect(unknown.status).toBe(404);
  });
});

describe("reporting", () => {
  it("creates a report and rejects a duplicate open report", async () => {
    const a = await createUser();
    const b = await createUser();
    const report = { targetType: "USER", targetId: b.id, reason: "Harassing messages" };

    const first = await api().post("/reports").set(auth(a)).send(report);
    expect(first.status).toBe(201);
    expect(first.body.status).toBe("OPEN");

    const second = await api().post("/reports").set(auth(a)).send(report);
    expect(second.status).toBe(409);
    expect(second.body.error.code).toBe("ALREADY_REPORTED");
  });

  it("rejects self reports and too-short reasons", async () => {
    const a = await createUser();
    const self = await api()
      .post("/reports")
      .set(auth(a))
      .send({ targetType: "USER", targetId: a.id, reason: "Testing self report" });
    expect(self.body.error.code).toBe("CANNOT_REPORT_SELF");

    const b = await createUser();
    const short = await api()
      .post("/reports")
      .set(auth(a))
      .send({ targetType: "USER", targetId: b.id, reason: "no" });
    expect(short.status).toBe(400);

    const { cafe } = await createInterests();
    const own = await createHangoutDb(a.id, cafe.id);
    const ownHangout = await api()
      .post("/reports")
      .set(auth(a))
      .send({ targetType: "HANGOUT", targetId: own.id, reason: "Reporting my own" });
    expect(ownHangout.body.error.code).toBe("CANNOT_REPORT_SELF");
  });

  it("stores a snapshot of a reported message, and only participants can report it", async () => {
    const { cafe } = await createInterests();
    const host = await createUser();
    const guest = await createUser();
    const outsider = await createUser();
    const h = await createHangoutDb(host.id, cafe.id, { participantIds: [guest.id] });
    const msg = await prisma.message.create({
      data: { hangoutId: h.id, senderId: host.id, body: "something rude" },
    });
    const report = { targetType: "MESSAGE", targetId: msg.id, reason: "This is abusive" };

    const denied = await api().post("/reports").set(auth(outsider)).send(report);
    expect(denied.status).toBe(404);

    const ok = await api().post("/reports").set(auth(guest)).send(report);
    expect(ok.status).toBe(201);
    const stored = await prisma.report.findUniqueOrThrow({ where: { id: ok.body.id } });
    expect(stored.snapshot).toBe("something rude");
  });

  it("allows at most 10 reports per hour", async () => {
    const a = await createUser();
    const target = await createUser();
    await prisma.report.createMany({
      data: Array.from({ length: 10 }, () => ({
        reporterId: a.id,
        targetType: "USER" as const,
        targetId: "00000000-0000-4000-8000-000000000000",
        reason: "Seeded report",
      })),
    });
    const res = await api()
      .post("/reports")
      .set(auth(a))
      .send({ targetType: "USER", targetId: target.id, reason: "One report too many" });
    expect(res.status).toBe(429);
    expect(res.body.error.code).toBe("RATE_LIMITED");
  });
});

describe("account deletion", () => {
  it("requires the correct password", async () => {
    const user = await createUser();
    const res = await api().delete("/me").set(auth(user)).send({ password: "wrong-password" });
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("INVALID_PASSWORD");
    expect(await prisma.user.count({ where: { id: user.id } })).toBe(1);
  });

  it("deletes the user's data, keeps reports about them and invalidates the token", async () => {
    const { cafe } = await createInterests();
    const victim = await createUser();
    const other = await createUser();
    await createHangoutDb(victim.id, cafe.id);
    await prisma.report.create({
      data: { reporterId: other.id, targetType: "USER", targetId: victim.id, reason: "Spam messages" },
    });
    await prisma.report.create({
      data: { reporterId: victim.id, targetType: "USER", targetId: other.id, reason: "Rude comment" },
    });

    const res = await api().delete("/me").set(auth(victim)).send({ password: PASSWORD });
    expect(res.status).toBe(204);

    expect(await prisma.user.count({ where: { id: victim.id } })).toBe(0);
    expect(await prisma.hangout.count({ where: { hostId: victim.id } })).toBe(0);
    expect(await prisma.report.count({ where: { targetId: victim.id } })).toBe(1); // kept
    expect(await prisma.report.count({ where: { reporterId: victim.id } })).toBe(0); // deleted

    expect((await api().get("/me").set(auth(victim))).status).toBe(401);
    const login = await api().post("/auth/login").send({ email: victim.email, password: PASSWORD });
    expect(login.body.error.code).toBe("INVALID_CREDENTIALS");
  });
});