import { hangoutsRouter } from "./routes/hangouts";
import { notificationsRouter } from "./routes/notifications";
import { ZodError } from "zod";
import { ApiError } from "./errors";
import { authRouter } from "./routes/auth";
import { meRouter } from "./routes/me";
import { interestsRouter } from "./routes/interests";
import express, { ErrorRequestHandler } from "express";
import cors from "cors";
import helmet from "helmet";
import { config } from "./config";
import { blocksRouter } from "./routes/blocks";
import { reportsRouter } from "./routes/reports";

export const app = express();

app.use(helmet());
app.use(cors({ origin: config.CORS_ORIGIN.split(",") }));
app.use(express.json({ limit: "100kb" }));

app.get("/health", (_req, res) => {
  res.json({ status: "ok", time: new Date().toISOString() });
});

app.use("/auth", authRouter);
app.use("/me", meRouter);
app.use("/interests", interestsRouter);
app.use("/hangouts", hangoutsRouter);
app.use("/notifications", notificationsRouter);
app.use("/blocks", blocksRouter);
app.use("/reports", reportsRouter);

app.use((_req, res) => {
  res.status(404).json({ error: { code: "NOT_FOUND", message: "Route not found" } });
});

const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ApiError) {
    return res.status(err.status).json({ error: { code: err.code, message: err.message } });
  }
  if (err instanceof ZodError) {
    return res.status(400).json({
      error: {
        code: "VALIDATION_ERROR",
        message: err.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "),
      },
    });
  }
  console.error(err);
  res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Something went wrong" } });
};
app.use(errorHandler);