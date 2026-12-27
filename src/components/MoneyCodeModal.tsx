import { Check, DollarSign, Plus, X } from 'lucide-react';
import { useState } from 'react';
import { formatMoney, verifyMoneyCode } from '../game/playerProfile';

interface MoneyBalanceControlProps {
  money: number;
  unlimitedMoney?: boolean;
  onUnlockUnlimitedMoney: () => void;
  compact?: boolean;
}

export function MoneyBalanceControl({
  money,
  unlimitedMoney = false,
  onUnlockUnlimitedMoney,
  compact = false,
}: MoneyBalanceControlProps) {
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState('');
  const [error, setError] = useState(false);
  const [unlockedToast, setUnlockedToast] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (verifyMoneyCode(code)) {
      setError(false);
      setCode('');
      onUnlockUnlimitedMoney();
      setUnlockedToast(true);
      window.setTimeout(() => {
        setUnlockedToast(false);
        setOpen(false);
      }, 900);
    } else {
      setError(true);
    }
  };

  return (
    <>
      <div className="inline-flex items-stretch shrink-0">
        <div
          className={`flex items-center gap-1 bg-[rgba(6,10,18,0.88)] border border-emerald-400/50 border-r-0 font-mono font-bold text-emerald-300 tabular-nums whitespace-nowrap ${
            compact ? 'px-2 py-0.5 text-[11px] h-6' : 'px-2.5 py-1 text-xs sm:text-sm h-8'
          }`}
        >
          <DollarSign className={`${compact ? 'w-3 h-3' : 'w-3.5 h-3.5'} text-emerald-400 shrink-0`} />
          <span>{unlimitedMoney ? '∞' : formatMoney(money).replace('$', '')}</span>
        </div>
        <button
          type="button"
          onClick={() => {
            setCode('');
            setError(false);
            setOpen(true);
          }}
          aria-label="Add balance code"
          title="+"
          className={`flex items-center justify-center bg-emerald-400 hover:bg-emerald-300 active:bg-emerald-500 text-slate-950 border border-emerald-200 transition-colors cursor-pointer shrink-0 shadow-[0_0_12px_rgba(52,211,153,0.45)] ${
            compact ? 'w-6 h-6' : 'w-8 h-8'
          }`}
        >
          <Plus className={compact ? 'w-3.5 h-3.5 stroke-[3.2]' : 'w-4 h-4 stroke-[3.2]'} />
        </button>
      </div>

      {open && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center bg-black/75 p-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-xs bg-[#0b111e] border border-emerald-400/35 p-5 flex flex-col gap-3.5 shadow-[0_20px_60px_rgba(0,0,0,0.75)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
              <div className="flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-emerald-400" />
                <h2 className="font-display italic font-bold text-lg text-white tracking-wide">
                  BALANCE CODE
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close"
                className="w-7 h-7 flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {unlockedToast ? (
              <div className="py-4 flex items-center justify-center gap-2 text-emerald-300 font-mono text-xs font-bold">
                <Check className="w-4 h-4" />
                UNLIMITED MONEY ACTIVE
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="flex flex-col gap-3">
                <input
                  type="text"
                  value={code}
                  autoFocus
                  autoComplete="off"
                  onChange={(e) => {
                    setCode(e.target.value);
                    setError(false);
                  }}
                  placeholder="Enter code"
                  aria-label="Balance code"
                  className={`h-10 px-3 bg-slate-950 border text-sm font-mono text-white outline-none ${
                    error ? 'border-red-500' : 'border-emerald-400/40 focus:border-emerald-400'
                  }`}
                />
                {error && (
                  <div className="text-[11px] font-mono text-red-400 -mt-1.5">Invalid code</div>
                )}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="flex-1 h-9 bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-slate-200 font-display font-semibold text-xs tracking-wider uppercase cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 h-9 bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-display font-bold text-xs tracking-wider uppercase cursor-pointer"
                  >
                    Apply
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
