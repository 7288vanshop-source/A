import type {
  ClientToServerMessage,
  MultiplayerRoom,
  RemoteRacerTelemetry,
  ServerToClientMessage,
} from './multiplayerTypes';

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

export class MultiplayerClient {
  private ws: WebSocket | null = null;
  private clientId: string | null = null;
  private connected = false;
  private manuallyClosed = false;
  private reconnectTimer: number | null = null;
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
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${protocol}//${window.location.host}/ws`;

    try {
      const ws = new WebSocket(url);
      this.ws = ws;

      ws.addEventListener('open', () => {
        this.connected = true;
        this.reconnectAttempt = 0;
        this.notify((h) => h.onStatusChange?.(true));
        while (this.queue.length > 0 && ws.readyState === WebSocket.OPEN) {
          const item = this.queue.shift()!;
          ws.send(JSON.stringify(item));
        }
      });

      ws.addEventListener('message', (ev) => {
        let msg: ServerToClientMessage;
        try {
          msg = JSON.parse(String(ev.data)) as ServerToClientMessage;
        } catch {
          return;
        }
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
      });

      ws.addEventListener('close', () => {
        this.ws = null;
        this.connected = false;
        this.notify((h) => h.onStatusChange?.(false));
        if (!this.manuallyClosed) {
          const delay = Math.min(5000, 600 * Math.pow(1.5, this.reconnectAttempt++));
          this.reconnectTimer = window.setTimeout(() => this.connect(), delay);
        }
      });

      ws.addEventListener('error', () => {
        // close listener handles reconnect cleanly
      });
    } catch {
      this.connected = false;
      this.notify((h) => h.onStatusChange?.(false));
    }
  }

  private notify(fn: (h: MultiplayerHandlers) => void): void {
    for (const h of this.listeners) {
      fn(h);
    }
  }

  private send(msg: ClientToServerMessage, queueIfClosed = true): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
    } else if (queueIfClosed) {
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
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    try {
      this.ws?.close();
    } catch {
      // ignore
    }
    this.ws = null;
    this.connected = false;
  }
}
