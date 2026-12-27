import { Info, Pencil, Play, Settings, Users, X } from 'lucide-react';
import { useState } from 'react';
import { GameSettings, GraphicsQuality } from '../game/types';
import { MoneyBalanceControl } from './MoneyCodeModal';

interface MainMenuProps {
  settings: GameSettings;
  playerName: string;
  playerMoney: number;
  unlimitedMoney?: boolean;
  onUnlockUnlimitedMoney: () => void;
  onUpdatePlayerName: (name: string) => void;
  onUpdateSettings: (next: GameSettings) => void;
  onPlayRace: () => void;
  onPlayMultiplayer: () => void;
}

const QUALITY_OPTIONS: GraphicsQuality[] = ['low', 'medium', 'high', 'ultra'];
const RES_OPTIONS: Array<{ value: 0.75 | 1 | 1.25; label: string }> = [
  { value: 0.75, label: '75%' },
  { value: 1, label: '100%' },
  { value: 1.25, label: '125%' },
];

export function MainMenu({
  settings,
  playerName,
  playerMoney,
  unlimitedMoney = false,
  onUnlockUnlimitedMoney,
  onUpdatePlayerName,
  onUpdateSettings,
  onPlayRace,
  onPlayMultiplayer,
}: MainMenuProps) {
  const [modal, setModal] = useState<'none' | 'settings' | 'about'>('none');
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(playerName);

  const commitName = () => {
    const clean = nameDraft.trim().slice(0, 18) || 'RACER';
    onUpdatePlayerName(clean);
    setNameDraft(clean);
    setEditingName(false);
  };

  return (
    <div className="relative w-screen h-[100dvh] overflow-hidden bg-[#05080f] text-white select-none">
      {/* Full-screen crystal-clear looping video background (video only) */}
      <video
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover brightness-[1.06] contrast-[1.06] saturate-[1.08]"
      >
        <source src="/assets/aistudio/ASFD_44937d53.mp4" type="video/mp4" />
      </video>

      {/* Minimal edge scrims only for crisp text legibility without dulling the video */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#05080f]/65 via-transparent to-[#05080f]/25" />

      {/* Main Layout */}
      <div data-ls="menu-pad" className="relative z-10 h-full flex flex-col justify-between p-4 sm:p-6 md:p-10 lg:p-12 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(2.25rem,calc(env(safe-area-inset-bottom)+1.75rem))] pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] [@media(max-height:500px)]:py-3 [@media(max-height:500px)]:pb-7">
        {/* Top Wordmark */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-[10px] sm:text-[11px] font-mono tracking-[0.26em] text-cyan-300 uppercase mb-1.5 [@media(max-height:500px)]:mb-0.5">
              <span className="inline-block w-5 sm:w-6 h-[2px] bg-cyan-400" />
              Arcade Racing Series
            </div>
            <h1 data-ls="menu-title" className="font-display italic font-bold text-4xl sm:text-6xl lg:text-7xl 2xl:text-8xl [@media(max-height:500px)]:text-4xl tracking-tight leading-[0.92] drop-shadow-[0_6px_28px_rgba(0,0,0,0.85)]">
              PROJECT
              <br />
              <span className="text-amber-400">VELOCITY</span>
            </h1>
          </div>

          <div className="flex flex-col items-end gap-2 shrink-0">
            <MoneyBalanceControl
              money={playerMoney}
              unlimitedMoney={unlimitedMoney}
              onUnlockUnlimitedMoney={onUnlockUnlimitedMoney}
            />
            <div className="flex items-center gap-1.5 bg-[rgba(6,10,18,0.72)] border border-white/15 px-2.5 py-1 font-mono text-[11px] text-slate-200">
              {editingName ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    commitName();
                  }}
                  className="flex items-center gap-1.5"
                >
                  <input
                    type="text"
                    value={nameDraft}
                    maxLength={18}
                    autoFocus
                    onChange={(e) => setNameDraft(e.target.value)}
                    onBlur={commitName}
                    aria-label="Edit driver name"
                    className="w-28 bg-slate-900 border border-cyan-400/60 px-1.5 py-0.5 text-[11px] text-white outline-none"
                  />
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setNameDraft(playerName);
                    setEditingName(true);
                  }}
                  className="flex items-center gap-1.5 hover:text-cyan-300 transition-colors cursor-pointer"
                  title="Edit Driver Name"
                >
                  <span className="text-slate-400">DRIVER:</span>
                  <span className="text-amber-300 font-bold max-w-[120px] truncate">{playerName}</span>
                  <Pencil className="w-3 h-3 text-cyan-300" />
                </button>
              )}
            </div>
            <div className="hidden sm:block text-right font-mono text-[10px] text-slate-300/80 tracking-wider bg-[rgba(6,10,18,0.52)] border border-white/10 px-3 py-1">
              18 VEHICLES · 10 CIRCUITS
            </div>
          </div>
        </div>

        {/* Bottom Horizontal Menu Strip */}
        <div className="flex flex-col gap-3 sm:gap-4 [@media(max-height:500px)]:gap-2">
          <div data-ls="menu-grid" className="grid grid-cols-1 landscape:grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3 max-w-5xl 2xl:max-w-6xl">
            <button
              type="button"
              onClick={onPlayRace}
              data-ls="menu-btn"
              className="group relative h-14 sm:h-20 [@media(max-height:500px)]:h-14 px-4 sm:px-5 flex items-center justify-between bg-amber-400 hover:bg-amber-300 text-slate-950 transition-all cursor-pointer border-2 border-amber-300 shadow-[0_0_32px_rgba(251,191,36,0.3)]"
            >
              <div className="text-left min-w-0">
                <div className="font-display italic font-bold text-lg sm:text-xl [@media(max-height:500px)]:text-lg tracking-wider leading-none whitespace-nowrap">
                  PLAY RACE
                </div>
                <div className="text-[10px] font-mono font-semibold tracking-widest uppercase text-slate-900/75 mt-1 truncate">
                  Solo Race
                </div>
              </div>
              <Play className="w-5 h-5 sm:w-6 sm:h-6 shrink-0 fill-current transition-transform group-hover:translate-x-1" />
            </button>

            <button
              type="button"
              onClick={onPlayMultiplayer}
              data-ls="menu-btn"
              className="group relative h-14 sm:h-20 [@media(max-height:500px)]:h-14 px-4 sm:px-5 flex items-center justify-between bg-cyan-400 hover:bg-cyan-300 text-slate-950 transition-all cursor-pointer border-2 border-cyan-200 shadow-[0_0_28px_rgba(34,211,238,0.3)]"
            >
              <div className="text-left min-w-0">
                <div className="font-display italic font-bold text-base sm:text-lg [@media(max-height:500px)]:text-base tracking-wider leading-none whitespace-nowrap">
                  PLAY WITH FRIEND
                </div>
                <div className="text-[10px] font-mono font-semibold tracking-widest uppercase text-slate-900/75 mt-1 truncate">
                  2–6 Player Room
                </div>
              </div>
              <Users className="w-5 h-5 sm:w-6 sm:h-6 shrink-0 transition-transform group-hover:scale-110" />
            </button>

            <button
              type="button"
              onClick={() => setModal('settings')}
              data-ls="menu-btn"
              className="group h-14 sm:h-20 [@media(max-height:500px)]:h-14 px-4 sm:px-6 flex items-center justify-between bg-[rgba(10,14,24,0.82)] hover:bg-[rgba(16,24,42,0.92)] text-white border border-white/20 hover:border-cyan-400/70 transition-all cursor-pointer"
            >
              <div className="text-left min-w-0">
                <div className="font-display italic font-bold text-base sm:text-xl [@media(max-height:500px)]:text-base tracking-wider leading-none whitespace-nowrap">
                  SETTINGS
                </div>
                <div className="text-[10px] font-mono tracking-widest uppercase text-slate-400 mt-1 truncate">
                  Graphics & Audio
                </div>
              </div>
              <Settings className="w-5 h-5 shrink-0 text-cyan-300 transition-transform group-hover:rotate-45" />
            </button>

            <button
              type="button"
              onClick={() => setModal('about')}
              data-ls="menu-btn"
              className="group h-14 sm:h-20 [@media(max-height:500px)]:h-14 px-4 sm:px-6 flex items-center justify-between bg-[rgba(10,14,24,0.82)] hover:bg-[rgba(16,24,42,0.92)] text-white border border-white/20 hover:border-cyan-400/70 transition-all cursor-pointer"
            >
              <div className="text-left min-w-0">
                <div className="font-display italic font-bold text-base sm:text-xl [@media(max-height:500px)]:text-base tracking-wider leading-none whitespace-nowrap">
                  ABOUT
                </div>
                <div className="text-[10px] font-mono tracking-widest uppercase text-slate-400 mt-1 truncate">
                  Game Overview
                </div>
              </div>
              <Info className="w-5 h-5 shrink-0 text-cyan-300" />
            </button>
          </div>

          <div data-ls="menu-hide" className="hidden sm:flex [@media(max-height:500px)]:hidden items-center justify-between text-[10px] font-mono text-slate-300/70 tracking-widest uppercase">
            <span>Main Menu · Garage · Track Select · Live Race</span>
          </div>
        </div>
      </div>

      {/* SETTINGS MODAL (no racing audio initialized yet; sound values saved for future use) */}
      {modal === 'settings' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-lg bg-[#0b111e] border border-white/20 p-6 flex flex-col gap-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <div className="text-[10px] font-mono tracking-widest text-cyan-400 uppercase">
                  Configuration
                </div>
                <h2 className="font-display italic font-bold text-2xl text-white">SETTINGS</h2>
              </div>
              <button
                type="button"
                onClick={() => setModal('none')}
                aria-label="Close Settings"
                className="w-9 h-9 flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Graphics Quality */}
            <div className="flex flex-col gap-2">
              <div className="flex justify-between text-xs font-mono">
                <span className="text-slate-300 uppercase tracking-wider">Graphics Quality</span>
                <span className="text-cyan-300 uppercase">{settings.graphicsQuality}</span>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {QUALITY_OPTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => onUpdateSettings({ ...settings, graphicsQuality: q })}
                    className={`h-9 text-xs font-mono uppercase border transition-colors cursor-pointer ${
                      settings.graphicsQuality === q
                        ? 'bg-cyan-400 text-slate-950 border-cyan-300 font-bold'
                        : 'bg-white/[0.04] text-slate-300 border-white/15 hover:bg-white/10'
                    }`}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>

            {/* Resolution Scale */}
            <div className="flex flex-col gap-2">
              <div className="flex justify-between text-xs font-mono">
                <span className="text-slate-300 uppercase tracking-wider">Resolution Scale</span>
                <span className="text-cyan-300">{Math.round(settings.resolutionScale * 100)}%</span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {RES_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onUpdateSettings({ ...settings, resolutionScale: opt.value })}
                    className={`h-9 text-xs font-mono border transition-colors cursor-pointer ${
                      settings.resolutionScale === opt.value
                        ? 'bg-cyan-400 text-slate-950 border-cyan-300 font-bold'
                        : 'bg-white/[0.04] text-slate-300 border-white/15 hover:bg-white/10'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Camera Sensitivity */}
            <div className="flex flex-col gap-2">
              <div className="flex justify-between text-xs font-mono">
                <span className="text-slate-300 uppercase tracking-wider">Camera Sensitivity</span>
                <span className="text-cyan-300 tabular-nums">
                  {settings.cameraSensitivity.toFixed(1)}x
                </span>
              </div>
              <input
                type="range"
                min={0.5}
                max={2}
                step={0.1}
                value={settings.cameraSensitivity}
                onChange={(e) =>
                  onUpdateSettings({ ...settings, cameraSensitivity: Number(e.target.value) })
                }
                className="w-full accent-cyan-400 cursor-pointer"
              />
            </div>

            {/* Audio Preferences */}
            <div className="border-t border-white/10 pt-4 flex flex-col gap-3">
              <div className="text-[10px] font-mono tracking-widest text-slate-400 uppercase">
                Audio Levels
              </div>

              {(
                [
                  { key: 'masterVolume', label: 'Master Volume' },
                  { key: 'sfxVolume', label: 'Engine & SFX' },
                  { key: 'musicVolume', label: 'Music' },
                ] as const
              ).map((item) => (
                <div key={item.key} className="flex flex-col gap-1">
                  <div className="flex justify-between text-xs font-mono">
                    <span className="text-slate-300">{item.label}</span>
                    <span className="text-amber-300 tabular-nums">{settings[item.key]}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={settings[item.key]}
                    onChange={(e) =>
                      onUpdateSettings({ ...settings, [item.key]: Number(e.target.value) })
                    }
                    className="w-full accent-amber-400 cursor-pointer"
                  />
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setModal('none')}
              className="h-11 bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-display font-bold tracking-wider uppercase text-sm transition-colors cursor-pointer"
            >
              Save & Close
            </button>
          </div>
        </div>
      )}

      {/* ABOUT MODAL */}
      {modal === 'about' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md bg-[#0b111e] border border-white/20 p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <div className="text-[10px] font-mono tracking-widest text-amber-400 uppercase">
                  About
                </div>
                <h2 className="font-display italic font-bold text-2xl text-white">
                  PROJECT VELOCITY
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setModal('none')}
                aria-label="Close About"
                className="w-9 h-9 flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-slate-300 leading-relaxed">
              Project Velocity is a 3D arcade racing showcase featuring a dark studio 3D vehicle
              showroom with 17 image-matched cars and 10 handcrafted closed-circuit tracks
              generated procedurally from 520-sample Catmull-Rom splines.
            </p>

            <div className="grid grid-cols-2 gap-2 text-xs font-mono bg-white/[0.03] border border-white/10 p-3">
              <div>
                <div className="text-slate-500 text-[10px]">FLOW</div>
                <div className="text-white mt-0.5">Menu → Car → Track → Preview</div>
              </div>
              <div>
                <div className="text-slate-500 text-[10px]">TRACK ENGINE</div>
                <div className="text-cyan-300 mt-0.5">Three.js · 520-sample spline</div>
              </div>
              <div>
                <div className="text-slate-500 text-[10px]">VEHICLES</div>
                <div className="text-amber-300 mt-0.5">18 Custom 3D Machines</div>
              </div>
              <div>
                <div className="text-slate-500 text-[10px]">MODE</div>
                <div className="text-white mt-0.5">Live 3D Arcade Racing</div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setModal('none')}
              className="h-10 bg-white/10 hover:bg-white/20 text-white font-display font-semibold tracking-wider uppercase text-xs transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
