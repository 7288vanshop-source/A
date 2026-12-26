import { Aperture, Camera, Flame, Lightbulb, Pause, Volume2, VolumeX } from 'lucide-react';
import { BuiltTrackSummary, HudNotification, HudSnapshot } from '../game/types';
import { TrackMinimap } from './TrackMinimap';

interface RacingHudProps {
  hud: HudSnapshot;
  summary: BuiltTrackSummary;
  accentColor: string;
  trackName: string;
  onPause: () => void;
  onCycleCamera: () => void;
  onToggleMute: () => void;
  onToggleHeadlights: () => void;
  onTogglePhotoMode: () => void;
  onTouchControl: (control: 'left' | 'right' | 'gas' | 'brake' | 'drift' | 'nitro', active: boolean) => void;
}

function formatRaceTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  const ms = Math.floor((sec - Math.floor(sec)) * 1000);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}:${String(ms).padStart(3, '0')}`;
}

const TONE_CLASSES: Record<HudNotification['tone'], string> = {
  cyan: 'border-sky-400 text-sky-300',
  amber: 'border-amber-400 text-amber-300',
  violet: 'border-violet-400 text-violet-300',
  red: 'border-rose-400 text-rose-300',
  emerald: 'border-emerald-400 text-emerald-300',
};

export function RacingHud({
  hud,
  summary,
  accentColor,
  trackName,
  onPause,
  onCycleCamera,
  onToggleMute,
  onToggleHeadlights,
  onTogglePhotoMode,
  onTouchControl,
}: RacingHudProps) {
  const speedLineOpacity =
    hud.nitroStage === 3
      ? 0.55
      : hud.nitroStage > 0
        ? 0.36
        : Math.max(0, Math.min(0.32, (hud.speedKmh - 260) / 360));
  const nitroFill = Math.max(0, Math.min(100, hud.nitro));
  const arcTotal = 264;
  const arcDash = (nitroFill / 100) * arcTotal;
  const nitroStroke =
    hud.nitroStage === 3
      ? '#ff1e1e'
      : hud.nitroStage === 2
        ? '#dc2626'
        : hud.nitro >= 92
          ? '#ef4444'
          : '#b91c1c';

  const perfectActive = hud.perfectWindowActive;
  const perfectProg = Math.max(0, Math.min(1, hud.perfectWindowProgress));

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] sm:p-4">
      {/* High-speed & nitro radial speed-lines overlay */}
      {speedLineOpacity > 0.03 && (
        <div
          className="pointer-events-none fixed inset-0 -z-10"
          style={{
            opacity: speedLineOpacity,
            backgroundImage:
              'repeating-conic-gradient(from 0deg at 50% 50%, rgba(255,255,255,0.22) 0deg 0.8deg, transparent 0.8deg 14deg)',
            WebkitMaskImage: 'radial-gradient(circle at 50% 50%, transparent 46%, black 92%)',
            maskImage: 'radial-gradient(circle at 50% 50%, transparent 46%, black 92%)',
          }}
        />
      )}
      {/* Collision impact vignette pulse */}
      {Boolean(hud.crashFlash && hud.crashFlash > 0.02) && (
        <div
          className="pointer-events-none fixed inset-0 -z-10"
          style={{
            opacity: Math.min(0.85, hud.crashFlash ?? 0),
            boxShadow: 'inset 0 0 110px rgba(239, 68, 68, 0.85)',
          }}
        />
      )}
      {/* Top Bar */}
      <div className="flex items-start justify-between gap-2 sm:gap-4">
        {/* Top-Left: Pause + Position */}
        <div className="flex flex-col gap-2 sm:gap-3">
          <div className="flex items-center gap-2 sm:gap-3 pointer-events-auto">
            <button
              type="button"
              onClick={onPause}
              aria-label="Pause Race"
              className="w-10 h-10 sm:w-11 sm:h-11 flex items-center justify-center bg-[rgba(8,13,22,0.78)] border border-white/20 text-amber-400 hover:bg-amber-400 hover:text-slate-950 transition-colors cursor-pointer"
            >
              <Pause className="w-4 h-4 sm:w-5 sm:h-5 fill-current" />
            </button>

            <div className="flex flex-col">
              <div className="font-display italic font-bold -skew-x-6 drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
                <span className="text-3xl sm:text-4xl [@media(max-height:500px)]:text-2xl leading-none text-amber-400 tabular-nums">
                  {hud.position}
                </span>
                <span className="text-base sm:text-xl text-white/90 tabular-nums">/{hud.totalRacers}</span>
                <span className="ml-1 text-xs sm:text-sm tracking-wider text-white/85">POS</span>
              </div>
              <div className="flex items-center gap-1.5 mt-0.5 text-[10px] font-mono tabular-nums drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)]">
                {typeof hud.gapToLeaderSec === 'number' && (
                  <span className={hud.gapToLeaderSec >= 0 ? 'text-emerald-300' : 'text-rose-300'}>
                    {hud.gapToLeaderSec >= 0 ? `+${hud.gapToLeaderSec.toFixed(1)}s` : `${hud.gapToLeaderSec.toFixed(1)}s`}
                  </span>
                )}
                {hud.isWetTrack && (
                  <span className="px-1.5 py-0.5 bg-sky-500/25 border border-sky-400/50 text-sky-200 tracking-wider">
                    WET
                  </span>
                )}
                {hud.hasGhost && (
                  <span className="px-1.5 py-0.5 bg-cyan-500/20 border border-cyan-300/45 text-cyan-200 tracking-wider">
                    GHOST
                  </span>
                )}
                {hud.slipstreamActive && (
                  <span className="px-1.5 py-0.5 bg-amber-400/25 border border-amber-300 text-amber-200 font-bold tracking-wider">
                    DRAFT
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Live 2D Track Minimap with moving blips */}
          <div data-ls="hud-minimap" className="hidden sm:block [@media(max-height:430px)]:hidden">
            <TrackMinimap
              summary={summary}
              accentColor={accentColor}
              trackName={trackName}
              blips={hud.blips}
              compact
            />
          </div>
        </div>

        {/* Top-Center: Speedometer + Curved Nitro Arc */}
        <div className="flex flex-col items-center -mt-1">
          <div className="flex items-baseline gap-1.5 sm:gap-2 font-display italic font-bold -skew-x-6 drop-shadow-[0_3px_10px_rgba(0,0,0,0.95)]">
            <span
              data-ls="hud-speed"
              className={`text-3xl sm:text-5xl [@media(max-height:500px)]:text-3xl leading-none tabular-nums ${
                hud.nitroStage > 0 ? 'text-red-400' : 'text-amber-400'
              }`}
            >
              {hud.speedKmh}
            </span>
            <div className="flex flex-col leading-none">
              <span className="text-[10px] sm:text-xs text-amber-200/90 tracking-wider">km/h</span>
              <span className="text-[10px] sm:text-[11px] font-mono text-slate-300 mt-0.5 tabular-nums">
                G{hud.gear}
              </span>
            </div>
          </div>

          {/* Curved Nitro Bar */}
          <div data-ls="hud-nitro" className="relative w-[170px] sm:w-[260px] md:w-[280px] [@media(max-height:500px)]:w-[190px] h-[24px] sm:h-[34px] [@media(max-height:500px)]:h-[24px] -mt-0.5">
            <svg viewBox="0 0 280 34" className="w-full h-full overflow-visible">
              {/* Background arc track */}
              <path
                d="M 12 8 Q 140 34 268 8"
                fill="none"
                stroke="rgba(10,16,28,0.82)"
                strokeWidth="12"
                strokeLinecap="round"
              />
              {/* Active nitro fill */}
              <path
                d="M 12 8 Q 140 34 268 8"
                fill="none"
                stroke={nitroStroke}
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={`${arcDash} ${arcTotal}`}
              />
            </svg>
            {perfectActive && (
              <div className="w-[180px] h-2 bg-slate-950/90 border border-amber-400/70 mx-auto -mt-1 relative overflow-hidden">
                {/* Target perfect nitro zone (0.32..0.96) */}
                <div className="absolute inset-y-0 left-[32%] right-[4%] bg-amber-400/45" />
                <div
                  className="absolute inset-y-0 w-1.5 bg-white"
                  style={{ left: `${perfectProg * 100}%` }}
                />
              </div>
            )}
          </div>
          <div className="text-[10px] font-mono tracking-widest uppercase text-slate-200 drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)] -mt-0.5">
            {hud.nitroStage === 3
              ? 'Shockwave Boost'
              : hud.nitroStage === 2
                ? 'Perfect Nitro'
                : perfectActive
                  ? 'Tap Space · Perfect Zone'
                  : hud.nitro >= 92
                    ? 'Nitro Full · Shockwave Ready'
                    : `Nitro ${hud.nitro}%`}
          </div>
        </div>

        {/* Top-Right: Lap, Timer, Camera, Audio */}
        <div className="flex items-start gap-3">
          <div className="text-right font-display italic -skew-x-6 drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
            <div className="font-bold leading-none">
              <span className="text-3xl text-amber-400 tabular-nums">{hud.lap}</span>
              <span className="text-lg text-white/90 tabular-nums">/{hud.totalLaps}</span>
              <span className="ml-1.5 text-xs tracking-wider text-white/85">LAPS</span>
            </div>
            <div className="text-xs font-mono not-italic text-slate-100 mt-1 tabular-nums">
              {formatRaceTime(hud.raceTimeSec)}
            </div>
          </div>

          <div className="flex flex-col gap-1.5 pointer-events-auto">
            <button
              type="button"
              onClick={onCycleCamera}
              aria-label={`Camera mode: ${hud.cameraMode}`}
              title="Switch Camera (V)"
              className="w-10 h-10 flex items-center justify-center bg-[rgba(8,13,22,0.78)] border border-white/20 text-amber-400 hover:bg-amber-400 hover:text-slate-950 transition-colors cursor-pointer"
            >
              <Camera className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onToggleHeadlights}
              aria-label={hud.headlightsOn ? 'Turn Off Headlights' : 'Turn On Headlights'}
              title="Toggle Headlights (L)"
              className={`w-10 h-10 flex items-center justify-center border transition-colors cursor-pointer ${
                hud.headlightsOn
                  ? 'bg-amber-400 border-amber-300 text-slate-950'
                  : 'bg-[rgba(8,13,22,0.78)] border-white/20 text-slate-200 hover:bg-white hover:text-slate-950'
              }`}
            >
              <Lightbulb className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onTogglePhotoMode}
              aria-label="Open Photo Mode"
              title="Photo Mode (F)"
              className="w-10 h-10 flex items-center justify-center bg-[rgba(8,13,22,0.78)] border border-white/20 text-sky-300 hover:bg-sky-400 hover:text-slate-950 transition-colors cursor-pointer"
            >
              <Aperture className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={hud.muted ? 'Unmute Audio' : 'Mute Audio'}
              title="Toggle Mute (M)"
              className="w-10 h-10 flex items-center justify-center bg-[rgba(8,13,22,0.78)] border border-white/20 text-slate-200 hover:bg-white hover:text-slate-950 transition-colors cursor-pointer"
            >
              {hud.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* Center Status (Countdown / Wrong Way) */}
      <div className="flex flex-col items-center justify-center my-auto">
        {hud.phase === 'COUNTDOWN' && (
          <div className="font-display italic font-bold text-8xl text-amber-400 drop-shadow-[0_6px_24px_rgba(0,0,0,0.95)] -skew-x-6">
            {hud.countdownValue > 0 ? hud.countdownValue : 'GO!'}
          </div>
        )}
        {hud.wrongWay && hud.phase === 'RACING' && (
          <div className="px-5 py-2 bg-[rgba(127,29,29,0.88)] border border-rose-400 font-display font-bold text-2xl text-white tracking-widest uppercase">
            Wrong Way
          </div>
        )}
      </div>

      {/* Right-Side Live Drift / Air / Event Callouts */}
      <div className="fixed right-5 top-1/2 -translate-y-1/2 flex flex-col items-end gap-2.5">
        {hud.isDrifting && hud.driftMeters > 0 && (
          <div className="text-right font-display italic -skew-x-6 drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)] border-r-4 border-amber-400 pr-3">
            <div className="text-xs font-bold tracking-wider text-amber-300 uppercase">
              Drifting
            </div>
            <div className="text-2xl font-bold text-white tabular-nums">
              {hud.driftMeters} m
            </div>
          </div>
        )}
        {hud.isAirborne && hud.airMeters > 0 && (
          <div className="text-right font-display italic -skew-x-6 drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)] border-r-4 border-sky-400 pr-3">
            <div className="text-xs font-bold tracking-wider text-sky-300 uppercase">
              Air Time
            </div>
            <div className="text-2xl font-bold text-white tabular-nums">{hud.airMeters} m</div>
          </div>
        )}
        {hud.notifications.map((n) => (
          <div
            key={n.id}
            className={`text-right font-display italic -skew-x-6 drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)] border-r-4 pr-3 bg-[rgba(6,10,18,0.62)] py-1 pl-3 ${TONE_CLASSES[n.tone]}`}
          >
            <div className="text-xs font-bold tracking-wider uppercase">{n.title}</div>
            <div className="text-lg font-bold text-white tabular-nums">{n.value}</div>
          </div>
        ))}
      </div>

      {/* Bottom Controls: Touch Buttons on Mobile/Tablet OR Flat Desktop Key Hint */}
      <div data-ls="hud-bottom" className="flex items-end justify-between gap-3 sm:gap-4 pb-5 sm:pb-0 [@media(max-height:500px)]:pb-3">
        {hud.isTouchDevice ? (
          <>
            <div className="flex gap-2 pointer-events-auto touch-none">
              <button
                type="button"
                onPointerDown={() => onTouchControl('left', true)}
                onPointerUp={() => onTouchControl('left', false)}
                onPointerLeave={() => onTouchControl('left', false)}
                onPointerCancel={() => onTouchControl('left', false)}
                aria-label="Steer Left"
                className="w-14 h-14 sm:w-16 sm:h-16 bg-[rgba(8,13,22,0.75)] border border-white/25 text-white font-display font-bold text-2xl active:bg-amber-400 active:text-slate-950"
              >
                ‹
              </button>
              <button
                type="button"
                onPointerDown={() => onTouchControl('right', true)}
                onPointerUp={() => onTouchControl('right', false)}
                onPointerLeave={() => onTouchControl('right', false)}
                onPointerCancel={() => onTouchControl('right', false)}
                aria-label="Steer Right"
                className="w-14 h-14 sm:w-16 sm:h-16 bg-[rgba(8,13,22,0.75)] border border-white/25 text-white font-display font-bold text-2xl active:bg-amber-400 active:text-slate-950"
              >
                ›
              </button>
            </div>
            <div className="flex gap-2 pointer-events-auto touch-none">
              <button
                type="button"
                onPointerDown={() => onTouchControl('brake', true)}
                onPointerUp={() => onTouchControl('brake', false)}
                onPointerLeave={() => onTouchControl('brake', false)}
                onPointerCancel={() => onTouchControl('brake', false)}
                aria-label="Brake"
                className="w-12 h-14 sm:w-14 sm:h-16 bg-[rgba(127,29,29,0.58)] border border-rose-400/50 text-rose-100 font-display font-bold text-[10px] tracking-wider active:bg-rose-500 active:text-white"
              >
                BRAKE
              </button>
              <button
                type="button"
                onPointerDown={() => onTouchControl('drift', true)}
                onPointerUp={() => onTouchControl('drift', false)}
                onPointerLeave={() => onTouchControl('drift', false)}
                onPointerCancel={() => onTouchControl('drift', false)}
                aria-label="Drift"
                className="w-12 h-14 sm:w-14 sm:h-16 bg-[rgba(8,13,22,0.75)] border border-white/25 text-amber-300 font-display font-bold text-[10px] tracking-wider active:bg-amber-400 active:text-slate-950"
              >
                DRIFT
              </button>
              <button
                type="button"
                onPointerDown={() => onTouchControl('nitro', true)}
                onPointerUp={() => onTouchControl('nitro', false)}
                onPointerLeave={() => onTouchControl('nitro', false)}
                onPointerCancel={() => onTouchControl('nitro', false)}
                aria-label="Nitro Boost"
                className="w-12 h-14 sm:w-14 sm:h-16 bg-[rgba(220,38,38,0.52)] border border-red-400 text-white font-display font-bold flex items-center justify-center active:bg-red-500"
              >
                <Flame className="w-6 h-6" />
              </button>
              <button
                type="button"
                onPointerDown={() => onTouchControl('gas', true)}
                onPointerUp={() => onTouchControl('gas', false)}
                onPointerLeave={() => onTouchControl('gas', false)}
                onPointerCancel={() => onTouchControl('gas', false)}
                aria-label="Accelerate"
                className="w-14 h-14 sm:w-16 sm:h-16 bg-[rgba(16,185,129,0.52)] border border-emerald-300 text-white font-display font-bold text-[11px] tracking-wider active:bg-emerald-400 active:text-slate-950"
              >
                GAS
              </button>
            </div>
          </>
        ) : (
          <div className="w-full mb-6 flex items-center justify-center text-[11px] font-mono text-slate-200/80 tracking-wider drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">
            W/▲ Gas · S/▼ Brake · A/D or ◀/▶ Steer · Shift Drift · Space Nitro · L Lights · V Cam · F Photo · Esc Pause
          </div>
        )}
      </div>
    </div>
  );
}
