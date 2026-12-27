import { Check, CircleDot, Crown, Lightbulb, Lock, Map as MapIcon, Palette, ShoppingCart, Sparkles, UserCheck, Users, Wind, Wrench } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  ACCENT_COST,
  applyCarCustomization,
  CALIPER_COST,
  CarCustomization,
  FINISH_OPTIONS,
  getUpgradeCost,
  HEADLIGHT_SWATCHES,
  MAX_UPGRADE_LEVEL,
  PAINT_COST,
  PAINT_SWATCHES,
  PaintFinish,
  SPOILER_OPTIONS,
  UNDERGLOW_SWATCHES,
  UpgradeKey,
  WHEEL_OPTIONS,
} from '../game/carCustomization';
import { CAR_CATEGORIES, CARS, getCarById } from '../game/cars';
import { CarCategory, SpoilerStyleOption, WheelStyleOption } from '../game/carTypes';
import { MultiplayerRoom } from '../game/multiplayerTypes';
import { formatMoney, verifySecretUnlockCode } from '../game/playerProfile';
import { TRACKS } from '../game/tracks';
import { CarCard } from './CarCard';
import { CarPreview3D } from './CarPreview3D';
import { MoneyBalanceControl } from './MoneyCodeModal';

interface CarSelectionMultiplayer {
  room: MultiplayerRoom;
  selfId: string;
  onToggleReady: (ready: boolean) => void;
  onSelectTrack: (trackId: string) => void;
  onSelectLaps: (laps: number) => void;
}

interface CarSelectionProps {
  selectedCarId: string;
  ownedCarIds: string[];
  playerMoney: number;
  unlimitedMoney?: boolean;
  customization: CarCustomization;
  cameraSensitivity: number;
  onSelectCar: (id: string) => void;
  onBuyCar: (carId: string, price: number) => boolean;
  onUnlockGodCar: (carId: string) => void;
  onUnlockUnlimitedMoney: () => void;
  onSpendMoney: (amount: number) => boolean;
  onUpdateCustomization: (carId: string, next: CarCustomization) => void;
  onConfirmCar: () => void;
  multiplayer?: CarSelectionMultiplayer;
}

type ColorTarget = 'primaryColor' | 'accentColor' | 'caliperColor';
type DockTab = 'upgrades' | 'colors' | 'lights' | 'wheels' | 'spoilers';

const UPGRADE_ITEMS: Array<{ key: UpgradeKey; label: string; barColor: string; boostNote: string }> = [
  { key: 'topSpeed', label: 'Top Speed', barColor: 'bg-amber-400', boostNote: '+10 km/h / lvl' },
  { key: 'acceleration', label: 'Acceleration', barColor: 'bg-cyan-400', boostNote: '-0.14s 0-100 / lvl' },
  { key: 'handling', label: 'Handling', barColor: 'bg-emerald-400', boostNote: '-18 kg / lvl' },
  { key: 'nitro', label: 'Nitro', barColor: 'bg-red-500', boostNote: '+3.6% boost / lvl' },
];

const COLOR_TARGETS: Array<{ id: ColorTarget; label: string; cost: number }> = [
  { id: 'primaryColor', label: 'Body Paint', cost: PAINT_COST },
  { id: 'accentColor', label: 'Accent', cost: ACCENT_COST },
  { id: 'caliperColor', label: 'Calipers', cost: CALIPER_COST },
];

export function CarSelection({
  selectedCarId,
  ownedCarIds,
  playerMoney,
  unlimitedMoney = false,
  customization,
  cameraSensitivity,
  onSelectCar,
  onBuyCar,
  onUnlockGodCar,
  onUnlockUnlimitedMoney,
  onSpendMoney,
  onUpdateCustomization,
  onConfirmCar,
  multiplayer,
}: CarSelectionProps) {
  const effectiveMoney = unlimitedMoney ? Number.POSITIVE_INFINITY : playerMoney;
  const mpMe = multiplayer?.room.players.find((p) => p.id === multiplayer.selfId) ?? null;
  const mpIsHost = Boolean(multiplayer && multiplayer.room.hostId === multiplayer.selfId);
  const mpReadyCount = multiplayer ? multiplayer.room.players.filter((p) => p.ready).length : 0;
  const mpActiveTrack = multiplayer
    ? TRACKS.find((t) => t.id === multiplayer.room.trackId) ?? TRACKS[0]
    : null;
  const [category, setCategory] = useState<'All' | CarCategory>('All');
  const [bottomTab, setBottomTab] = useState<DockTab>('upgrades');
  const [colorTarget, setColorTarget] = useState<ColorTarget>('primaryColor');
  const [codeInput, setCodeInput] = useState('');
  const [codeError, setCodeError] = useState(false);
  const [shopNotice, setShopNotice] = useState<string | null>(null);

  const filteredCars = useMemo(() => {
    return category === 'All' ? CARS : CARS.filter((c) => c.category === category);
  }, [category]);

  const baseCar = getCarById(selectedCarId);
  const isOwned = ownedCarIds.includes(baseCar.id);
  const isGodCar = Boolean(baseCar.visual.isGodCar || baseCar.category === 'GOD');

  const effectiveCar = useMemo(
    () => applyCarCustomization(baseCar, customization),
    [baseCar, customization]
  );

  const flashNotice = (msg: string) => {
    setShopNotice(msg);
    window.setTimeout(() => setShopNotice((prev) => (prev === msg ? null : prev)), 1800);
  };

  const activeHex =
    customization.colors[colorTarget] ??
    (colorTarget === 'primaryColor'
      ? baseCar.visual.primaryColor
      : colorTarget === 'accentColor'
        ? baseCar.visual.accentColor
        : baseCar.visual.caliperColor);

  const activeFinish: PaintFinish =
    customization.colors.finish ?? (baseCar.visual.paintFinish ?? 'gloss');
  const activeHeadlight =
    customization.colors.headlightColor ?? (baseCar.visual.headlightColor ?? '#f8fafc');
  const activeUnderglow =
    customization.colors.underglowColor !== undefined
      ? customization.colors.underglowColor
      : (baseCar.visual.underglowColor ?? '');
  const activeWheel: WheelStyleOption =
    customization.colors.wheelStyle ?? (baseCar.visual.wheelStyle ?? '5spoke');
  const activeSpoiler: SpoilerStyleOption =
    customization.colors.spoilerStyle ?? (baseCar.visual.spoilerStyle ?? 'gt');

  const handleBuySelectedCar = () => {
    if (isOwned || baseCar.requiresCode) return;
    if (onBuyCar(baseCar.id, baseCar.price)) {
      flashNotice(`Purchased ${baseCar.name}!`);
    } else {
      flashNotice('Not enough money');
    }
  };

  const handleUnlockCode = (e: React.FormEvent) => {
    e.preventDefault();
    if (verifySecretUnlockCode(codeInput)) {
      setCodeError(false);
      setCodeInput('');
      onUnlockGodCar(baseCar.id);
      flashNotice('Unlocked!');
    } else {
      setCodeError(true);
    }
  };

  const buyUpgrade = (key: UpgradeKey) => {
    if (!isOwned) {
      flashNotice('Buy car first');
      return;
    }
    const lvl = customization.upgrades[key];
    if (lvl >= MAX_UPGRADE_LEVEL) return;
    const cost = getUpgradeCost(baseCar, key, lvl);
    if (!onSpendMoney(cost)) {
      flashNotice('Not enough money');
      return;
    }
    onUpdateCustomization(selectedCarId, {
      ...customization,
      upgrades: {
        ...customization.upgrades,
        [key]: lvl + 1,
      },
    });
    flashNotice(`Upgraded Lv ${lvl + 1}`);
  };

  const applyOrBuyColor = (hex: string) => {
    if (!isOwned) {
      flashNotice('Buy car first');
      return;
    }
    const ownedList =
      colorTarget === 'primaryColor'
        ? customization.owned.paints
        : colorTarget === 'accentColor'
          ? customization.owned.accents
          : customization.owned.calipers;
    const cost =
      colorTarget === 'primaryColor'
        ? PAINT_COST
        : colorTarget === 'accentColor'
          ? ACCENT_COST
          : CALIPER_COST;
    const alreadyOwned = ownedList.some((x) => x.toLowerCase() === hex.toLowerCase());
    if (!alreadyOwned) {
      if (!onSpendMoney(cost)) {
        flashNotice('Not enough money');
        return;
      }
      flashNotice(`Unlocked for ${formatMoney(cost)}`);
    }
    const nextOwned = alreadyOwned ? ownedList : [...ownedList, hex];
    onUpdateCustomization(selectedCarId, {
      ...customization,
      colors: { ...customization.colors, [colorTarget]: hex },
      owned: {
        ...customization.owned,
        paints: colorTarget === 'primaryColor' ? nextOwned : customization.owned.paints,
        accents: colorTarget === 'accentColor' ? nextOwned : customization.owned.accents,
        calipers: colorTarget === 'caliperColor' ? nextOwned : customization.owned.calipers,
      },
    });
  };

  const applyOrBuyFinish = (finish: PaintFinish, cost: number) => {
    if (!isOwned) {
      flashNotice('Buy car first');
      return;
    }
    const alreadyOwned = customization.owned.finishes.includes(finish) || cost === 0;
    if (!alreadyOwned) {
      if (!onSpendMoney(cost)) {
        flashNotice('Not enough money');
        return;
      }
      flashNotice(`${finish.toUpperCase()} unlocked`);
    }
    onUpdateCustomization(selectedCarId, {
      ...customization,
      colors: { ...customization.colors, finish },
      owned: {
        ...customization.owned,
        finishes: alreadyOwned
          ? customization.owned.finishes
          : [...customization.owned.finishes, finish],
      },
    });
  };

  const applyOrBuyHeadlight = (hex: string, cost: number) => {
    if (!isOwned) {
      flashNotice('Buy car first');
      return;
    }
    const alreadyOwned = customization.owned.headlights.includes(hex) || cost === 0;
    if (!alreadyOwned) {
      if (!onSpendMoney(cost)) {
        flashNotice('Not enough money');
        return;
      }
      flashNotice('Headlights equipped');
    }
    onUpdateCustomization(selectedCarId, {
      ...customization,
      colors: { ...customization.colors, headlightColor: hex },
      owned: {
        ...customization.owned,
        headlights: alreadyOwned
          ? customization.owned.headlights
          : [...customization.owned.headlights, hex],
      },
    });
  };

  const applyOrBuyUnderglow = (hex: string, cost: number) => {
    if (!isOwned) {
      flashNotice('Buy car first');
      return;
    }
    const alreadyOwned = customization.owned.underglows.includes(hex) || cost === 0;
    if (!alreadyOwned) {
      if (!onSpendMoney(cost)) {
        flashNotice('Not enough money');
        return;
      }
      flashNotice('Underglow equipped');
    }
    onUpdateCustomization(selectedCarId, {
      ...customization,
      colors: { ...customization.colors, underglowColor: hex },
      owned: {
        ...customization.owned,
        underglows: alreadyOwned
          ? customization.owned.underglows
          : [...customization.owned.underglows, hex],
      },
    });
  };

  const applyOrBuyWheel = (wheel: WheelStyleOption, cost: number) => {
    if (!isOwned) {
      flashNotice('Buy car first');
      return;
    }
    const alreadyOwned = customization.owned.wheels.includes(wheel) || cost === 0;
    if (!alreadyOwned) {
      if (!onSpendMoney(cost)) {
        flashNotice('Not enough money');
        return;
      }
      flashNotice('Wheels equipped');
    }
    onUpdateCustomization(selectedCarId, {
      ...customization,
      colors: { ...customization.colors, wheelStyle: wheel },
      owned: {
        ...customization.owned,
        wheels: alreadyOwned
          ? customization.owned.wheels
          : [...customization.owned.wheels, wheel],
      },
    });
  };

  const applyOrBuySpoiler = (spoiler: SpoilerStyleOption, cost: number) => {
    if (!isOwned) {
      flashNotice('Buy car first');
      return;
    }
    const alreadyOwned = customization.owned.spoilers.includes(spoiler) || cost === 0;
    if (!alreadyOwned) {
      if (!onSpendMoney(cost)) {
        flashNotice('Not enough money');
        return;
      }
      flashNotice('Spoiler equipped');
    }
    onUpdateCustomization(selectedCarId, {
      ...customization,
      colors: { ...customization.colors, spoilerStyle: spoiler },
      owned: {
        ...customization.owned,
        spoilers: alreadyOwned
          ? customization.owned.spoilers
          : [...customization.owned.spoilers, spoiler],
      },
    });
  };

  return (
    <div data-ls="car-layout" className="flex-1 min-h-0 flex flex-col bg-[#060a12] animate-page-enter overflow-hidden pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)]">
      {multiplayer && mpActiveTrack && (
        <div className="shrink-0 z-20 bg-[rgba(8,14,26,0.98)] border-b border-cyan-400/40 px-3 sm:px-4 py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-amber-400/20 border border-amber-400/50 font-mono text-[10px] font-bold text-amber-300 uppercase">
              <Users className="w-3 h-3" />
              ROOM {multiplayer.room.code}
            </span>
            <span className="font-mono text-[10px] font-bold text-emerald-300 uppercase tabular-nums">
              {mpReadyCount}/{multiplayer.room.players.length} READY
            </span>
            <div className="flex items-center gap-1 overflow-x-auto max-w-full">
              {multiplayer.room.players.map((p) => (
                <span
                  key={p.id}
                  className={`inline-flex items-center gap-1 px-1.5 py-0.5 text-[9px] font-mono border whitespace-nowrap ${
                    p.ready
                      ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                      : 'bg-white/[0.04] border-white/15 text-slate-300'
                  }`}
                >
                  {p.isHost && <Crown className="w-2.5 h-2.5 text-amber-400" />}
                  {p.name}
                  <span className={p.ready ? 'text-emerald-300 font-bold' : 'text-slate-500'}>
                    {p.ready ? '✓' : '…'}
                  </span>
                </span>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <div className="inline-flex items-center gap-1.5 text-[10px] font-mono text-cyan-300">
              <MapIcon className="w-3.5 h-3.5 shrink-0" />
              {mpIsHost ? (
                <select
                  value={multiplayer.room.trackId}
                  onChange={(e) => multiplayer.onSelectTrack(e.target.value)}
                  aria-label="Choose circuit"
                  className="h-7 px-2 bg-slate-950 border border-cyan-400/50 text-[11px] font-mono text-white outline-none cursor-pointer"
                >
                  {TRACKS.map((t) => (
                    <option key={t.id} value={t.id}>
                      [{t.difficulty}] {t.name} · {formatMoney(t.firstPlacePrize)}
                    </option>
                  ))}
                </select>
              ) : (
                <span className="px-2 py-0.5 bg-white/[0.05] border border-white/15 text-white">
                  {mpActiveTrack.name} ({mpActiveTrack.difficulty})
                </span>
              )}
            </div>

            {mpIsHost ? (
              <div className="flex items-center gap-0.5 border border-white/15">
                {[1, 2, 3, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => multiplayer.onSelectLaps(n)}
                    className={`w-6 h-7 text-[10px] font-mono font-bold cursor-pointer ${
                      multiplayer.room.laps === n
                        ? 'bg-cyan-400 text-slate-950'
                        : 'bg-slate-950 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            ) : (
              <span className="text-[10px] font-mono text-slate-400">
                {multiplayer.room.laps} LAPS
              </span>
            )}
          </div>
        </div>
      )}

      <div className="flex-1 min-h-0 flex flex-col landscape:flex-row lg:flex-row overflow-hidden">
      {/* LEFT SIDEBAR: Category Filter (GOD at very last) + Scrollable Car List */}
      <aside data-ls="car-sidebar" className="w-full landscape:w-[215px] sm:landscape:w-[240px] lg:w-[295px] xl:w-[315px] 2xl:w-[340px] shrink-0 flex flex-col border-b landscape:border-b-0 landscape:border-r lg:border-b-0 lg:border-r border-white/10 bg-[rgba(8,12,22,0.96)] max-h-[190px] landscape:max-h-none lg:max-h-none min-h-0">
        <div className="p-2.5 sm:p-3 [@media(max-height:500px)]:p-2 border-b border-white/10 shrink-0">
          <div className="flex items-center justify-between gap-2 mb-1.5 [@media(max-height:500px)]:mb-1">
            <span className="text-[11px] font-mono tracking-wider text-cyan-400">
              Garage ({filteredCars.length})
            </span>
            <MoneyBalanceControl
              money={playerMoney}
              unlimitedMoney={unlimitedMoney}
              onUnlockUnlimitedMoney={onUnlockUnlimitedMoney}
              compact
            />
          </div>
          <div data-ls="car-cats" className="flex flex-wrap landscape:grid landscape:grid-cols-3 lg:grid lg:grid-cols-3 gap-1">
            {CAR_CATEGORIES.map((cat) => {
              const isGodCat = cat === 'GOD';
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`px-1.5 sm:px-2 py-1 sm:py-1.5 [@media(max-height:500px)]:py-1 text-[10px] sm:text-[11px] font-display font-semibold tracking-wide transition-colors cursor-pointer whitespace-nowrap truncate ${
                    category === cat
                      ? isGodCat
                        ? 'bg-red-600 text-white'
                        : 'bg-cyan-400 text-slate-950'
                      : isGodCat
                        ? 'bg-red-950/60 text-red-300 border border-red-500/40 hover:bg-red-900/70'
                        : 'bg-white/[0.04] text-slate-300 hover:bg-white/[0.09]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        <div data-ls="car-list" className="flex-1 min-h-0 overflow-x-auto landscape:overflow-x-hidden landscape:overflow-y-auto lg:overflow-x-hidden lg:overflow-y-auto flex landscape:flex-col lg:flex-col gap-2 landscape:gap-0 lg:gap-0 p-2 landscape:p-0 lg:p-0 landscape:divide-y landscape:divide-white/[0.06] lg:divide-y lg:divide-white/[0.06]">
          {filteredCars.map((car) => {
            const carOwned = ownedCarIds.includes(car.id);
            return (
              <div key={car.id} data-ls="car-item" className="shrink-0 landscape:shrink landscape:w-full lg:shrink lg:w-full">
                <div data-ls="car-vert" className="hidden landscape:block lg:block">
                  <CarCard
                    car={car}
                    selected={car.id === selectedCarId}
                    owned={carOwned}
                    onSelect={(id) => {
                      setCodeError(false);
                      onSelectCar(id);
                    }}
                    variant="vertical"
                  />
                </div>
                <div data-ls="car-horiz" className="landscape:hidden lg:hidden">
                  <CarCard
                    car={car}
                    selected={car.id === selectedCarId}
                    owned={carOwned}
                    onSelect={(id) => {
                      setCodeError(false);
                      onSelectCar(id);
                    }}
                    variant="horizontal"
                  />
                </div>
              </div>
            );
          })}
        </div>
      </aside>

      {/* RIGHT MAIN STAGE: 3D Showroom + Budgetable Customization Dock */}
      <div className="flex-1 min-w-0 min-h-0 flex flex-col overflow-hidden">
        <section className="relative flex-1 min-h-[150px] sm:min-h-[210px] [@media(max-height:500px)]:min-h-[115px] bg-[#090e18] overflow-hidden">
          <div className="pointer-events-none absolute top-2.5 sm:top-4 left-3 sm:left-5 right-3 sm:right-5 z-10 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[10px] sm:text-[11px] font-mono text-slate-300">
                <span className={isGodCar ? 'text-red-400 font-bold' : 'text-amber-400 font-bold'}>
                  Class {effectiveCar.classCode}
                </span>
                <span aria-hidden="true">·</span>
                <span className={isGodCar ? 'text-red-300' : 'text-cyan-300'}>{effectiveCar.category}</span>
                {isOwned && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-emerald-400 font-bold">OWNED</span>
                  </>
                )}
              </div>
              <h1 className="font-display italic font-bold text-lg sm:text-3xl md:text-4xl [@media(max-height:500px)]:text-lg text-white mt-0.5 drop-shadow-[0_2px_12px_rgba(0,0,0,0.9)] truncate">
                {effectiveCar.manufacturer}{' '}
                <span className={isGodCar ? 'text-red-500' : 'text-amber-400'}>{effectiveCar.name}</span>
              </h1>
            </div>

            <div className="hidden md:flex [@media(max-height:500px)]:hidden items-center gap-4 bg-[rgba(6,10,18,0.72)] border border-white/15 px-4 py-2 font-mono shrink-0">
              <div className="text-right">
                <div className="text-[10px] text-slate-400">Price</div>
                <div className={`text-sm font-bold tabular-nums ${isGodCar ? 'text-red-400' : 'text-emerald-300'}`}>
                  {baseCar.requiresCode && !isOwned
                    ? 'CODE'
                    : baseCar.price > 0
                      ? formatMoney(baseCar.price)
                      : 'FREE'}
                </div>
              </div>
              <div className="w-px h-7 bg-white/15" />
              <div className="text-right">
                <div className="text-[10px] text-slate-400">Speed</div>
                <div className={`text-sm font-bold tabular-nums ${isGodCar ? 'text-red-400' : 'text-amber-300'}`}>
                  {effectiveCar.specs.topSpeedKmh} km/h
                </div>
              </div>
              <div className="w-px h-7 bg-white/15" />
              <div className="text-right">
                <div className="text-[10px] text-slate-400">0–100</div>
                <div className="text-sm font-bold text-cyan-300 tabular-nums">
                  {effectiveCar.specs.zeroToHundredSec}s
                </div>
              </div>
              <div className="w-px h-7 bg-white/15" />
              <div className="text-right">
                <div className="text-[10px] text-slate-400">Rank</div>
                <div className="text-lg font-bold text-emerald-300 tabular-nums leading-none">
                  {effectiveCar.rank}
                </div>
              </div>
            </div>
          </div>

          {shopNotice && (
            <div className="pointer-events-none absolute top-14 right-4 z-20 px-3 py-1 bg-slate-950/90 border border-amber-400/60 font-mono text-xs text-amber-300">
              {shopNotice}
            </div>
          )}

          <CarPreview3D
            car={effectiveCar}
            cameraSensitivity={cameraSensitivity}
            className="w-full h-full"
          />

          <div className="pointer-events-none hidden sm:block [@media(max-height:500px)]:hidden absolute bottom-3 left-4 text-[10px] font-mono text-slate-400">
            Drag to rotate · Scroll to zoom
          </div>
        </section>

        {/* BOTTOM DOCK */}
        <section data-ls="car-dock" className="shrink-0 border-t border-white/15 bg-[rgba(6,10,19,0.98)] px-3 sm:px-4 pt-2 sm:pt-3 pb-7 sm:pb-8 [@media(max-height:500px)]:py-2 [@media(max-height:500px)]:pb-6 flex flex-col gap-2 sm:gap-2.5 max-h-[46vh] overflow-y-auto">
          {/* Top Row: Tabs + Purchase/Unlock/Select Action */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1 p-1 bg-white/[0.05] border border-white/10">
              {(
                [
                  { id: 'upgrades', label: 'Upgrades', Icon: Wrench },
                  { id: 'colors', label: 'Paint', Icon: Palette },
                  { id: 'lights', label: 'Lights', Icon: Lightbulb },
                  { id: 'wheels', label: 'Wheels', Icon: CircleDot },
                  { id: 'spoilers', label: 'Spoilers', Icon: Wind },
                ] as const
              ).map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setBottomTab(id)}
                  className={`px-2.5 sm:px-3 py-1.5 text-[11px] font-display font-semibold tracking-wide flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                    bottomTab === id
                      ? isGodCar
                        ? 'bg-red-600 text-white'
                        : 'bg-cyan-400 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {label}
                </button>
              ))}
            </div>

            {/* Action Area: Buy Car / Secret Code Unlock / Select Car */}
            <div className="flex items-center gap-2">
              {isOwned ? (
                multiplayer ? (
                  <button
                    type="button"
                    onClick={() => multiplayer.onToggleReady(!mpMe?.ready)}
                    className={`h-9 px-5 flex items-center justify-center gap-2 font-display italic font-bold text-sm tracking-wide transition-colors cursor-pointer whitespace-nowrap ${
                      mpMe?.ready
                        ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                        : 'bg-cyan-400 hover:bg-cyan-300 text-slate-950'
                    }`}
                  >
                    <UserCheck className="w-4 h-4 stroke-[2.5]" />
                    {mpMe?.ready ? 'READY! (UNREADY)' : mpIsHost ? 'MAP & CAR READY' : 'READY'}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onConfirmCar}
                    className="h-9 px-5 flex items-center justify-center gap-2 bg-amber-400 hover:bg-amber-300 text-slate-950 font-display italic font-bold text-sm tracking-wide transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Check className="w-4 h-4 stroke-[2.6]" />
                    Select Car
                  </button>
                )
              ) : baseCar.requiresCode ? (
                <form onSubmit={handleUnlockCode} className="flex items-center gap-1.5">
                  <div className="relative">
                    <Lock className="w-3.5 h-3.5 text-red-400 absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={codeInput}
                      onChange={(e) => {
                        setCodeInput(e.target.value);
                        setCodeError(false);
                      }}
                      placeholder="Enter code"
                      aria-label="Unlock code"
                      autoComplete="off"
                      className={`h-9 pl-7 pr-2.5 w-36 sm:w-44 bg-slate-950 border text-xs font-mono text-white outline-none ${
                        codeError ? 'border-red-500' : 'border-red-500/40 focus:border-red-400'
                      }`}
                    />
                  </div>
                  <button
                    type="submit"
                    className="h-9 px-3.5 bg-red-600 hover:bg-red-500 text-white font-display font-bold text-xs tracking-wider uppercase cursor-pointer whitespace-nowrap"
                  >
                    Unlock
                  </button>
                  {codeError && (
                    <span className="text-[10px] font-mono text-red-400">Invalid code</span>
                  )}
                </form>
              ) : (
                <button
                  type="button"
                  onClick={handleBuySelectedCar}
                  className={`h-9 px-4 flex items-center justify-center gap-2 font-display italic font-bold text-xs sm:text-sm tracking-wide transition-colors cursor-pointer whitespace-nowrap ${
                    effectiveMoney >= baseCar.price
                      ? 'bg-emerald-400 hover:bg-emerald-300 text-slate-950'
                      : 'bg-slate-800 border border-white/15 text-slate-400 hover:bg-slate-700'
                  }`}
                >
                  <ShoppingCart className="w-4 h-4" />
                  BUY · {formatMoney(baseCar.price)}
                </button>
              )}
            </div>
          </div>

          {/* TAB CONTENT */}
          {bottomTab === 'upgrades' && (
            <div data-ls="car-upgrades" className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3">
              {UPGRADE_ITEMS.map((item) => {
                const lvl = customization.upgrades[item.key];
                const statVal = effectiveCar.ratings[item.key];
                const cost = getUpgradeCost(baseCar, item.key, lvl);
                const maxed = lvl >= MAX_UPGRADE_LEVEL;
                const canAfford = isOwned && !maxed && effectiveMoney >= cost;
                return (
                  <div
                    key={item.key}
                    className="bg-white/[0.03] border border-white/10 px-3 py-2 flex flex-col gap-1.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-display font-semibold text-white">{item.label}</span>
                      <span className="font-mono text-slate-300 tabular-nums text-[11px]">
                        Lv {lvl}/{MAX_UPGRADE_LEVEL}
                      </span>
                    </div>

                    <div className="grid grid-cols-5 gap-1">
                      {Array.from({ length: MAX_UPGRADE_LEVEL }).map((_, idx) => (
                        <div
                          key={idx}
                          className={`h-1.5 transition-colors ${
                            idx < lvl ? item.barColor : 'bg-white/10'
                          }`}
                        />
                      ))}
                    </div>

                    <div className="flex items-center justify-between gap-2 mt-0.5">
                      <span className="text-[10px] font-mono text-slate-400">
                        {statVal} · {item.boostNote}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => buyUpgrade(item.key)}
                      disabled={maxed || !isOwned}
                      className={`h-8 w-full text-[11px] font-mono font-bold tracking-wide transition-colors cursor-pointer disabled:cursor-not-allowed ${
                        maxed
                          ? 'bg-emerald-500/20 border border-emerald-400/40 text-emerald-300'
                          : !isOwned
                            ? 'bg-white/[0.04] border border-white/10 text-slate-500'
                            : canAfford
                              ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                              : 'bg-slate-800 border border-white/15 text-slate-400'
                      }`}
                    >
                      {maxed ? 'MAXED' : `UPGRADE · ${formatMoney(cost)}`}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {bottomTab === 'colors' && (
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1 p-1 bg-white/[0.04] border border-white/10">
                  {COLOR_TARGETS.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setColorTarget(t.id)}
                      className={`px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        colorTarget === t.id
                          ? 'bg-white text-slate-950 font-semibold'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {t.label} ({formatMoney(t.cost)})
                    </button>
                  ))}
                </div>

                {colorTarget === 'primaryColor' && (
                  <div className="flex items-center gap-1 p-1 bg-white/[0.04] border border-white/10">
                    {FINISH_OPTIONS.map((f) => {
                      const ownedF = customization.owned.finishes.includes(f.id) || f.cost === 0;
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => applyOrBuyFinish(f.id, f.cost)}
                          className={`px-2.5 py-1 text-[11px] font-mono transition-colors cursor-pointer whitespace-nowrap ${
                            activeFinish === f.id
                              ? 'bg-cyan-400 text-slate-950 font-bold'
                              : 'text-slate-300 hover:text-white'
                          }`}
                        >
                          {f.label} {ownedF ? '' : `· ${formatMoney(f.cost)}`}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {PAINT_SWATCHES.map((sw) => {
                  const isActive = activeHex.toLowerCase() === sw.hex.toLowerCase();
                  const ownedList =
                    colorTarget === 'primaryColor'
                      ? customization.owned.paints
                      : colorTarget === 'accentColor'
                        ? customization.owned.accents
                        : customization.owned.calipers;
                  const ownedSw = ownedList.some((x) => x.toLowerCase() === sw.hex.toLowerCase());
                  return (
                    <button
                      key={sw.hex}
                      type="button"
                      title={ownedSw ? `${sw.name} (Owned)` : `${sw.name} (${formatMoney(colorTarget === 'primaryColor' ? PAINT_COST : colorTarget === 'accentColor' ? ACCENT_COST : CALIPER_COST)})`}
                      aria-label={sw.name}
                      onClick={() => applyOrBuyColor(sw.hex)}
                      className={`w-7 h-7 transition-transform cursor-pointer border-2 relative ${
                        isActive
                          ? 'border-white scale-110'
                          : ownedSw
                            ? 'border-emerald-400/80'
                            : 'border-white/20 hover:scale-105 hover:border-white/60'
                      }`}
                      style={{ backgroundColor: sw.hex }}
                    />
                  );
                })}
              </div>
            </div>
          )}

          {bottomTab === 'lights' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="bg-white/[0.03] border border-white/10 p-2.5 flex flex-col gap-2">
                <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase text-cyan-300">
                  <Lightbulb className="w-3.5 h-3.5" /> Headlight Beam Color
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {HEADLIGHT_SWATCHES.map((h) => {
                    const ownedH = customization.owned.headlights.includes(h.hex) || h.cost === 0;
                    const active = activeHeadlight.toLowerCase() === h.hex.toLowerCase();
                    return (
                      <button
                        key={h.hex}
                        type="button"
                        onClick={() => applyOrBuyHeadlight(h.hex, h.cost)}
                        className={`px-2 py-1 border text-[10px] font-mono flex items-center gap-1.5 cursor-pointer transition-colors ${
                          active
                            ? 'border-amber-400 bg-amber-400/20 text-white'
                            : 'border-white/15 bg-white/[0.02] text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        <span className="w-3 h-3 border border-white/30" style={{ backgroundColor: h.hex }} />
                        <span>{h.name}</span>
                        <span className={ownedH ? 'text-emerald-400' : 'text-amber-300'}>
                          {ownedH ? (active ? 'ON' : 'OWN') : formatMoney(h.cost)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="bg-white/[0.03] border border-white/10 p-2.5 flex flex-col gap-2">
                <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase text-red-400">
                  <Sparkles className="w-3.5 h-3.5" /> Underglow Neon
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {UNDERGLOW_SWATCHES.map((u) => {
                    const ownedU = customization.owned.underglows.includes(u.hex) || u.cost === 0;
                    const active = activeUnderglow.toLowerCase() === u.hex.toLowerCase();
                    return (
                      <button
                        key={u.name}
                        type="button"
                        onClick={() => applyOrBuyUnderglow(u.hex, u.cost)}
                        className={`px-2 py-1 border text-[10px] font-mono flex items-center gap-1.5 cursor-pointer transition-colors ${
                          active
                            ? 'border-amber-400 bg-amber-400/20 text-white'
                            : 'border-white/15 bg-white/[0.02] text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        <span
                          className="w-3 h-3 border border-white/30"
                          style={{ backgroundColor: u.hex || '#111827' }}
                        />
                        <span>{u.name}</span>
                        <span className={ownedU ? 'text-emerald-400' : 'text-amber-300'}>
                          {ownedU ? (active ? 'ON' : 'OWN') : formatMoney(u.cost)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {bottomTab === 'wheels' && (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {WHEEL_OPTIONS.map((w) => {
                const ownedW = customization.owned.wheels.includes(w.id) || w.cost === 0;
                const active = activeWheel === w.id;
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => applyOrBuyWheel(w.id, w.cost)}
                    className={`p-2.5 border text-left transition-colors cursor-pointer flex flex-col gap-1 ${
                      active
                        ? 'border-amber-400 bg-amber-400/20 text-white'
                        : 'border-white/15 bg-white/[0.03] text-slate-200 hover:bg-white/10'
                    }`}
                  >
                    <span className="font-display font-bold text-xs">{w.label}</span>
                    <span className={`text-[10px] font-mono font-bold ${ownedW ? 'text-emerald-400' : 'text-amber-300'}`}>
                      {active ? 'EQUIPPED' : ownedW ? 'OWNED' : formatMoney(w.cost)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {bottomTab === 'spoilers' && (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {SPOILER_OPTIONS.map((s) => {
                const ownedS = customization.owned.spoilers.includes(s.id) || s.cost === 0;
                const active = activeSpoiler === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => applyOrBuySpoiler(s.id, s.cost)}
                    className={`p-2.5 border text-left transition-colors cursor-pointer flex flex-col gap-1 ${
                      active
                        ? 'border-amber-400 bg-amber-400/20 text-white'
                        : 'border-white/15 bg-white/[0.03] text-slate-200 hover:bg-white/10'
                    }`}
                  >
                    <span className="font-display font-bold text-xs">{s.label}</span>
                    <span className={`text-[10px] font-mono font-bold ${ownedS ? 'text-emerald-400' : 'text-amber-300'}`}>
                      {active ? 'EQUIPPED' : ownedS ? 'OWNED' : formatMoney(s.cost)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>
      </div>
    </div>
  );
}
