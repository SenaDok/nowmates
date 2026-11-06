import { describe, expect, it } from "vitest";
import {
  api,
  auth,
  createHangoutDb,
  createInterests,
  createUser,
  prisma,
  type TestUser,
} from "./helpers";

async function setup(maxParticipants = 4) {
  const { cafe } = await createInterests();
  const host = await createUser();
  const hangout = await createHangoutDb(host.id, cafe.id, { maxParticipants });
  return { cafe, host, hangout };
}
const join = (u: TestUser, id: string) => api().post(`/hangouts/${id}/join`).set(auth(u));
const leave = (u: TestUser, id: string) => api().post(`/hangouts/${id}/leave`).set(auth(u));

describe("joining", () => {
  it("lets a user join, and joining twice is harmless", async () => {
    const { hangout } = await setup();
    const guest = await createUser();
    const first = await join(guest, hangout.id);
    expect(first.status).toBe(200);
    expect(first.body).toMatchObject({ participantCount: 2, joined: true });
    const second = await join(guest, hangout.id);
    expect(second.status).toBe(200);
    expect(second.body.participantCount).toBe(2);
  });

  it("rejects joining a full hangout", async () => {
    const { hangout } = await setup(2);
    const a = await createUser();
    const b = await createUser();
    expect((await join(a, hangout.id)).status).toBe(200);
    const res = await join(b, hangout.id);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("HANGOUT_FULL");
  });

  it("rejects joining an expired or cancelled hangout", async () => {
    const { cafe, host } = await setup();
    const guest = await createUser();
    const expired = await createHangoutDb(host.id, cafe.id, { expiresInMinutes: -1 });
    const cancelled = await createHangoutDb(host.id, cafe.id, { status: "CANCELLED" });
    for (const h of [expired, cancelled]) {
      const res = await join(guest, h.id);
      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe("NOT_ACTIVE");
    }
  });

  it("treats a hangout of a blocked user as non-existent", async () => {
    const { host, hangout } = await setup();
    const guest = await createUser();
    await prisma.block.create({ data: { blockerId: guest.id, blockedId: host.id } });
    expect((await join(guest, hangout.id)).status).toBe(404);
  });

  it("never lets more people in than maxParticipants when joins happen at the same time", async () => {
    const { hangout } = await setup(3); // host plus 2 free spots
    const users = await Promise.all(Array.from({ length: 8 }, () => createUser()));
    const results = await Promise.all(users.map((u) => join(u, hangout.id)));

    const joined = results.filter((r) => r.status === 200).length;
    const full = results.filter(
      (r) => r.status === 409 && r.body.error.code === "HANGOUT_FULL"
    ).length;
    expect(joined).toBe(2);
    expect(full).toBe(6);
    expect(await prisma.participant.count({ where: { hangoutId: hangout.id } })).toBe(3);
  });
});

describe("leaving", () => {
  it("lets a participant leave and frees the spot", async () => {
    const { hangout } = await setup(2);
    const a = await createUser();
    const b = await createUser();
    await join(a, hangout.id);
    const left = await leave(a, hangout.id);
    expect(left.status).toBe(200);
    expect(left.body.participantCount).toBe(1);
    expect((await join(b, hangout.id)).status).toBe(200);
  });

  it("rejects leaving without having joined", async () => {
    const { hangout } = await setup();
    const stranger = await createUser();
    const res = await leave(stranger, hangout.id);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("NOT_JOINED");
  });

  it("does not let the host leave", async () => {
    const { host, hangout } = await setup();
    const res = await leave(host, hangout.id);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("HOST_CANNOT_LEAVE");
  });
});

describe("participant list", () => {
  it("is visible to participants only", async () => {
    const { host, hangout } = await setup();
    const guest = await createUser({ name: "Guest" });
    const outsider = await createUser();
    await join(guest, hangout.id);

    const ok = await api().get(`/hangouts/${hangout.id}/participants`).set(auth(guest));
    expect(ok.status).toBe(200);
    expect(ok.body).toHaveLength(2);
    expect(ok.body[0]).not.toHaveProperty("email");
    expect(ok.body.map((p: { id: string }) => p.id)).toContain(host.id);

    const denied = await api().get(`/hangouts/${hangout.id}/participants`).set(auth(outsider));
    expect(denied.status).toBe(403);
    expect(denied.body.error.code).toBe("FORBIDDEN");
  });
});