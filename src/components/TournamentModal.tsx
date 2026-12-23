import { Check, Coins, Play, Swords, Trophy, X } from 'lucide-react';
import { ARENA_ARTWORK, ARENAS } from '../game/data';
import { TOURNAMENT_BRACKET } from '../game/equipment';
import { PlayerProgress } from '../game/types';
import { WarriorPortrait } from './WarriorPortrait';

interface TournamentModalProps {
  progress: PlayerProgress;
  onClose: () => void;
  onStartRound: (round: number) => void;
}

export function TournamentModal({ progress, onClose, onStartRound }: TournamentModalProps) {
  const currentRound = Math.max(1, Math.min(3, progress.tournamentRound || 1));
  const activeEntry = TOURNAMENT_BRACKET.find((b) => b.round === currentRound) ?? TOURNAMENT_BRACKET[0];

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/82 backdrop-blur-sm p-3 sm:p-6">
      <div className="game-panel flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-sm animate-fade-in">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[#d4a24c]/60 bg-[#d4a24c]/15 text-[#f2cf84]">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold tracking-wider text-[#f7f2e8]">
                Shadow Tournament
              </h2>
              <p className="text-xs text-[#e6dfd2]/65">
                Three-round championship bracket · Titles Won:{' '}
                <strong className="text-[#f2cf84]">{progress.tournamentTitles}</strong>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close tournament modal"
            className="flex h-9 w-9 items-center justify-center rounded border border-white/15 bg-black/40 text-[#e6dfd2]/80 hover:border-[#d4a24c]/60 hover:text-[#f2cf84]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {TOURNAMENT_BRACKET.map((entry) => {
              const cleared = entry.round < currentRound;
              const isCurrent = entry.round === currentRound;
              const arena = ARENAS[entry.arenaId];

              return (
                <div
                  key={entry.round}
                  className={`relative overflow-hidden rounded-lg border p-4 transition-all ${
                    isCurrent
                      ? 'border-[#d4a24c] bg-[#1e1712] shadow-[0_0_26px_rgba(212,162,76,0.22)]'
                      : cleared
                      ? 'border-[#5ec9a8]/45 bg-[#111917]'
                      : 'border-white/12 bg-black/50 opacity-75'
                  }`}
                >
                  <img
                    src={ARENA_ARTWORK[entry.arenaId]}
                    alt=""
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-18"
                  />
                  <div className="relative z-10 flex flex-col h-full">
                    <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-widest">
                      <span className={isCurrent ? 'text-[#f2cf84]' : cleared ? 'text-[#5ec9a8]' : 'text-[#e6dfd2]/50'}>
                        Match {entry.round} · {entry.label}
                      </span>
                      {cleared && (
                        <span className="inline-flex items-center gap-0.5 text-[#5ec9a8]">
                          <Check className="w-3.5 h-3.5" /> Cleared
                        </span>
                      )}
                    </div>

                    <div className="mt-4 flex items-center gap-3">
                      <WarriorPortrait
                        fighterId={entry.enemyId}
                        size={62}
                        className="rounded-full border-2 border-[#d4a24c]/60"
                      />
                      <div className="min-w-0">
                        <div className="font-display text-sm font-bold text-[#f7f2e8] truncate">
                          {entry.enemyName}
                        </div>
                        <div className="text-[11px] text-[#e6dfd2]/70 truncate">{arena.name}</div>
                        <div className="mt-0.5 text-[10px] uppercase tracking-wider font-semibold text-[#ff9d6a]">
                          {entry.difficulty}
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-xs">
                      <span className="text-[#e6dfd2]/65">Prize Purse</span>
                      <span className="inline-flex items-center gap-1 font-bold text-[#f2cf84] tabular-nums">
                        <Coins className="w-3.5 h-3.5" />+{entry.rewardCoins}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onStartRound(entry.round)}
                      className={`mt-3 inline-flex items-center justify-center gap-1.5 rounded px-4 py-2 text-xs font-bold transition-colors ${
                        isCurrent
                          ? 'btn-gold-sheen bg-[#d4a24c] text-[#0a090c] hover:bg-[#f2cf84]'
                          : 'border border-white/15 bg-black/50 text-[#f3eee3]/85 hover:border-[#d4a24c]/60 hover:text-[#f2cf84]'
                      }`}
                    >
                      {isCurrent ? (
                        <>
                          <Play className="w-3.5 h-3.5 fill-current" />
                          Enter Match
                        </>
                      ) : (
                        <>
                          <Swords className="w-3.5 h-3.5" />
                          {cleared ? 'Replay Round' : 'Challenge'}
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-5 flex flex-col sm:flex-row items-center justify-between gap-3 rounded-lg border border-[#d4a24c]/30 bg-black/45 px-5 py-4">
            <div className="text-center sm:text-left">
              <div className="text-xs font-semibold uppercase tracking-widest text-[#d4a24c]">
                Next Up · {activeEntry.label}
              </div>
              <div className="text-sm text-[#f7f2e8]">
                Face <strong>{activeEntry.enemyName}</strong> at {ARENAS[activeEntry.arenaId].name}. Winning the Semifinal unlocks Frozen Mountains.
              </div>
            </div>
            <button
              type="button"
              onClick={() => onStartRound(activeEntry.round)}
              className="btn-gold-sheen shrink-0 inline-flex items-center gap-2 rounded bg-[#d4a24c] px-6 py-2.5 text-sm font-bold text-[#0a090c] hover:bg-[#f2cf84]"
            >
              <Play className="w-4 h-4 fill-current" />
              Fight Round {activeEntry.round}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
