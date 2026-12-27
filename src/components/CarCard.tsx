import { Lock } from 'lucide-react';
import { CarEntry } from '../game/carTypes';
import { formatMoney } from '../game/playerProfile';

interface CarCardProps {
  car: CarEntry;
  selected: boolean;
  owned?: boolean;
  onSelect: (id: string) => void;
  variant?: 'horizontal' | 'vertical';
}

export function CarSilhouetteSvg({ car, className = 'w-full h-11' }: { car: CarEntry; className?: string }) {
  const { bodyStyle, primaryColor, secondaryColor, accentColor } = car.visual;
  const wingPath =
    bodyStyle === 'proto'
      ? 'M 10,20 L 22,20 L 24,28 L 10,28 Z'
      : bodyStyle === 'gt' || bodyStyle === 'hyper'
        ? 'M 10,23 L 24,23 L 24,30 L 16,30 Z'
        : 'M 12,26 L 22,26 L 22,31 L 14,31 Z';

  return (
    <svg viewBox="0 0 120 46" className={className} aria-hidden="true">
      <ellipse cx="60" cy="40" rx="48" ry="3.2" fill="rgba(0,0,0,0.65)" />
      <path d={wingPath} fill={secondaryColor} stroke={accentColor} strokeWidth="0.9" />
      <path
        d={
          bodyStyle === 'proto'
            ? 'M 12,35 L 14,26 Q 28,22 44,17 Q 60,13 78,20 Q 98,25 110,30 L 111,35 Z'
            : bodyStyle === 'hyper'
              ? 'M 12,35 L 14,25 Q 32,20 48,15 Q 64,13 80,21 Q 100,25 110,31 L 110,35 Z'
              : bodyStyle === 'wedge'
                ? 'M 13,35 L 14,25 L 40,21 L 58,15 L 82,22 L 109,30 L 109,35 Z'
                : 'M 13,35 L 15,24 Q 30,22 46,16 Q 66,14 82,22 Q 100,25 109,30 L 109,35 Z'
        }
        fill={primaryColor}
        stroke={secondaryColor}
        strokeWidth="1.2"
      />
      <path d="M 16,31 L 106,31" stroke={accentColor} strokeWidth="2" strokeLinecap="round" opacity="0.9" />
      <path d="M 42,22 Q 56,15 74,21 L 78,24 L 40,24 Z" fill="#0a1628" opacity="0.92" />
      <path d="M 98,29 L 108,30.5" stroke="#e0f2fe" strokeWidth="2.1" strokeLinecap="round" />
      <circle cx="31" cy="35" r="7.2" fill="#0f172a" stroke="#64748b" strokeWidth="1.6" />
      <circle cx="31" cy="35" r="3.4" fill="none" stroke={accentColor} strokeWidth="1.2" />
      <circle cx="88" cy="35" r="7.2" fill="#0f172a" stroke="#64748b" strokeWidth="1.6" />
      <circle cx="88" cy="35" r="3.4" fill="none" stroke={accentColor} strokeWidth="1.2" />
    </svg>
  );
}

export function CarCard({ car, selected, owned = true, onSelect, variant = 'horizontal' }: CarCardProps) {
  const isGod = Boolean(car.visual.isGodCar || car.category === 'GOD');

  const priceText = car.requiresCode ? 'CODE' : car.price > 0 ? formatMoney(car.price) : 'FREE';
  const statusLabel = owned
    ? car.price > 0
      ? `OWNED · ${formatMoney(car.price)}`
      : 'OWNED · FREE'
    : car.requiresCode
      ? 'LOCKED'
      : priceText;

  if (variant === 'vertical') {
    return (
      <button
        type="button"
        onClick={() => onSelect(car.id)}
        className={`w-full text-left px-3 py-2.5 flex items-center gap-3 transition-all cursor-pointer border-l-4 ${
          selected
            ? isGod
              ? 'bg-red-500/20 border-red-500 text-white'
              : 'bg-amber-400/20 border-amber-400 text-white'
            : isGod
              ? 'bg-red-950/25 border-red-900/60 hover:bg-red-950/45 text-red-100'
              : 'bg-white/[0.02] border-transparent hover:bg-white/[0.07] text-slate-200'
        }`}
      >
        <div className="relative w-20 h-11 shrink-0 overflow-hidden border border-white/10 bg-slate-950">
          <img
            src={car.imageUrl}
            alt={`${car.manufacturer} ${car.name}`}
            className={`w-full h-full object-cover object-center ${!owned ? 'brightness-[0.6]' : ''}`}
            loading="lazy"
          />
          {!owned && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/35">
              <Lock className={`w-3.5 h-3.5 ${isGod ? 'text-red-400' : 'text-amber-300'}`} />
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="font-display font-bold text-sm truncate">{car.name}</span>
            <span
              className={`text-[9px] font-mono font-bold px-1.5 py-0.5 shrink-0 ${
                isGod
                  ? 'bg-red-600 text-white'
                  : selected
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-white/10 text-cyan-300'
              }`}
            >
              {car.classCode}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 mt-0.5">
            <span className="text-[10px] font-mono text-slate-400 truncate">
              {car.specs.topSpeedKmh} km/h
            </span>
            <span
              className={`text-[9px] font-mono font-bold shrink-0 ${
                owned
                  ? 'text-emerald-400'
                  : isGod
                    ? 'text-red-400'
                    : 'text-amber-300'
              }`}
            >
              {statusLabel}
            </span>
          </div>
        </div>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => onSelect(car.id)}
      className={`shrink-0 w-[168px] p-2.5 text-left transition-all cursor-pointer border flex flex-col gap-1.5 ${
        selected
          ? isGod
            ? 'bg-red-500/20 border-red-500 shadow-[0_0_20px_rgba(239,68,68,0.28)] -translate-y-0.5'
            : 'bg-amber-400/15 border-amber-400 shadow-[0_0_20px_rgba(251,191,36,0.25)] -translate-y-0.5'
          : isGod
            ? 'bg-red-950/35 border-red-800/60 hover:border-red-500'
            : 'bg-[rgba(12,18,30,0.86)] border-white/15 hover:border-cyan-400/60 hover:bg-[rgba(18,26,42,0.92)]'
      }`}
    >
      <div className="flex items-center justify-between gap-1 text-[9px] font-mono">
        <span className={owned ? 'text-emerald-400 font-bold' : isGod ? 'text-red-400 font-bold' : 'text-amber-300 font-bold'}>
          {statusLabel}
        </span>
        <span
          className={`px-1 py-0.5 font-bold ${
            isGod ? 'bg-red-600 text-white' : selected ? 'bg-amber-400 text-slate-950' : 'bg-white/10 text-cyan-300'
          }`}
        >
          {car.classCode}
        </span>
      </div>
      <div className="relative h-14 w-full overflow-hidden bg-[rgba(4,7,14,0.65)] border border-white/[0.08]">
        <img
          src={car.imageUrl}
          alt={`${car.manufacturer} ${car.name}`}
          className={`w-full h-full object-cover object-center ${!owned ? 'brightness-[0.6]' : ''}`}
          loading="lazy"
        />
        {!owned && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/35">
            <Lock className={`w-4 h-4 ${isGod ? 'text-red-400' : 'text-amber-300'}`} />
          </div>
        )}
      </div>
      <div className="font-display font-bold text-xs text-white truncate">{car.name}</div>
    </button>
  );
}
