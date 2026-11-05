import type { Server } from "socket.io";

let io: Server | null = null;

export const setIO = (server: Server) => {
  io = server;
};

export const hangoutRoom = (hangoutId: string) => `hangout:${hangoutId}`;
export const userRoom = (userId: string) => `user:${userId}`;

export function emitToHangout(
  hangoutId: string,
  event: string,
  payload: unknown,
  exceptUserIds: string[] = []
) {
  if (!io) return;
  let op = io.to(hangoutRoom(hangoutId));
  if (exceptUserIds.length > 0) op = op.except(exceptUserIds.map(userRoom));
  op.emit(event, payload);
}

export function disconnectUser(userId: string) {
  io?.in(userRoom(userId)).disconnectSockets();
}

export function removeUserFromHangoutRoom(userId: string, hangoutId: string) {
  io?.in(userRoom(userId)).socketsLeave(hangoutRoom(hangoutId));
}