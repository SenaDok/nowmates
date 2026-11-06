import { createServer } from "http";
import { app } from "./app";
import { config } from "./config";
import { prisma } from "./db";
import { logger } from "./logger";
import { initRealtime } from "./realtime";
import { runExpiryJob, startExpiryJob } from "./jobs/expiry";

const httpServer = createServer(app);
const io = initRealtime(httpServer);

httpServer.listen(config.PORT, () => {
  logger.info({ port: config.PORT, env: config.NODE_ENV }, "NowMates API running");
});

let cronTask: ReturnType<typeof startExpiryJob> | null = null;
if (config.NODE_ENV !== "test") {
  runExpiryJob().catch((err) => logger.error({ err }, "Initial expiry run failed"));
  cronTask = startExpiryJob();
}

let stopping = false;
function shutdown(signal: string) {
  if (stopping) return;
  stopping = true;
  logger.info({ signal }, "Shutting down");
  cronTask?.stop();
  // Closes all sockets and the underlying HTTP server
  io.close(() => {
    void prisma.$disconnect().finally(() => process.exit(0));
  });
  setTimeout(() => process.exit(1), 10_000).unref(); // hard stop if something hangs
}
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));