import { createServer } from "http";
import { app } from "./app";
import { config } from "./config";
import { logger } from "./logger";
import { initRealtime } from "./realtime";
import { runExpiryJob, startExpiryJob } from "./jobs/expiry";

const httpServer = createServer(app);
initRealtime(httpServer);

httpServer.listen(config.PORT, () => {
  logger.info({ port: config.PORT, env: config.NODE_ENV }, "NowMates API running");
});

if (config.NODE_ENV !== "test") {
  runExpiryJob().catch((err) => logger.error({ err }, "Initial expiry run failed"));
  startExpiryJob();
}