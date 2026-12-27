import Peer, { type DataConnection } from 'peerjs';
import {
  MULTIPLAYER_MAX_PLAYERS,
  MULTIPLAYER_MIN_PLAYERS,
  type ClientToServerMessage,
  type MultiplayerPlayer,
  type MultiplayerRoom,
  type RemoteRacerTelemetry,
  type ServerToClientMessage,
} from './multiplayerTypes';

const CODE_CHARSET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ@#$%&*!?+-=';
const ALLOWED_LAPS = new Set([1, 2, 3, 5]);
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;
const SAFE_ID_RE = /^[a-zA-Z0-9_-]{1,64}$/;
const ROOM_PEER_PREFIX = 'pv-v1-';

const PEER_CONFIG = {
  debug: 0,
  config: {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
      { urls: 'stun:stun.cloudflare.com:3478' },
    ],
  },
};

function encodeRoomPeerId(code: string): string {
  let hex = '';
  for (let i = 0; i < code.length; i++) {
    hex += code.charCodeAt(i).toString(16).padStart(2, '0');
  }
  return `${ROOM_PEER_PREFIX}${hex}`;
}

function generateRoomCode(): string {
  const bytes = new Uint32Array(4);
  crypto.getRandomValues(bytes);
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += CODE_CHARSET[bytes[i] % CODE_CHARSET.length];
  }
  return code;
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

function clampFinite(value: unknown, min: number, max: number, fallback = 0): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, value));
}

function cloneRoom(room: MultiplayerRoom): MultiplayerRoom {
  return {
    ...room,
    players: room.players.map((p) => ({ ...p })),
  };
}

export interface PeerTransportCallbacks {
  onStatusChange: (connected: boolean) => void;
  onWelcome: (clientId: string) => void;
  onMessage: (msg: ServerToClientMessage) => void;
}

/**
 * Serverless WebRTC peer-to-peer multiplayer transport powered by PeerJS.
 * Activates automatically when the app is deployed on a free static host
 * (e.g., GitHub Pages, Netlify, Vercel) with no running Node backend.
 */
export class PeerTransport {
  private callbacks: PeerTransportCallbacks;
  private peer: Peer | null = null;
  private hostPeer: Peer | null = null;
  private hostConn: DataConnection | null = null;
  private guestConns = new Map<string, DataConnection>();
  private connToPlayerId = new Map<DataConnection, string>();
  private selfId: string | null = null;
  private room: MultiplayerRoom | null = null;
  private isHosting = false;
  private countdownTimer: number | null = null;
  private joinTimeoutTimer: number | null = null;
  private reconnectTimer: number | null = null;
  private reconnectAttempt = 0;
  private manuallyClosed = false;
  private connecting = false;
  private connected = false;
  private pendingJoinCode = false;

  constructor(callbacks: PeerTransportCallbacks) {
    this.callbacks = callbacks;
  }

  public isConnected(): boolean {
    return this.connected;
  }

  public connect(): void {
    this.manuallyClosed = false;
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.connected || this.connecting) return;

    this.connecting = true;
    const peer = new Peer(PEER_CONFIG);
    this.peer = peer;

    peer.on('open', (id) => {
      if (this.manuallyClosed || this.peer !== peer) {
        peer.destroy();
        return;
      }
      this.connecting = false;
      this.connected = true;
      this.reconnectAttempt = 0;
      this.selfId = id;
      this.callbacks.onStatusChange(true);
      this.callbacks.onWelcome(id);
    });

    peer.on('disconnected', () => {
      if (this.manuallyClosed || this.peer !== peer) return;
      this.connected = false;
      this.callbacks.onStatusChange(false);
      try {
        peer.reconnect();
      } catch {
        this.scheduleReconnect();
      }
    });

    peer.on('error', (err) => {
      if (this.manuallyClosed || this.peer !== peer) return;
      const errType = (err as { type?: string }).type;
      if (errType === 'peer-unavailable') {
        if (this.pendingJoinCode) {
          this.pendingJoinCode = false;
          this.clearJoinTimeout();
          this.closeHostConn();
          this.callbacks.onMessage({ type: 'error', message: 'Room not found' });
        }
        return;
      }
      if (!this.connected) {
        this.connecting = false;
        this.callbacks.onStatusChange(false);
        this.scheduleReconnect();
      }
    });

    peer.on('close', () => {
      if (this.peer === peer) {
        this.peer = null;
      }
      this.connecting = false;
      this.connected = false;
      this.callbacks.onStatusChange(false);
      if (!this.manuallyClosed) {
        this.scheduleReconnect();
      }
    });
  }

  private scheduleReconnect(): void {
    if (this.manuallyClosed || this.reconnectTimer !== null) return;
    const delay = Math.min(5000, 1000 * Math.pow(1.4, this.reconnectAttempt++));
    this.reconnectTimer = window.setTimeout(() => {
      this.reconnectTimer = null;
      this.connect();
    }, delay);
  }

  private clearCountdown(): void {
    if (this.countdownTimer !== null) {
      window.clearTimeout(this.countdownTimer);
      this.countdownTimer = null;
    }
  }

  private clearJoinTimeout(): void {
    if (this.joinTimeoutTimer !== null) {
      window.clearTimeout(this.joinTimeoutTimer);
      this.joinTimeoutTimer = null;
    }
  }

  private closeHostConn(): void {
    this.clearJoinTimeout();
    this.pendingJoinCode = false;
    if (this.hostConn) {
      try {
        this.hostConn.close();
      } catch {
        // ignore
      }
      this.hostConn = null;
    }
  }

  private teardownHost(): void {
    this.clearCountdown();
    for (const conn of this.guestConns.values()) {
      try {
        conn.close();
      } catch {
        // ignore
      }
    }
    this.guestConns.clear();
    this.connToPlayerId.clear();
    if (this.hostPeer) {
      try {
        this.hostPeer.destroy();
      } catch {
        // ignore
      }
      this.hostPeer = null;
    }
    this.isHosting = false;
  }

  private sendToGuest(conn: DataConnection, msg: ServerToClientMessage): void {
    if (conn.open) {
      try {
        conn.send(msg);
      } catch {
        // ignore closed connection send error
      }
    }
  }

  private broadcastRoom(type: 'room_update' | 'garage_started' | 'match_started' = 'room_update'): void {
    if (!this.room) return;
    const snapshot = cloneRoom(this.room);
    const msg: ServerToClientMessage =
      type === 'match_started'
        ? { type: 'match_started', room: snapshot }
        : type === 'garage_started'
          ? { type: 'garage_started', room: snapshot }
          : { type: 'room_update', room: snapshot };
    this.callbacks.onMessage(msg);
    for (const conn of this.guestConns.values()) {
      this.sendToGuest(conn, msg);
    }
  }

  private broadcastTelemetry(senderId: string, state: RemoteRacerTelemetry): void {
    const msg: ServerToClientMessage = { type: 'race_state', state };
    if (senderId !== this.selfId) {
      this.callbacks.onMessage(msg);
    }
    for (const [playerId, conn] of this.guestConns) {
      if (playerId === senderId) continue;
      this.sendToGuest(conn, msg);
    }
  }

  private scheduleGarageCountdown(): void {
    if (!this.room) return;
    this.clearCountdown();
    this.room.phase = 'countdown';
    this.room.countdownEndsAt = Date.now() + 5000;
    for (const p of this.room.players) {
      p.ready = false;
      p.finished = false;
      p.finishTimeSec = null;
    }
    this.broadcastRoom('room_update');

    this.countdownTimer = window.setTimeout(() => {
      this.countdownTimer = null;
      if (!this.room || !this.isHosting || this.room.phase !== 'countdown') return;
      if (this.room.players.length < MULTIPLAYER_MIN_PLAYERS) {
        this.room.phase = 'lobby';
        this.room.countdownEndsAt = null;
        this.broadcastRoom('room_update');
        return;
      }
      this.room.phase = 'garage';
      this.room.countdownEndsAt = null;
      for (const p of this.room.players) {
        p.ready = false;
      }
      this.broadcastRoom('garage_started');
    }, 5000);
  }

  private createRoomWithRetry(
    msg: Extract<ClientToServerMessage, { type: 'create_room' }>,
    attempt = 0
  ): void {
    if (!this.selfId || attempt >= 5) {
      this.callbacks.onMessage({ type: 'error', message: 'Could not create room. Please retry.' });
      return;
    }

    const code = generateRoomCode();
    const hostPeerId = encodeRoomPeerId(code);
    const hostPeer = new Peer(hostPeerId, PEER_CONFIG);
    this.hostPeer = hostPeer;

    let opened = false;

    hostPeer.on('open', () => {
      if (this.hostPeer !== hostPeer || this.manuallyClosed) {
        hostPeer.destroy();
        return;
      }
      opened = true;
      this.isHosting = true;
      const laps = typeof msg.laps === 'number' && ALLOWED_LAPS.has(msg.laps) ? msg.laps : 2;
      const hostPlayer: MultiplayerPlayer = {
        id: this.selfId!,
        name: sanitizeName(msg.name),
        carId: sanitizeId(msg.carId, 'kuro-s140'),
        primaryColor: sanitizeColor(msg.primaryColor),
        isHost: true,
        ready: true,
        connected: true,
        finished: false,
        finishTimeSec: null,
      };
      this.room = {
        code,
        hostId: this.selfId!,
        trackId: sanitizeId(msg.trackId, 'azure-coast-highway'),
        laps,
        phase: 'lobby',
        countdownEndsAt: null,
        startedAt: null,
        players: [hostPlayer],
      };
      this.broadcastRoom('room_update');
    });

    hostPeer.on('connection', (conn) => {
      if (this.hostPeer !== hostPeer || !this.isHosting) {
        conn.close();
        return;
      }
      conn.on('data', (raw) => {
        if (!raw || typeof raw !== 'object') return;
        this.handleGuestMessage(conn, raw as ClientToServerMessage);
      });
      conn.on('close', () => this.removeGuestByConn(conn));
      conn.on('error', () => this.removeGuestByConn(conn));
    });

    hostPeer.on('error', (err) => {
      if (this.hostPeer !== hostPeer) return;
      const errType = (err as { type?: string }).type;
      if (!opened && errType === 'unavailable-id') {
        hostPeer.destroy();
        this.hostPeer = null;
        this.createRoomWithRetry(msg, attempt + 1);
        return;
      }
      if (!opened) {
        hostPeer.destroy();
        this.hostPeer = null;
        this.callbacks.onMessage({ type: 'error', message: 'Could not open room channel. Try again.' });
      }
    });
  }

  private removeGuestByConn(conn: DataConnection): void {
    const playerId = this.connToPlayerId.get(conn);
    this.connToPlayerId.delete(conn);
    if (!playerId) return;
    this.guestConns.delete(playerId);
    if (!this.room) return;

    this.room.players = this.room.players.filter((p) => p.id !== playerId);
    if (this.room.players.length < MULTIPLAYER_MIN_PLAYERS) {
      this.clearCountdown();
      this.room.phase = 'lobby';
      this.room.countdownEndsAt = null;
      this.room.startedAt = null;
      for (const p of this.room.players) {
        p.finished = false;
        p.finishTimeSec = null;
        p.ready = false;
      }
    }
    this.broadcastRoom('room_update');
  }

  private handleGuestMessage(conn: DataConnection, msg: ClientToServerMessage): void {
    if (!this.room || !this.isHosting || typeof msg.type !== 'string') return;

    if (msg.type === 'join_room') {
      if (this.room.phase === 'racing') {
        this.sendToGuest(conn, { type: 'error', message: 'Match already in progress' });
        conn.close();
        return;
      }
      if (this.room.players.length >= MULTIPLAYER_MAX_PLAYERS) {
        this.sendToGuest(conn, { type: 'error', message: 'Room is full (max 6 players)' });
        conn.close();
        return;
      }
      const existingId = this.connToPlayerId.get(conn);
      if (existingId) return;

      const playerId = sanitizeId(conn.peer, crypto.randomUUID());
      const player: MultiplayerPlayer = {
        id: playerId,
        name: sanitizeName(msg.name),
        carId: sanitizeId(msg.carId, 'kuro-s140'),
        primaryColor: sanitizeColor(msg.primaryColor),
        isHost: false,
        ready: false,
        connected: true,
        finished: false,
        finishTimeSec: null,
      };
      this.connToPlayerId.set(conn, playerId);
      this.guestConns.set(playerId, conn);
      this.room.players.push(player);

      if (this.room.phase === 'lobby' && this.room.players.length >= MULTIPLAYER_MIN_PLAYERS) {
        this.scheduleGarageCountdown();
      } else if (this.room.phase === 'garage') {
        this.broadcastRoom('room_update');
        this.sendToGuest(conn, { type: 'garage_started', room: cloneRoom(this.room) });
      } else {
        this.broadcastRoom('room_update');
      }
      return;
    }

    const playerId = this.connToPlayerId.get(conn);
    if (!playerId) return;

    if (msg.type === 'leave_room') {
      this.sendToGuest(conn, { type: 'room_left' });
      this.removeGuestByConn(conn);
      try {
        conn.close();
      } catch {
        // ignore
      }
      return;
    }

    this.applyRoomAction(playerId, msg);
  }

  private applyRoomAction(senderId: string, msg: ClientToServerMessage): void {
    const room = this.room;
    if (!room) return;
    const player = room.players.find((p) => p.id === senderId);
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
          this.broadcastRoom('match_started');
        } else {
          this.broadcastRoom('room_update');
        }
        return;
      }
      case 'update_car': {
        if (room.phase === 'racing') return;
        player.carId = sanitizeId(msg.carId, player.carId);
        player.primaryColor = sanitizeColor(msg.primaryColor);
        this.broadcastRoom('room_update');
        return;
      }
      case 'update_name': {
        player.name = sanitizeName(msg.name);
        this.broadcastRoom('room_update');
        return;
      }
      case 'set_track': {
        if (room.hostId !== senderId || room.phase === 'racing') return;
        room.trackId = sanitizeId(msg.trackId, room.trackId);
        this.broadcastRoom('room_update');
        return;
      }
      case 'set_laps': {
        if (room.hostId !== senderId || room.phase === 'racing') return;
        if (typeof msg.laps === 'number' && ALLOWED_LAPS.has(msg.laps)) {
          room.laps = msg.laps;
          this.broadcastRoom('room_update');
        }
        return;
      }
      case 'start_match': {
        if (room.hostId !== senderId || (room.phase !== 'lobby' && room.phase !== 'garage')) return;
        if (room.players.length < MULTIPLAYER_MIN_PLAYERS) {
          this.notifySenderError(senderId, 'Need at least 2 players to start');
          return;
        }
        if (!room.players.every((p) => p.ready)) {
          this.notifySenderError(senderId, 'Waiting for everyone to click Ready');
          return;
        }
        room.phase = 'racing';
        room.startedAt = Date.now();
        for (const p of room.players) {
          p.finished = false;
          p.finishTimeSec = null;
        }
        this.broadcastRoom('match_started');
        return;
      }
      case 'race_state': {
        if (room.phase !== 'racing' || !msg.state || typeof msg.state !== 'object') return;
        const s = msg.state;
        const safeStage =
          s.nitroStage === 1 || s.nitroStage === 2 || s.nitroStage === 3 ? s.nitroStage : 0;
        const telemetry: RemoteRacerTelemetry = {
          id: senderId,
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
        this.broadcastTelemetry(senderId, telemetry);
        return;
      }
      case 'finish_race': {
        if (room.phase !== 'racing' || player.finished) return;
        player.finished = true;
        player.finishTimeSec = clampFinite(msg.finishTimeSec, 0.5, 36000, 0.5);
        if (room.players.every((p) => p.finished)) {
          room.phase = 'results';
        }
        this.broadcastRoom('room_update');
        return;
      }
      case 'return_lobby': {
        if (room.hostId !== senderId && room.phase !== 'results') return;
        this.clearCountdown();
        room.phase = 'lobby';
        room.countdownEndsAt = null;
        room.startedAt = null;
        for (const p of room.players) {
          p.finished = false;
          p.finishTimeSec = null;
          p.ready = false;
        }
        if (room.players.length >= MULTIPLAYER_MIN_PLAYERS) {
          this.scheduleGarageCountdown();
        } else {
          this.broadcastRoom('room_update');
        }
        return;
      }
      default:
        return;
    }
  }

  private notifySenderError(senderId: string, message: string): void {
    const errMsg: ServerToClientMessage = { type: 'error', message };
    if (senderId === this.selfId) {
      this.callbacks.onMessage(errMsg);
      return;
    }
    const conn = this.guestConns.get(senderId);
    if (conn) this.sendToGuest(conn, errMsg);
  }

  private joinRoomAsGuest(msg: Extract<ClientToServerMessage, { type: 'join_room' }>): void {
    if (!this.peer || !this.connected) {
      this.callbacks.onMessage({ type: 'error', message: 'Still connecting...' });
      return;
    }
    const code = sanitizeCode(msg.code);
    if (!code) {
      this.callbacks.onMessage({ type: 'error', message: 'Enter a valid 4-character room code' });
      return;
    }

    this.teardownHost();
    this.closeHostConn();
    this.room = null;
    this.pendingJoinCode = true;

    const hostPeerId = encodeRoomPeerId(code);
    const conn = this.peer.connect(hostPeerId, { reliable: true, serialization: 'json' });
    this.hostConn = conn;

    this.joinTimeoutTimer = window.setTimeout(() => {
      if (this.pendingJoinCode && this.hostConn === conn) {
        this.closeHostConn();
        this.callbacks.onMessage({
          type: 'error',
          message: 'Room not found or host is unreachable',
        });
      }
    }, 9000);

    conn.on('open', () => {
      if (this.hostConn !== conn) return;
      this.pendingJoinCode = false;
      this.clearJoinTimeout();
      conn.send({
        type: 'join_room',
        code,
        name: sanitizeName(msg.name),
        carId: sanitizeId(msg.carId, 'kuro-s140'),
        primaryColor: sanitizeColor(msg.primaryColor),
      } satisfies ClientToServerMessage);
    });

    conn.on('data', (raw) => {
      if (!raw || typeof raw !== 'object') return;
      const incoming = raw as ServerToClientMessage;
      if (
        incoming.type === 'room_update' ||
        incoming.type === 'garage_started' ||
        incoming.type === 'match_started'
      ) {
        this.room = incoming.room;
      } else if (incoming.type === 'room_left') {
        this.room = null;
      }
      this.callbacks.onMessage(incoming);
    });

    conn.on('close', () => {
      if (this.hostConn !== conn) return;
      const wasInRoom = Boolean(this.room);
      this.closeHostConn();
      this.room = null;
      if (wasInRoom) {
        this.callbacks.onMessage({ type: 'room_left' });
        this.callbacks.onMessage({ type: 'error', message: 'Host left the room' });
      }
    });

    conn.on('error', () => {
      if (this.hostConn !== conn) return;
      this.closeHostConn();
      this.callbacks.onMessage({ type: 'error', message: 'Could not connect to room' });
    });
  }

  public send(msg: ClientToServerMessage): void {
    if (msg.type === 'create_room') {
      this.closeHostConn();
      this.teardownHost();
      this.room = null;
      this.createRoomWithRetry(msg);
      return;
    }

    if (msg.type === 'join_room') {
      this.joinRoomAsGuest(msg);
      return;
    }

    if (msg.type === 'leave_room') {
      if (this.isHosting) {
        for (const conn of this.guestConns.values()) {
          this.sendToGuest(conn, { type: 'room_left' });
        }
        this.teardownHost();
        this.room = null;
      } else if (this.hostConn?.open) {
        try {
          this.hostConn.send(msg);
        } catch {
          // ignore
        }
        this.closeHostConn();
        this.room = null;
      }
      this.callbacks.onMessage({ type: 'room_left' });
      return;
    }

    if (this.isHosting && this.selfId) {
      this.applyRoomAction(this.selfId, msg);
      return;
    }

    if (this.hostConn?.open) {
      try {
        this.hostConn.send(msg);
      } catch {
        // ignore closed send error
      }
    }
  }

  public disconnect(): void {
    this.manuallyClosed = true;
    this.clearCountdown();
    this.clearJoinTimeout();
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.closeHostConn();
    this.teardownHost();
    if (this.peer) {
      try {
        this.peer.destroy();
      } catch {
        // ignore
      }
      this.peer = null;
    }
    this.room = null;
    this.connecting = false;
    this.connected = false;
  }
}
