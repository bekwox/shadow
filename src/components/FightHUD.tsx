import { Pause, Volume2, VolumeX } from 'lucide-react';
import { HudSnapshot, TrainingBehavior } from '../game/types';
import { WarriorPortrait } from './WarriorPortrait';

interface FightHUDProps {
  hud: HudSnapshot;
  muted: boolean;
  onToggleMute: () => void;
  onTogglePause: () => void;
  onTrainingBehavior: (b: TrainingBehavior) => void;
  onTrainingDifficulty: (d: 'easy' | 'normal' | 'hard') => void;
  onTrainingToggleHp: () => void;
  onTrainingToggleEnergy: () => void;
}

const OCTAGON_CLIP = 'polygon(28% 0%, 72% 0%, 100% 28%, 100% 72%, 72% 100%, 28% 100%, 0% 72%, 0% 28%)';

export function FightHUD({
  hud,
  muted,
  onToggleMute,
  onTogglePause,
  onTrainingBehavior,
  onTrainingDifficulty,
  onTrainingToggleHp,
  onTrainingToggleEnergy,
}: FightHUDProps) {
  const pPct = Math.max(0, Math.min(100, (hud.playerHp / hud.playerMaxHp) * 100));
  const pGhostPct = Math.max(0, Math.min(100, (hud.playerDisplayHp / hud.playerMaxHp) * 100));
  const pEnergyPct = Math.max(0, Math.min(100, (hud.playerEnergy / hud.playerMaxEnergy) * 100));

  const ePct = Math.max(0, Math.min(100, (hud.enemyHp / hud.enemyMaxHp) * 100));
  const eGhostPct = Math.max(0, Math.min(100, (hud.enemyDisplayHp / hud.enemyMaxHp) * 100));
  const eEnergyPct = Math.max(0, Math.min(100, (hud.enemyEnergy / hud.enemyMaxEnergy) * 100));

  const specialReady = hud.playerEnergy >= hud.playerMaxEnergy;

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-20 px-2 pt-[max(0.5rem,env(safe-area-inset-top))] sm:px-5 sm:pt-3">
      <div className="mx-auto flex max-w-6xl items-center gap-1.5 sm:gap-2.5">
        {/* Player Forged-Gold Octagonal Portrait + Cyan-Gold Beveled Bars */}
        <div className="flex flex-1 min-w-0 items-center gap-0">
          <div
            className="relative z-10 shrink-0 p-[3px] bg-gradient-to-br from-[#f2cf84] via-[#48beff] to-[#6e4a1c] shadow-[0_6px_24px_rgba(0,0,0,0.94),0_0_20px_rgba(72,190,255,0.34)]"
            style={{ clipPath: OCTAGON_CLIP }}
          >
            <div className="bg-[#09080c] p-[2px]" style={{ clipPath: OCTAGON_CLIP }}>
              <WarriorPortrait
                fighterId={hud.playerId}
                size={54}
                className="sm:w-[68px] sm:h-[68px]"
              />
            </div>
          </div>

          <div className="-ml-3 flex-1 min-w-0">
            {/* Name & HP */}
            <div className="mb-0.5 flex items-baseline justify-between gap-1 pl-4 pr-1">
              <span className="font-display text-[11px] sm:text-sm md:text-base font-extrabold uppercase tracking-[0.11em] text-[#faf4e8] drop-shadow-[0_2px_6px_rgba(0,0,0,0.98)] truncate">
                {hud.playerName}
              </span>
              <span className="text-[10px] sm:text-xs font-bold tabular-nums text-[#f2cf84] drop-shadow-[0_1px_4px_rgba(0,0,0,0.98)] shrink-0">
                {hud.playerHp}
              </span>
            </div>

            {/* Beveled Tapered Forged-Bronze Health Bar */}
            <div className="relative h-4 sm:h-[22px] w-full overflow-hidden rounded-r-sm border-2 border-[#d4a24c]/90 bg-[#08070b]/95 shadow-[0_6px_18px_rgba(0,0,0,0.86),inset_0_2px_6px_rgba(0,0,0,0.95)] -skew-x-[18deg]">
              <div
                className="absolute inset-y-0 left-0 bg-[#ffe9b5]/92 transition-all duration-150"
                style={{ width: `${pGhostPct}%` }}
              />
              <div
                className="absolute inset-y-0 left-0 bg-gradient-to-r from-[#0e6f9e] via-[#3eaee8] to-[#8ee7ff] shadow-[inset_0_2px_0_rgba(255,255,255,0.55)]"
                style={{ width: `${pPct}%` }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-25"
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(90deg, transparent 0, transparent 24%, rgba(0,0,0,0.9) 24%, rgba(0,0,0,0.9) 25%)',
                }}
              />
              <div className="pointer-events-none absolute inset-x-0 top-0 h-[42%] bg-gradient-to-b from-white/30 to-transparent" />
            </div>

            {/* Energy Meter + Slanted Round Win Diamonds */}
            <div className="mt-1 flex items-center justify-between gap-2 pl-3.5 pr-0.5">
              <div className="relative h-2 sm:h-2.5 flex-1 max-w-[240px] overflow-hidden rounded-sm border border-[#d4a24c]/50 bg-black/90 -skew-x-[18deg]">
                <div
                  className={`h-full transition-all duration-100 ${specialReady ? 'animate-ready-shimmer' : ''}`}
                  style={{
                    width: `${pEnergyPct}%`,
                    background: specialReady
                      ? `linear-gradient(90deg, #f2cf84, #ffffff)`
                      : `linear-gradient(90deg, #6e4a1c, ${hud.playerAccent})`,
                  }}
                />
              </div>

              {hud.mode !== 'survival' && hud.mode !== 'training' && (
                <div className="flex items-center gap-1.5 shrink-0" aria-label={`Player rounds won: ${hud.playerRounds}`}>
                  {[0, 1].map((i) => (
                    <span
                      key={i}
                      className={`block h-2.5 w-3.5 sm:h-3 sm:w-4 -skew-x-[22deg] border ${
                        i < hud.playerRounds
                          ? 'border-[#fff2c2] bg-gradient-to-b from-[#7ce6ff] to-[#1a72a8] shadow-[0_0_10px_rgba(72,190,255,0.9)]'
                          : 'border-[#d4a24c]/45 bg-[#120d0f]/85'
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>

            {specialReady && (
              <div className="mt-0.5 pl-3.5 text-[10px] font-bold tracking-[0.14em] text-[#f2cf84] uppercase drop-shadow-[0_1px_4px_rgba(0,0,0,0.98)]">
                <span className="hidden lg:inline">Special Ready · L</span>
                <span className="lg:hidden">Special Ready · SP</span>
              </div>
            )}

            {hud.playerCombo >= 2 && (
              <div className="mt-1 pl-3.5 font-display text-lg sm:text-2xl font-extrabold tracking-wide text-[#8ee7ff] drop-shadow-[0_3px_12px_rgba(0,0,0,0.98)] tabular-nums">
                {hud.playerCombo} Hits
              </div>
            )}
          </div>
        </div>

        {/* Center Countdown Timer + Circular Engraved Pause Control */}
        <div className="flex flex-col items-center shrink-0 px-0.5 sm:px-2">
          <div className="font-display text-2xl sm:text-4xl font-extrabold leading-none tabular-nums text-[#f2cf84] drop-shadow-[0_3px_12px_rgba(0,0,0,0.98)]">
            {hud.mode === 'training' ? '∞' : hud.timer}
          </div>
          <div className="mt-1 pointer-events-auto flex items-center gap-1.5">
            {!hud.isOnlineMp && (
              <button
                type="button"
                onClick={onTogglePause}
                aria-label="Pause game"
                className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full border-2 border-[#d4a24c]/80 bg-gradient-to-b from-[#2b262d] to-[#0e0c12] text-[#f3eee3] shadow-[0_4px_14px_rgba(0,0,0,0.8)] hover:border-[#f2cf84] hover:text-[#f2cf84] transition-colors"
              >
                <Pause className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-current" />
              </button>
            )}
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              className="hidden sm:flex h-7 w-7 items-center justify-center rounded-full border border-white/22 bg-black/70 text-[#f3eee3]/85 hover:border-[#d4a24c]/70 hover:text-[#f2cf84] transition-colors"
            >
              {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            </button>
          </div>
          <div className="mt-0.5 text-[9px] sm:text-[10px] font-bold uppercase tracking-[0.16em] text-[#f2cf84]/92 drop-shadow-[0_1px_4px_rgba(0,0,0,0.98)] whitespace-nowrap">
            {hud.mode === 'survival'
              ? `Wave ${hud.survivalWave}`
              : hud.mode === 'training'
              ? 'Training'
              : hud.mode === 'tournament'
              ? `Round ${hud.tournamentRound ?? 1}/3`
              : hud.isOnlineMp
              ? `${hud.friendlyMatch ? 'Friendly' : 'Online 1v1'} · Rd ${hud.round}`
              : hud.isLocalMp
              ? `${hud.friendlyMatch ? 'Friendly' : 'Local 1v1'} · Rd ${hud.round}`
              : `Round ${hud.round}`}
          </div>
          {hud.isOnlineMp && (
            <div className="mt-0.5 flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider text-[#7ae6cb] drop-shadow-[0_1px_4px_rgba(0,0,0,0.98)]">
              <span
                className={`inline-block h-1.5 w-1.5 rounded-full ${
                  hud.onlineConnectionPhase === 'connected'
                    ? 'bg-[#7ae6cb]'
                    : hud.onlineConnectionPhase === 'reconnecting'
                    ? 'bg-[#f2cf84] animate-pulse'
                    : 'bg-[#ff6e5e]'
                }`}
              />
              <span>
                {hud.onlineConnectionPhase === 'connected'
                  ? hud.onlinePingMs !== null && hud.onlinePingMs !== undefined
                    ? `${hud.onlinePingMs} ms`
                    : 'P2P Live'
                  : hud.onlineConnectionPhase === 'reconnecting'
                  ? 'Reconnecting'
                  : hud.onlineConnectionPhase ?? 'Offline'}
              </span>
            </div>
          )}
        </div>

        {/* Enemy Crimson Beveled Bars + Forged-Gold Octagonal Portrait */}
        <div className="flex flex-1 min-w-0 items-center gap-0">
          <div className="-mr-3 flex-1 min-w-0">
            <div className="mb-0.5 flex items-baseline justify-between gap-1 pl-1 pr-4">
              <span className="text-[10px] sm:text-xs font-bold tabular-nums text-[#f2cf84] drop-shadow-[0_1px_4px_rgba(0,0,0,0.98)] shrink-0">
                {hud.enemyHp}
              </span>
              <span className="font-display text-[11px] sm:text-sm md:text-base font-extrabold uppercase tracking-[0.11em] text-[#faf4e8] drop-shadow-[0_2px_6px_rgba(0,0,0,0.98)] truncate">
                {hud.enemyName}
              </span>
            </div>

            <div
              className={`relative h-4 sm:h-[22px] w-full overflow-hidden rounded-l-sm border-2 bg-[#08070b]/95 shadow-[0_6px_18px_rgba(0,0,0,0.86),inset_0_2px_6px_rgba(0,0,0,0.95)] skew-x-[18deg] transition-colors ${
                hud.isBossFight && hud.bossPhase === 3
                  ? 'border-[#ff5a52] shadow-[0_0_22px_rgba(224,62,54,0.75)]'
                  : hud.isBossFight && hud.bossPhase === 2
                  ? 'border-[#c886ff] shadow-[0_0_20px_rgba(185,130,232,0.62)]'
                  : 'border-[#d4a24c]/90'
              }`}
            >
              <div
                className="absolute inset-y-0 right-0 bg-[#ffe9b5]/92 transition-all duration-150"
                style={{ width: `${eGhostPct}%` }}
              />
              <div
                className="absolute inset-y-0 right-0 bg-gradient-to-l from-[#a61b1b] via-[#e04832] to-[#f4bd4f] shadow-[inset_0_2px_0_rgba(255,250,225,0.5)]"
                style={{ width: `${ePct}%` }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-25"
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(90deg, transparent 0, transparent 24%, rgba(0,0,0,0.9) 24%, rgba(0,0,0,0.9) 25%)',
                }}
              />
              <div className="pointer-events-none absolute inset-x-0 top-0 h-[42%] bg-gradient-to-b from-white/30 to-transparent" />
            </div>

            <div className="mt-1 flex items-center justify-between gap-2 pl-0.5 pr-3.5">
              {hud.mode !== 'survival' && hud.mode !== 'training' ? (
                <div className="flex items-center gap-1.5 shrink-0" aria-label={`Opponent rounds won: ${hud.enemyRounds}`}>
                  {[0, 1].map((i) => (
                    <span
                      key={i}
                      className={`block h-2.5 w-3.5 sm:h-3 sm:w-4 skew-x-[22deg] border ${
                        i < hud.enemyRounds
                          ? 'border-[#ffd0be] bg-gradient-to-b from-[#ff6a52] to-[#941920] shadow-[0_0_10px_rgba(240,72,58,0.92)]'
                          : 'border-[#d4a24c]/45 bg-[#120d0f]/85'
                      }`}
                    />
                  ))}
                </div>
              ) : (
                <div />
              )}

              <div className="relative h-2 sm:h-2.5 flex-1 max-w-[240px] overflow-hidden rounded-sm border border-[#d4a24c]/50 bg-black/90 skew-x-[18deg]">
                <div
                  className="h-full ml-auto transition-all duration-100"
                  style={{
                    width: `${eEnergyPct}%`,
                    background: `linear-gradient(270deg, #521f28, ${hud.enemyAccent})`,
                  }}
                />
              </div>
            </div>

            <div className="mt-0.5 flex items-center justify-end gap-1.5 pr-3.5 text-[10px] tracking-wide text-[#f3eee3]/85 drop-shadow-[0_1px_4px_rgba(0,0,0,0.98)]">
              <span className="hidden sm:inline truncate">{hud.enemyArchetypeLabel}</span>
              <span className="hidden sm:inline" aria-hidden="true">·</span>
              <span
                className={`capitalize whitespace-nowrap font-bold ${
                  hud.isBossFight && hud.bossPhase === 3
                    ? 'text-[#ff7b7b]'
                    : hud.isBossFight && hud.bossPhase === 2
                    ? 'text-[#d4adff]'
                    : hud.isBossFight
                    ? 'text-[#f2cf84]'
                    : 'text-[#ffd092]'
                }`}
              >
                {hud.isBossFight
                  ? hud.bossPhase === 3
                    ? 'Final Phase'
                    : hud.bossPhase === 2
                    ? 'Phase II'
                    : 'Boss'
                  : hud.isLocalMp || hud.isOnlineMp
                  ? 'Player 2'
                  : hud.aiDifficultyLabel}
              </span>
            </div>

            {hud.enemyCombo >= 2 && (
              <div className="mt-0.5 pr-3.5 text-right font-display text-lg sm:text-2xl font-extrabold tracking-wide text-[#ff8b78] drop-shadow-[0_3px_12px_rgba(0,0,0,0.98)] tabular-nums">
                {hud.enemyCombo} Hits
              </div>
            )}
          </div>

          <div
            className={`relative z-10 shrink-0 p-[3px] shadow-[0_6px_24px_rgba(0,0,0,0.94)] ${
              hud.isBossFight
                ? 'bg-gradient-to-bl from-[#f2cf84] via-[#e03e36] to-[#521414] shadow-[0_6px_24px_rgba(0,0,0,0.94),0_0_24px_rgba(224,62,54,0.48)]'
                : 'bg-gradient-to-bl from-[#f2cf84] via-[#d95f4a] to-[#52221a] shadow-[0_6px_24px_rgba(0,0,0,0.94),0_0_18px_rgba(224,90,72,0.34)]'
            }`}
            style={{ clipPath: OCTAGON_CLIP }}
          >
            <div className="bg-[#09080c] p-[2px]" style={{ clipPath: OCTAGON_CLIP }}>
              <WarriorPortrait
                fighterId={hud.enemyId}
                size={54}
                className="sm:w-[68px] sm:h-[68px] -scale-x-100"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Training Mode Compact Toolbar */}
      {hud.mode === 'training' && (
        <div className="pointer-events-auto mx-auto mt-2 flex w-fit flex-wrap items-center justify-center gap-1.5 rounded-md border border-[#d4a24c]/30 bg-black/80 px-2.5 py-1.5 backdrop-blur-sm text-xs">
          <span className="text-[#f3eee3]/55 mr-1">AI:</span>
          {(['passive', 'guard', 'spar', 'aggressive'] as TrainingBehavior[]).map((b) => (
            <button
              key={b}
              type="button"
              onClick={() => onTrainingBehavior(b)}
              className={`rounded px-2 py-0.5 capitalize whitespace-nowrap transition-colors ${
                hud.trainingBehavior === b
                  ? 'bg-[#d4a24c] text-[#0a090c] font-semibold'
                  : 'text-[#f3eee3]/75 hover:bg-white/10'
              }`}
            >
              {b}
            </button>
          ))}
          <span className="mx-1 text-white/20">|</span>
          <span className="text-[#f3eee3]/55 mr-0.5">Level:</span>
          {(['easy', 'normal', 'hard'] as const).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => onTrainingDifficulty(d)}
              className={`rounded px-2 py-0.5 capitalize whitespace-nowrap transition-colors ${
                hud.trainingDifficulty === d
                  ? 'bg-[#d4a24c] text-[#0a090c] font-semibold'
                  : 'text-[#f3eee3]/75 hover:bg-white/10'
              }`}
            >
              {d}
            </button>
          ))}
          <span className="mx-1 text-white/20">|</span>
          <button
            type="button"
            onClick={onTrainingToggleHp}
            className={`rounded px-2 py-0.5 whitespace-nowrap transition-colors ${
              hud.trainingInfiniteHp
                ? 'bg-[#3e9c85] text-[#0a090c] font-semibold'
                : 'text-[#f3eee3]/75 hover:bg-white/10'
            }`}
          >
            Infinite HP
          </button>
          <button
            type="button"
            onClick={onTrainingToggleEnergy}
            className={`rounded px-2 py-0.5 whitespace-nowrap transition-colors ${
              hud.trainingInfiniteEnergy
                ? 'bg-[#d4a24c] text-[#0a090c] font-semibold'
                : 'text-[#f3eee3]/75 hover:bg-white/10'
            }`}
          >
            Max Energy
          </button>
        </div>
      )}

      {/* Subtle Unboxed Desktop Keybind Strip */}
      <div className="hidden lg:flex fixed bottom-3 left-1/2 -translate-x-1/2 items-center gap-3 text-[10px] tracking-[0.12em] uppercase text-[#f3eee3]/55 drop-shadow-[0_1px_4px_rgba(0,0,0,0.98)] whitespace-nowrap">
        {hud.isLocalMp ? (
          <>
            <span className="text-[#7ce6ff]/80">P1: A/D Move · W Jump · S Crouch · J Light · K Heavy · L Special · Space Block</span>
            <span>|</span>
            <span className="text-[#ff8b78]/85">P2: Arrows · Num 1 Light · Num 2 Heavy · Num 3 Special · Num 0 Block</span>
          </>
        ) : (
          <>
            <span>A/D Move</span>
            <span>·</span>
            <span>W Jump</span>
            <span>·</span>
            <span>S Crouch</span>
            <span>·</span>
            <span>J Punch</span>
            <span>·</span>
            <span>K Heavy</span>
            <span>·</span>
            <span>U Kick</span>
            <span>·</span>
            <span>I Hvy Kick</span>
            <span>·</span>
            <span>L Special</span>
            <span>·</span>
            <span>Space Block</span>
          </>
        )}
      </div>
    </div>
  );
}
