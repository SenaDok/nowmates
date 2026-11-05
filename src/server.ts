import { createServer } from "http";
import { app } from "./app";
import { config } from "./config";
import { initRealtime } from "./realtime";
import { runExpiryJob, startExpiryJob } from "./jobs/expiry";

const httpServer = createServer(app);
initRealtime(httpServer);

httpServer.listen(config.PORT, () => {
  console.log(`NowMates API running on http://localhost:${config.PORT}`);
});

if (config.NODE_ENV !== "test") {
  runExpiryJob().catch((err) => console.error("Initial expiry run failed", err));
  startExpiryJob();
}