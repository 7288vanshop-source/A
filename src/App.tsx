import { useEffect, useMemo, useRef, useState } from 'react';
import { CarSelection } from './components/CarSelection';
import { LandscapeLockOverlay } from './components/LandscapeLockOverlay';
import { MainMenu } from './components/MainMenu';
import { MultiplayerLobby } from './components/MultiplayerLobby';
import { Navigation } from './components/Navigation';
import { RacePreview } from './components/RacePreview';
import { RaceView } from './components/RaceView';
import { TrackSelection } from './components/TrackSelection';
import { MultiplayerClient } from './game/multiplayerClient';
import { MultiplayerRoom } from './game/multiplayerTypes';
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
  const mpClientRef = useRef<MultiplayerClient | null>(null);
  if (!mpClientRef.current) {
    mpClientRef.current = new MultiplayerClient();
  }
  const [mpConnected, setMpConnected] = useState(false);
  const [mpSelfId, setMpSelfId] = useState<string | null>(null);
  const [mpRoom, setMpRoom] = useState<MultiplayerRoom | null>(null);
  const [mpInRace, setMpInRace] = useState(false);

  useEffect(() => {
    const client = mpClientRef.current!;
    const unsub = client.subscribe({
      onStatusChange: (ok) => setMpConnected(ok),
      onWelcome: (id) => setMpSelfId(id),
      onRoomUpdate: (nextRoom) => {
        setMpRoom(nextRoom);
        if (nextRoom.phase === 'garage') {
          setSelectedTrackId(nextRoom.trackId);
          setLaps(nextRoom.laps);
        } else if (nextRoom.phase === 'lobby') {
          setMpInRace((wasInRace) => {
            if (wasInRace) setCurrentPage('multiplayer');
            return false;
          });
        }
      },
      onGarageStarted: (garageRoom) => {
        setMpRoom(garageRoom);
        setSelectedTrackId(garageRoom.trackId);
        setLaps(garageRoom.laps);
        setMpInRace(false);
        setCurrentPage('cars');
      },
      onRoomLeft: () => {
        setMpRoom(null);
        setMpInRace(false);
      },
      onMatchStarted: (startedRoom) => {
        setMpRoom(startedRoom);
        setSelectedTrackId(startedRoom.trackId);
        setLaps(startedRoom.laps);
        setMpInRace(true);
        setCurrentPage('race');
      },
    });
    return () => {
      unsub();
      client.disconnect();
    };
  }, []);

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
    if (amount <= 0 || profile.unlimitedMoney) return true;
    if (profile.money < amount) return false;
    setProfile((prev) => ({ ...prev, money: Math.max(0, prev.money - amount) }));
    return true;
  };

  const handleBuyCar = (carId: string, price: number): boolean => {
    if (profile.ownedCarIds.includes(carId)) return true;
    if (!profile.unlimitedMoney && profile.money < price) return false;
    setProfile((prev) => ({
      ...prev,
      money: prev.unlimitedMoney ? prev.money : Math.max(0, prev.money - price),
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

  const handleUnlockUnlimitedMoney = () => {
    setProfile((prev) => ({
      ...prev,
      unlimitedMoney: true,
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
    if (mpRoom && mpRoom.phase !== 'racing' && profile.ownedCarIds.includes(carId)) {
      const c = applyCarCustomization(getCarById(carId), getCarCustomization(customizations, carId));
      mpClientRef.current?.updateCar(carId, c.visual.primaryColor);
    }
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
    if (currentPage === 'cars' || currentPage === 'multiplayer') {
      if (mpRoom) mpClientRef.current?.leaveRoom();
      setMpInRace(false);
      setCurrentPage('menu');
    } else if (currentPage === 'tracks') setCurrentPage('cars');
    else if (currentPage === 'preview') setCurrentPage('tracks');
    else if (currentPage === 'loading' || currentPage === 'race') {
      if (mpInRace) {
        mpClientRef.current?.returnToLobby();
        setMpInRace(false);
        setCurrentPage('multiplayer');
      } else {
        setCurrentPage('preview');
      }
    }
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
          unlimitedMoney={Boolean(profile.unlimitedMoney)}
          onUnlockUnlimitedMoney={handleUnlockUnlimitedMoney}
          onUpdatePlayerName={handleUpdateName}
          onUpdateSettings={setSettings}
          onPlayRace={() => {
            setMpInRace(false);
            setCurrentPage('cars');
          }}
          onPlayMultiplayer={() => {
            mpClientRef.current?.connect();
            setCurrentPage('multiplayer');
          }}
        />
        {globalOverlays}
      </>
    );
  }

  if (currentPage === 'race') {
    const activeMp =
      mpInRace && mpRoom && mpSelfId && mpClientRef.current
        ? {
            room: mpRoom,
            selfId: mpSelfId,
            client: mpClientRef.current,
            onReturnLobby: () => {
              mpClientRef.current?.returnToLobby();
              setMpInRace(false);
              setCurrentPage('multiplayer');
            },
          }
        : undefined;
    return (
      <>
        <RaceView
          selectedCarId={selectedCarId}
          customCar={effectiveCar}
          playerName={profile.name}
          selectedTrackId={selectedTrackId}
          laps={laps}
          settings={settings}
          multiplayer={activeMp}
          onEarnMoney={handleEarnMoney}
          onSelectTrack={() => {
            if (mpInRace) {
              mpClientRef.current?.returnToLobby();
              setMpInRace(false);
              setCurrentPage('multiplayer');
            } else {
              setCurrentPage('tracks');
            }
          }}
          onBackToMenu={() => {
            if (mpRoom) mpClientRef.current?.leaveRoom();
            setMpInRace(false);
            setCurrentPage('menu');
          }}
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
          unlimitedMoney={Boolean(profile.unlimitedMoney)}
          onUnlockUnlimitedMoney={handleUnlockUnlimitedMoney}
          selectedCarName={effectiveCar.name}
          selectedTrackName={currentPage === 'cars' ? undefined : selectedTrack.name}
        />

        {currentPage === 'cars' && (
          <CarSelection
            selectedCarId={selectedCarId}
            ownedCarIds={profile.ownedCarIds}
            playerMoney={profile.money}
            unlimitedMoney={Boolean(profile.unlimitedMoney)}
            customization={activeCustomization}
            cameraSensitivity={settings.cameraSensitivity}
            onSelectCar={handleSelectCar}
            onBuyCar={handleBuyCar}
            onUnlockGodCar={handleUnlockGodCar}
            onUnlockUnlimitedMoney={handleUnlockUnlimitedMoney}
            onSpendMoney={handleSpendMoney}
            onUpdateCustomization={handleUpdateCustomization}
            onConfirmCar={handleConfirmCar}
            multiplayer={
              mpRoom && mpRoom.phase === 'garage' && mpSelfId && mpClientRef.current
                ? {
                    room: mpRoom,
                    selfId: mpSelfId,
                    onToggleReady: (ready) => {
                      const c = applyCarCustomization(
                        getCarById(selectedCarId),
                        getCarCustomization(customizations, selectedCarId)
                      );
                      mpClientRef.current?.updateCar(selectedCarId, c.visual.primaryColor);
                      mpClientRef.current?.setReady(ready);
                    },
                    onSelectTrack: (trackId) => mpClientRef.current?.setTrack(trackId),
                    onSelectLaps: (nextLaps) => mpClientRef.current?.setLaps(nextLaps),
                  }
                : undefined
            }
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

        {currentPage === 'multiplayer' && mpClientRef.current && (
          <MultiplayerLobby
            client={mpClientRef.current}
            room={mpRoom}
            selfId={mpSelfId}
            connected={mpConnected}
            playerName={profile.name}
            ownedCarIds={profile.ownedCarIds}
            selectedCarId={selectedCarId}
            selectedCarColor={effectiveCar.visual.primaryColor}
            defaultTrackId={selectedTrackId}
            defaultLaps={laps}
            onSelectCarId={setSelectedCarId}
            onBackToMenu={handleBack}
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
