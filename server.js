const express = require("express");
const http = require("http");
const cors = require("cors");
const { Server } = require("socket.io");

const app = express();
app.use(cors());
app.get("/health", (_req, res) => res.json({ ok: true, service: "survival-arena" }));

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });
const rooms = new Map();
const MAX_PLAYERS = 12;

function roomFor(code) {
  if (!rooms.has(code)) rooms.set(code, { players: new Map(), started: false });
  return rooms.get(code);
}
function publicRoom(room) {
  return [...room.players.values()].map(p => ({
    id: p.id, nickname: p.nickname, x: p.x, y: p.y, hp: p.hp
  }));
}
function cleanRoom(code) {
  const room = rooms.get(code);
  if (room && room.players.size === 0) rooms.delete(code);
}

io.on("connection", socket => {
  socket.on("room:create", ({ nickname }, reply = () => {}) => {
    const code = Math.random().toString(36).slice(2, 7).toUpperCase();
    joinRoom(socket, code, nickname, reply);
  });
  socket.on("room:join", ({ code, nickname }, reply = () => {}) => {
    joinRoom(socket, String(code || "").toUpperCase(), nickname, reply);
  });
  socket.on("player:move", ({ x, y, angle }) => {
    const code = socket.data.room;
    if (!code) return;
    const room = rooms.get(code), player = room?.players.get(socket.id);
    if (!player) return;
    player.x = Number(x) || 0; player.y = Number(y) || 0; player.angle = Number(angle) || 0;
    socket.to(code).emit("player:updated", { id: socket.id, x: player.x, y: player.y, angle: player.angle });
  });
  socket.on("match:start", () => {
    const code = socket.data.room, room = rooms.get(code);
    if (!room || room.players.size < 2) return;
    room.started = true;
    io.to(code).emit("match:started", { players: publicRoom(room) });
  });
  socket.on("disconnect", () => {
    const code = socket.data.room;
    if (!code) return;
    const room = rooms.get(code);
    if (room) {
      room.players.delete(socket.id);
      io.to(code).emit("room:players", publicRoom(room));
      cleanRoom(code);
    }
  });
});

function joinRoom(socket, code, nickname, reply) {
  if (!/^[A-Z0-9]{5}$/.test(code)) return reply({ ok: false, error: "방 코드가 올바르지 않습니다." });
  const room = roomFor(code);
  if (room.started) return reply({ ok: false, error: "이미 시작된 게임입니다." });
  if (room.players.size >= MAX_PLAYERS) return reply({ ok: false, error: "방이 가득 찼습니다." });
  const player = {
    id: socket.id,
    nickname: String(nickname || "PLAYER").slice(0, 16),
    x: Math.random() * 500, y: Math.random() * 300, angle: 0, hp: 100
  };
  room.players.set(socket.id, player);
  socket.join(code); socket.data.room = code;
  reply({ ok: true, code, selfId: socket.id, players: publicRoom(room) });
  io.to(code).emit("room:players", publicRoom(room));
}

const PORT = process.env.PORT || 3000;
server.listen(PORT, "0.0.0.0", () => console.log(`Survival Arena server listening on ${PORT}`));
