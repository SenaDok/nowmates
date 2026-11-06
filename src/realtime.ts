import type { Server as HttpServer } from "http";
import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import { z, ZodError } from "zod";
import { config } from "./config";
import { ApiError } from "./errors";
import { assertCanChat, sendMessage } from "./services/chat";
import { setIO, hangoutRoom, userRoom } from "./io";
import { logger } from "./logger";

const joinSchema = z.object({ hangoutId: z.string().uuid() });
const sendSchema = z.object({ hangoutId: z.string().uuid(), body: z.string() });

type Ack = (res: unknown) => void;

function toAckError(err: unknown) {
  if (err instanceof ApiError) {
    return { ok: false, error: { code: err.code, message: err.message } };
  }
  if (err instanceof ZodError) {
    return {
      ok: false,
      error: {
        code: "VALIDATION_ERROR",
        message: err.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "),
      },
    };
  }
  logger.error({ err }, "Unhandled socket error");
  return { ok: false, error: { code: "INTERNAL_ERROR", message: "Something went wrong" } };
}

export function initRealtime(httpServer: HttpServer) {
  const io = new Server(httpServer, {
    cors: { origin: config.CORS_ORIGIN.split(",") },
  });
  setIO(io);

  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      const payload = jwt.verify(token, config.JWT_SECRET) as { sub: string };
      socket.data.userId = payload.sub;
      next();
    } catch {
      next(new Error("UNAUTHORIZED"));
    }
  });

  io.on("connection", (socket) => {
    const userId = socket.data.userId as string;
    socket.join(userRoom(userId));

    const handle = (event: string, fn: (payload: unknown) => Promise<Record<string, unknown>>) => {
      socket.on(event, async (payload: unknown, ack?: Ack) => {
        const reply: Ack = typeof ack === "function" ? ack : () => {};
        try {
          reply({ ok: true, ...(await fn(payload)) });
        } catch (err) {
          reply(toAckError(err));
        }
      });
    };

    handle("chat:join", async (payload) => {
      const { hangoutId } = joinSchema.parse(payload);
      await assertCanChat(userId, hangoutId);
      await socket.join(hangoutRoom(hangoutId));
      return {};
    });

    handle("chat:send", async (payload) => {
      const { hangoutId, body } = sendSchema.parse(payload);
      const message = await sendMessage(userId, hangoutId, body);
      return { message };
    });

    handle("chat:leave", async (payload) => {
      const { hangoutId } = joinSchema.parse(payload);
      await socket.leave(hangoutRoom(hangoutId));
      return {};
    });
  });

  return io;
}