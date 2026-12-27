import type {
  ClientToServerMessage,
  MultiplayerRoom,
  RemoteRacerTelemetry,
  ServerToClientMessage,
} from './multiplayerTypes';
import { PeerTransport } from './peerTransport';

export interface MultiplayerHandlers {
  onWelcome?: (clientId: string) => void;
  onRoomUpdate?: (room: MultiplayerRoom) => void;
  onRoomLeft?: () => void;
  onGarageStarted?: (room: MultiplayerRoom) => void;
  onMatchStarted?: (room: MultiplayerRoom) => void;
  onRaceState?: (state: RemoteRacerTelemetry) => void;
  onError?: (message: string) => void;
  onStatusChange?: (connected: boolean) => void;
}

const WS_CONNECT_TIMEOUT_MS = 2200;
const HTTP_TELEMETRY_INTERVAL_MS = 95;
const P2P_TELEMETRY_INTERVAL_MS = 55;

export class MultiplayerClient {
  private ws: WebSocket | null = null;
  private peerTransport: PeerTransport | null = null;
  private transport: 'none' | 'ws' | 'http' | 'p2p' = 'none';
  private preferHttp = false;
  private preferP2P = false;
  private clientId: string | null = null;
  private httpToken: string | null = null;
  private httpAbort: AbortController | null = null;
  private httpConnecting = false;
  private httpPollLoopRunning = false;
  private lastHttpTelemetryAt = 0;
  private connected = false;
  private manuallyClosed = false;
  private reconnectTimer: number | null = null;
  private wsTimeoutTimer: number | null = null;
  private reconnectAttempt = 0;
  private queue: ClientToServerMessage[] = [];
  private listeners = new Set<MultiplayerHandlers>();
  private currentRoom: MultiplayerRoom | null = null;

  public subscribe(handlers: MultiplayerHandlers): () => void {
    this.listeners.add(handlers);
    if (this.connected && handlers.onStatusChange) handlers.onStatusChange(true);
    if (this.clientId && handlers.onWelcome) handlers.onWelcome(this.clientId);
    if (this.currentRoom && handlers.onRoomUpdate) handlers.onRoomUpdate(this.currentRoom);
    return () => {
      this.listeners.delete(handlers);
    };
  }

  public getClientId(): string | null {
    return this.clientId;
  }

  public isConnected(): boolean {
    return this.connected;
  }

  public getRoom(): MultiplayerRoom | null {
    return this.currentRoom;
  }

  public connect(): void {
    this.manuallyClosed = false;
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }

    if (this.preferP2P) {
      this.startP2PTransport();
      return;
    }

    if (this.preferHttp) {
      void this.startHttpTransport();
      return;
    }

    if (
      this.ws &&
      (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }
    if (this.httpConnecting || this.httpPollLoopRunning) {
      return;
    }

    this.startWebSocketTransport();
  }

  private clearWsTimeout(): void {
    if (this.wsTimeoutTimer !== null) {
      window.clearTimeout(this.wsTimeoutTimer);
      this.wsTimeoutTimer = null;
    }
  }

  private startWebSocketTransport(): void {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${protocol}//${window.location.host}/ws`;
    let opened = false;
    let fellBack = false;

    const triggerHttpFallback = () => {
      if (fellBack || opened || this.manuallyClosed) return;
      fellBack = true;
      this.preferHttp = true;
      this.clearWsTimeout();
      try {
        this.ws?.close();
      } catch {
        // ignore
      }
      this.ws = null;
      void this.startHttpTransport();
    };

    try {
      const ws = new WebSocket(url);
      this.ws = ws;
      this.transport = 'ws';

      this.clearWsTimeout();
      this.wsTimeoutTimer = window.setTimeout(() => {
        if (!opened && ws.readyState !== WebSocket.OPEN) {
          triggerHttpFallback();
        }
      }, WS_CONNECT_TIMEOUT_MS);

      ws.addEventListener('open', () => {
        if (fellBack) {
          try {
            ws.close();
          } catch {
            // ignore
          }
          return;
        }
        opened = true;
        this.clearWsTimeout();
        this.connected = true;
        this.reconnectAttempt = 0;
        this.notify((h) => h.onStatusChange?.(true));
        this.flushQueue();
      });

      ws.addEventListener('message', (ev) => {
        let msg: ServerToClientMessage;
        try {
          msg = JSON.parse(String(ev.data)) as ServerToClientMessage;
        } catch {
          return;
        }
        this.handleServerMessage(msg);
      });

      ws.addEventListener('close', () => {
        this.clearWsTimeout();
        if (this.ws === ws) {
          this.ws = null;
        }
        if (fellBack) return;

        this.connected = false;
        this.notify((h) => h.onStatusChange?.(false));

        if (!this.manuallyClosed) {
          if (!opened) {
            triggerHttpFallback();
          } else {
            const delay = Math.min(5000, 600 * Math.pow(1.5, this.reconnectAttempt++));
            this.reconnectTimer = window.setTimeout(() => this.connect(), delay);
          }
        }
      });

      ws.addEventListener('error', () => {
        if (!opened) {
          triggerHttpFallback();
        }
      });
    } catch {
      triggerHttpFallback();
    }
  }

  private startP2PTransport(): void {
    if (this.manuallyClosed) return;
    this.preferP2P = true;
    this.transport = 'p2p';
    this.httpToken = null;
    if (this.httpAbort) {
      this.httpAbort.abort();
      this.httpAbort = null;
    }
    if (!this.peerTransport) {
      this.peerTransport = new PeerTransport({
        onStatusChange: (ok) => {
          this.connected = ok;
          this.notify((h) => h.onStatusChange?.(ok));
          if (ok) {
            this.flushQueue();
          }
        },
        onWelcome: (id) => {
          this.clientId = id;
          this.notify((h) => h.onWelcome?.(id));
        },
        onMessage: (msg) => {
          this.handleServerMessage(msg);
        },
      });
    }
    this.peerTransport.connect();
  }

  private async startHttpTransport(): Promise<void> {
    if (this.manuallyClosed || this.httpConnecting || this.httpPollLoopRunning || this.preferP2P) return;
    this.httpConnecting = true;
    this.transport = 'http';

    try {
      const res = await fetch('/api/mp/connect', {
        method: 'POST',
        cache: 'no-store',
        credentials: 'same-origin',
      });
      const contentType = res.headers.get('content-type') ?? '';
      if (!res.ok || !contentType.includes('application/json')) {
        // Static host detected (e.g. GitHub Pages / Netlify / Vercel static with no Node server).
        this.httpConnecting = false;
        this.startP2PTransport();
        return;
      }
      const data = (await res.json()) as { clientId?: string; token?: string };
      if (!data.clientId || !data.token) {
        this.httpConnecting = false;
        this.startP2PTransport();
        return;
      }
      if (this.manuallyClosed) return;

      this.clientId = data.clientId;
      this.httpToken = data.token;
      this.connected = true;
      this.reconnectAttempt = 0;
      this.notify((h) => h.onStatusChange?.(true));
      this.notify((h) => h.onWelcome?.(data.clientId!));
      this.flushQueue();
      void this.runHttpPollLoop();
    } catch {
      this.httpConnecting = false;
      this.connected = false;
      this.httpToken = null;
      if (!this.manuallyClosed) {
        this.startP2PTransport();
      }
    } finally {
      this.httpConnecting = false;
    }
  }

  private async runHttpPollLoop(): Promise<void> {
    if (this.httpPollLoopRunning) return;
    this.httpPollLoopRunning = true;

    try {
      while (!this.manuallyClosed && this.transport === 'http' && this.clientId && this.httpToken) {
        const controller = new AbortController();
        this.httpAbort = controller;
        try {
          const res = await fetch(`/api/mp/poll?clientId=${encodeURIComponent(this.clientId)}`, {
            method: 'GET',
            headers: {
              Authorization: `Bearer ${this.httpToken}`,
            },
            cache: 'no-store',
            credentials: 'same-origin',
            signal: controller.signal,
          });
          if (res.status === 401) {
            // Session expired on server; reconnect cleanly
            this.connected = false;
            this.httpToken = null;
            this.notify((h) => h.onStatusChange?.(false));
            break;
          }
          if (!res.ok) {
            throw new Error(`Poll failed (${res.status})`);
          }
          const data = (await res.json()) as { messages?: ServerToClientMessage[] };
          if (!this.connected) {
            this.connected = true;
            this.reconnectAttempt = 0;
            this.notify((h) => h.onStatusChange?.(true));
          }
          if (Array.isArray(data.messages)) {
            for (const msg of data.messages) {
              this.handleServerMessage(msg);
            }
          }
        } catch (err) {
          if (controller.signal.aborted || this.manuallyClosed) break;
          if (err instanceof Error && err.name === 'AbortError') break;
          this.connected = false;
          this.notify((h) => h.onStatusChange?.(false));
          await new Promise((r) => window.setTimeout(r, 1000));
        } finally {
          if (this.httpAbort === controller) {
            this.httpAbort = null;
          }
        }
      }
    } finally {
      this.httpPollLoopRunning = false;
      if (!this.manuallyClosed && !this.httpToken && this.transport === 'http') {
        const delay = Math.min(4000, 800 * Math.pow(1.4, this.reconnectAttempt++));
        this.reconnectTimer = window.setTimeout(() => void this.startHttpTransport(), delay);
      }
    }
  }

  private handleServerMessage(msg: ServerToClientMessage): void {
    switch (msg.type) {
      case 'welcome':
        this.clientId = msg.clientId;
        this.notify((h) => h.onWelcome?.(msg.clientId));
        break;
      case 'room_update':
        this.currentRoom = msg.room;
        this.notify((h) => h.onRoomUpdate?.(msg.room));
        break;
      case 'room_left':
        this.currentRoom = null;
        this.notify((h) => h.onRoomLeft?.());
        break;
      case 'garage_started':
        this.currentRoom = msg.room;
        this.notify((h) => h.onGarageStarted?.(msg.room));
        break;
      case 'match_started':
        this.currentRoom = msg.room;
        this.notify((h) => h.onMatchStarted?.(msg.room));
        break;
      case 'race_state':
        this.notify((h) => h.onRaceState?.(msg.state));
        break;
      case 'error':
        this.notify((h) => h.onError?.(msg.message));
        break;
    }
  }

  private flushQueue(): void {
    while (this.queue.length > 0 && this.connected) {
      const item = this.queue.shift()!;
      this.send(item, false);
    }
  }

  private notify(fn: (h: MultiplayerHandlers) => void): void {
    for (const h of this.listeners) {
      fn(h);
    }
  }

  private send(msg: ClientToServerMessage, queueIfClosed = true): void {
    if (this.transport === 'p2p' && this.peerTransport && this.connected) {
      this.peerTransport.send(msg);
      return;
    }
    if (this.transport === 'ws' && this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
      return;
    }
    if (this.transport === 'http' && this.connected && this.clientId && this.httpToken) {
      void fetch('/api/mp/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.httpToken}`,
        },
        body: JSON.stringify({ clientId: this.clientId, message: msg }),
        cache: 'no-store',
        credentials: 'same-origin',
      }).catch(() => {
        // poll loop handles reconnect status cleanly
      });
      return;
    }
    if (queueIfClosed) {
      this.queue.push(msg);
      this.connect();
    }
  }

  public createRoom(name: string, carId: string, primaryColor: string, trackId: string, laps: number): void {
    this.send({ type: 'create_room', name, carId, primaryColor, trackId, laps });
  }

  public joinRoom(code: string, name: string, carId: string, primaryColor: string): void {
    this.send({ type: 'join_room', code: code.trim().toUpperCase(), name, carId, primaryColor });
  }

  public leaveRoom(): void {
    this.currentRoom = null;
    this.send({ type: 'leave_room' }, false);
  }

  public setReady(ready: boolean): void {
    this.send({ type: 'set_ready', ready }, false);
  }

  public updateCar(carId: string, primaryColor: string): void {
    this.send({ type: 'update_car', carId, primaryColor }, false);
  }

  public updateName(name: string): void {
    this.send({ type: 'update_name', name }, false);
  }

  public setTrack(trackId: string): void {
    this.send({ type: 'set_track', trackId }, false);
  }

  public setLaps(laps: number): void {
    this.send({ type: 'set_laps', laps }, false);
  }

  public startMatch(): void {
    this.send({ type: 'start_match' }, false);
  }

  public sendRaceState(state: Omit<RemoteRacerTelemetry, 'id'>): void {
    if (this.transport === 'http') {
      const now = Date.now();
      if (now - this.lastHttpTelemetryAt < HTTP_TELEMETRY_INTERVAL_MS) return;
      this.lastHttpTelemetryAt = now;
    } else if (this.transport === 'p2p') {
      const now = Date.now();
      if (now - this.lastHttpTelemetryAt < P2P_TELEMETRY_INTERVAL_MS) return;
      this.lastHttpTelemetryAt = now;
    }
    this.send({ type: 'race_state', state }, false);
  }

  public finishRace(finishTimeSec: number): void {
    this.send({ type: 'finish_race', finishTimeSec }, false);
  }

  public returnToLobby(): void {
    this.send({ type: 'return_lobby' }, false);
  }

  public disconnect(): void {
    this.manuallyClosed = true;
    this.queue = [];
    this.currentRoom = null;
    this.clearWsTimeout();
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.httpAbort) {
      this.httpAbort.abort();
      this.httpAbort = null;
    }
    if (this.transport === 'http' && this.clientId && this.httpToken) {
      const cid = this.clientId;
      const tok = this.httpToken;
      void fetch('/api/mp/disconnect', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tok}`,
        },
        body: JSON.stringify({ clientId: cid }),
        keepalive: true,
        credentials: 'same-origin',
      }).catch(() => {});
    }
    this.httpToken = null;
    if (this.peerTransport) {
      this.peerTransport.disconnect();
      this.peerTransport = null;
    }
    try {
      this.ws?.close();
    } catch {
      // ignore
    }
    this.ws = null;
    this.connected = false;
    this.transport = 'none';
  }
}
