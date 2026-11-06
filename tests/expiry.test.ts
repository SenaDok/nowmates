import { describe, expect, it } from "vitest";
import { runExpiryJob } from "../src/jobs/expiry";
import { createHangoutDb, createInterests, createUser, prisma } from "./helpers";

async function setup() {
  const { cafe } = await createInterests();
  const host = await createUser();
  return { cafe, host };
}
const addMessage = (hangoutId: string, senderId: string) =>
  prisma.message.create({ data: { hangoutId, senderId, body: "hello" } });
const messageCount = (hangoutId: string) => prisma.message.count({ where: { hangoutId } });
const statusOf = async (id: string) =>
  (await prisma.hangout.findUniqueOrThrow({ where: { id } })).status;

describe("expiry job", () => {
  it("marks only hangouts whose time has passed as expired", async () => {
    const { cafe, host } = await setup();
    const past = await createHangoutDb(host.id, cafe.id, { expiresInMinutes: -1 });
    const future = await createHangoutDb(host.id, cafe.id, { expiresInMinutes: 60 });

    const result = await runExpiryJob();
    expect(result.expired).toBe(1);
    expect(await statusOf(past.id)).toBe("EXPIRED");
    expect(await statusOf(future.id)).toBe("ACTIVE");
  });

  it("keeps messages for a 60 minute grace period after expiry, then deletes them", async () => {
    const { cafe, host } = await setup();
    const h = await createHangoutDb(host.id, cafe.id, { expiresInMinutes: 10 });
    await addMessage(h.id, host.id);
    const at = (minutesAfterExpiry: number) =>
      new Date(h.expiresAt.getTime() + minutesAfterExpiry * 60_000);

    await runExpiryJob(at(30));
    expect(await statusOf(h.id)).toBe("EXPIRED");
    expect(await messageCount(h.id)).toBe(1);

    const result = await runExpiryJob(at(61));
    expect(result.messagesDeleted).toBe(1);
    expect(await messageCount(h.id)).toBe(0);
  });

  it("deletes the messages of a cancelled hangout immediately", async () => {
    const { cafe, host } = await setup();
    const h = await createHangoutDb(host.id, cafe.id, { status: "CANCELLED" });
    await addMessage(h.id, host.id);
    await runExpiryJob();
    expect(await messageCount(h.id)).toBe(0);
  });

  it("never touches active hangouts or their messages", async () => {
    const { cafe, host } = await setup();
    const h = await createHangoutDb(host.id, cafe.id, { expiresInMinutes: 60 });
    await addMessage(h.id, host.id);
    await runExpiryJob();
    expect(await statusOf(h.id)).toBe("ACTIVE");
    expect(await messageCount(h.id)).toBe(1);
  });

  it("keeps reports, including the text snapshot, after the messages are deleted", async () => {
    const { cafe, host } = await setup();
    const reporter = await createUser();
    const h = await createHangoutDb(host.id, cafe.id, {
      status: "CANCELLED",
      participantIds: [reporter.id],
    });
    const msg = await addMessage(h.id, host.id);
    await prisma.report.create({
      data: {
        reporterId: reporter.id,
        targetType: "MESSAGE",
        targetId: msg.id,
        reason: "Abusive text",
        snapshot: msg.body,
      },
    });

    await runExpiryJob();
    expect(await messageCount(h.id)).toBe(0);
    const report = await prisma.report.findFirstOrThrow({ where: { targetId: msg.id } });
    expect(report.snapshot).toBe("hello");
  });

  it("is safe to run repeatedly", async () => {
    const { cafe, host } = await setup();
    await createHangoutDb(host.id, cafe.id, { expiresInMinutes: -1 });
    await runExpiryJob();
    expect(await runExpiryJob()).toEqual({ expired: 0, messagesDeleted: 0 });
  });
});