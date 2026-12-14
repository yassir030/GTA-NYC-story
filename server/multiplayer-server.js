// Standalone Socket.IO room relay for GTA Times Square.
// Run with: pnpm multiplayer:server
import { createServer } from 'node:http';
import { randomInt } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { Server } from 'socket.io';

export const CHARACTER_IDS = Object.freeze(['michael', 'franklin', 'trevor', 'jason', 'lucia', 'online']);
export const VEHICLE_TYPES = Object.freeze(['sedan', 'taxi', 'cruiser', 'hatch', 'suv', 'pickup']);
export const ROOM_SIZE_LIMIT = 8;
const ROOM_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const WORLD_BOUNDS = Object.freeze({ minX: -2000, maxX: 500, minZ: -500, maxZ: 500 });

export function normalizeName(value) {
  const clean = String(value ?? '')
    .replace(/[<>\u0000-\u001f\u007f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 20);
  return clean || 'Player';
}

export function normalizeCharacterId(value) {
  return CHARACTER_IDS.includes(value) ? value : 'franklin';
}

export function normalizePlayerState(input) {
  if (!input || typeof input !== 'object') return null;
  const x = Number(input.x), z = Number(input.z), yaw = Number(input.yaw);
  if (!Number.isFinite(x) || !Number.isFinite(z) || !Number.isFinite(yaw)) return null;
  if (x < WORLD_BOUNDS.minX || x > WORLD_BOUNDS.maxX || z < WORLD_BOUNDS.minZ || z > WORLD_BOUNDS.maxZ) return null;
  const yValue = Number(input.y);
  const y = Number.isFinite(yValue) ? Math.max(-2, Math.min(20, yValue)) : 0;
  const mode = input.mode === 'car' ? 'car' : 'foot';
  const vehicleType = VEHICLE_TYPES.includes(input.vehicleType) ? input.vehicleType : 'sedan';
  const color = Number.isInteger(input.vehicleColor) ? Math.max(0, Math.min(11, input.vehicleColor)) : 2;
  const wrappedYaw = Math.atan2(Math.sin(yaw), Math.cos(yaw));
  return {
    x, y, z, yaw: wrappedYaw, mode,
    characterId: normalizeCharacterId(input.characterId),
    vehicleType, vehicleColor: color,
  };
}

function makeRoomCode() {
  let code = '';
  for (let i = 0; i < 6; i++) code += ROOM_CODE_CHARS[randomInt(ROOM_CODE_CHARS.length)];
  return code;
}

function ack(callback, value) {
  if (typeof callback === 'function') callback(value);
}

function publicPlayers(room) {
  return [...room.players.values()].map((player) => ({ ...player }));
}

export function createMultiplayerServer(options = {}) {
  const port = Number(options.port ?? process.env.PORT ?? 3100);
  const host = options.host ?? process.env.HOST ?? '0.0.0.0';
  const allowedOrigins = String(options.origins ?? process.env.GAME_ORIGINS ?? '*')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  const rooms = new Map();

  const httpServer = createServer((request, response) => {
    const url = new URL(request.url || '/', 'http://localhost');
    if (url.pathname === '/health' && request.method === 'GET') {
      response.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
      response.end(JSON.stringify({ ok: true, service: 'gta-times-square-multiplayer', rooms: rooms.size }));
      return;
    }
    response.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    response.end('Not found');
  });

  const io = new Server(httpServer, {
    cors: { origin: allowedOrigins.includes('*') ? '*' : allowedOrigins, methods: ['GET', 'POST'] },
    maxHttpBufferSize: 16_000,
    pingInterval: 10_000,
    pingTimeout: 8_000,
    connectTimeout: 10_000,
  });

  function leaveRoom(socket) {
    const code = socket.data.roomCode;
    if (!code) return;
    const room = rooms.get(code);
    socket.data.roomCode = null;
    socket.leave(code);
    if (!room) return;
    room.players.delete(socket.id);
    socket.to(code).emit('room:player-left', { id: socket.id });
    if (room.players.size === 0) {
      rooms.delete(code);
      return;
    }
    if (room.hostId === socket.id) {
      room.hostId = room.players.keys().next().value;
      io.to(code).emit('room:host-changed', { hostId: room.hostId });
    }
    io.to(code).emit('room:players', { code, hostId: room.hostId, players: publicPlayers(room) });
  }

  function createPlayer(socket, details) {
    const initial = normalizePlayerState(details);
    return {
      id: socket.id,
      name: normalizeName(details?.name),
      characterId: initial?.characterId || normalizeCharacterId(details?.characterId),
      x: initial?.x ?? 0,
      y: initial?.y ?? 0,
      z: initial?.z ?? 0,
      yaw: initial?.yaw ?? 0,
      mode: initial?.mode ?? 'foot',
      vehicleType: initial?.vehicleType ?? 'sedan',
      vehicleColor: initial?.vehicleColor ?? 2,
      updatedAt: Date.now(),
    };
  }

  io.on('connection', (socket) => {
    socket.data.roomCode = null;
    socket.data.lastStateAt = 0;

    socket.on('room:create', (details, callback) => {
      leaveRoom(socket);
      if (rooms.size >= 300) return ack(callback, { ok: false, error: 'The server is full. Try again later.' });
      let code = makeRoomCode();
      while (rooms.has(code)) code = makeRoomCode();
      const player = createPlayer(socket, details);
      const room = { code, hostId: socket.id, players: new Map([[socket.id, player]]) };
      rooms.set(code, room);
      socket.data.roomCode = code;
      socket.join(code);
      ack(callback, { ok: true, code, playerId: socket.id, hostId: room.hostId, players: publicPlayers(room) });
      io.to(code).emit('room:players', { code, hostId: room.hostId, players: publicPlayers(room) });
    });

    socket.on('room:join', (request, callback) => {
      leaveRoom(socket);
      const code = String(request?.code ?? '').trim().toUpperCase();
      if (!/^[A-HJ-NP-Z2-9]{6}$/.test(code)) return ack(callback, { ok: false, error: 'Enter a valid six-character room code.' });
      const room = rooms.get(code);
      if (!room) return ack(callback, { ok: false, error: 'Room not found. Check the code or ask the host to create a new room.' });
      if (room.players.size >= ROOM_SIZE_LIMIT) return ack(callback, { ok: false, error: 'This room is full (maximum 8 players).' });
      const player = createPlayer(socket, request);
      room.players.set(socket.id, player);
      socket.data.roomCode = code;
      socket.join(code);
      ack(callback, { ok: true, code, playerId: socket.id, hostId: room.hostId, players: publicPlayers(room) });
      socket.to(code).emit('room:player-joined', { player });
      io.to(code).emit('room:players', { code, hostId: room.hostId, players: publicPlayers(room) });
    });

    socket.on('player:update', (payload) => {
      const code = socket.data.roomCode;
      if (!code) return;
      const room = rooms.get(code);
      if (!room) return;
      const now = Date.now();
      if (now - socket.data.lastStateAt < 40) return;
      socket.data.lastStateAt = now;
      const player = room.players.get(socket.id);
      if (!player) return;
      const state = normalizePlayerState(payload);
      if (!state) return;
      const characterChanged = player.characterId !== state.characterId;
      Object.assign(player, state, { updatedAt: now });
      socket.volatile.to(code).emit('room:player-update', { player: { ...player } });
      if (characterChanged) io.to(code).emit('room:players', { code, hostId: room.hostId, players: publicPlayers(room) });
    });

    socket.on('room:leave', (callback) => {
      const code = socket.data.roomCode;
      leaveRoom(socket);
      ack(callback, { ok: true, code });
    });

    socket.on('disconnect', () => leaveRoom(socket));
  });

  return {
    httpServer, io, rooms,
    listen() {
      return new Promise((resolve, reject) => {
        httpServer.once('error', reject);
        httpServer.listen(port, host, () => {
          httpServer.off('error', reject);
          resolve(httpServer.address());
        });
      });
    },
    close() {
      return new Promise((resolve) => {
        io.close(() => resolve());
      });
    },
  };
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  const relay = createMultiplayerServer();
  relay.listen().then((address) => {
    console.log('[multiplayer] room server listening on ' + (typeof address === 'object' && address ? address.port : address));
    console.log('[multiplayer] health check: http://localhost:' + (typeof address === 'object' && address ? address.port : 3100) + '/health');
  }).catch((error) => {
    console.error('[multiplayer] failed to start:', error);
    process.exitCode = 1;
  });
  const shutdown = () => relay.close().finally(() => process.exit(0));
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
}
