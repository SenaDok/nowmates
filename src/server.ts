import { app } from "./app";
import { config } from "./config";
import { runExpiryJob, startExpiryJob } from "./jobs/expiry";

app.listen(config.PORT, () => {
  console.log(`NowMates API running on http://localhost:${config.PORT}`);
});

if (config.NODE_ENV !== "test") {
  runExpiryJob().catch((err) => console.error("Initial expiry run failed", err));
  startExpiryJob();
}