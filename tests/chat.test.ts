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

async function room() {
  const { cafe } = await createInterests();
  const host = await createUser();
  const guest = await createUser({ name: "Guest" });
  const outsider = await createUser();
  const hangout = await createHangoutDb(host.id, cafe.id, { participantIds: [guest.id] });
  return { cafe, host, guest, outsider, hangout };
}
const send = (u: TestUser, id: string, body: unknown) =>
  api().post(`/hangouts/${id}/messages`).set(auth(u)).send({ body });
const history = (u: TestUser, id: string) => api().get(`/hangouts/${id}/messages`).set(auth(u));

describe("sending messages", () => {
  it("lets a participant send a trimmed message", async () => {
    const { guest, hangout } = await room();
    const res = await send(guest, hangout.id, "  hello there  ");
    expect(res.status).toBe(201);
    expect(res.body.body).toBe("hello there");
    expect(res.body.sender).toEqual({ id: guest.id, displayName: "Guest" });
  });

  it("rejects empty and overlong messages", async () => {
    const { guest, hangout } = await room();
    const empty = await send(guest, hangout.id, "   ");
    expect(empty.status).toBe(400);
    expect(empty.body.error.code).toBe("VALIDATION_ERROR");
    expect((await send(guest, hangout.id, "x".repeat(1001))).status).toBe(400);
  });

  it("rejects non-participants for sending and reading", async () => {
    const { outsider, hangout } = await room();
    const sent = await send(outsider, hangout.id, "let me in");
    expect(sent.status).toBe(403);
    expect(sent.body.error.code).toBe("FORBIDDEN");
    expect((await history(outsider, hangout.id)).status).toBe(403);
  });

  it("rate limits to 10 messages per 10 seconds", async () => {
    const { guest, hangout } = await room();
    for (let i = 0; i < 10; i++) {
      expect((await send(guest, hangout.id, `msg ${i}`)).status).toBe(201);
    }
    const res = await send(guest, hangout.id, "one too many");
    expect(res.status).toBe(429);
    expect(res.body.error.code).toBe("RATE_LIMITED");
  });
});

describe("reading history", () => {
  it("returns messages oldest first and supports limit", async () => {
    const { host, guest, hangout } = await room();
    await send(host, hangout.id, "one");
    await send(guest, hangout.id, "two");
    await send(host, hangout.id, "three");

    const all = await history(guest, hangout.id);
    expect(all.body.map((m: { body: string }) => m.body)).toEqual(["one", "two", "three"]);

    const last2 = await api()
      .get(`/hangouts/${hangout.id}/messages`)
      .query({ limit: 2 })
      .set(auth(guest));
    expect(last2.body.map((m: { body: string }) => m.body)).toEqual(["two", "three"]);
  });

  it("hides messages from users the reader has blocked", async () => {
    const { cafe, host, guest } = await room();
    const third = await createUser();
    const h = await createHangoutDb(host.id, cafe.id, { participantIds: [guest.id, third.id] });
    await prisma.message.create({ data: { hangoutId: h.id, senderId: guest.id, body: "from guest" } });
    await prisma.block.create({ data: { blockerId: host.id, blockedId: guest.id } });

    expect((await history(host, h.id)).body).toHaveLength(0);
    expect((await history(third, h.id)).body).toHaveLength(1);
  });

  it("stops access once a user leaves the hangout", async () => {
    const { guest, hangout } = await room();
    await api().post(`/hangouts/${hangout.id}/leave`).set(auth(guest));
    expect((await history(guest, hangout.id)).status).toBe(403);
  });
});

describe("closed chats", () => {
  it("closes the chat when the hangout has expired", async () => {
    const { cafe, host, guest } = await room();
    const h = await createHangoutDb(host.id, cafe.id, {
      expiresInMinutes: -1,
      participantIds: [guest.id],
    });
    const sent = await send(guest, h.id, "too late");
    expect(sent.status).toBe(409);
    expect(sent.body.error.code).toBe("CHAT_CLOSED");
    expect((await history(guest, h.id)).status).toBe(409);
  });

  it("closes the chat when the hangout is cancelled", async () => {
    const { cafe, host, guest } = await room();
    const h = await createHangoutDb(host.id, cafe.id, {
      status: "CANCELLED",
      participantIds: [guest.id],
    });
    const res = await send(guest, h.id, "hello?");
    expect(res.body.error.code).toBe("CHAT_CLOSED");
  });
});