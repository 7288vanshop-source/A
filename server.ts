import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { WebSocket, WebSocketServer } from 'ws';
import type {
  ClientToServerMessage,
  MultiplayerPlayer,
  MultiplayerRoom,
  RemoteRacerTelemetry,
  ServerToClientMessage,
} from './src/game/multiplayerTypes.ts';
import {
  MULTIPLAYER_MAX_PLAYERS,
  MULTIPLAYER_MIN_PLAYERS,
} from './src/game/multiplayerTypes.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const MAX_ROOMS = 200;
const ROOM_TTL_MS = 2 * 60 * 60 * 1000;
const CODE_CHARSET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ@#$%&*!?+-=';
const ALLOWED_LAPS = new Set([1, 2, 3, 5]);
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;
const SAFE_ID_RE = /^[a-zA-Z0-9_-]{1,64}$/;

interface ConnectedClient {
  id: string;
  ws: WebSocket;
  roomCode: string | null;
  alive: boolean;
  lastTelemetryAt: number;
}

interface InternalRoom extends MultiplayerRoom {
  updatedAt: number;
}

const clients = new Map<string, ConnectedClient>();
const rooms = new Map<string, InternalRoom>();
const countdownTimers = new Map<string, NodeJS.Timeout>();

function clearRoomCountdown(code: string): void {
  const existing = countdownTimers.get(code);
  if (existing) {
    clearTimeout(existing);
    countdownTimers.delete(code);
  }
}

function generateRoomCode(): string {
  for (let attempt = 0; attempt < 64; attempt++) {
    let code = '';
    for (let i = 0; i < 4; i++) {
      code += CODE_CHARSET[crypto.randomInt(0, CODE_CHARSET.length)];
    }
    if (!rooms.has(code)) return code;
  }
  throw new Error('Failed to generate unique room code');
}

function sanitizeName(value: unknown): string {
  if (typeof value !== 'string') return 'RACER';
  const cleaned = value.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, 18);
  return cleaned || 'RACER';
}

function sanitizeId(value: unknown, fallback: string): string {
  if (typeof value !== 'string') return fallback;
  return SAFE_ID_RE.test(value) ? value : fallback;
}

function sanitizeColor(value: unknown): string {
  if (typeof value !== 'string') return '#ef4444';
  return HEX_COLOR_RE.test(value) ? value : '#ef4444';
}

function sanitizeCode(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim().toUpperCase();
  if (trimmed.length !== 4) return null;
  for (const ch of trimmed) {
    if (!CODE_CHARSET.includes(ch)) return null;
  }
  return trimmed;
}

function clampFinite(value: unknown, min: number, max: number, fallback = 0): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, value));
}

function send(ws: WebSocket, msg: ServerToClientMessage): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(msg));
  }
}

function serializeRoom(room: InternalRoom): MultiplayerRoom {
  return {
    code: room.code,
    hostId: room.hostId,
    trackId: room.trackId,
    laps: room.laps,
    phase: room.phase,
    countdownEndsAt: room.countdownEndsAt,
    startedAt: room.startedAt,
    players: room.players.map((p) => ({ ...p })),
  };
}

function broadcastRoom(
  room: InternalRoom,
  type: 'room_update' | 'garage_started' | 'match_started' = 'room_update'
): void {
  room.updatedAt = Date.now();
  const payload = serializeRoom(room);
  const msg: ServerToClientMessage =
    type === 'match_started'
      ? { type: 'match_started', room: payload }
      : type === 'garage_started'
        ? { type: 'garage_started', room: payload }
        : { type: 'room_update', room: payload };
  for (const p of room.players) {
    const c = clients.get(p.id);
    if (c) send(c.ws, msg);
  }
}

function scheduleGarageCountdown(room: InternalRoom): void {
  clearRoomCountdown(room.code);
  room.phase = 'countdown';
  room.countdownEndsAt = Date.now() + 5000;
  for (const p of room.players) {
    p.ready = false;
    p.finished = false;
    p.finishTimeSec = null;
  }
  broadcastRoom(room);
  const timer = setTimeout(() => {
    countdownTimers.delete(room.code);
    const liveRoom = rooms.get(room.code);
    if (!liveRoom || liveRoom.phase !== 'countdown') return;
    if (liveRoom.players.length < MULTIPLAYER_MIN_PLAYERS) {
      liveRoom.phase = 'lobby';
      liveRoom.countdownEndsAt = null;
      broadcastRoom(liveRoom);
      return;
    }
    liveRoom.phase = 'garage';
    liveRoom.countdownEndsAt = null;
    for (const p of liveRoom.players) {
      p.ready = false;
    }
    broadcastRoom(liveRoom, 'garage_started');
  }, 5000);
  countdownTimers.set(room.code, timer);
}

function broadcastTelemetry(room: InternalRoom, senderId: string, state: RemoteRacerTelemetry): void {
  const msg: ServerToClientMessage = { type: 'race_state', state };
  for (const p of room.players) {
    if (p.id === senderId) continue;
    const c = clients.get(p.id);
    if (c) send(c.ws, msg);
  }
}

function removeClientFromRoom(client: ConnectedClient): void {
  if (!client.roomCode) return;
  const room = rooms.get(client.roomCode);
  client.roomCode = null;
  if (!room) return;

  room.players = room.players.filter((p) => p.id !== client.id);
  if (room.players.length === 0) {
    clearRoomCountdown(room.code);
    rooms.delete(room.code);
    return;
  }

  if (room.hostId === client.id) {
    const nextHost = room.players[0];
    room.hostId = nextHost.id;
    for (const p of room.players) {
      p.isHost = p.id === nextHost.id;
    }
  }

  if (room.players.length < MULTIPLAYER_MIN_PLAYERS) {
    clearRoomCountdown(room.code);
    room.phase = 'lobby';
    room.countdownEndsAt = null;
    room.startedAt = null;
    for (const p of room.players) {
      p.finished = false;
      p.finishTimeSec = null;
      p.ready = false;
    }
  }

  broadcastRoom(room);
}

function handleMessage(client: ConnectedClient, raw: string): void {
  let msg: ClientToServerMessage;
  try {
    msg = JSON.parse(raw) as ClientToServerMessage;
  } catch {
    send(client.ws, { type: 'error', message: 'Invalid message format' });
    return;
  }

  if (!msg || typeof msg !== 'object' || typeof msg.type !== 'string') {
    return;
  }

  if (msg.type === 'create_room') {
    if (rooms.size >= MAX_ROOMS) {
      send(client.ws, { type: 'error', message: 'Server room limit reached. Try again shortly.' });
      return;
    }
    removeClientFromRoom(client);
    const code = generateRoomCode();
    const laps = typeof msg.laps === 'number' && ALLOWED_LAPS.has(msg.laps) ? msg.laps : 2;
    const hostPlayer: MultiplayerPlayer = {
      id: client.id,
      name: sanitizeName(msg.name),
      carId: sanitizeId(msg.carId, 'kuro-s140'),
      primaryColor: sanitizeColor(msg.primaryColor),
      isHost: true,
      ready: true,
      connected: true,
      finished: false,
      finishTimeSec: null,
    };
    const room: InternalRoom = {
      code,
      hostId: client.id,
      trackId: sanitizeId(msg.trackId, 'azure-coast-highway'),
      laps,
      phase: 'lobby',
      countdownEndsAt: null,
      startedAt: null,
      players: [hostPlayer],
      updatedAt: Date.now(),
    };
    rooms.set(code, room);
    client.roomCode = code;
    broadcastRoom(room);
    return;
  }

  if (msg.type === 'join_room') {
    const code = sanitizeCode(msg.code);
    if (!code) {
      send(client.ws, { type: 'error', message: 'Enter a valid 4-character room code' });
      return;
    }
    const room = rooms.get(code);
    if (!room) {
      send(client.ws, { type: 'error', message: 'Room not found' });
      return;
    }
    if (room.phase === 'racing') {
      send(client.ws, { type: 'error', message: 'Match already in progress' });
      return;
    }
    if (room.players.length >= MULTIPLAYER_MAX_PLAYERS) {
      send(client.ws, { type: 'error', message: 'Room is full (max 6 players)' });
      return;
    }

    removeClientFromRoom(client);
    const player: MultiplayerPlayer = {
      id: client.id,
      name: sanitizeName(msg.name),
      carId: sanitizeId(msg.carId, 'kuro-s140'),
      primaryColor: sanitizeColor(msg.primaryColor),
      isHost: false,
      ready: false,
      connected: true,
      finished: false,
      finishTimeSec: null,
    };
    room.players.push(player);
    client.roomCode = room.code;
    if (room.phase === 'lobby' && room.players.length >= MULTIPLAYER_MIN_PLAYERS) {
      scheduleGarageCountdown(room);
    } else if (room.phase === 'garage') {
      broadcastRoom(room);
      send(client.ws, { type: 'garage_started', room: serializeRoom(room) });
    } else {
      broadcastRoom(room);
    }
    return;
  }

  if (msg.type === 'leave_room') {
    removeClientFromRoom(client);
    send(client.ws, { type: 'room_left' });
    return;
  }

  if (!client.roomCode) return;
  const room = rooms.get(client.roomCode);
  if (!room) {
    client.roomCode = null;
    return;
  }
  const player = room.players.find((p) => p.id === client.id);
  if (!player) return;

  switch (msg.type) {
    case 'set_ready': {
      if (room.phase !== 'garage' && room.phase !== 'lobby') return;
      player.ready = Boolean(msg.ready);
      if (
        room.phase === 'garage' &&
        room.players.length >= MULTIPLAYER_MIN_PLAYERS &&
        room.players.every((p) => p.ready)
      ) {
        room.phase = 'racing';
        room.startedAt = Date.now();
        for (const p of room.players) {
          p.finished = false;
          p.finishTimeSec = null;
        }
        broadcastRoom(room, 'match_started');
      } else {
        broadcastRoom(room);
      }
      return;
    }
    case 'update_car': {
      if (room.phase === 'racing') return;
      player.carId = sanitizeId(msg.carId, player.carId);
      player.primaryColor = sanitizeColor(msg.primaryColor);
      broadcastRoom(room);
      return;
    }
    case 'update_name': {
      player.name = sanitizeName(msg.name);
      broadcastRoom(room);
      return;
    }
    case 'set_track': {
      if (room.hostId !== client.id || room.phase === 'racing') return;
      room.trackId = sanitizeId(msg.trackId, room.trackId);
      broadcastRoom(room);
      return;
    }
    case 'set_laps': {
      if (room.hostId !== client.id || room.phase === 'racing') return;
      if (typeof msg.laps === 'number' && ALLOWED_LAPS.has(msg.laps)) {
        room.laps = msg.laps;
        broadcastRoom(room);
      }
      return;
    }
    case 'start_match': {
      if (room.hostId !== client.id || (room.phase !== 'lobby' && room.phase !== 'garage')) return;
      if (room.players.length < MULTIPLAYER_MIN_PLAYERS) {
        send(client.ws, { type: 'error', message: 'Need at least 2 players to start' });
        return;
      }
      const allReady = room.players.every((p) => p.ready);
      if (!allReady) {
        send(client.ws, { type: 'error', message: 'Waiting for everyone to click Ready' });
        return;
      }
      room.phase = 'racing';
      room.startedAt = Date.now();
      for (const p of room.players) {
        p.finished = false;
        p.finishTimeSec = null;
      }
      broadcastRoom(room, 'match_started');
      return;
    }
    case 'race_state': {
      if (room.phase !== 'racing' || !msg.state || typeof msg.state !== 'object') return;
      const now = Date.now();
      if (now - client.lastTelemetryAt < 30) return;
      client.lastTelemetryAt = now;
      const s = msg.state;
      const safeStage = s.nitroStage === 1 || s.nitroStage === 2 || s.nitroStage === 3 ? s.nitroStage : 0;
      const telemetry: RemoteRacerTelemetry = {
        id: client.id,
        s: clampFinite(s.s, 0, 100000, 0),
        totalS: clampFinite(s.totalS, -500, 500000, 0),
        lap: Math.floor(clampFinite(s.lap, 1, 20, 1)),
        lateral: clampFinite(s.lateral, -40, 40, 0),
        yOffset: clampFinite(s.yOffset, -10, 120, 0),
        speed: clampFinite(s.speed, -30, 1800, 0),
        driftAngle: clampFinite(s.driftAngle, -1.5, 1.5, 0),
        steerAngle: clampFinite(s.steerAngle, -1.5, 1.5, 0),
        nitroStage: safeStage,
        braking: Boolean(s.braking),
        wrecking: Boolean(s.wrecking),
      };
      broadcastTelemetry(room, client.id, telemetry);
      return;
    }
    case 'finish_race': {
      if (room.phase !== 'racing' || player.finished) return;
      player.finished = true;
      player.finishTimeSec = clampFinite(msg.finishTimeSec, 0.5, 36000, 0.5);
      if (room.players.every((p) => p.finished)) {
        room.phase = 'results';
      }
      broadcastRoom(room);
      return;
    }
    case 'return_lobby': {
      if (room.hostId !== client.id && room.phase !== 'results') return;
      clearRoomCountdown(room.code);
      room.phase = 'lobby';
      room.countdownEndsAt = null;
      room.startedAt = null;
      for (const p of room.players) {
        p.finished = false;
        p.finishTimeSec = null;
        p.ready = false;
      }
      if (room.players.length >= MULTIPLAYER_MIN_PLAYERS) {
        scheduleGarageCountdown(room);
      } else {
        broadcastRoom(room);
      }
      return;
    }
    default:
      return;
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, rooms: rooms.size, players: clients.size });
  });

  const isProd = process.env.NODE_ENV === 'production' || fs.existsSync(path.resolve(__dirname, 'dist/index.html'));
  const forceDev = process.argv.includes('--dev') || process.env.NODE_ENV === 'development';

  if (isProd && !forceDev) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 4096 });

  wss.on('connection', (ws) => {
    const id = crypto.randomUUID();
    const client: ConnectedClient = {
      id,
      ws,
      roomCode: null,
      alive: true,
      lastTelemetryAt: 0,
    };
    clients.set(id, client);
    send(ws, { type: 'welcome', clientId: id });

    ws.on('pong', () => {
      client.alive = true;
    });

    ws.on('message', (data) => {
      const text = typeof data === 'string' ? data : data.toString('utf8');
      handleMessage(client, text);
    });

    ws.on('close', () => {
      removeClientFromRoom(client);
      clients.delete(id);
    });

    ws.on('error', () => {
      removeClientFromRoom(client);
      clients.delete(id);
    });
  });

  const pingInterval = setInterval(() => {
    for (const [id, c] of clients) {
      if (!c.alive) {
        c.ws.terminate();
        removeClientFromRoom(c);
        clients.delete(id);
        continue;
      }
      c.alive = false;
      if (c.ws.readyState === WebSocket.OPEN) {
        c.ws.ping();
      }
    }
    const cutoff = Date.now() - ROOM_TTL_MS;
    for (const [code, room] of rooms) {
      if (room.updatedAt < cutoff) {
        rooms.delete(code);
      }
    }
  }, 25000);

  wss.on('close', () => clearInterval(pingInterval));

  server.listen(PORT, HOST, () => {
    console.log(`Project Velocity server listening on http://${HOST}:${PORT}`);
  });
}

void startServer();
