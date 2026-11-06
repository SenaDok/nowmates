import * as cron from "node-cron";
import { prisma } from "../db";
import { logger } from "../logger";

const MESSAGE_GRACE_MS = 60 * 60 * 1000;

export async function runExpiryJob(now = new Date()) {
  const expired = await prisma.hangout.updateMany({
    where: { status: "ACTIVE", expiresAt: { lte: now } },
    data: { status: "EXPIRED" },
  });

  const messages = await prisma.message.deleteMany({
    where: {
      OR: [
        { hangout: { status: "CANCELLED" } },
        {
          hangout: {
            status: "EXPIRED",
            expiresAt: { lte: new Date(now.getTime() - MESSAGE_GRACE_MS) },
          },
        },
      ],
    },
  });

  return { expired: expired.count, messagesDeleted: messages.count };
}

export function startExpiryJob() {
  let running = false;
  return cron.schedule("* * * * *", async () => {
    if (running) return; // skip if the previous run is still going
    running = true;
    try {
      const result = await runExpiryJob();
            if (result.expired || result.messagesDeleted) {
        logger.info({ event: "expiry_job", ...result }, "Expiry job processed hangouts");
      }
    } catch (err) {
      logger.error({ err }, "Expiry job failed");
    } finally {
      running = false;
    }
  });
}