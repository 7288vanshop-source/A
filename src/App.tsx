import { useEffect, useMemo, useState } from 'react';
import { CarSelection } from './components/CarSelection';
import { LandscapeLockOverlay } from './components/LandscapeLockOverlay';
import { MainMenu } from './components/MainMenu';
import { Navigation } from './components/Navigation';
import { RacePreview } from './components/RacePreview';
import { RaceView } from './components/RaceView';
import { TrackSelection } from './components/TrackSelection';
import {
  applyCarCustomization,
  CarCustomization,
  CustomizationStore,
  getCarCustomization,
  loadCustomizationStore,
  saveCustomizationStore,
} from './game/carCustomization';
import { getCarById } from './game/cars';
import {
  playCarSelectSound,
  setLobbyPulseEnabled,
  startBackgroundMusic,
  stopBackgroundMusic,
  stopLobbyPulse,
} from './game/musicPlayer';
import {
  loadPlayerProfile,
  PlayerProfile,
  savePlayerProfile,
  STARTER_CAR_ID,
} from './game/playerProfile';
import { TRACKS } from './game/tracks';
import { GameSettings, PageId } from './game/types';

const SETTINGS_KEY = 'pv_settings_v1';

const DEFAULT_SETTINGS: GameSettings = {
  graphicsQuality: 'high',
  resolutionScale: 1,
  cameraSensitivity: 1,
  masterVolume: 80,
  sfxVolume: 85,
  musicVolume: 60,
};

function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export default function App() {
  const [currentPage, setCurrentPage] = useState<PageId>('menu');
  const [profile, setProfile] = useState<PlayerProfile>(() => loadPlayerProfile());
  const [selectedCarId, setSelectedCarId] = useState<string>(() => {
    const initial = loadPlayerProfile();
    return initial.ownedCarIds.includes(STARTER_CAR_ID) ? STARTER_CAR_ID : initial.ownedCarIds[0];
  });
  const [selectedTrackId, setSelectedTrackId] = useState<string>(TRACKS[0].id);
  const [laps, setLaps] = useState<number>(2);
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [customizations, setCustomizations] = useState<CustomizationStore>(() =>
    loadCustomizationStore()
  );

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // ignore storage errors
    }
  }, [settings]);

  useEffect(() => {
    savePlayerProfile(profile);
  }, [profile]);

  useEffect(() => {
    saveCustomizationStore(customizations);
  }, [customizations]);

  useEffect(() => {
    const duck = currentPage === 'race' ? 0.42 : 1;
    startBackgroundMusic(settings.masterVolume, settings.musicVolume, duck);
  }, [settings.masterVolume, settings.musicVolume, currentPage]);

  useEffect(() => {
    const inLobby =
      currentPage === 'menu' || currentPage === 'cars' || currentPage === 'tracks';
    setLobbyPulseEnabled(inLobby, settings.masterVolume, settings.sfxVolume);
  }, [currentPage, settings.masterVolume, settings.sfxVolume]);

  useEffect(() => {
    return () => {
      stopBackgroundMusic();
      stopLobbyPulse();
    };
  }, []);

  const baseCar = getCarById(selectedCarId);
  const activeCustomization = getCarCustomization(customizations, selectedCarId);
  const effectiveCar = useMemo(
    () => applyCarCustomization(baseCar, activeCustomization),
    [baseCar, activeCustomization]
  );
  const selectedTrack = TRACKS.find((t) => t.id === selectedTrackId) ?? TRACKS[0];

  const handleUpdateName = (name: string) => {
    setProfile((prev) => ({
      ...prev,
      name: name.trim().slice(0, 18) || 'RACER',
    }));
  };

  const handleEarnMoney = (amount: number) => {
    if (amount <= 0) return;
    setProfile((prev) => ({ ...prev, money: prev.money + Math.floor(amount) }));
  };

  const handleSpendMoney = (amount: number): boolean => {
    if (amount <= 0) return true;
    if (profile.money < amount) return false;
    setProfile((prev) => ({ ...prev, money: Math.max(0, prev.money - amount) }));
    return true;
  };

  const handleBuyCar = (carId: string, price: number): boolean => {
    if (profile.ownedCarIds.includes(carId)) return true;
    if (profile.money < price) return false;
    setProfile((prev) => ({
      ...prev,
      money: Math.max(0, prev.money - price),
      ownedCarIds: Array.from(new Set([...prev.ownedCarIds, carId])),
    }));
    playCarSelectSound(settings.masterVolume, settings.sfxVolume);
    return true;
  };

  const handleUnlockGodCar = (carId: string) => {
    setProfile((prev) => ({
      ...prev,
      ownedCarIds: Array.from(new Set([...prev.ownedCarIds, carId])),
    }));
    playCarSelectSound(settings.masterVolume, settings.sfxVolume);
  };

  const handleUpdateCustomization = (carId: string, next: CarCustomization) => {
    setCustomizations((prev) => ({
      ...prev,
      [carId]: next,
    }));
  };

  const handleSelectCar = (carId: string) => {
    setSelectedCarId(carId);
    playCarSelectSound(settings.masterVolume, settings.sfxVolume);
  };

  const handleConfirmCar = () => {
    if (!profile.ownedCarIds.includes(selectedCarId)) return;
    playCarSelectSound(settings.masterVolume, settings.sfxVolume);
    setCurrentPage('tracks');
  };

  const handleNavigate = (page: PageId) => {
    if ((page === 'tracks' || page === 'preview' || page === 'race') && !profile.ownedCarIds.includes(selectedCarId)) {
      setSelectedCarId(STARTER_CAR_ID);
    }
    setCurrentPage(page);
  };

  const handleBack = () => {
    if (currentPage === 'cars') setCurrentPage('menu');
    else if (currentPage === 'tracks') setCurrentPage('cars');
    else if (currentPage === 'preview') setCurrentPage('tracks');
    else if (currentPage === 'loading' || currentPage === 'race') setCurrentPage('preview');
  };

  const globalOverlays = (
    <>
      <LandscapeLockOverlay />
      <div
        className="pointer-events-none fixed bottom-[max(0.35rem,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-[90] px-2.5 py-0.5 bg-[rgba(5,8,15,0.58)] border border-white/10 text-[10px] [@media(max-height:500px)]:text-[9px] font-mono tracking-wider text-slate-200/90 whitespace-nowrap drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]"
        aria-label="Credit: Made by Vansh Gupta"
      >
        Made by <span className="text-amber-400 font-semibold">Vansh Gupta</span>
      </div>
    </>
  );

  if (currentPage === 'menu') {
    return (
      <>
        <MainMenu
          settings={settings}
          playerName={profile.name}
          playerMoney={profile.money}
          onUpdatePlayerName={handleUpdateName}
          onUpdateSettings={setSettings}
          onPlayRace={() => setCurrentPage('cars')}
        />
        {globalOverlays}
      </>
    );
  }

  if (currentPage === 'race') {
    return (
      <>
        <RaceView
          selectedCarId={selectedCarId}
          customCar={effectiveCar}
          playerName={profile.name}
          selectedTrackId={selectedTrackId}
          laps={laps}
          settings={settings}
          onEarnMoney={handleEarnMoney}
          onSelectTrack={() => setCurrentPage('tracks')}
          onBackToMenu={() => setCurrentPage('menu')}
        />
        {globalOverlays}
      </>
    );
  }

  return (
    <>
      <div className="w-screen h-[100dvh] overflow-hidden flex flex-col bg-[#060a12] text-slate-100 select-none">
        <Navigation
          currentPage={currentPage}
          onNavigate={handleNavigate}
          onBack={handleBack}
          playerName={profile.name}
          playerMoney={profile.money}
          selectedCarName={effectiveCar.name}
          selectedTrackName={currentPage === 'cars' ? undefined : selectedTrack.name}
        />

        {currentPage === 'cars' && (
          <CarSelection
            selectedCarId={selectedCarId}
            ownedCarIds={profile.ownedCarIds}
            playerMoney={profile.money}
            customization={activeCustomization}
            cameraSensitivity={settings.cameraSensitivity}
            onSelectCar={handleSelectCar}
            onBuyCar={handleBuyCar}
            onUnlockGodCar={handleUnlockGodCar}
            onSpendMoney={handleSpendMoney}
            onUpdateCustomization={handleUpdateCustomization}
            onConfirmCar={handleConfirmCar}
          />
        )}

        {currentPage === 'tracks' && (
          <TrackSelection
            selectedTrackId={selectedTrackId}
            cameraSensitivity={settings.cameraSensitivity}
            onSelectTrack={setSelectedTrackId}
            onContinueToPreview={() => setCurrentPage('preview')}
          />
        )}

        {currentPage === 'preview' && (
          <RacePreview
            selectedCarId={selectedCarId}
            customCar={effectiveCar}
            selectedTrackId={selectedTrackId}
            laps={laps}
            cameraSensitivity={settings.cameraSensitivity}
            onChangeLaps={setLaps}
            onChangeCar={() => setCurrentPage('cars')}
            onChangeTrack={() => setCurrentPage('tracks')}
            onBackToMenu={() => setCurrentPage('menu')}
            onStartRace={() => setCurrentPage('race')}
          />
        )}
      </div>
      {globalOverlays}
    </>
  );
}
