import { Aperture, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { getCarById } from '../game/cars';
import { CarEntry } from '../game/carTypes';
import {
  playRaceEndMusic,
  stopRaceEndMusic,
  updateRaceEndVolume,
} from '../game/musicPlayer';
import { MultiplayerClient } from '../game/multiplayerClient';
import { MultiplayerRoom } from '../game/multiplayerTypes';
import { RaceEngine } from '../game/raceEngine';
import { TRACKS } from '../game/tracks';
import {
  AppScreen,
  BuiltTrackSummary,
  GameSettings,
  HudSnapshot,
  PhotoFilter,
  RaceResultsData,
} from '../game/types';
import { PauseModal } from './PauseModal';
import { RacingHud } from './RacingHud';
import { ResultsModal } from './ResultsModal';

const PHOTO_FILTERS: Array<{ id: PhotoFilter; label: string; css: string }> = [
  { id: 'clean', label: 'Clean', css: 'none' },
  { id: 'noir', label: 'Noir', css: 'grayscale(1) contrast(1.22)' },
  { id: 'sunset', label: 'Sunset', css: 'sepia(0.35) saturate(1.45) contrast(1.08)' },
  { id: 'neon', label: 'Neon', css: 'saturate(1.65) contrast(1.18) hue-rotate(-14deg)' },
  { id: 'vivid', label: 'Vivid', css: 'saturate(1.38) contrast(1.14) brightness(1.05)' },
];

interface RaceViewProps {
  selectedCarId: string;
  customCar?: CarEntry;
  playerName: string;
  selectedTrackId: string;
  laps: number;
  settings: GameSettings;
  multiplayer?: {
    room: MultiplayerRoom;
    selfId: string;
    client: MultiplayerClient;
    onReturnLobby: () => void;
  };
  onEarnMoney: (amount: number) => void;
  onSelectTrack: () => void;
  onBackToMenu: () => void;
}

const INITIAL_HUD: HudSnapshot = {
  phase: 'COUNTDOWN',
  countdownValue: 3,
  speedKmh: 0,
  gear: 1,
  nitro: 35,
  nitroActive: false,
  nitroStage: 0,
  perfectWindowActive: false,
  perfectWindowProgress: 0,
  position: 6,
  totalRacers: 6,
  lap: 1,
  totalLaps: 2,
  raceTimeSec: 0,
  isDrifting: false,
  driftMeters: 0,
  isAirborne: false,
  airMeters: 0,
  knockdowns: 0,
  wrongWay: false,
  notifications: [],
  blips: [],
  cameraMode: 'chase',
  muted: false,
  isTouchDevice: false,
  headlightsOn: false,
};

export function RaceView({
  selectedCarId,
  customCar,
  playerName,
  selectedTrackId,
  laps,
  settings,
  multiplayer,
  onEarnMoney,
  onSelectTrack,
  onBackToMenu,
}: RaceViewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<RaceEngine | null>(null);
  const rewardClaimedRef = useRef(false);

  const car = customCar ?? getCarById(selectedCarId);
  const track = TRACKS.find((t) => t.id === selectedTrackId) ?? TRACKS[0];

  const [screen, setScreen] = useState<AppScreen>('RACING');
  const [hud, setHud] = useState<HudSnapshot>({ ...INITIAL_HUD, totalLaps: laps });
  const [summary, setSummary] = useState<BuiltTrackSummary | null>(null);
  const [results, setResults] = useState<RaceResultsData | null>(null);
  const [photoFilter, setPhotoFilter] = useState<PhotoFilter>('clean');
  const [photoDist, setPhotoDist] = useState(7.4);
  const [photoHeight, setPhotoHeight] = useState(1.1);
  const [photoRoll, setPhotoRoll] = useState(0);
  const photoOrbitRef = useRef({ dragging: false, lastX: 0, lastY: 0, yaw: 0.65, pitch: 0.22 });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    rewardClaimedRef.current = false;

    const engine = new RaceEngine(
      el,
      track.id,
      {
        onHudUpdate: (snapshot) => setHud(snapshot),
        onResults: (res) => {
          setResults(res);
          if (!rewardClaimedRef.current && res.rewardMoney && res.rewardMoney > 0) {
            rewardClaimedRef.current = true;
            onEarnMoney(res.rewardMoney);
          }
        },
        onScreenChange: (next) => setScreen(next),
        onTrackLoaded: (_spec, builtSummary) => setSummary(builtSummary),
      },
      {
        playerCar: car,
        playerName,
        settings,
        autoStartLaps: laps,
        multiplayer: multiplayer
          ? {
              room: multiplayer.room,
              selfId: multiplayer.selfId,
              client: multiplayer.client,
            }
          : undefined,
      }
    );

    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // Mount once per race session (App keys RaceView on car/track/laps if needed)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [car.id, track.id, laps]);

  useEffect(() => {
    if (screen === 'RESULTS') {
      playRaceEndMusic(settings.masterVolume, settings.musicVolume);
    } else {
      stopRaceEndMusic();
    }
  }, [screen, settings.masterVolume, settings.musicVolume]);

  useEffect(() => {
    updateRaceEndVolume(settings.masterVolume, settings.musicVolume);
    engineRef.current?.applySettings(settings);
  }, [settings]);

  useEffect(() => {
    return () => {
      stopRaceEndMusic();
    };
  }, []);

  const handlePause = useCallback(() => {
    engineRef.current?.togglePause();
  }, []);

  const handleRestart = useCallback(() => {
    rewardClaimedRef.current = false;
    setResults(null);
    engineRef.current?.restartRace();
  }, []);

  const handleCycleCamera = useCallback(() => {
    engineRef.current?.cycleCamera();
  }, []);

  const handleToggleMute = useCallback(() => {
    engineRef.current?.toggleMute();
  }, []);

  const handleToggleHeadlights = useCallback(() => {
    engineRef.current?.toggleHeadlights();
  }, []);

  const handleTouchControl = useCallback(
    (control: 'left' | 'right' | 'gas' | 'brake' | 'drift' | 'nitro', active: boolean) => {
      engineRef.current?.setTouchControl(control, active);
    },
    []
  );

  const handleTogglePhotoMode = useCallback(() => {
    engineRef.current?.togglePhotoMode();
    photoOrbitRef.current.yaw = 0.65;
    photoOrbitRef.current.pitch = 0.22;
    setPhotoDist(7.4);
    setPhotoHeight(1.1);
    setPhotoRoll(0);
  }, []);

  const activeFilterCss = hud.photoMode
    ? PHOTO_FILTERS.find((f) => f.id === photoFilter)?.css ?? 'none'
    : 'none';

  return (
    <div className="relative w-screen h-[100dvh] overflow-hidden bg-[#05080f] select-none">
      <div
        ref={containerRef}
        className="w-full h-full transition-[filter] duration-150"
        style={{ filter: activeFilterCss }}
      />

      {screen === 'RACING' && summary && !hud.photoMode && (
        <RacingHud
          hud={hud}
          summary={summary}
          accentColor={track.palette.accent}
          trackName={track.name}
          onPause={handlePause}
          onCycleCamera={handleCycleCamera}
          onToggleMute={handleToggleMute}
          onToggleHeadlights={handleToggleHeadlights}
          onTogglePhotoMode={handleTogglePhotoMode}
          onTouchControl={handleTouchControl}
        />
      )}

      {/* Photo Mode free-orbit drag surface & sleek bottom controls */}
      {screen === 'RACING' && hud.photoMode && (
        <>
          <div
            className="fixed inset-0 z-20 cursor-grab active:cursor-grabbing touch-none"
            onPointerDown={(e) => {
              photoOrbitRef.current.dragging = true;
              photoOrbitRef.current.lastX = e.clientX;
              photoOrbitRef.current.lastY = e.clientY;
              (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              if (!photoOrbitRef.current.dragging) return;
              const dx = e.clientX - photoOrbitRef.current.lastX;
              const dy = e.clientY - photoOrbitRef.current.lastY;
              photoOrbitRef.current.lastX = e.clientX;
              photoOrbitRef.current.lastY = e.clientY;
              photoOrbitRef.current.yaw -= dx * 0.008;
              photoOrbitRef.current.pitch = Math.max(-0.08, Math.min(1.0, photoOrbitRef.current.pitch + dy * 0.006));
              engineRef.current?.setPhotoCamera({
                yaw: photoOrbitRef.current.yaw,
                pitch: photoOrbitRef.current.pitch,
              });
            }}
            onPointerUp={() => {
              photoOrbitRef.current.dragging = false;
            }}
          />

          <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 w-[min(94vw,680px)] bg-[rgba(8,13,22,0.9)] border border-white/20 p-3 flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-sky-300 font-display text-xs tracking-widest uppercase">
                <Aperture className="w-4 h-4" />
                Photo Mode · Drag to Orbit
              </div>
              <button
                type="button"
                onClick={handleTogglePhotoMode}
                className="px-2.5 py-1 bg-white/10 hover:bg-amber-400 hover:text-slate-950 text-white text-[11px] font-mono uppercase flex items-center gap-1 cursor-pointer transition-colors"
              >
                <X className="w-3.5 h-3.5" /> Exit
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3 text-[10px] font-mono text-slate-300">
              <label className="flex flex-col gap-1">
                <span>Zoom</span>
                <input
                  type="range"
                  min={3.8}
                  max={15}
                  step={0.1}
                  value={photoDist}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setPhotoDist(v);
                    engineRef.current?.setPhotoCamera({ dist: v });
                  }}
                  className="accent-amber-400"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span>Height</span>
                <input
                  type="range"
                  min={0.2}
                  max={3.8}
                  step={0.05}
                  value={photoHeight}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setPhotoHeight(v);
                    engineRef.current?.setPhotoCamera({ height: v });
                  }}
                  className="accent-amber-400"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span>Tilt</span>
                <input
                  type="range"
                  min={-0.38}
                  max={0.38}
                  step={0.01}
                  value={photoRoll}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setPhotoRoll(v);
                    engineRef.current?.setPhotoCamera({ roll: v });
                  }}
                  className="accent-amber-400"
                />
              </label>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              {PHOTO_FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setPhotoFilter(f.id)}
                  className={`px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider border cursor-pointer transition-colors ${
                    photoFilter === f.id
                      ? 'bg-amber-400 border-amber-300 text-slate-950 font-bold'
                      : 'bg-white/5 border-white/15 text-slate-200 hover:border-white/40'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      {screen === 'PAUSED' && (
        <PauseModal
          trackName={track.name}
          cameraMode={hud.cameraMode}
          onResume={handlePause}
          onRestart={handleRestart}
          onCycleCamera={handleCycleCamera}
          onChangeTrack={onSelectTrack}
          onBackToMenu={onBackToMenu}
        />
      )}

      {screen === 'RESULTS' && results && (
        <ResultsModal
          results={results}
          isMultiplayer={Boolean(multiplayer)}
          onReturnLobby={multiplayer?.onReturnLobby}
          onRaceAgain={handleRestart}
          onHome={onBackToMenu}
        />
      )}
    </div>
  );
}
