import pino from "pino";
import { config } from "./config";

const isDev = config.NODE_ENV === "development";

export const logger = pino({
  level: config.NODE_ENV === "test" ? "silent" : config.LOG_LEVEL,
  timestamp: pino.stdTimeFunctions.isoTime,
  // Safety net in case someone logs an object containing secrets
  redact: {
    paths: ["*.password", "*.passwordHash", "*.token", "*.authorization"],
    censor: "[REDACTED]",
  },
  ...(isDev
    ? { transport: { target: "pino-pretty", options: { colorize: true, translateTime: "SYS:HH:MM:ss" } } }
    : { formatters: { level: (label: string) => ({ level: label }) } }),
});