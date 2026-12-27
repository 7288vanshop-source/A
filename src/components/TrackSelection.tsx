import { ArrowRight, ChevronLeft, ChevronRight, Trophy } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { formatMoney } from '../game/playerProfile';
import { computeTrackSummary } from '../game/trackBuilder';
import { generateAllTrackPreviews, getCachedTrackPreview } from '../game/trackPreviewCapture';
import { TRACK_DIFFICULTIES, TRACKS } from '../game/tracks';
import { TrackDifficulty } from '../game/types';
import { TrackCard } from './TrackCard';
import { TrackMinimap } from './TrackMinimap';
import { TrackPreview3D } from './TrackPreview3D';

interface TrackSelectionProps {
  selectedTrackId: string;
  cameraSensitivity: number;
  onSelectTrack: (id: string) => void;
  onContinueToPreview: () => void;
}

export function TrackSelection({
  selectedTrackId,
  cameraSensitivity,
  onSelectTrack,
  onContinueToPreview,
}: TrackSelectionProps) {
  const stripRef = useRef<HTMLDivElement | null>(null);
  const [difficultyFilter, setDifficultyFilter] = useState<'All' | TrackDifficulty>('All');
  const [previews, setPreviews] = useState<Map<string, string>>(() => {
    const init = new Map<string, string>();
    for (const t of TRACKS) {
      const hit = getCachedTrackPreview(t.id);
      if (hit) init.set(t.id, hit);
    }
    return init;
  });

  useEffect(() => {
    let active = true;
    void generateAllTrackPreviews(TRACKS).then((map) => {
      if (active) setPreviews(new Map(map));
    });
    return () => {
      active = false;
    };
  }, []);

  const summaries = useMemo(() => {
    const map = new Map<string, ReturnType<typeof computeTrackSummary>>();
    for (const t of TRACKS) {
      map.set(t.id, computeTrackSummary(t));
    }
    return map;
  }, []);

  const visibleTracks = useMemo(
    () => (difficultyFilter === 'All' ? TRACKS : TRACKS.filter((t) => t.difficulty === difficultyFilter)),
    [difficultyFilter]
  );

  const selectedTrack = TRACKS.find((t) => t.id === selectedTrackId) ?? TRACKS[0];
  const selectedSummary = summaries.get(selectedTrack.id)!;

  const stepTrack = (dir: -1 | 1) => {
    if (visibleTracks.length === 0) return;
    const idx = visibleTracks.findIndex((t) => t.id === selectedTrack.id);
    const base = idx >= 0 ? idx : 0;
    const nextIdx = (base + dir + visibleTracks.length) % visibleTracks.length;
    onSelectTrack(visibleTracks[nextIdx].id);
  };

  const scrollStrip = (delta: number) => {
    stripRef.current?.scrollBy({ left: delta, behavior: 'smooth' });
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#060a12] animate-page-enter overflow-hidden pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)]">
      {/* Upper Live 3D Map Preview + Info Panel */}
      <div data-ls="track-grid" className="flex-1 min-h-0 grid grid-cols-1 landscape:grid-cols-[1fr_240px] lg:grid-cols-[1fr_320px] 2xl:grid-cols-[1fr_380px] overflow-hidden">
        {/* Live 3D Environment Preview */}
        <section className="relative min-h-[160px] sm:min-h-[220px] [@media(max-height:500px)]:min-h-[120px] bg-[#080d16] overflow-hidden">
          <TrackPreview3D
            track={selectedTrack}
            cameraSensitivity={cameraSensitivity}
            className="w-full h-full"
          />

          <div className="pointer-events-none absolute top-2.5 sm:top-4 left-3 sm:left-5 right-3 sm:right-5 flex items-start justify-between gap-4">
            <div className="bg-[rgba(6,10,18,0.72)] border-l-4 px-3 sm:px-4 py-1.5 sm:py-2.5" style={{ borderColor: selectedTrack.palette.accent }}>
              <div className="text-[9px] sm:text-[10px] font-mono tracking-widest uppercase text-cyan-300">
                {selectedTrack.location} · {selectedTrack.biome}
              </div>
              <h1 className="font-display italic font-bold text-lg sm:text-3xl [@media(max-height:500px)]:text-lg text-white leading-tight drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]">
                {selectedTrack.name}
              </h1>
            </div>
          </div>

          <div className="pointer-events-none hidden sm:block [@media(max-height:500px)]:hidden absolute bottom-3 left-5 text-[10px] font-mono text-slate-300/80 uppercase tracking-wider bg-[rgba(6,10,18,0.55)] px-2 py-1">
            Live 3D Circuit · Drag to orbit
          </div>
        </section>

        {/* Track Information Panel + Accurate SVG Minimap */}
        <aside data-ls="track-aside" className="border-t landscape:border-t-0 landscape:border-l lg:border-t-0 lg:border-l border-white/10 bg-[rgba(8,12,22,0.95)] p-2.5 sm:p-4 [@media(max-height:500px)]:p-2.5 flex flex-col justify-between gap-2.5 sm:gap-4 overflow-y-auto">
          <div className="flex flex-col gap-2.5 sm:gap-4">
            <div data-ls="track-minimap" className="flex items-center justify-center [@media(max-height:500px)]:hidden">
              <TrackMinimap
                summary={selectedSummary}
                accentColor={selectedTrack.palette.accent}
                trackName={selectedTrack.name}
              />
            </div>

            <div className="flex items-center justify-between gap-2 px-3 py-2 bg-emerald-500/15 border border-emerald-400/45 font-mono">
              <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-emerald-200">
                <Trophy className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                1st Place Prize
              </div>
              <div className="text-sm sm:text-base font-bold text-emerald-300 tabular-nums">
                {formatMoney(selectedTrack.firstPlacePrize)}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:gap-2.5 text-[10px] sm:text-[11px] font-mono bg-white/[0.03] border border-white/10 p-2 sm:p-3">
              <div>
                <div className="text-[9px] text-slate-500 uppercase">Length</div>
                <div className="text-white font-semibold tabular-nums">
                  {(selectedSummary.stats.lengthMeters / 1000).toFixed(2)} km
                </div>
              </div>
              <div>
                <div className="text-[9px] text-slate-500 uppercase">Difficulty</div>
                <div className="text-amber-300 font-semibold">{selectedTrack.difficulty}</div>
              </div>
              <div>
                <div className="text-[9px] text-slate-500 uppercase">Surface</div>
                <div className="text-white capitalize">
                  {selectedTrack.roadSurface.replace('-', ' ')}
                </div>
              </div>
              <div>
                <div className="text-[9px] text-slate-500 uppercase">Time</div>
                <div className="text-cyan-300 capitalize">{selectedTrack.timeOfDay}</div>
              </div>
              <div>
                <div className="text-[9px] text-slate-500 uppercase">Elevation Gain</div>
                <div className="text-white tabular-nums">
                  {selectedSummary.stats.elevationGain} m
                </div>
              </div>
              <div>
                <div className="text-[9px] text-slate-500 uppercase">Road Width</div>
                <div className="text-white tabular-nums">{selectedTrack.roadWidth} m</div>
              </div>
              <div>
                <div className="text-[9px] text-slate-500 uppercase">Bridges</div>
                <div className="text-white tabular-nums">{selectedTrack.bridges.length}</div>
              </div>
              <div>
                <div className="text-[9px] text-slate-500 uppercase">Tunnels</div>
                <div className="text-white tabular-nums">{selectedTrack.tunnels.length}</div>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onContinueToPreview}
            className="h-12 w-full flex items-center justify-center gap-2 bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-display italic font-bold text-base tracking-wider uppercase transition-colors cursor-pointer"
          >
            <span>Continue</span>
            <ArrowRight className="w-5 h-5" />
          </button>
        </aside>
      </div>

      {/* BOTTOM: Easy -> Difficult Filter Bar + Horizontal Scrollable Track Cards */}
      <div data-ls="track-strip" className="shrink-0 border-t border-white/15 bg-[rgba(5,9,17,0.97)] px-2.5 sm:px-3 md:px-5 pt-2 pb-7 sm:pb-8 [@media(max-height:500px)]:py-2 [@media(max-height:500px)]:pb-6 flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1">
            {TRACK_DIFFICULTIES.map((diff) => (
              <button
                key={diff}
                type="button"
                onClick={() => {
                  setDifficultyFilter(diff);
                  const nextList = diff === 'All' ? TRACKS : TRACKS.filter((t) => t.difficulty === diff);
                  if (nextList.length > 0 && !nextList.some((t) => t.id === selectedTrack.id)) {
                    onSelectTrack(nextList[0].id);
                  }
                }}
                className={`px-2.5 py-1 text-[10px] font-mono font-bold uppercase tracking-wider border transition-colors cursor-pointer whitespace-nowrap ${
                  difficultyFilter === diff
                    ? diff === 'Easy'
                      ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                      : diff === 'Medium'
                        ? 'bg-sky-400 text-slate-950 border-sky-200'
                        : diff === 'Hard'
                          ? 'bg-amber-400 text-slate-950 border-amber-200'
                          : diff === 'Extreme'
                            ? 'bg-rose-500 text-white border-rose-300'
                            : 'bg-cyan-400 text-slate-950 border-cyan-200'
                    : 'bg-white/[0.04] text-slate-300 border-white/15 hover:bg-white/10'
                }`}
              >
                {diff}
              </button>
            ))}
          </div>
          <div className="text-[10px] font-mono text-slate-400 uppercase tracking-wider hidden sm:block">
            Easy → Difficult · 1st-place payout shown
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => {
              stepTrack(-1);
              scrollStrip(-260);
            }}
            aria-label="Previous Track"
            data-ls="track-arrow"
            className="w-9 sm:w-10 h-20 sm:h-28 [@media(max-height:500px)]:h-[72px] shrink-0 flex items-center justify-center bg-white/[0.05] hover:bg-cyan-400 hover:text-slate-950 border border-white/15 text-slate-200 transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <div ref={stripRef} className="flex-1 overflow-x-auto flex items-stretch gap-2.5 sm:gap-3 pb-0.5">
            {visibleTracks.map((track) => (
              <TrackCard
                key={track.id}
                track={track}
                lengthMeters={summaries.get(track.id)?.stats.lengthMeters ?? 0}
                previewImageUrl={previews.get(track.id) ?? null}
                selected={track.id === selectedTrack.id}
                onSelect={onSelectTrack}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              stepTrack(1);
              scrollStrip(260);
            }}
            aria-label="Next Track"
            data-ls="track-arrow"
            className="w-9 sm:w-10 h-20 sm:h-28 [@media(max-height:500px)]:h-[72px] shrink-0 flex items-center justify-center bg-white/[0.05] hover:bg-cyan-400 hover:text-slate-950 border border-white/15 text-slate-200 transition-colors cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
