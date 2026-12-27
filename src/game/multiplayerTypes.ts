export type MultiplayerPhase = 'lobby' | 'countdown' | 'garage' | 'racing' | 'results';

export interface MultiplayerPlayer {
  id: string;
  name: string;
  carId: string;
  primaryColor: string;
  isHost: boolean;
  ready: boolean;
  connected: boolean;
  finished: boolean;
  finishTimeSec: number | null;
}

export interface MultiplayerRoom {
  code: string;
  hostId: string;
  trackId: string;
  laps: number;
  phase: MultiplayerPhase;
  countdownEndsAt: number | null;
  startedAt: number | null;
  players: MultiplayerPlayer[];
}

export interface RemoteRacerTelemetry {
  id: string;
  s: number;
  totalS: number;
  lap: number;
  lateral: number;
  yOffset: number;
  speed: number;
  driftAngle: number;
  steerAngle: number;
  nitroStage: 0 | 1 | 2 | 3;
  braking: boolean;
  wrecking: boolean;
}

export type ClientToServerMessage =
  | {
      type: 'create_room';
      name: string;
      carId: string;
      primaryColor: string;
      trackId: string;
      laps: number;
    }
  | {
      type: 'join_room';
      code: string;
      name: string;
      carId: string;
      primaryColor: string;
    }
  | { type: 'leave_room' }
  | { type: 'set_ready'; ready: boolean }
  | { type: 'update_car'; carId: string; primaryColor: string }
  | { type: 'update_name'; name: string }
  | { type: 'set_track'; trackId: string }
  | { type: 'set_laps'; laps: number }
  | { type: 'start_match' }
  | { type: 'race_state'; state: Omit<RemoteRacerTelemetry, 'id'> }
  | { type: 'finish_race'; finishTimeSec: number }
  | { type: 'return_lobby' };

export type ServerToClientMessage =
  | { type: 'welcome'; clientId: string }
  | { type: 'room_update'; room: MultiplayerRoom }
  | { type: 'room_left' }
  | { type: 'error'; message: string }
  | { type: 'garage_started'; room: MultiplayerRoom }
  | { type: 'match_started'; room: MultiplayerRoom }
  | { type: 'race_state'; state: RemoteRacerTelemetry };

export const MULTIPLAYER_MIN_PLAYERS = 2;
export const MULTIPLAYER_MAX_PLAYERS = 6;
