import { ArrowLeft, Check, Coins, Lock } from 'lucide-react';
import { ARENA_ARTWORK, ARENA_LIST } from '../game/data';
import { ArenaId, PlayerProgress } from '../game/types';

interface ArenaSelectModalProps {
  progress: PlayerProgress;
  onBack: () => void;
  onSelectArena: (id: ArenaId) => void;
  onUnlockArena: (id: ArenaId) => void;
}

export function ArenaSelectModal({
  progress,
  onBack,
  onSelectArena,
  onUnlockArena,
}: ArenaSelectModalProps) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#060509]/88 backdrop-blur-md p-4 sm:p-6">
      <div className="game-panel flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-sm animate-fade-in">
        <div className="flex items-center justify-between gap-4 border-b border-[#d4a24c]/22 bg-black/30 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="flex h-9 w-9 items-center justify-center rounded-sm border border-[#d4a24c]/30 text-[#f3eee3]/85 hover:border-[#f2cf84] hover:text-[#f2cf84] transition-colors"
              aria-label="Back to menu"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold tracking-[0.08em] text-[#faf4e8] uppercase">
                Battlefields
              </h2>
              <p className="text-[11px] tracking-wider text-[#d4a24c]/85 uppercase tabular-nums">
                {progress.unlockedArenas.length} / {ARENA_LIST.length} Realms Unlocked
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-1.5 text-sm font-bold tabular-nums text-[#f2cf84]">
            <Coins className="w-4 h-4" />
            {progress.coins}
          </div>
        </div>

        <div className="shadow-scroll overflow-y-auto p-5 sm:p-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {ARENA_LIST.map((arena) => {
              const unlocked = progress.unlockedArenas.includes(arena.id);
              const selected = progress.selectedArena === arena.id;
              const canAfford = progress.coins >= arena.unlockCost;

              return (
                <div
                  key={arena.id}
                  className={`flex flex-col overflow-hidden rounded-lg border transition-colors ${
                    selected
                      ? 'border-[#d4a24c] bg-[#1a161e]'
                      : 'border-white/10 bg-[#0d0b10] hover:border-white/25'
                  }`}
                >
                  <div className="relative aspect-[2/1] w-full overflow-hidden bg-black">
                    <img
                      src={ARENA_ARTWORK[arena.id]}
                      alt={arena.name}
                      className="h-full w-full object-cover"
                    />
                    {!unlocked && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/55">
                        <Lock className="w-6 h-6 text-[#f3eee3]/80" />
                      </div>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-display text-base font-bold text-[#f7f2e8]">
                          {arena.name}
                        </h3>
                        {selected && (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#5ec9a8] shrink-0">
                            <Check className="w-3.5 h-3.5" />
                            Active
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#d4a24c]">{arena.subtitle}</p>
                      <p className="mt-2 text-xs leading-relaxed text-[#e6dfd2]/70">
                        {arena.lore}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-end">
                      {unlocked ? (
                        <button
                          type="button"
                          onClick={() => onSelectArena(arena.id)}
                          disabled={selected}
                          className={`rounded px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                            selected
                              ? 'bg-white/10 text-[#f3eee3]/50 cursor-default'
                              : 'bg-[#d4a24c] text-[#0a090c] hover:bg-[#f2cf84]'
                          }`}
                        >
                          {selected ? 'Selected' : 'Use Arena'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onUnlockArena(arena.id)}
                          disabled={!canAfford}
                          className={`inline-flex items-center gap-1.5 rounded px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap tabular-nums ${
                            canAfford
                              ? 'bg-[#d4a24c] text-[#0a090c] hover:bg-[#f2cf84]'
                              : 'bg-white/10 text-[#f3eee3]/45 cursor-not-allowed'
                          }`}
                        >
                          <Lock className="w-3 h-3" />
                          Unlock · {arena.unlockCost}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
