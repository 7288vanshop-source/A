import { ChevronLeft } from 'lucide-react';
import { PageId } from '../game/types';
import { MoneyBalanceControl } from './MoneyCodeModal';

interface NavigationProps {
  currentPage: PageId;
  onNavigate: (page: PageId) => void;
  onBack: () => void;
  playerName?: string;
  playerMoney?: number;
  unlimitedMoney?: boolean;
  onUnlockUnlimitedMoney?: () => void;
  selectedCarName?: string;
  selectedTrackName?: string;
}

const STEPS: Array<{ id: PageId; label: string; short: string }> = [
  { id: 'menu', label: 'MAIN MENU', short: 'MENU' },
  { id: 'cars', label: 'CAR SELECT', short: 'CAR' },
  { id: 'tracks', label: 'TRACK SELECT', short: 'TRACK' },
  { id: 'preview', label: 'RACE PREVIEW', short: 'PREVIEW' },
];

export function Navigation({
  currentPage,
  onNavigate,
  onBack,
  playerName,
  playerMoney,
  unlimitedMoney = false,
  onUnlockUnlimitedMoney,
  selectedCarName,
  selectedTrackName,
}: NavigationProps) {
  const currentIdx = STEPS.findIndex((s) => s.id === currentPage);

  return (
    <header data-ls="nav" className="relative z-30 h-11 sm:h-12 md:h-14 [@media(max-height:500px)]:h-10 shrink-0 pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] md:px-6 flex items-center justify-between gap-3 bg-[rgba(6,10,18,0.88)] border-b border-white/10">
      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
        <button
          type="button"
          onClick={onBack}
          aria-label="Go Back"
          className="h-8 sm:h-9 [@media(max-height:500px)]:h-8 px-2.5 sm:px-3 flex items-center gap-1.5 border border-white/15 bg-white/[0.04] hover:bg-cyan-400 hover:text-slate-950 hover:border-cyan-400 text-xs font-display font-semibold tracking-wider uppercase text-slate-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <ChevronLeft className="w-4 h-4" />
          <span className="hidden sm:inline">Back</span>
        </button>
        <div className="font-display italic font-bold tracking-wider text-xs sm:text-sm md:text-base text-white truncate whitespace-nowrap">
          PROJECT <span className="text-cyan-400">VELOCITY</span>
        </div>
      </div>

      {/* Step Indicator */}
      <nav aria-label="Setup Progress" className="hidden md:flex items-center gap-1">
        {STEPS.map((step, i) => {
          const active = step.id === currentPage;
          const reached = i <= currentIdx;
          return (
            <button
              key={step.id}
              type="button"
              onClick={() => onNavigate(step.id)}
              className={`px-3 py-1.5 text-[11px] font-mono tracking-wider transition-colors cursor-pointer border-b-2 ${
                active
                  ? 'border-cyan-400 text-cyan-300 bg-cyan-400/10'
                  : reached
                    ? 'border-white/30 text-slate-200 hover:text-white hover:bg-white/5'
                    : 'border-transparent text-slate-500 hover:text-slate-300'
              }`}
            >
              {String(i + 1).padStart(2, '0')} · {step.label}
            </button>
          );
        })}
      </nav>

      {/* Driver Money & Active Selection Summary */}
      <div className="flex items-center gap-2.5 sm:gap-3 text-[10px] sm:text-[11px] font-mono text-slate-400 shrink-0">
        {typeof playerMoney === 'number' && onUnlockUnlimitedMoney && (
          <MoneyBalanceControl
            money={playerMoney}
            unlimitedMoney={unlimitedMoney}
            onUnlockUnlimitedMoney={onUnlockUnlimitedMoney}
            compact
          />
        )}
        {playerName && (
          <div className="hidden sm:block truncate max-w-[110px] text-amber-300 font-bold">
            {playerName}
          </div>
        )}
        {selectedCarName && (
          <div className="hidden xl:block truncate max-w-[130px]">
            <span className="text-slate-500">CAR: </span>
            <span className="text-slate-200">{selectedCarName}</span>
          </div>
        )}
        {selectedTrackName && (
          <div className="hidden xl:block truncate max-w-[150px]">
            <span className="text-slate-500">TRACK: </span>
            <span className="text-amber-300">{selectedTrackName}</span>
          </div>
        )}
      </div>
    </header>
  );
}
