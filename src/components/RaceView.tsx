import { useCallback, useEffect, useRef, useState } from 'react';
import { getCarById } from '../game/cars';
import { CarEntry } from '../game/carTypes';
import {
  playRaceEndMusic,
  stopRaceEndMusic,
  updateRaceEndVolume,
} from '../game/musicPlayer';
import { RaceEngine } from '../game/raceEngine';
import { TRACKS } from '../game/tracks';
import {
  AppScreen,
  BuiltTrackSummary,
  GameSettings,
  HudSnapshot,
  RaceResultsData,
} from '../game/types';
import { PauseModal } from './PauseModal';
import { RacingHud } from './RacingHud';
import { ResultsModal } from './ResultsModal';

interface RaceViewProps {
  selectedCarId: string;
  customCar?: CarEntry;
  selectedTrackId: string;
  laps: number;
  settings: GameSettings;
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
};

export function RaceView({
  selectedCarId,
  customCar,
  selectedTrackId,
  laps,
  settings,
  onSelectTrack,
  onBackToMenu,
}: RaceViewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<RaceEngine | null>(null);

  const car = customCar ?? getCarById(selectedCarId);
  const track = TRACKS.find((t) => t.id === selectedTrackId) ?? TRACKS[0];

  const [screen, setScreen] = useState<AppScreen>('RACING');
  const [hud, setHud] = useState<HudSnapshot>({ ...INITIAL_HUD, totalLaps: laps });
  const [summary, setSummary] = useState<BuiltTrackSummary | null>(null);
  const [results, setResults] = useState<RaceResultsData | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const engine = new RaceEngine(
      el,
      track.id,
      {
        onHudUpdate: (snapshot) => setHud(snapshot),
        onResults: (res) => setResults(res),
        onScreenChange: (next) => setScreen(next),
        onTrackLoaded: (_spec, builtSummary) => setSummary(builtSummary),
      },
      {
        playerCar: car,
        settings,
        autoStartLaps: laps,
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

  // Play race-end music on the results screen and resume background loop when leaving it.
  useEffect(() => {
    if (screen === 'RESULTS') {
      playRaceEndMusic(settings.masterVolume, settings.musicVolume);
    } else {
      stopRaceEndMusic();
    }
  }, [screen, settings.masterVolume, settings.musicVolume]);

  useEffect(() => {
    updateRaceEndVolume(settings.masterVolume, settings.musicVolume);
  }, [settings.masterVolume, settings.musicVolume]);

  useEffect(() => {
    return () => {
      stopRaceEndMusic();
    };
  }, []);

  const handlePause = useCallback(() => {
    engineRef.current?.togglePause();
  }, []);

  const handleRestart = useCallback(() => {
    setResults(null);
    engineRef.current?.restartRace();
  }, []);

  const handleCycleCamera = useCallback(() => {
    engineRef.current?.cycleCamera();
  }, []);

  const handleToggleMute = useCallback(() => {
    engineRef.current?.toggleMute();
  }, []);

  const handleTouchControl = useCallback(
    (control: 'left' | 'right' | 'brake' | 'drift' | 'nitro', active: boolean) => {
      engineRef.current?.setTouchControl(control, active);
    },
    []
  );

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#05080f] select-none">
      {/* Three.js full-viewport race canvas */}
      <div ref={containerRef} className="w-full h-full" />

      {/* Active HUD */}
      {screen === 'RACING' && summary && (
        <RacingHud
          hud={hud}
          summary={summary}
          accentColor={track.palette.accent}
          trackName={track.name}
          onPause={handlePause}
          onCycleCamera={handleCycleCamera}
          onToggleMute={handleToggleMute}
          onTouchControl={handleTouchControl}
        />
      )}

      {/* Pause Modal */}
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

      {/* Finish Results Modal */}
      {screen === 'RESULTS' && results && (
        <ResultsModal
          results={results}
          onRaceAgain={handleRestart}
          onSelectTrack={onSelectTrack}
        />
      )}
    </div>
  );
}
