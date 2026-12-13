// Realtime networking helper for the mobile client.
// Set EXPO_PUBLIC_GAME_SERVER to your deployed HTTPS/WSS server URL.
import { io, Socket } from "socket.io-client";

const SERVER_URL = process.env.EXPO_PUBLIC_GAME_SERVER || "http://localhost:3000";
export const socket: Socket = io(SERVER_URL, {
  autoConnect: false,
  transports: ["websocket"],
  reconnection: true
});

export type PlayerSnapshot = {
  id: string; nickname: string; x: number; y: number; hp: number;
};

export function connectGame() {
  if (!socket.connected) socket.connect();
}
export function createRoom(nickname: string) {
  return new Promise<any>((resolve, reject) => {
    connectGame();
    socket.once("connect", () => socket.emit("room:create", { nickname }, (r:any) => r?.ok ? resolve(r) : reject(new Error(r?.error || "방 생성 실패"))));
    socket.once("connect_error", reject);
  });
}
export function joinRoom(code: string, nickname: string) {
  return new Promise<any>((resolve, reject) => {
    connectGame();
    socket.once("connect", () => socket.emit("room:join", { code, nickname }, (r:any) => r?.ok ? resolve(r) : reject(new Error(r?.error || "방 참가 실패"))));
    socket.once("connect_error", reject);
  });
}
export function publishPosition(x:number, y:number, angle:number) {
  if (socket.connected) socket.emit("player:move", { x, y, angle });
}
