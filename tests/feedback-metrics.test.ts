import { describe, expect, it } from "vitest";
import { getMetrics } from "../src/services/metrics";
import {
  api,
  auth,
  createHangoutDb,
  createInterests,
  createUser,
  prisma,
  type TestUser,
} from "./helpers";

const feedback = (u: TestUser, id: string, body: unknown) =>
  api().post(`/hangouts/${id}/feedback`).set(auth(u)).send(body);

describe("meetup feedback", () => {
  async function setup() {
    const { cafe } = await createInterests();
    const host = await createUser();
    const guest = await createUser();
    const outsider = await createUser();
    return { cafe, host, guest, outsider };
  }

  it("accepts an answer, removes it from the pending list and allows changing it", async () => {
    const { cafe, host, guest } = await setup();
    const h = await createHangoutDb(host.id, cafe.id, {
      expiresInMinutes: -10,
      participantIds: [guest.id],
    });
    const pending = () => api().get("/me/pending-feedback").set(auth(guest));

    expect((await pending()).body.map((x: { id: string }) => x.id)).toContain(h.id);
    const yes = await feedback(guest, h.id, { met: true });
    expect(yes.status).toBe(200);
    expect(yes.body).toEqual({ hangoutId: h.id, met: true });
    expect((await pending()).body.map((x: { id: string }) => x.id)).not.toContain(h.id);

    await feedback(guest, h.id, { met: false });
    const rows = await prisma.meetupFeedback.findMany({ where: { hangoutId: h.id } });
    expect(rows).toHaveLength(1);
    expect(rows[0].met).toBe(false);
  });

  it("enforces who may answer and when", async () => {
    const { cafe, host, guest, outsider } = await setup();
    const code = async (u: TestUser, id: string, body: unknown = { met: true }) =>
      (await feedback(u, id, body)).body.error?.code;

    const ended = await createHangoutDb(host.id, cafe.id, {
      expiresInMinutes: -10,
      participantIds: [guest.id],
    });
    const active = await createHangoutDb(host.id, cafe.id, { participantIds: [guest.id] });
    const solo = await createHangoutDb(host.id, cafe.id, { expiresInMinutes: -10 });
    const cancelled = await createHangoutDb(host.id, cafe.id, {
      status: "CANCELLED",
      expiresInMinutes: -10,
      participantIds: [guest.id],
    });
    const old = await createHangoutDb(host.id, cafe.id, {
      expiresInMinutes: -25 * 60,
      participantIds: [guest.id],
    });

    expect(await code(outsider, ended.id)).toBe("FORBIDDEN");
    expect(await code(guest, active.id)).toBe("NOT_ENDED");
    expect(await code(host, solo.id)).toBe("NOT_ELIGIBLE");
    expect(await code(guest, cancelled.id)).toBe("NOT_ELIGIBLE");
    expect(await code(guest, old.id)).toBe("FEEDBACK_CLOSED");
    expect(await code(guest, ended.id, { met: "yes" })).toBe("VALIDATION_ERROR");
  });
});

describe("metrics", () => {
  it("computes the validation numbers from known data", async () => {
    const { cafe } = await createInterests();
    const host = await createUser({ interestIds: [cafe.id] });
    const b = await createUser({ interestIds: [cafe.id] });
    const c = await createUser();
    const d = await createUser();

    // h1: host + b, h2: host only, h3: host + b + c. All ended 10 minutes ago.
    const ended = { expiresInMinutes: -10 };
    const h1 = await createHangoutDb(host.id, cafe.id, { ...ended, participantIds: [b.id] });
    await createHangoutDb(host.id, cafe.id, ended);
    await createHangoutDb(host.id, cafe.id, { ...ended, participantIds: [b.id, c.id] });

    await prisma.meetupFeedback.createMany({
      data: [
        { hangoutId: h1.id, userId: host.id, met: true },
        { hangoutId: h1.id, userId: b.id, met: true },
      ],
    });
    await prisma.notification.create({
      data: { userId: c.id, hangoutId: h1.id, type: "NEW_HANGOUT", readAt: new Date() },
    });
    await prisma.notification.create({
      data: { userId: d.id, hangoutId: h1.id, type: "NEW_HANGOUT", joinedAt: new Date() },
    });

    const m = await getMetrics(7);

    expect(m.users).toMatchObject({
      registeredTotal: 4,
      withInterests: 2,
      interestSetupRatePercent: 50,
      activeInPeriod: 3,
      repeatParticipants: 1,
    });
    expect(m.hangouts).toMatchObject({
      created: 3,
      withResponse: 2,
      responseRatePercent: 66.7,
      reachedUsefulSize: 1,
      expiredWithoutResponse: 1,
    });
    expect(m.hangouts.timeToFirstResponseMinutes.samples).toBe(2);
    expect(m.hangouts.timeToFirstResponseMinutes.median).not.toBeNull();
    expect(m.notifications).toMatchObject({
      sent: 2,
      opened: 1,
      openedPercent: 50,
      joined: 1,
      joinedPercent: 50,
    });
    expect(m.meetups).toMatchObject({
      eligibleHangouts: 2,
      answersPossible: 5,
      answersReceived: 2,
      feedbackRatePercent: 40,
      hangoutsWithAtLeastOneYes: 1,
      hangoutsConfirmedByTwo: 1,
    });
  });

  it("returns empty percentages instead of crashing when there is no data", async () => {
    const m = await getMetrics(7);
    expect(m.hangouts.created).toBe(0);
    expect(m.hangouts.responseRatePercent).toBeNull();
    expect(m.hangouts.timeToFirstResponseMinutes.median).toBeNull();
  });

  it("protects the admin endpoint with the key", async () => {
    const key = process.env.ADMIN_API_KEY!;
    expect((await api().get("/admin/metrics")).status).toBe(401);
    expect((await api().get("/admin/metrics").set("x-admin-key", "wrong")).status).toBe(401);
    const ok = await api().get("/admin/metrics").set("x-admin-key", key);
    expect(ok.status).toBe(200);
    expect(ok.body).toHaveProperty("users");
  });
});