import { ArrowLeft, Check, Coins, Lock, Play, Swords } from 'lucide-react';
import { AI_PERSONALITIES } from '../game/ai';
import { ARENAS, BOSS_ENCOUNTERS, FIGHTERS, STORY_CHAPTERS } from '../game/data';
import { BossEncounter, PlayerProgress, StoryChapter } from '../game/types';
import { WarriorPortrait } from './WarriorPortrait';

interface ModeSelectModalProps {
  kind: 'story' | 'boss';
  progress: PlayerProgress;
  onBack: () => void;
  onPlayStory: (chapter: StoryChapter) => void;
  onPlayBoss: (boss: BossEncounter) => void;
  onSetDifficulty?: (difficulty: 'easy' | 'normal' | 'hard') => void;
}

export function ModeSelectModal({
  kind,
  progress,
  onBack,
  onPlayStory,
  onPlayBoss,
  onSetDifficulty,
}: ModeSelectModalProps) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#070609]/88 backdrop-blur-md p-4 sm:p-6">
      <div className="game-panel flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-sm animate-fade-in">
        <div className="flex items-center justify-between gap-4 border-b border-white/10 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="flex h-9 w-9 items-center justify-center rounded border border-white/15 text-[#f3eee3]/80 hover:border-[#d4a24c]/60 hover:text-[#f2cf84] transition-colors"
              aria-label="Back to menu"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold tracking-wide text-[#f7f2e8]">
                {kind === 'story' ? 'Story Mode' : 'Boss Battles'}
              </h2>
              <p className="text-xs text-[#e6dfd2]/65">
                {kind === 'story'
                  ? `Chapters completed: ${progress.storyCompleted} / ${STORY_CHAPTERS.length}`
                  : `Bosses defeated: ${progress.bossesDefeated.length} / ${BOSS_ENCOUNTERS.length}`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 sm:gap-4">
            {kind === 'boss' && BOSS_ENCOUNTERS.length > 0 && (
              <button
                type="button"
                onClick={() => onPlayBoss(BOSS_ENCOUNTERS[0])}
                className="inline-flex items-center gap-1.5 rounded border border-[#d4a24c]/55 bg-[#d4a24c]/18 px-3 py-1.5 text-xs font-bold text-[#f2cf84] hover:bg-[#d4a24c]/30 transition-colors whitespace-nowrap"
              >
                <Swords className="w-3.5 h-3.5" />
                Start Boss Rush ({BOSS_ENCOUNTERS.length})
              </button>
            )}
            {kind === 'story' && onSetDifficulty && (
              <div className="flex items-center gap-1 rounded border border-white/15 bg-black/50 p-0.5 text-xs">
                {(['easy', 'normal', 'hard'] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => onSetDifficulty(d)}
                    className={`rounded px-2.5 py-1 capitalize whitespace-nowrap transition-colors ${
                      progress.aiDifficulty === d
                        ? 'bg-[#d4a24c] text-[#0a090c] font-bold'
                        : 'text-[#f3eee3]/70 hover:text-[#f3eee3]'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            )}
            <div className="inline-flex items-center gap-1.5 text-sm font-bold tabular-nums text-[#f2cf84]">
              <Coins className="w-4 h-4" />
              {progress.coins}
            </div>
          </div>
        </div>

        <div className="shadow-scroll overflow-y-auto p-5 sm:p-6 space-y-3">
          {kind === 'story' && (
            <div className="mb-3 rounded-lg border border-white/10 bg-[#0d0b10] px-4 py-4">
              <div className="relative flex items-start justify-between gap-2 overflow-x-auto pb-1">
                {/* Connecting golden campaign trail line */}
                <div className="pointer-events-none absolute top-[18px] left-7 right-7 h-[2px] bg-white/12" />
                <div
                  className="pointer-events-none absolute top-[18px] left-7 h-[2px] bg-gradient-to-r from-[#5ec9a8] via-[#d4a24c] to-[#d4a24c] transition-all duration-300"
                  style={{
                    width: `${Math.min(100, (Math.max(0, progress.storyCompleted) / Math.max(1, STORY_CHAPTERS.length - 1)) * 100) * 0.86}%`,
                  }}
                />
                {STORY_CHAPTERS.map((ch) => {
                  const unlocked = ch.chapter <= progress.storyCompleted + 1;
                  const cleared = ch.chapter <= progress.storyCompleted;
                  const current = unlocked && !cleared;
                  return (
                    <button
                      key={ch.chapter}
                      type="button"
                      disabled={!unlocked}
                      onClick={() => unlocked && onPlayStory(ch)}
                      className={`group relative z-10 flex min-w-[82px] flex-1 flex-col items-center text-center transition-opacity ${
                        unlocked ? 'cursor-pointer' : 'cursor-not-allowed opacity-50'
                      }`}
                    >
                      <span
                        className={`flex h-9 w-9 items-center justify-center rounded-full border-2 text-xs font-extrabold transition-transform group-hover:scale-105 ${
                          cleared
                            ? 'border-[#5ec9a8] bg-[#142823] text-[#5ec9a8]'
                            : current
                            ? 'border-[#f2cf84] bg-[#2a1f12] text-[#f2cf84] shadow-[0_0_16px_rgba(242,207,132,0.45)]'
                            : 'border-white/20 bg-[#121016] text-white/45'
                        }`}
                      >
                        {cleared ? <Check className="w-4 h-4" /> : unlocked ? ch.chapter : <Lock className="w-3.5 h-3.5" />}
                      </span>
                      <span className="mt-1.5 text-[10px] font-bold tracking-wide text-[#f7f2e8]/90 leading-tight">
                        {ch.realm}
                      </span>
                      <span className="text-[9px] text-[#e6dfd2]/50">
                        {cleared ? 'Cleared' : current ? 'Active' : 'Locked'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {kind === 'story'
            ? STORY_CHAPTERS.map((ch) => {
                const unlocked = ch.chapter <= progress.storyCompleted + 1;
                const cleared = ch.chapter <= progress.storyCompleted;
                const enemy = FIGHTERS[ch.enemyId];
                const arena = ARENAS[ch.arenaId];
                const profile = AI_PERSONALITIES[ch.enemyId];
                const effectiveDiff = ch.difficulty === 'boss' ? 'boss' : progress.aiDifficulty;

                return (
                  <div
                    key={ch.chapter}
                    className={`relative overflow-hidden flex flex-col sm:flex-row sm:items-center gap-4 rounded-lg border p-4 transition-colors ${
                      unlocked
                        ? 'border-white/15 bg-[#0d0b10] hover:border-[#d4a24c]/65'
                        : 'border-white/5 bg-[#0a090d]/70 opacity-65'
                    }`}
                  >
                    <img
                      src={ch.artworkUrl}
                      alt=""
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-28 transition-opacity duration-300"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0d0b10]/95 via-[#0d0b10]/82 to-[#0d0b10]/90" />

                    <div className="relative z-10 shrink-0">
                      <WarriorPortrait fighterId={ch.enemyId} size={72} />
                    </div>

                    <div className="relative z-10 flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#d4a24c]">
                        <span className="font-semibold">Chapter {ch.chapter}</span>
                        <span aria-hidden="true">·</span>
                        <span>{ch.realm}</span>
                        <span aria-hidden="true">·</span>
                        <span className="capitalize">{effectiveDiff}</span>
                        {cleared && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1 text-[#5ec9a8]">
                              <Check className="w-3 h-3" /> Cleared
                            </span>
                          </>
                        )}
                      </div>
                      <h3 className="mt-0.5 font-display text-lg font-bold text-[#f7f2e8]">
                        {ch.title}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-[#e6dfd2]/80">
                        {ch.synopsis}
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[11px] tabular-nums">
                        <span className="text-[#f2cf84]">Reward: {ch.rewardCoins} Coins</span>
                        <span className="text-[#e6dfd2]/65">
                          Opponent: {enemy.name} ({profile.label})
                        </span>
                        {ch.unlocksFighter && (
                          <span className="text-[#5ec9a8]">Unlocks {FIGHTERS[ch.unlocksFighter].name}</span>
                        )}
                        {ch.unlocksArena && (
                          <span className="text-[#d9c2ff]">Unlocks {ARENAS[ch.unlocksArena].name}</span>
                        )}
                      </div>
                    </div>

                    <div className="relative z-10 shrink-0">
                      {unlocked ? (
                        <button
                          type="button"
                          onClick={() => onPlayStory(ch)}
                          className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded bg-[#d4a24c] px-5 py-2.5 text-xs font-bold text-[#0a090c] hover:bg-[#f2cf84] transition-colors whitespace-nowrap shadow-[0_4px_16px_rgba(212,162,76,0.28)]"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          {cleared ? 'Replay Chapter' : 'Begin Chapter'}
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs text-[#f3eee3]/50">
                          <Lock className="w-3.5 h-3.5" /> Locked
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            : BOSS_ENCOUNTERS.map((boss) => {
                const defeated = progress.bossesDefeated.includes(boss.id);
                const arena = ARENAS[boss.arenaId];
                const profile = AI_PERSONALITIES[boss.bossId];

                return (
                  <div
                    key={boss.id}
                    className="relative overflow-hidden flex flex-col sm:flex-row sm:items-center gap-4 rounded-lg border border-[#d4a24c]/30 bg-[#0d0b10] p-4 hover:border-[#d4a24c]/70 transition-colors"
                  >
                    <img
                      src={boss.artworkUrl}
                      alt=""
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-32"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0d0b10]/95 via-[#0d0b10]/80 to-[#0d0b10]/90" />

                    <div className="relative z-10 shrink-0">
                      {boss.customPortraitUrl ? (
                        <img
                          src={boss.customPortraitUrl}
                          alt={boss.name}
                          className="h-[82px] w-[82px] rounded-md object-cover object-top border border-[#d4a24c]/55 shadow-[0_0_18px_rgba(212,162,76,0.2)]"
                        />
                      ) : (
                        <WarriorPortrait fighterId={boss.bossId} size={82} />
                      )}
                    </div>

                    <div className="relative z-10 flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#d4a24c]">
                        {boss.factionLabel && (
                          <span className="rounded border border-[#d4a24c]/45 bg-[#d4a24c]/15 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#f2cf84]">
                            {boss.factionLabel}
                          </span>
                        )}
                        <span>{arena.name}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#e6dfd2]/75">{profile.label}</span>
                        {boss.musicTheme && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="capitalize text-[#a8d8ff]">{boss.musicTheme.replace('boss_', '')} Theme</span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">Reward: {boss.rewardCoins}g{boss.xpReward ? ` · ${boss.xpReward} XP` : ''}</span>
                        {defeated && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1 text-[#5ec9a8]">
                              <Check className="w-3 h-3" /> Defeated
                            </span>
                          </>
                        )}
                      </div>
                      <h3 className="mt-0.5 font-display text-lg font-bold text-[#f7f2e8]">
                        {boss.name}
                      </h3>
                      <p className="text-xs text-[#f3eee3]/65">{boss.title}</p>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#e6dfd2]/80">
                        {boss.description}
                      </p>
                      <p className="mt-1 text-[11px] text-[#f2cf84]/85">
                        {boss.phaseNote}
                      </p>
                    </div>

                    <div className="relative z-10 shrink-0">
                      <button
                        type="button"
                        onClick={() => onPlayBoss(boss)}
                        className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded bg-[#c43b3b] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#d9504a] transition-colors whitespace-nowrap shadow-[0_4px_16px_rgba(196,59,59,0.3)]"
                      >
                        <Swords className="w-3.5 h-3.5" />
                        Challenge
                      </button>
                    </div>
                  </div>
                );
              })}
        </div>
      </div>
    </div>
  );
}
