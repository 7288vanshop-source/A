import { CarEntry } from './carTypes';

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
}

export interface CarCustomization {
  upgrades: CarUpgrades;
  colors: CarColorEdit;
}

export type CustomizationStore = Record<string, CarCustomization>;

export const MAX_UPGRADE_LEVEL = 5;
const STORAGE_KEY = 'pv_car_customizations_v1';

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

export const DEFAULT_UPGRADES: CarUpgrades = {
  topSpeed: 0,
  acceleration: 0,
  handling: 0,
  nitro: 0,
};

export function createEmptyCustomization(): CarCustomization {
  return {
    upgrades: { ...DEFAULT_UPGRADES },
    colors: {},
  };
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
  return {
    upgrades: {
      topSpeed: Math.max(0, Math.min(MAX_UPGRADE_LEVEL, found.upgrades?.topSpeed ?? 0)),
      acceleration: Math.max(0, Math.min(MAX_UPGRADE_LEVEL, found.upgrades?.acceleration ?? 0)),
      handling: Math.max(0, Math.min(MAX_UPGRADE_LEVEL, found.upgrades?.handling ?? 0)),
      nitro: Math.max(0, Math.min(MAX_UPGRADE_LEVEL, found.upgrades?.nitro ?? 0)),
    },
    colors: { ...(found.colors ?? {}) },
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

  const specs = {
    ...baseCar.specs,
    topSpeedKmh: Math.round(baseCar.specs.topSpeedKmh + u.topSpeed * 9),
    zeroToHundredSec: Number(
      Math.max(1.3, baseCar.specs.zeroToHundredSec - u.acceleration * 0.14).toFixed(2)
    ),
    powerKw: Math.round(baseCar.specs.powerKw + u.topSpeed * 24 + u.acceleration * 18),
    torqueNm: Math.round(baseCar.specs.torqueNm + u.acceleration * 32 + u.nitro * 16),
    weightKg: Math.max(850, Math.round(baseCar.specs.weightKg - u.handling * 18)),
  };

  const hasCustomPrimary = Boolean(c.primaryColor);
  const visual = {
    ...baseCar.visual,
    primaryColor: c.primaryColor ?? baseCar.visual.primaryColor,
    accentColor: c.accentColor ?? baseCar.visual.accentColor,
    caliperColor: c.caliperColor ?? baseCar.visual.caliperColor,
    paintFinish: c.finish ?? baseCar.visual.paintFinish,
    useCustomPaint: hasCustomPrimary,
  };

  return {
    ...baseCar,
    ratings,
    rank,
    specs,
    visual,
  };
}
