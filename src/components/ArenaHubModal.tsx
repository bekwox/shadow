import { ArrowLeft, Coins, Play, Shield, Swords, Trophy } from 'lucide-react';
import { ARENA_MODE_ARTWORK, FIGHTERS } from '../game/data';
import { PlayerProgress } from '../game/types';

interface ArenaHubModalProps {
  progress: PlayerProgress;
  onBack: () => void;
  onSetDifficulty: (d: 'easy' | 'normal' | 'hard') => void;
  onStartArena: () => void;
}

export function ArenaHubModal({
  progress,
  onBack,
  onSetDifficulty,
  onStartArena,
}: ArenaHubModalProps) {
  const warrior = FIGHTERS[progress.selectedFighter];

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#070609]/88 backdrop-blur-md p-4 sm:p-6">
      <div className="game-panel flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-sm animate-fade-in">
        {/* Hero Artwork Banner */}
        <div className="relative h-48 sm:h-56 w-full shrink-0 overflow-hidden bg-black">
          <img
            src={ARENA_MODE_ARTWORK}
            alt="Shadow Arena endless duel"
            className="h-full w-full object-cover opacity-85 animate-ken-burns"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#121016] via-[#121016]/35 to-black/65" />

          <div className="absolute inset-x-0 top-0 flex items-center justify-between px-5 py-4 sm:px-6">
            <button
              type="button"
              onClick={onBack}
              className="flex h-9 w-9 items-center justify-center rounded border border-white/20 bg-black/55 text-[#f3eee3]/85 hover:border-[#d4a24c]/70 hover:text-[#f2cf84] transition-colors backdrop-blur-sm"
              aria-label="Back to menu"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="inline-flex items-center gap-1.5 text-sm font-bold tabular-nums text-[#f2cf84] drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
              <Coins className="w-4 h-4" />
              {progress.coins}
            </div>
          </div>

          <div className="absolute inset-x-0 bottom-0 px-5 pb-4 sm:px-6">
            <p className="text-xs font-semibold tracking-[0.22em] text-[#d4a24c] uppercase">
              Endless Gauntlet · {warrior.name}
            </p>
            <h2 className="mt-0.5 font-display text-3xl sm:text-4xl font-extrabold tracking-wide text-[#f7f2e8] drop-shadow-[0_3px_14px_rgba(0,0,0,0.9)]">
              Shadow Arena
            </h2>
          </div>
        </div>

        {/* Content Body */}
        <div className="shadow-scroll overflow-y-auto p-5 sm:p-6 space-y-5">
          {/* Records Grid */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6 text-center tabular-nums">
            <div className="rounded-md border border-[#d4a24c]/30 bg-[#0d0b10] px-3 py-3">
              <div className="text-[11px] text-[#e6dfd2]/55">Best Wave</div>
              <div className="mt-1 inline-flex items-center gap-1 font-display text-2xl font-bold text-[#f2cf84]">
                <Trophy className="w-4 h-4" />
                {progress.survivalBestWave}
              </div>
            </div>
            <div className="rounded-md border border-white/10 bg-[#0d0b10] px-3 py-3">
              <div className="text-[11px] text-[#e6dfd2]/55">Best Score</div>
              <div className="mt-1 font-display text-xl font-bold text-[#f7f2e8]">
                {progress.arenaBestScore}
              </div>
            </div>
            <div className="rounded-md border border-white/10 bg-[#0d0b10] px-3 py-3">
              <div className="text-[11px] text-[#e6dfd2]/55">Runs</div>
              <div className="mt-1 font-display text-xl font-bold text-[#f7f2e8]">
                {progress.arenaTotalRuns}
              </div>
            </div>
            <div className="rounded-md border border-white/10 bg-[#0d0b10] px-3 py-3">
              <div className="text-[11px] text-[#e6dfd2]/55">Opponents Defeated</div>
              <div className="mt-1 font-display text-xl font-bold text-[#5ec9a8]">
                {progress.arenaTotalKills}
              </div>
            </div>
            <div className="rounded-md border border-white/10 bg-[#0d0b10] px-3 py-3">
              <div className="text-[11px] text-[#e6dfd2]/55">Best Combo</div>
              <div className="mt-1 font-display text-xl font-bold text-[#f7f2e8]">
                {progress.arenaBestCombo}
              </div>
            </div>
            <div className="rounded-md border border-white/10 bg-[#0d0b10] px-3 py-3">
              <div className="text-[11px] text-[#e6dfd2]/55">Parries</div>
              <div className="mt-1 font-display text-xl font-bold text-[#5ec9a8]">
                {progress.arenaTotalParries}
              </div>
            </div>
          </div>

          {/* Wave Progression Overview */}
          <div className="rounded-md border border-white/10 bg-[#0d0b10] p-4">
            <h3 className="text-xs font-semibold tracking-[0.18em] text-[#d4a24c] uppercase">
              Gauntlet Rules
            </h3>
            <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-3 text-xs leading-relaxed text-[#e6dfd2]/75">
              <div className="flex items-start gap-2">
                <Swords className="w-4 h-4 text-[#d4a24c] shrink-0 mt-0.5" />
                <span>Fight successive opponents across rotating realms with rising health and power.</span>
              </div>
              <div className="flex items-start gap-2">
                <Shield className="w-4 h-4 text-[#d95f4a] shrink-0 mt-0.5" />
                <span>Every 3rd wave spawns a multi-phase Boss encounter for massive coin bonuses.</span>
              </div>
              <div className="flex items-start gap-2">
                <Coins className="w-4 h-4 text-[#5ec9a8] shrink-0 mt-0.5" />
                <span>Recover 35% HP between waves. Your highest wave and records save automatically.</span>
              </div>
            </div>
          </div>

          {/* Difficulty + Enter Action */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-white/10 pt-4">
            <div className="flex items-center gap-3">
              <span className="text-xs text-[#e6dfd2]/65">Starting Level:</span>
              <div className="flex items-center gap-1 rounded border border-white/15 bg-black/55 p-0.5 text-xs">
                {(['easy', 'normal', 'hard'] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => onSetDifficulty(d)}
                    className={`rounded px-3 py-1 capitalize whitespace-nowrap transition-colors ${
                      progress.aiDifficulty === d
                        ? 'bg-[#d4a24c] text-[#0a090c] font-bold'
                        : 'text-[#f3eee3]/70 hover:text-[#f3eee3]'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={onStartArena}
              className="inline-flex items-center justify-center gap-2 rounded-md bg-[#d4a24c] px-7 py-3 text-sm font-bold text-[#0a090c] hover:bg-[#f2cf84] transition-colors shadow-[0_6px_24px_rgba(212,162,76,0.3)] whitespace-nowrap"
            >
              <Play className="w-4 h-4 fill-current" />
              Enter Arena
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
