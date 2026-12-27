import {
  Check,
  Copy,
  Crown,
  LogOut,
  Plus,
  Trophy,
  Users,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { getCarById } from '../game/cars';
import { MultiplayerClient } from '../game/multiplayerClient';
import {
  MULTIPLAYER_MAX_PLAYERS,
  MULTIPLAYER_MIN_PLAYERS,
  MultiplayerRoom,
} from '../game/multiplayerTypes';
import { formatMoney } from '../game/playerProfile';
import { TRACKS } from '../game/tracks';

interface MultiplayerLobbyProps {
  client: MultiplayerClient;
  room: MultiplayerRoom | null;
  selfId: string | null;
  connected: boolean;
  playerName: string;
  ownedCarIds: string[];
  selectedCarId: string;
  selectedCarColor: string;
  defaultTrackId: string;
  defaultLaps: number;
  onSelectCarId: (carId: string) => void;
  onBackToMenu: () => void;
}

const LAP_OPTIONS = [1, 2, 3, 5];

export function MultiplayerLobby({
  client,
  room,
  selfId,
  connected,
  playerName,
  ownedCarIds,
  selectedCarId,
  selectedCarColor,
  defaultTrackId,
  defaultLaps,
  onSelectCarId,
  onBackToMenu,
}: MultiplayerLobbyProps) {
  const [joinCode, setJoinCode] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [countdownSec, setCountdownSec] = useState<number | null>(null);

  useEffect(() => {
    if (!room || room.phase !== 'countdown' || !room.countdownEndsAt) {
      setCountdownSec(null);
      return;
    }
    const update = () => {
      const rem = Math.max(0, Math.ceil((room.countdownEndsAt! - Date.now()) / 1000));
      setCountdownSec(rem);
    };
    update();
    const id = window.setInterval(update, 120);
    return () => window.clearInterval(id);
  }, [room]);

  useEffect(() => {
    const unsub = client.subscribe({
      onError: (msg) => {
        setErrorMsg(msg);
        window.setTimeout(() => {
          setErrorMsg((prev) => (prev === msg ? null : prev));
        }, 3200);
      },
    });
    return unsub;
  }, [client]);

  const handleHost = () => {
    setErrorMsg(null);
    client.createRoom(playerName, selectedCarId, selectedCarColor, defaultTrackId, defaultLaps);
  };

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = joinCode.trim().toUpperCase();
    if (cleaned.length !== 4) {
      setErrorMsg('Enter an exact 4-character room code');
      return;
    }
    setErrorMsg(null);
    client.joinRoom(cleaned, playerName, selectedCarId, selectedCarColor);
  };

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };

  const handlePickCar = (carId: string) => {
    const car = getCarById(carId);
    onSelectCarId(carId);
    if (room) {
      client.updateCar(carId, car.visual.primaryColor);
    }
  };

  const isHost = Boolean(room && selfId && room.hostId === selfId);
  const playerCount = room?.players.length ?? 0;
  const activeTrack = TRACKS.find((t) => t.id === (room?.trackId ?? defaultTrackId)) ?? TRACKS[0];

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#060a12] animate-page-enter overflow-y-auto p-3 sm:p-5 md:p-6 pb-10 pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))]">
      <div className="w-full max-w-5xl mx-auto flex flex-col gap-4">
        {/* Top Status Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-[rgba(10,16,28,0.92)] border border-white/15 px-4 py-3">
          <div className="flex items-center gap-3">
            <Users className="w-5 h-5 text-cyan-400 shrink-0" />
            <div>
              <h1 className="font-display italic font-bold text-xl sm:text-2xl text-white leading-none">
                PLAY WITH <span className="text-amber-400">FRIEND</span>
              </h1>
              <div className="text-[10px] font-mono text-slate-400 tracking-wider uppercase mt-0.5">
                2–6 Players · Random 4-Character Code · Ready Up & Race Live
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div
              className={`flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-mono font-bold uppercase border ${
                connected
                  ? 'bg-emerald-500/15 border-emerald-400/45 text-emerald-300'
                  : 'bg-rose-500/15 border-rose-400/45 text-rose-300'
              }`}
            >
              {connected ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
              {connected ? 'ONLINE' : 'CONNECTING'}
            </div>
            {room && (
              <button
                type="button"
                onClick={() => client.leaveRoom()}
                className="h-7 px-2.5 flex items-center gap-1.5 bg-white/[0.05] hover:bg-rose-500 hover:text-white border border-white/15 text-[10px] font-mono font-bold uppercase text-slate-300 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Leave
              </button>
            )}
          </div>
        </div>

        {errorMsg && (
          <div className="px-4 py-2 bg-rose-500/20 border border-rose-400/60 text-rose-200 font-mono text-xs">
            {errorMsg}
          </div>
        )}

        {room && room.phase === 'countdown' && countdownSec !== null && (
          <div className="px-5 py-4 bg-gradient-to-r from-amber-500/25 via-cyan-500/20 to-emerald-500/25 border-2 border-amber-400 flex flex-wrap items-center justify-between gap-3 shadow-[0_0_32px_rgba(251,191,36,0.28)]">
            <div>
              <div className="text-[10px] font-mono font-bold uppercase tracking-widest text-amber-300">
                All Connected · {room.players.length} Players Ready to Move
              </div>
              <div className="font-display italic font-bold text-xl sm:text-2xl text-white">
                Entering Garage in <span className="text-amber-300">{countdownSec}s</span>...
              </div>
            </div>
            <div className="w-12 h-12 flex items-center justify-center bg-amber-400 text-slate-950 font-display italic font-black text-3xl tabular-nums">
              {countdownSec}
            </div>
          </div>
        )}

        {/* VIEW 1: HOST OR JOIN */}
        {!room ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* HOST CARD */}
            <div className="bg-[rgba(10,16,28,0.92)] border border-amber-400/35 p-5 sm:p-6 flex flex-col justify-between gap-5">
              <div>
                <div className="inline-flex items-center gap-1.5 text-[10px] font-mono tracking-widest uppercase text-amber-400 mb-1.5">
                  <Crown className="w-3.5 h-3.5" />
                  Host Room
                </div>
                <h2 className="font-display italic font-bold text-2xl text-white">CREATE MATCH</h2>
                <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                  Generate a random 4-character code (numbers, letters & symbols like{' '}
                  <span className="font-mono text-amber-300">7@R#</span>) and invite up to 5 friends.
                </p>
              </div>

              <button
                type="button"
                onClick={handleHost}
                disabled={!connected}
                className="h-12 w-full flex items-center justify-center gap-2 bg-amber-400 hover:bg-amber-300 disabled:bg-slate-700 disabled:text-slate-400 text-slate-950 font-display italic font-bold text-base tracking-wider uppercase transition-colors cursor-pointer"
              >
                <Plus className="w-5 h-5 stroke-[2.8]" />
                Host Room
              </button>
            </div>

            {/* JOIN CARD */}
            <form
              onSubmit={handleJoin}
              className="bg-[rgba(10,16,28,0.92)] border border-cyan-400/35 p-5 sm:p-6 flex flex-col justify-between gap-5"
            >
              <div>
                <div className="inline-flex items-center gap-1.5 text-[10px] font-mono tracking-widest uppercase text-cyan-400 mb-1.5">
                  <Users className="w-3.5 h-3.5" />
                  Join Friend
                </div>
                <h2 className="font-display italic font-bold text-2xl text-white">ENTER 4-CHAR CODE</h2>
                <input
                  type="text"
                  value={joinCode}
                  maxLength={4}
                  autoComplete="off"
                  onChange={(e) => {
                    setJoinCode(e.target.value.toUpperCase().replace(/\s/g, '').slice(0, 4));
                    setErrorMsg(null);
                  }}
                  placeholder="e.g. A7@#"
                  aria-label="4-character room code"
                  className="mt-3 w-full h-12 px-4 bg-slate-950 border-2 border-cyan-400/50 focus:border-cyan-300 font-mono font-bold text-2xl tracking-[0.35em] text-center text-white outline-none uppercase"
                />
              </div>

              <button
                type="submit"
                disabled={!connected || joinCode.trim().length !== 4}
                className="h-12 w-full flex items-center justify-center gap-2 bg-cyan-400 hover:bg-cyan-300 disabled:bg-slate-700 disabled:text-slate-400 text-slate-950 font-display italic font-bold text-base tracking-wider uppercase transition-colors cursor-pointer"
              >
                Join Room
              </button>
            </form>

            {/* Quick Car Picker */}
            <div className="md:col-span-2 bg-[rgba(10,16,28,0.92)] border border-white/15 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                  Your Vehicle · {playerName}
                </div>
                <div className="font-display italic font-bold text-lg text-white truncate">
                  {getCarById(selectedCarId).manufacturer}{' '}
                  <span className="text-amber-400">{getCarById(selectedCarId).name}</span>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <select
                  value={selectedCarId}
                  onChange={(e) => handlePickCar(e.target.value)}
                  aria-label="Select vehicle"
                  className="h-10 px-3 bg-slate-950 border border-white/20 text-xs font-mono text-white outline-none cursor-pointer"
                >
                  {ownedCarIds.map((id) => {
                    const c = getCarById(id);
                    return (
                      <option key={id} value={id}>
                        {c.name} ({c.specs.topSpeedKmh} km/h)
                      </option>
                    );
                  })}
                </select>
                <button
                  type="button"
                  onClick={onBackToMenu}
                  className="h-10 px-4 border border-white/20 hover:bg-white/10 text-xs font-display font-semibold uppercase text-slate-200 cursor-pointer"
                >
                  Back
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* VIEW 2: ACTIVE ROOM LOBBY */
          <div className="grid grid-cols-1 lg:grid-cols-[1.35fr_1fr] gap-4">
            {/* LEFT: Room Code + 6 Player Slots */}
            <div className="flex flex-col gap-3">
              <div className="bg-[rgba(10,16,28,0.94)] border border-amber-400/50 p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-[10px] font-mono uppercase tracking-widest text-amber-300">
                    Share Room Code With Friends
                  </div>
                  <div className="font-mono font-black text-3xl sm:text-4xl tracking-[0.28em] text-white mt-0.5 select-all">
                    {room.code}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void handleCopyCode(room.code)}
                  className="h-10 px-4 flex items-center gap-2 bg-amber-400/20 hover:bg-amber-400 hover:text-slate-950 border border-amber-400/60 text-amber-200 font-mono text-xs font-bold uppercase transition-colors cursor-pointer"
                >
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  {copied ? 'COPIED!' : 'COPY CODE'}
                </button>
              </div>

              <div className="bg-[rgba(10,16,28,0.92)] border border-white/15 p-4 flex flex-col gap-2.5">
                <div className="flex items-center justify-between text-[11px] font-mono uppercase">
                  <span className="text-cyan-300 font-bold">
                    Players ({playerCount} / {MULTIPLAYER_MAX_PLAYERS})
                  </span>
                  <span className="text-slate-400">
                    Min {MULTIPLAYER_MIN_PLAYERS} · Max {MULTIPLAYER_MAX_PLAYERS}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {Array.from({ length: MULTIPLAYER_MAX_PLAYERS }).map((_, idx) => {
                    const p = room.players[idx];
                    if (!p) {
                      return (
                        <div
                          key={`empty-${idx}`}
                          className="h-16 px-3 flex items-center justify-center border border-dashed border-white/15 bg-white/[0.015] text-[10px] font-mono uppercase tracking-wider text-slate-500"
                        >
                          Slot {idx + 1} · Waiting for friend
                        </div>
                      );
                    }
                    const pCar = getCarById(p.carId);
                    const isSelf = p.id === selfId;
                    return (
                      <div
                        key={p.id}
                        className={`h-16 px-3 flex items-center justify-between gap-2 border ${
                          isSelf
                            ? 'bg-cyan-500/15 border-cyan-400/55'
                            : 'bg-white/[0.03] border-white/15'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="w-3.5 h-8 shrink-0 border border-white/25"
                            style={{ backgroundColor: p.primaryColor }}
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              {p.isHost && <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                              <span className="font-display font-bold text-sm text-white truncate">
                                {p.name}
                              </span>
                            </div>
                            <div className="text-[10px] font-mono text-slate-400 truncate">
                              {pCar.name}
                            </div>
                          </div>
                        </div>

                        <span
                          className={`px-2 py-0.5 text-[9px] font-mono font-bold uppercase shrink-0 ${
                            p.isHost
                              ? 'bg-amber-400 text-slate-950'
                              : p.ready
                                ? 'bg-emerald-500 text-slate-950'
                                : 'bg-white/10 text-slate-300'
                          }`}
                        >
                          {p.isHost ? 'HOST' : p.ready ? 'READY' : 'WAITING'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* RIGHT: Track, Laps, Car & Ready / Play Actions */}
            <div className="bg-[rgba(10,16,28,0.92)] border border-white/15 p-4 flex flex-col justify-between gap-4">
              <div className="flex flex-col gap-3.5">
                {/* Car Selector */}
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                    Your Car
                  </label>
                  <select
                    value={selectedCarId}
                    onChange={(e) => handlePickCar(e.target.value)}
                    className="h-10 px-3 bg-slate-950 border border-white/20 text-xs font-mono text-white outline-none cursor-pointer"
                  >
                    {ownedCarIds.map((id) => {
                      const c = getCarById(id);
                      return (
                        <option key={id} value={id}>
                          {c.name} · {c.specs.topSpeedKmh} km/h
                        </option>
                      );
                    })}
                  </select>
                </div>

                {/* Track Selector (Host controls, Guests view live) */}
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-slate-400">
                    <span>Circuit ({activeTrack.difficulty})</span>
                    <span className="inline-flex items-center gap-1 text-emerald-300 font-bold">
                      <Trophy className="w-3 h-3" />
                      1ST {formatMoney(activeTrack.firstPlacePrize)}
                    </span>
                  </div>
                  {isHost ? (
                    <select
                      value={room.trackId}
                      onChange={(e) => client.setTrack(e.target.value)}
                      className="h-10 px-3 bg-slate-950 border border-cyan-400/45 text-xs font-mono text-white outline-none cursor-pointer"
                    >
                      {TRACKS.map((t) => (
                        <option key={t.id} value={t.id}>
                          [{t.difficulty}] {t.name} — 1st {formatMoney(t.firstPlacePrize)}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <div className="h-10 px-3 flex items-center bg-slate-950/70 border border-white/10 text-xs font-mono text-white">
                      {activeTrack.name} ({activeTrack.difficulty})
                    </div>
                  )}
                </div>

                {/* Laps Selector */}
                <div className="flex flex-col gap-1">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                    Laps
                  </span>
                  <div className="grid grid-cols-4 gap-1.5">
                    {LAP_OPTIONS.map((count) => (
                      <button
                        key={count}
                        type="button"
                        disabled={!isHost}
                        onClick={() => client.setLaps(count)}
                        className={`h-9 text-xs font-mono font-bold border transition-colors ${
                          room.laps === count
                            ? 'bg-cyan-400 text-slate-950 border-cyan-200'
                            : 'bg-white/[0.04] text-slate-300 border-white/15'
                        } ${isHost ? 'cursor-pointer hover:bg-white/10' : 'opacity-80 cursor-default'}`}
                      >
                        {count}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* ACTION BUTTON: Auto-teleports to Garage after 5s countdown once 2+ connect */}
              <div className="flex flex-col gap-2">
                {room.phase === 'countdown' && countdownSec !== null ? (
                  <div className="h-12 w-full flex items-center justify-center gap-2 bg-amber-400 text-slate-950 font-display italic font-bold text-lg tracking-wider uppercase">
                    Teleporting in {countdownSec}s...
                  </div>
                ) : (
                  <div className="h-12 w-full flex items-center justify-center gap-2 bg-slate-800 border border-white/15 text-slate-300 font-display italic font-bold text-sm tracking-wider uppercase">
                    {playerCount < MULTIPLAYER_MIN_PLAYERS
                      ? 'Waiting for friend to join...'
                      : 'Preparing Garage...'}
                  </div>
                )}
                <div className="text-[10px] font-mono text-center text-slate-400">
                  {playerCount < MULTIPLAYER_MIN_PLAYERS
                    ? 'Once a friend joins with the 4-character code, everyone waits 5s and teleports to the Garage.'
                    : 'Choose your car in the Garage and click Ready. The host also chooses the map!'}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
