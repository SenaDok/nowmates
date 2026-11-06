import { describe, expect, it } from "vitest";
import { notifyMatchingUsers } from "../src/services/notifications";
import {
  api,
  auth,
  createHangoutDb,
  createInterests,
  createUser,
  postHangout,
  prisma,
  type TestUser,
} from "./helpers";

const notificationsOf = (userId: string) => prisma.notification.findMany({ where: { userId } });

describe("matching", () => {
  it("notifies users with the same interest, but not the host or other interests", async () => {
    const { cafe, gaming } = await createInterests();
    const host = await createUser({ interestIds: [cafe.id] });
    const fan = await createUser({ interestIds: [cafe.id] });
    const gamer = await createUser({ interestIds: [gaming.id] });

    expect((await postHangout(host, cafe.id)).status).toBe(201);

    const fanNotifications = await notificationsOf(fan.id);
    expect(fanNotifications).toHaveLength(1);
    expect(fanNotifications[0].type).toBe("NEW_HANGOUT");
    expect(await notificationsOf(gamer.id)).toHaveLength(0);
    expect(await notificationsOf(host.id)).toHaveLength(0);
  });

  it("skips paused users and users with a block in either direction", async () => {
    const { cafe } = await createInterests();
    const host = await createUser();
    const fan = await createUser({ interestIds: [cafe.id] });
    const paused = await createUser({ interestIds: [cafe.id], paused: true });
    const blockedByHost = await createUser({ interestIds: [cafe.id] });
    const blockingHost = await createUser({ interestIds: [cafe.id] });
    await prisma.block.create({ data: { blockerId: host.id, blockedId: blockedByHost.id } });
    await prisma.block.create({ data: { blockerId: blockingHost.id, blockedId: host.id } });

    await postHangout(host, cafe.id);

    expect(await notificationsOf(fan.id)).toHaveLength(1);
    for (const u of [paused, blockedByHost, blockingHost]) {
      expect(await notificationsOf(u.id)).toHaveLength(0);
    }
  });

  it("never creates the same notification twice", async () => {
    const { cafe } = await createInterests();
    const host = await createUser();
    const fan = await createUser({ interestIds: [cafe.id] });
    const h = await createHangoutDb(host.id, cafe.id);

    expect(await notifyMatchingUsers(h.id)).toBe(1);
    expect(await notifyMatchingUsers(h.id)).toBe(0);
    expect(await notificationsOf(fan.id)).toHaveLength(1);
  });

  it("stops notifying a user who already received 10 in the last hour", async () => {
    const { cafe } = await createInterests();
    const host = await createUser();
    const other = await createUser();
    const fan = await createUser({ interestIds: [cafe.id] });
    for (let i = 0; i < 10; i++) {
      const old = await createHangoutDb(other.id, cafe.id);
      await prisma.notification.create({
        data: { userId: fan.id, hangoutId: old.id, type: "NEW_HANGOUT" },
      });
    }
    const eleventh = await createHangoutDb(host.id, cafe.id);
    expect(await notifyMatchingUsers(eleventh.id)).toBe(0);
    expect(await notificationsOf(fan.id)).toHaveLength(10);
  });

  it("creates no notifications for a cancelled hangout", async () => {
    const { cafe } = await createInterests();
    const host = await createUser();
    await createUser({ interestIds: [cafe.id] });
    const h = await createHangoutDb(host.id, cafe.id, { status: "CANCELLED" });
    expect(await notifyMatchingUsers(h.id)).toBe(0);
  });

  it("tells joined participants about a cancellation, even paused ones, but not the host", async () => {
    const { cafe } = await createInterests();
    const host = await createUser();
    const fan = await createUser();
    const paused = await createUser({ paused: true });
    const h = await createHangoutDb(host.id, cafe.id, { participantIds: [fan.id, paused.id] });

    const res = await api().post(`/hangouts/${h.id}/cancel`).set(auth(host));
    expect(res.status).toBe(200);

    for (const u of [fan, paused]) {
      const n = await notificationsOf(u.id);
      expect(n.map((x) => x.type)).toEqual(["HANGOUT_CANCELLED"]);
    }
    expect(await notificationsOf(host.id)).toHaveLength(0);
  });
});

async function scenario() {
  const { cafe } = await createInterests();
  const host = await createUser();
  const fan = await createUser({ interestIds: [cafe.id] });
  const fan2 = await createUser({ interestIds: [cafe.id] });
  const created = await postHangout(host, cafe.id, { maxParticipants: 2 });
  return { cafe, host, fan, fan2, hangoutId: created.body.id as string };
}
const list = (u: TestUser) => api().get("/notifications").set(auth(u));

describe("notification endpoints", () => {
  it("requires login", async () => {
    expect((await api().get("/notifications")).status).toBe(401);
  });

  it("lists a fresh notification as actionable and counts it as unread", async () => {
    const { fan } = await scenario();
    const res = await list(fan);
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0]).toMatchObject({
      type: "NEW_HANGOUT",
      actionable: true,
      readAt: null,
      hangout: { title: "Test hangout" },
    });
    const count = await api().get("/notifications/unread-count").set(auth(fan));
    expect(count.body).toEqual({ unread: 1 });
  });

  it("stops being actionable once the hangout is full or already joined", async () => {
    const { fan, fan2, hangoutId } = await scenario();
    await api().post(`/hangouts/${hangoutId}/join`).set(auth(fan2)); // fills the hangout (max 2)
    expect((await list(fan)).body[0].actionable).toBe(false); // full
    expect((await list(fan2)).body[0].actionable).toBe(false); // already joined
  });

  it("records that a notification led to a join", async () => {
    const { fan, hangoutId } = await scenario();
    await api().post(`/hangouts/${hangoutId}/join`).set(auth(fan));
    const [n] = await notificationsOf(fan.id);
    expect(n.joinedAt).not.toBeNull();
  });

  it("marks a notification as read, and only for its owner", async () => {
    const { fan, fan2 } = await scenario();
    const [n] = (await list(fan)).body;

    const stranger = await api().post(`/notifications/${n.id}/read`).set(auth(fan2));
    expect(stranger.status).toBe(404);

    const ok = await api().post(`/notifications/${n.id}/read`).set(auth(fan));
    expect(ok.status).toBe(200);
    expect(ok.body.readAt).toEqual(expect.any(String));
    const count = await api().get("/notifications/unread-count").set(auth(fan));
    expect(count.body).toEqual({ unread: 0 });
  });

  it("marks everything as read", async () => {
    const { fan } = await scenario();
    const res = await api().post("/notifications/read-all").set(auth(fan));
    expect(res.body).toEqual({ updated: 1 });
  });

  it("stops new notifications while paused", async () => {
    const { cafe, host, fan } = await scenario();
    const pause = await api().put("/me/notifications").set(auth(fan)).send({ paused: true });
    expect(pause.status).toBe(200);
    expect(pause.body.notificationsPaused).toBe(true);

    await postHangout(host, cafe.id);
    expect(await notificationsOf(fan.id)).toHaveLength(1); // only the one from before the pause
  });
});