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
import pinoHttp from "pino-http";
import { randomUUID } from "crypto";
import { logger } from "./logger";
import { adminRouter } from "./routes/admin";

export const app = express();
app.use(
  pinoHttp({
    logger,
    genReqId: (req, res) => {
      const incoming = req.headers["x-request-id"];
      const id =
        typeof incoming === "string" && /^[\w-]{1,64}$/.test(incoming) ? incoming : randomUUID();
      res.setHeader("X-Request-Id", id);
      return id;
    },
    customLogLevel: (_req, res, err) =>
      err || res.statusCode >= 500 ? "error" : res.statusCode >= 400 ? "warn" : "info",
    autoLogging: { ignore: (req) => req.url === "/health" },
    // Data minimization: no headers, no IP address
    serializers: {
      req: (req) => ({ id: req.id, method: req.method, url: req.url }),
      res: (res) => ({ statusCode: res.statusCode }),
    },
  })
);
app.set("trust proxy", config.TRUST_PROXY);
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
app.use("/admin", adminRouter);

app.use((_req, res) => {
  res.status(404).json({ error: { code: "NOT_FOUND", message: "Route not found" } });
});

const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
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
  const type = (err as { type?: string })?.type;
  if (type === "entity.parse.failed") {
    return res.status(400).json({ error: { code: "INVALID_JSON", message: "Request body is not valid JSON" } });
  }
  if (type === "entity.too.large") {
    return res.status(413).json({ error: { code: "PAYLOAD_TOO_LARGE", message: "Request body is too large" } });
  }
  req.log.error({ err }, "Unhandled error");
  res.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Something went wrong" } });
};
app.use(errorHandler);