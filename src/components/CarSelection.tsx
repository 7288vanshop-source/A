import { Check, Palette, RotateCcw, Wrench } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  applyCarCustomization,
  CarCustomization,
  MAX_UPGRADE_LEVEL,
  PAINT_SWATCHES,
  PaintFinish,
  UpgradeKey,
} from '../game/carCustomization';
import { CAR_CATEGORIES, CARS, getCarById } from '../game/cars';
import { CarCategory } from '../game/carTypes';
import { CarCard } from './CarCard';
import { CarPreview3D } from './CarPreview3D';

interface CarSelectionProps {
  selectedCarId: string;
  customization: CarCustomization;
  cameraSensitivity: number;
  onSelectCar: (id: string) => void;
  onUpdateCustomization: (carId: string, next: CarCustomization) => void;
  onConfirmCar: () => void;
}

type ColorTarget = 'primaryColor' | 'accentColor' | 'caliperColor';

const UPGRADE_ITEMS: Array<{ key: UpgradeKey; label: string; barColor: string; boostNote: string }> = [
  { key: 'topSpeed', label: 'Top Speed', barColor: 'bg-amber-400', boostNote: '+9 km/h / lvl' },
  { key: 'acceleration', label: 'Acceleration', barColor: 'bg-cyan-400', boostNote: '-0.14s 0-100 / lvl' },
  { key: 'handling', label: 'Handling', barColor: 'bg-emerald-400', boostNote: '-18 kg / lvl' },
  { key: 'nitro', label: 'Nitro', barColor: 'bg-violet-400', boostNote: '+3.6% boost / lvl' },
];

const FINISH_OPTIONS: Array<{ id: PaintFinish; label: string }> = [
  { id: 'gloss', label: 'Gloss' },
  { id: 'matte', label: 'Matte' },
  { id: 'chrome', label: 'Chrome' },
];

const COLOR_TARGETS: Array<{ id: ColorTarget; label: string }> = [
  { id: 'primaryColor', label: 'Body Paint' },
  { id: 'accentColor', label: 'Accent' },
  { id: 'caliperColor', label: 'Calipers' },
];

export function CarSelection({
  selectedCarId,
  customization,
  cameraSensitivity,
  onSelectCar,
  onUpdateCustomization,
  onConfirmCar,
}: CarSelectionProps) {
  const [category, setCategory] = useState<'All' | CarCategory>('All');
  const [bottomTab, setBottomTab] = useState<'upgrades' | 'colors'>('upgrades');
  const [colorTarget, setColorTarget] = useState<ColorTarget>('primaryColor');

  const filteredCars = useMemo(() => {
    return category === 'All' ? CARS : CARS.filter((c) => c.category === category);
  }, [category]);

  const baseCar = getCarById(selectedCarId);
  const effectiveCar = useMemo(
    () => applyCarCustomization(baseCar, customization),
    [baseCar, customization]
  );

  const activeHex =
    customization.colors[colorTarget] ??
    (colorTarget === 'primaryColor'
      ? baseCar.visual.primaryColor
      : colorTarget === 'accentColor'
        ? baseCar.visual.accentColor
        : baseCar.visual.caliperColor);

  const activeFinish: PaintFinish =
    customization.colors.finish ?? (baseCar.id === 'huracan-lb-grey' ? 'matte' : 'gloss');

  const setUpgradeLevel = (key: UpgradeKey, delta: number) => {
    const nextLvl = Math.max(
      0,
      Math.min(MAX_UPGRADE_LEVEL, customization.upgrades[key] + delta)
    );
    if (nextLvl === customization.upgrades[key]) return;
    onUpdateCustomization(selectedCarId, {
      ...customization,
      upgrades: {
        ...customization.upgrades,
        [key]: nextLvl,
      },
    });
  };

  const setColor = (hex: string) => {
    onUpdateCustomization(selectedCarId, {
      ...customization,
      colors: {
        ...customization.colors,
        [colorTarget]: hex,
      },
    });
  };

  const setFinish = (finish: PaintFinish) => {
    onUpdateCustomization(selectedCarId, {
      ...customization,
      colors: {
        ...customization.colors,
        finish,
      },
    });
  };

  const resetUpgrades = () => {
    onUpdateCustomization(selectedCarId, {
      ...customization,
      upgrades: { topSpeed: 0, acceleration: 0, handling: 0, nitro: 0 },
    });
  };

  const resetColors = () => {
    onUpdateCustomization(selectedCarId, {
      ...customization,
      colors: {},
    });
  };

  const maxAllUpgrades = () => {
    onUpdateCustomization(selectedCarId, {
      ...customization,
      upgrades: {
        topSpeed: MAX_UPGRADE_LEVEL,
        acceleration: MAX_UPGRADE_LEVEL,
        handling: MAX_UPGRADE_LEVEL,
        nitro: MAX_UPGRADE_LEVEL,
      },
    });
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col lg:flex-row bg-[#060a12] animate-page-enter overflow-hidden">
      {/* LEFT SIDEBAR: Category Filter + Full Scrollable Car List */}
      <aside className="w-full lg:w-[290px] xl:w-[310px] shrink-0 flex flex-col border-b lg:border-b-0 lg:border-r border-white/10 bg-[rgba(8,12,22,0.96)] max-h-[210px] lg:max-h-none min-h-0">
        <div className="p-3 border-b border-white/10 shrink-0">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-mono tracking-wider text-cyan-400">
              Select Car ({filteredCars.length})
            </span>
          </div>
          <div className="flex flex-wrap lg:grid lg:grid-cols-3 gap-1">
            {CAR_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-2 py-1.5 text-[11px] font-display font-semibold tracking-wide transition-colors cursor-pointer whitespace-nowrap truncate ${
                  category === cat
                    ? 'bg-cyan-400 text-slate-950'
                    : 'bg-white/[0.04] text-slate-300 hover:bg-white/[0.09]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Vertical list on desktop, horizontal scroll strip on small mobile */}
        <div className="flex-1 min-h-0 overflow-x-auto lg:overflow-x-hidden lg:overflow-y-auto flex lg:flex-col gap-2 lg:gap-0 p-2 lg:p-0 lg:divide-y lg:divide-white/[0.06]">
          {filteredCars.map((car) => (
            <div key={car.id} className="shrink-0 lg:shrink lg:w-full">
              <div className="hidden lg:block">
                <CarCard
                  car={car}
                  selected={car.id === selectedCarId}
                  onSelect={onSelectCar}
                  variant="vertical"
                />
              </div>
              <div className="lg:hidden">
                <CarCard
                  car={car}
                  selected={car.id === selectedCarId}
                  onSelect={onSelectCar}
                  variant="horizontal"
                />
              </div>
            </div>
          ))}
        </div>
      </aside>

      {/* RIGHT MAIN STAGE: Large 3D Showroom on Top + Upgrades & Color Edit Directly Below */}
      <div className="flex-1 min-w-0 min-h-0 flex flex-col overflow-hidden">
        {/* 3D Showroom Preview */}
        <section className="relative flex-1 min-h-[240px] bg-[#090e18] overflow-hidden">
          {/* Minimal Car Title & Rank Header */}
          <div className="pointer-events-none absolute top-4 left-5 right-5 z-10 flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[11px] font-mono text-slate-300">
                <span className="text-amber-400 font-bold">Class {effectiveCar.classCode}</span>
                <span aria-hidden="true">·</span>
                <span className="text-cyan-300">{effectiveCar.category}</span>
                <span aria-hidden="true">·</span>
                <span>{effectiveCar.year}</span>
              </div>
              <h1 className="font-display italic font-bold text-2xl sm:text-3xl md:text-4xl text-white mt-0.5 drop-shadow-[0_2px_12px_rgba(0,0,0,0.9)] truncate">
                {effectiveCar.manufacturer}{' '}
                <span className="text-amber-400">{effectiveCar.name}</span>
              </h1>
            </div>

            {/* Live Compact Performance Numbers */}
            <div className="hidden md:flex items-center gap-4 bg-[rgba(6,10,18,0.72)] border border-white/15 px-4 py-2 font-mono shrink-0">
              <div className="text-right">
                <div className="text-[10px] text-slate-400">Speed</div>
                <div className="text-sm font-bold text-amber-300 tabular-nums">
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
                <div className="text-[10px] text-slate-400">Power</div>
                <div className="text-sm font-bold text-white tabular-nums">
                  {effectiveCar.specs.powerKw} kW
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

          <CarPreview3D
            car={effectiveCar}
            cameraSensitivity={cameraSensitivity}
            className="w-full h-full"
          />

          <div className="pointer-events-none absolute bottom-3 left-4 text-[10px] font-mono text-slate-400">
            Drag to rotate · Scroll to zoom
          </div>
        </section>

        {/* BOTTOM DOCK: Upgrades & Multiple Color Edit + Select Car CTA */}
        <section className="shrink-0 border-t border-white/15 bg-[rgba(6,10,19,0.98)] px-4 py-3 flex flex-col gap-3">
          {/* Top Row of Dock: Mode Switch + Reset + Select Car CTA */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1 p-1 bg-white/[0.05] border border-white/10">
              <button
                type="button"
                onClick={() => setBottomTab('upgrades')}
                className={`px-3.5 py-1.5 text-xs font-display font-semibold tracking-wide flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                  bottomTab === 'upgrades'
                    ? 'bg-cyan-400 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Wrench className="w-3.5 h-3.5" />
                Upgrades
              </button>
              <button
                type="button"
                onClick={() => setBottomTab('colors')}
                className={`px-3.5 py-1.5 text-xs font-display font-semibold tracking-wide flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                  bottomTab === 'colors'
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Palette className="w-3.5 h-3.5" />
                Color Edit
              </button>
            </div>

            <div className="flex items-center gap-2">
              {bottomTab === 'upgrades' ? (
                <>
                  <button
                    type="button"
                    onClick={maxAllUpgrades}
                    className="h-9 px-3 border border-emerald-400/50 text-emerald-300 hover:bg-emerald-400 hover:text-slate-950 text-xs font-mono font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Max All
                  </button>
                  <button
                    type="button"
                    onClick={resetUpgrades}
                    className="h-9 px-3 border border-white/15 text-slate-300 hover:bg-white/10 text-xs font-mono flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={resetColors}
                  className="h-9 px-3 border border-white/15 text-slate-300 hover:bg-white/10 text-xs font-mono flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Stock Paint
                </button>
              )}

              <button
                type="button"
                onClick={onConfirmCar}
                className="h-9 px-5 flex items-center justify-center gap-2 bg-amber-400 hover:bg-amber-300 text-slate-950 font-display italic font-bold text-sm tracking-wide transition-colors cursor-pointer whitespace-nowrap"
              >
                <Check className="w-4 h-4 stroke-[2.6]" />
                Select Car
              </button>
            </div>
          </div>

          {/* Dock Content: Upgrades OR Multiple Color Edit */}
          {bottomTab === 'upgrades' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
              {UPGRADE_ITEMS.map((item) => {
                const lvl = customization.upgrades[item.key];
                const statVal = effectiveCar.ratings[item.key];
                return (
                  <div
                    key={item.key}
                    className="bg-white/[0.03] border border-white/10 px-3 py-2.5 flex flex-col gap-2"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-display font-semibold text-white">{item.label}</span>
                      <span className="font-mono text-slate-300 tabular-nums">
                        {statVal} · Lv {lvl}/{MAX_UPGRADE_LEVEL}
                      </span>
                    </div>

                    {/* 5-step upgrade pips */}
                    <div className="grid grid-cols-5 gap-1">
                      {Array.from({ length: MAX_UPGRADE_LEVEL }).map((_, idx) => (
                        <div
                          key={idx}
                          className={`h-2 transition-colors ${
                            idx < lvl ? item.barColor : 'bg-white/10'
                          }`}
                        />
                      ))}
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-mono text-slate-400">{item.boostNote}</span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setUpgradeLevel(item.key, -1)}
                          disabled={lvl <= 0}
                          aria-label={`Downgrade ${item.label}`}
                          className="w-7 h-7 bg-white/[0.06] hover:bg-white/15 disabled:opacity-35 disabled:cursor-not-allowed text-white font-mono text-sm font-bold cursor-pointer"
                        >
                          −
                        </button>
                        <button
                          type="button"
                          onClick={() => setUpgradeLevel(item.key, 1)}
                          disabled={lvl >= MAX_UPGRADE_LEVEL}
                          aria-label={`Upgrade ${item.label}`}
                          className="w-7 h-7 bg-cyan-400 hover:bg-cyan-300 disabled:opacity-35 disabled:cursor-not-allowed text-slate-950 font-mono text-sm font-bold cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              {/* Target Part & Finish Selectors */}
              <div className="flex flex-wrap items-center gap-3">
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
                      {t.label}
                    </button>
                  ))}
                </div>

                {colorTarget === 'primaryColor' && (
                  <div className="flex items-center gap-1 p-1 bg-white/[0.04] border border-white/10">
                    {FINISH_OPTIONS.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setFinish(f.id)}
                        className={`px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                          activeFinish === f.id
                            ? 'bg-cyan-400 text-slate-950 font-semibold'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                )}

                <label className="flex items-center gap-2 text-xs font-mono text-slate-300 cursor-pointer">
                  <span>Custom</span>
                  <input
                    type="color"
                    value={activeHex}
                    onChange={(e) => setColor(e.target.value)}
                    className="w-8 h-8 border border-white/25 bg-transparent cursor-pointer p-0"
                    aria-label="Pick custom color"
                  />
                </label>
              </div>

              {/* 16-Color Curated Swatches */}
              <div className="flex flex-wrap items-center gap-1.5">
                {PAINT_SWATCHES.map((sw) => {
                  const isActive = activeHex.toLowerCase() === sw.hex.toLowerCase();
                  return (
                    <button
                      key={sw.hex}
                      type="button"
                      title={sw.name}
                      aria-label={sw.name}
                      onClick={() => setColor(sw.hex)}
                      className={`w-7 h-7 transition-transform cursor-pointer border-2 ${
                        isActive
                          ? 'border-white scale-110'
                          : 'border-white/20 hover:scale-105 hover:border-white/60'
                      }`}
                      style={{ backgroundColor: sw.hex }}
                    />
                  );
                })}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
