import type { Server } from "socket.io";

let io: Server | null = null;

export const setIO = (server: Server) => {
  io = server;
};

export const hangoutRoom = (hangoutId: string) => `hangout:${hangoutId}`;
export const userRoom = (userId: string) => `user:${userId}`;

export function emitToHangout(hangoutId: string, event: string, payload: unknown) {
  io?.to(hangoutRoom(hangoutId)).emit(event, payload);
}

export function removeUserFromHangoutRoom(userId: string, hangoutId: string) {
  io?.in(userRoom(userId)).socketsLeave(hangoutRoom(hangoutId));
}