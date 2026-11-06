import { describe, expect, it } from "vitest";
import {
  api,
  auth,
  createHangoutDb,
  createInterests,
  createUser,
  postHangout,
  prisma,
} from "./helpers";

describe("creating hangouts", () => {
  it("creates a hangout and makes the host the first participant", async () => {
    const { cafe } = await createInterests();
    const host = await createUser();
    const res = await postHangout(host, cafe.id, { durationMinutes: 90 });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      participantCount: 1,
      isHost: true,
      joined: true,
      status: "ACTIVE",
    });
    const minutes = (new Date(res.body.expiresAt).getTime() - Date.now()) / 60_000;
    expect(minutes).toBeGreaterThan(88);
    expect(minutes).toBeLessThanOrEqual(90);
  });

  it("requires login", async () => {
    const res = await api().post("/hangouts").send({});
    expect(res.status).toBe(401);
  });

  it("rejects invalid input", async () => {
    const { cafe } = await createInterests();
    const host = await createUser();

    const tooShort = await postHangout(host, cafe.id, { durationMinutes: 5 });
    expect(tooShort.status).toBe(400);
    expect(tooShort.body.error.code).toBe("VALIDATION_ERROR");

    const noTitle = await api().post("/hangouts").set(auth(host)).send({ interestId: cafe.id });
    expect(noTitle.status).toBe(400);

    const badInterest = await postHangout(host, "00000000-0000-4000-8000-000000000000");
    expect(badInterest.body.error.code).toBe("INVALID_INTEREST");
  });

  it("allows at most 3 active hangouts per host", async () => {
    const { cafe } = await createInterests();
    const host = await createUser();
    for (let i = 0; i < 3; i++) {
      expect((await postHangout(host, cafe.id)).status).toBe(201);
    }
    const res = await postHangout(host, cafe.id);
    expect(res.status).toBe(429);
    expect(res.body.error.code).toBe("TOO_MANY_HANGOUTS");
  });

  it("allows at most 10 hangouts per hour", async () => {
    const { cafe } = await createInterests();
    const host = await createUser();
    for (let i = 0; i < 10; i++) {
      await createHangoutDb(host.id, cafe.id, { status: "EXPIRED", expiresInMinutes: -5 });
    }
    const res = await postHangout(host, cafe.id);
    expect(res.status).toBe(429);
    expect(res.body.error.code).toBe("RATE_LIMITED");
  });
});

describe("listing hangouts", () => {
  it("shows matching hangouts by default and everything with scope=all", async () => {
    const { cafe, gaming } = await createInterests();
    const host = await createUser();
    const fan = await createUser({ interestIds: [cafe.id] });
    const other = await createUser({ interestIds: [gaming.id] });
    await createHangoutDb(host.id, cafe.id);

    expect((await api().get("/hangouts").set(auth(fan))).body).toHaveLength(1);
    expect((await api().get("/hangouts").set(auth(other))).body).toHaveLength(0);
    const all = await api().get("/hangouts").query({ scope: "all" }).set(auth(other));
    expect(all.body).toHaveLength(1);
  });

  it("never lists an expired hangout, even if the cleanup job has not run", async () => {
    const { cafe } = await createInterests();
    const host = await createUser();
    const fan = await createUser({ interestIds: [cafe.id] });
    await createHangoutDb(host.id, cafe.id, { expiresInMinutes: -1 }); // still status ACTIVE
    const res = await api().get("/hangouts").set(auth(fan));
    expect(res.body).toHaveLength(0);
  });

  it("hides hangouts between users who blocked each other, in both directions", async () => {
    const { cafe } = await createInterests();
    const host = await createUser();
    const fan = await createUser({ interestIds: [cafe.id] });
    await createHangoutDb(host.id, cafe.id, { title: "Host hangout" });
    await createHangoutDb(fan.id, cafe.id, { title: "Fan hangout" });
    await prisma.block.create({ data: { blockerId: fan.id, blockedId: host.id } });

    const fanSees = await api().get("/hangouts").query({ scope: "all" }).set(auth(fan));
    expect(fanSees.body.map((h: { title: string }) => h.title)).toEqual(["Fan hangout"]);
    const hostSees = await api().get("/hangouts").query({ scope: "all" }).set(auth(host));
    expect(hostSees.body.map((h: { title: string }) => h.title)).toEqual(["Host hangout"]);
  });
});

describe("viewing and cancelling", () => {
  it("lets only the host cancel, and only once", async () => {
    const { cafe } = await createInterests();
    const host = await createUser();
    const other = await createUser();
    const h = await createHangoutDb(host.id, cafe.id);

    const notHost = await api().post(`/hangouts/${h.id}/cancel`).set(auth(other));
    expect(notHost.status).toBe(403);
    expect(notHost.body.error.code).toBe("FORBIDDEN");

    const ok = await api().post(`/hangouts/${h.id}/cancel`).set(auth(host));
    expect(ok.status).toBe(200);
    expect(ok.body.status).toBe("CANCELLED");

    const again = await api().post(`/hangouts/${h.id}/cancel`).set(auth(host));
    expect(again.status).toBe(409);
    expect(again.body.error.code).toBe("NOT_ACTIVE");
  });

  it("hides a cancelled hangout from people who never joined", async () => {
    const { cafe } = await createInterests();
    const host = await createUser();
    const outsider = await createUser();
    const h = await createHangoutDb(host.id, cafe.id, { status: "CANCELLED" });

    expect((await api().get(`/hangouts/${h.id}`).set(auth(outsider))).status).toBe(404);
    const hostView = await api().get(`/hangouts/${h.id}`).set(auth(host));
    expect(hostView.status).toBe(200);
    expect(hostView.body.status).toBe("CANCELLED");
  });

  it("returns 404 for a malformed id", async () => {
    const user = await createUser();
    const res = await api().get("/hangouts/not-a-uuid").set(auth(user));
    expect(res.status).toBe(404);
  });
});