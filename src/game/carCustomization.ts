import { CarEntry, SpoilerStyleOption, WheelStyleOption } from './carTypes';

export type UpgradeKey = 'topSpeed' | 'acceleration' | 'handling' | 'nitro';
export type PaintFinish = 'gloss' | 'matte' | 'chrome';

export interface CarUpgrades {
  topSpeed: number; // 0..5
  acceleration: number; // 0..5
  handling: number; // 0..5
  nitro: number; // 0..5
}

export interface CarColorEdit {
  primaryColor?: string;
  accentColor?: string;
  caliperColor?: string;
  finish?: PaintFinish;
  headlightColor?: string;
  underglowColor?: string;
  wheelStyle?: WheelStyleOption;
  spoilerStyle?: SpoilerStyleOption;
}

export interface CarOwnedParts {
  paints: string[];
  accents: string[];
  calipers: string[];
  finishes: PaintFinish[];
  headlights: string[];
  underglows: string[];
  wheels: WheelStyleOption[];
  spoilers: SpoilerStyleOption[];
}

export interface CarCustomization {
  upgrades: CarUpgrades;
  colors: CarColorEdit;
  owned: CarOwnedParts;
}

export type CustomizationStore = Record<string, CarCustomization>;

export const MAX_UPGRADE_LEVEL = 5;
const STORAGE_KEY = 'pv_car_customizations_v2';

export const PAINT_COST = 350;
export const ACCENT_COST = 250;
export const CALIPER_COST = 200;

export const FINISH_OPTIONS: Array<{ id: PaintFinish; label: string; cost: number }> = [
  { id: 'gloss', label: 'Gloss', cost: 0 },
  { id: 'matte', label: 'Matte', cost: 450 },
  { id: 'chrome', label: 'Chrome', cost: 900 },
];

export const PAINT_SWATCHES: Array<{ name: string; hex: string }> = [
  { name: 'Arctic White', hex: '#f1f5f9' },
  { name: 'Titanium Silver', hex: '#94a3b8' },
  { name: 'Stealth Slate', hex: '#334155' },
  { name: 'Obsidian Black', hex: '#0f172a' },
  { name: 'Rosso Corsa', hex: '#dc2626' },
  { name: 'Crimson Flare', hex: '#e11d48' },
  { name: 'Volcano Orange', hex: '#f97316' },
  { name: 'Solar Amber', hex: '#f59e0b' },
  { name: 'Acid Yellow', hex: '#eab308' },
  { name: 'Venom Lime', hex: '#65a30d' },
  { name: 'Emerald Jade', hex: '#10b981' },
  { name: 'Teal Mirage', hex: '#14b8a6' },
  { name: 'Cyan Pulse', hex: '#06b6d4' },
  { name: 'Azure Drift', hex: '#2563eb' },
  { name: 'Royal Indigo', hex: '#4338ca' },
  { name: 'Ultra Violet', hex: '#9333ea' },
];

export const HEADLIGHT_SWATCHES: Array<{ name: string; hex: string; cost: number }> = [
  { name: 'Pure White', hex: '#f8fafc', cost: 0 },
  { name: 'Warm Halogen', hex: '#fde68a', cost: 180 },
  { name: 'Ice Cyan', hex: '#38bdf8', cost: 300 },
  { name: 'Electric Blue', hex: '#3b82f6', cost: 320 },
  { name: 'Crimson Laser', hex: '#ef4444', cost: 450 },
  { name: 'Toxic Lime', hex: '#84cc16', cost: 380 },
  { name: 'Amber GT', hex: '#f59e0b', cost: 350 },
  { name: 'Plasma Violet', hex: '#a855f7', cost: 420 },
];

export const UNDERGLOW_SWATCHES: Array<{ name: string; hex: string; cost: number }> = [
  { name: 'Off', hex: '', cost: 0 },
  { name: 'Crimson', hex: '#ef4444', cost: 350 },
  { name: 'Ice Cyan', hex: '#06b6d4', cost: 350 },
  { name: 'Azure Blue', hex: '#2563eb', cost: 350 },
  { name: 'Emerald', hex: '#10b981', cost: 350 },
  { name: 'Solar Gold', hex: '#f59e0b', cost: 400 },
  { name: 'Neon Pink', hex: '#ec4899', cost: 400 },
  { name: 'Hyper Violet', hex: '#9333ea', cost: 450 },
  { name: 'Arctic White', hex: '#f8fafc', cost: 300 },
];

export const WHEEL_OPTIONS: Array<{ id: WheelStyleOption; label: string; cost: number }> = [
  { id: '5spoke', label: '5-Spoke Alloy', cost: 0 },
  { id: 'mesh', label: 'Forged Mesh', cost: 450 },
  { id: 'turbine', label: 'Aero Turbine', cost: 600 },
  { id: 'deepdish', label: 'Deep Dish', cost: 700 },
  { id: 'aerodisc', label: 'Carbon Disc', cost: 950 },
];

export const SPOILER_OPTIONS: Array<{ id: SpoilerStyleOption; label: string; cost: number }> = [
  { id: 'none', label: 'Clean Deck', cost: 0 },
  { id: 'lip', label: 'Ducktail Lip', cost: 300 },
  { id: 'gt', label: 'GT Carbon Wing', cost: 550 },
  { id: 'swan', label: 'Swan-Neck Pro', cost: 800 },
  { id: 'formula', label: 'Twin-Plane Aero', cost: 1150 },
];

export const DEFAULT_UPGRADES: CarUpgrades = {
  topSpeed: 0,
  acceleration: 0,
  handling: 0,
  nitro: 0,
};

export function createEmptyOwnedParts(): CarOwnedParts {
  return {
    paints: [],
    accents: [],
    calipers: [],
    finishes: ['gloss'],
    headlights: ['#f8fafc'],
    underglows: [''],
    wheels: ['5spoke'],
    spoilers: [],
  };
}

export function createEmptyCustomization(): CarCustomization {
  return {
    upgrades: { ...DEFAULT_UPGRADES },
    colors: {},
    owned: createEmptyOwnedParts(),
  };
}

export function getUpgradeCost(car: CarEntry, _key: UpgradeKey, currentLevel: number): number {
  if (currentLevel >= MAX_UPGRADE_LEVEL) return 0;
  const classBase =
    car.classCode === 'D'
      ? 350
      : car.classCode === 'C'
        ? 550
        : car.classCode === 'B'
          ? 850
          : car.classCode === 'A'
            ? 1250
            : car.classCode === 'S'
              ? 1800
              : 2500;
  return Math.round(classBase * (1 + currentLevel * 0.65));
}

export function loadCustomizationStore(): CustomizationStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as CustomizationStore) : {};
  } catch {
    return {};
  }
}

export function saveCustomizationStore(store: CustomizationStore): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // ignore storage errors
  }
}

export function getCarCustomization(
  store: CustomizationStore,
  carId: string
): CarCustomization {
  const found = store[carId];
  if (!found) return createEmptyCustomization();
  const baseOwned = createEmptyOwnedParts();
  return {
    upgrades: {
      topSpeed: Math.max(0, Math.min(MAX_UPGRADE_LEVEL, found.upgrades?.topSpeed ?? 0)),
      acceleration: Math.max(0, Math.min(MAX_UPGRADE_LEVEL, found.upgrades?.acceleration ?? 0)),
      handling: Math.max(0, Math.min(MAX_UPGRADE_LEVEL, found.upgrades?.handling ?? 0)),
      nitro: Math.max(0, Math.min(MAX_UPGRADE_LEVEL, found.upgrades?.nitro ?? 0)),
    },
    colors: { ...(found.colors ?? {}) },
    owned: {
      paints: Array.isArray(found.owned?.paints) ? found.owned.paints : baseOwned.paints,
      accents: Array.isArray(found.owned?.accents) ? found.owned.accents : baseOwned.accents,
      calipers: Array.isArray(found.owned?.calipers) ? found.owned.calipers : baseOwned.calipers,
      finishes: Array.isArray(found.owned?.finishes)
        ? Array.from(new Set(['gloss', ...found.owned.finishes])) as PaintFinish[]
        : baseOwned.finishes,
      headlights: Array.isArray(found.owned?.headlights)
        ? Array.from(new Set(['#f8fafc', ...found.owned.headlights]))
        : baseOwned.headlights,
      underglows: Array.isArray(found.owned?.underglows)
        ? Array.from(new Set(['', ...found.owned.underglows]))
        : baseOwned.underglows,
      wheels: Array.isArray(found.owned?.wheels)
        ? Array.from(new Set(['5spoke', ...found.owned.wheels])) as WheelStyleOption[]
        : baseOwned.wheels,
      spoilers: Array.isArray(found.owned?.spoilers) ? found.owned.spoilers : baseOwned.spoilers,
    },
  };
}

export function applyCarCustomization(
  baseCar: CarEntry,
  custom?: CarCustomization
): CarEntry {
  if (!custom) return baseCar;
  const u = custom.upgrades;
  const c = custom.colors;

  const boost = (base: number, lvl: number, perLvl = 3) =>
    Math.min(100, Math.round(base + lvl * perLvl));

  const ratings = {
    topSpeed: boost(baseCar.ratings.topSpeed, u.topSpeed, 3.2),
    acceleration: boost(baseCar.ratings.acceleration, u.acceleration, 3.4),
    handling: boost(baseCar.ratings.handling, u.handling, 3.0),
    nitro: boost(baseCar.ratings.nitro, u.nitro, 3.6),
  };

  const totalUpgradeLevels = u.topSpeed + u.acceleration + u.handling + u.nitro;
  const rank = baseCar.rank + totalUpgradeLevels * 28;

  const speedStep = baseCar.category === 'GOD' || baseCar.visual.isGodCar ? 45 : 10;
  const specs = {
    ...baseCar.specs,
    topSpeedKmh: Math.round(baseCar.specs.topSpeedKmh + u.topSpeed * speedStep),
    zeroToHundredSec: Number(
      Math.max(
        baseCar.visual.isGodCar ? 0.12 : 1.2,
        baseCar.specs.zeroToHundredSec - u.acceleration * (baseCar.visual.isGodCar ? 0.03 : 0.14)
      ).toFixed(2)
    ),
    powerKw: Math.round(baseCar.specs.powerKw + u.topSpeed * 28 + u.acceleration * 22),
    torqueNm: Math.round(baseCar.specs.torqueNm + u.acceleration * 36 + u.nitro * 20),
    weightKg: Math.max(820, Math.round(baseCar.specs.weightKg - u.handling * 18)),
  };

  const hasCustomPrimary = Boolean(c.primaryColor);
  const visual = {
    ...baseCar.visual,
    primaryColor: c.primaryColor ?? baseCar.visual.primaryColor,
    accentColor: c.accentColor ?? baseCar.visual.accentColor,
    caliperColor: c.caliperColor ?? baseCar.visual.caliperColor,
    paintFinish: c.finish ?? baseCar.visual.paintFinish,
    useCustomPaint: hasCustomPrimary,
    headlightColor: c.headlightColor ?? baseCar.visual.headlightColor,
    underglowColor: c.underglowColor !== undefined ? c.underglowColor : baseCar.visual.underglowColor,
    wheelStyle: c.wheelStyle ?? baseCar.visual.wheelStyle,
    spoilerStyle: c.spoilerStyle ?? baseCar.visual.spoilerStyle,
  };

  return {
    ...baseCar,
    ratings,
    rank,
    specs,
    visual,
  };
}
