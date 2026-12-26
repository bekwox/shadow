import { ArrowRight, Coins, Home, Play, RefreshCw, RotateCcw, Settings, Smartphone, Trophy, WifiOff } from 'lucide-react';
import { ARENAS, FIGHTERS, KEY_ART, STORY_CHAPTERS } from '../game/data';
import { HudSnapshot } from '../game/types';

interface FightOverlayProps {
  hud: HudSnapshot;
  touchMode: 'auto' | 'on' | 'off';
  rematchWaiting?: boolean;
  onCycleTouchMode: () => void;
  onOpenSettings: () => void;
  onResume: () => void;
  onRestart: () => void;
  onNextLevel: () => void;
  onReturnLobby?: () => void;
  onRetryConnection?: () => void;
  onQuitMenu: () => void;
}

export function FightOverlay({
  hud,
  touchMode,
  rematchWaiting = false,
  onCycleTouchMode,
  onOpenSettings,
  onResume,
  onRestart,
  onNextLevel,
  onReturnLobby,
  onRetryConnection,
  onQuitMenu,
}: FightOverlayProps) {
  // Active online match disconnect / reconnect overlay (never declare a fake victory while disconnected)
  if (
    hud.isOnlineMp &&
    hud.phase !== 'match_end' &&
    hud.onlineConnectionPhase &&
    hud.onlineConnectionPhase !== 'connected'
  ) {
    const isRetrying =
      hud.onlineConnectionPhase === 'reconnecting' ||
      hud.onlineConnectionPhase === 'connecting' ||
      hud.onlineConnectionPhase === 'signaling';
    const isClosed = hud.onlineConnectionPhase === 'closed';
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/82 backdrop-blur-sm p-4">
        <div className="game-panel w-full max-w-md rounded-sm border border-[#e07a3f]/50 bg-[#0d0a10]/95 p-6 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#e07a3f]/50 bg-[#2a150e]">
            {isRetrying ? (
              <RefreshCw className="h-6 w-6 text-[#f2cf84] animate-spin" />
            ) : (
              <WifiOff className="h-6 w-6 text-[#ff8b78]" />
            )}
          </div>
          <div>
            <h2 className="font-display text-2xl font-extrabold uppercase tracking-wider text-[#faf4e8]">
              {isClosed
                ? 'Room Closed'
                : isRetrying
                ? 'Connection Lost — Reconnecting'
                : 'Connection Lost'}
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[#e6dfd2]/75">
              {isClosed
                ? 'The match room was closed. Return to the lobby or menu.'
                : 'Combat and the round timer are paused until both players reconnect. No victory is declared while disconnected.'}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
            {!isClosed && onRetryConnection && (
              <button
                type="button"
                onClick={onRetryConnection}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded bg-[#d4a24c] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-[#0a090c] hover:bg-[#f2cf84] transition-colors whitespace-nowrap"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Retry Connection
              </button>
            )}
            {onReturnLobby && (
              <button
                type="button"
                onClick={onReturnLobby}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded border border-[#7ce6ff]/45 bg-[#102430]/80 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-[#9deaff] hover:bg-[#173546] transition-colors whitespace-nowrap"
              >
                Lobby
              </button>
            )}
            <button
              type="button"
              onClick={onQuitMenu}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-[#e6dfd2] hover:bg-white/10 transition-colors whitespace-nowrap"
            >
              <Home className="h-3.5 w-3.5" />
              Menu
            </button>
          </div>
        </div>
      </div>
    );
  }
  // Dramatic Boss Entrance Cinema Letterbox Sequence
  const isBossEntrance =
    hud.phase === 'intro' &&
    hud.isBossFight &&
    hud.round === 1 &&
    hud.bannerText &&
    hud.bannerText !== 'Fight!';

  if (isBossEntrance) {
    return (
      <div className="pointer-events-none fixed inset-0 z-25 flex flex-col justify-between overflow-hidden">
        {/* Top Letterbox Bar */}
        <div
          aria-hidden="true"
          className="animate-letterbox origin-top h-[13vh] w-full bg-gradient-to-b from-black via-black/95 to-black/75 border-b border-[#c43b3b]/45"
        />

        {/* Center Boss Name & Crimson Ink-Slash Reveal */}
        <div className="flex flex-col items-center justify-center px-6 text-center">
          <p className="text-[11px] sm:text-xs font-bold tracking-[0.42em] text-[#ff7666] uppercase drop-shadow-[0_2px_10px_rgba(0,0,0,0.98)]">
            Boss Encounter
          </p>
          <div className="animate-boss-reveal mt-1.5 font-display text-4xl sm:text-6xl lg:text-7xl font-extrabold uppercase text-[#faf4e8] drop-shadow-[0_6px_34px_rgba(224,62,54,0.65)]">
            {hud.bannerText}
          </div>
          <div className="animate-slash-line mt-2 h-[2px] w-64 sm:w-96 bg-gradient-to-r from-transparent via-[#ff5a52] to-transparent" />
          {hud.bannerSubtext && (
            <div className="mt-2 font-display text-sm sm:text-xl font-semibold tracking-[0.26em] text-[#f2cf84] uppercase drop-shadow-[0_2px_12px_rgba(0,0,0,0.98)]">
              {hud.bannerSubtext}
            </div>
          )}
        </div>

        {/* Bottom Letterbox Bar */}
        <div
          aria-hidden="true"
          className="animate-letterbox origin-bottom h-[13vh] w-full bg-gradient-to-t from-black via-black/95 to-black/75 border-t border-[#c43b3b]/45"
        />
      </div>
    );
  }

  // Dramatic Round / Fight / KO banner
  if ((hud.phase === 'intro' || hud.phase === 'round_end') && hud.bannerText) {
    return (
      <div className="pointer-events-none fixed inset-0 z-25 flex flex-col items-center justify-center">
        <div className="animate-banner-pop text-center px-6 py-4">
          <div className="font-display text-5xl sm:text-7xl font-extrabold tracking-widest text-[#f2cf84] drop-shadow-[0_6px_30px_rgba(0,0,0,0.95)]">
            {hud.bannerText}
          </div>
          {hud.bannerSubtext && (
            <div className="mt-2 font-display text-lg sm:text-2xl tracking-[0.16em] text-[#f3eee3]/90 drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)]">
              {hud.bannerSubtext}
            </div>
          )}
        </div>
      </div>
    );
  }

  // Pause Menu
  if (hud.phase === 'paused') {
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/74 backdrop-blur-sm p-4">
        <div className="game-panel w-full max-w-md rounded-sm p-6 animate-fade-in">
          <h2 className="font-display text-2xl font-bold text-[#f7f2e8] text-center tracking-wider uppercase">
            Paused
          </h2>
          <p className="mt-1 text-center text-xs text-[#e6dfd2]/65">
            {hud.playerName} vs {hud.enemyName} · {ARENAS[hud.arenaId].name}
          </p>

          <div className="mt-5 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onResume}
              className="btn-gold-sheen inline-flex items-center justify-center gap-2 rounded bg-[#d4a24c] px-5 py-3 text-sm font-bold text-[#0a090c] hover:bg-[#f2cf84] transition-colors"
            >
              <Play className="w-4 h-4 fill-current" />
              Resume
            </button>
            <button
              type="button"
              onClick={onRestart}
              className="inline-flex items-center justify-center gap-2 rounded border border-white/20 bg-white/5 px-5 py-2.5 text-sm font-semibold text-[#f3eee3] hover:bg-white/10 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              Restart Match
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              className="inline-flex items-center justify-center gap-2 rounded border border-[#d4a24c]/35 bg-[#d4a24c]/10 px-5 py-2.5 text-xs font-semibold text-[#f2cf84] hover:bg-[#d4a24c]/20 transition-colors"
            >
              <Settings className="w-4 h-4" />
              Audio, Graphics &amp; Controls
            </button>
            <button
              type="button"
              onClick={onCycleTouchMode}
              className="inline-flex items-center justify-center gap-2 rounded border border-white/15 bg-black/40 px-5 py-2.5 text-xs font-medium text-[#e6dfd2]/85 hover:border-[#d4a24c]/50 transition-colors"
            >
              <Smartphone className="w-4 h-4" />
              Touch Controls: <span className="capitalize text-[#f2cf84]">{touchMode}</span>
            </button>
            <button
              type="button"
              onClick={onQuitMenu}
              className="inline-flex items-center justify-center gap-2 rounded border border-white/10 px-5 py-2.5 text-sm font-medium text-[#e6dfd2]/75 hover:bg-white/5 transition-colors"
            >
              <Home className="w-4 h-4" />
              Main Menu
            </button>
          </div>

          <div className="mt-5 border-t border-white/10 pt-4 text-[11px] text-[#e6dfd2]/65 grid grid-cols-2 gap-y-1.5">
            <span>A / D: Move (double-tap run)</span>
            <span>W: Jump</span>
            <span>S: Crouch (evades highs)</span>
            <span>Space: Block / Timed Parry</span>
            <span>J: Punch (3-hit chain)</span>
            <span>K: Heavy / Low Sweep</span>
            <span>U: Kick / Air Kick</span>
            <span>I: Heavy Kick</span>
            <span className="text-[#7ce6ff]">Shift / E: Shadow Dodge</span>
            <span className="text-[#e8b8ff]">Q / F: Shadow Form</span>
            <span className="col-span-2 text-[#f2cf84]">L: Special Attack (at full energy meter)</span>
          </div>
        </div>
      </div>
    );
  }

  // Victory / Defeat Match End Screen with Full-Bleed Key Art Splash
  if (hud.phase === 'match_end' && hud.summary) {
    const s = hud.summary;
    const isPvp = Boolean(s.isMultiplayer || s.mode === 'local_mp' || s.mode === 'online_mp');
    const localPlayerWon =
      s.mode === 'online_mp' && hud.onlineRole === 'guest'
        ? s.winnerSide === 'enemy'
        : s.won;
    const winnerLabel =
      s.winnerSide === 'enemy'
        ? s.enemyName
        : s.playerName ?? hud.playerName;

    const totalCoins = s.coinsEarned + s.bonusCoins;
    const isArena = s.mode === 'survival';
    const storyChapter =
      s.mode === 'story' && hud.chapterNumber
        ? STORY_CHAPTERS.find((c) => c.chapter === hud.chapterNumber)
        : undefined;
    const isChapterComplete = Boolean(s.won && storyChapter);

    const splashArt = localPlayerWon
      ? s.mode === 'boss'
        ? KEY_ART.dragonBoss
        : KEY_ART.victory
      : KEY_ART.defeat;

    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center overflow-hidden p-4">
        {/* Full-bleed atmospheric victory / defeat artwork behind the result frame */}
        <img
          src={splashArt}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-55 animate-ken-burns"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background: s.won
              ? 'radial-gradient(ellipse at center, rgba(10,16,28,0.45) 0%, rgba(5,5,9,0.92) 85%)'
              : 'radial-gradient(ellipse at center, rgba(28,8,10,0.48) 0%, rgba(5,5,9,0.94) 85%)',
          }}
        />

        <div className="game-panel relative z-10 overflow-hidden w-full max-w-xl rounded-sm animate-fade-in">
          <div className="relative z-10 p-6 sm:p-7">
            <div className="text-center">
              <p className="text-xs font-semibold tracking-[0.22em] text-[#d4a24c] uppercase">
                {isPvp
                  ? `${s.friendlyMatch ? 'Friendly Match' : s.mode === 'online_mp' ? 'Online 1v1' : 'Local 1v1'} · ${s.roundsWon} – ${s.roundsLost}`
                  : isArena
                  ? `Shadow Arena · Wave ${s.waveReached}`
                  : s.mode === 'tournament'
                  ? `Shadow Tournament · Round ${hud.tournamentRound ?? 1}/3`
                  : isChapterComplete && storyChapter
                  ? `Chapter ${storyChapter.chapter} Complete · ${storyChapter.title}`
                  : `${s.roundsWon} – ${s.roundsLost} Rounds`}
              </p>
              <h2
                className={`mt-1 font-display text-4xl sm:text-5xl font-extrabold tracking-wider uppercase ${
                  localPlayerWon
                    ? 'text-[#f2cf84] drop-shadow-[0_4px_24px_rgba(242,207,132,0.45)]'
                    : 'text-[#ff6e5e] drop-shadow-[0_4px_24px_rgba(224,62,54,0.5)]'
                }`}
              >
                {s.mode === 'local_mp'
                  ? `${winnerLabel} Wins`
                  : s.mode === 'online_mp'
                  ? localPlayerWon
                    ? 'Victory'
                    : 'Defeat'
                  : isArena
                  ? 'Arena Ended'
                  : s.mode === 'tournament' && s.tournamentChampion
                  ? 'Champion!'
                  : isChapterComplete
                  ? storyChapter?.chapter === 5
                    ? 'World Restored'
                    : 'Chapter Cleared'
                  : s.won
                  ? 'Victory'
                  : 'Defeat'}
              </h2>
              <p className="mt-1 text-sm text-[#e6dfd2]/85">
                {isPvp
                  ? `${s.playerName ?? hud.playerName} vs ${s.enemyName} · Best of 3`
                  : isArena
                  ? `Fallen on Wave ${s.waveReached} against ${s.enemyName}`
                  : s.won
                  ? `Defeated ${s.enemyName}`
                  : `Fallen against ${s.enemyName}`}
              </p>

              {isArena && s.isNewRecord && (
                <div className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold tracking-wider text-[#f2cf84] uppercase">
                  <Trophy className="w-3.5 h-3.5" />
                  New Wave Record
                </div>
              )}
            </div>

            {isChapterComplete && storyChapter && (
              <p className="mt-4 rounded-md border border-[#d4a24c]/25 bg-black/55 px-4 py-3 text-center text-xs sm:text-sm italic leading-relaxed text-[#f3eee3]/90">
                {storyChapter.epilogueText}
              </p>
            )}

            {s.leveledUp && (
              <div className="mt-3 flex justify-center">
                <span className="inline-flex items-center gap-1.5 rounded border border-[#7ce6ff]/60 bg-[#102c3d]/90 px-3 py-1 text-xs font-extrabold tracking-widest uppercase text-[#a3eeff] shadow-[0_0_20px_rgba(124,230,255,0.28)]">
                  Level Up! Now Lv.{s.newLevel}
                </span>
              </div>
            )}

            {!isPvp ? (
              <div className={`mt-5 grid gap-3 border-y border-white/12 py-4 text-center tabular-nums ${isArena ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-2 sm:grid-cols-4'}`}>
                {isArena && (
                  <>
                    <div>
                      <div className="text-xs text-[#e6dfd2]/55">Waves Cleared</div>
                      <div className="mt-0.5 font-display text-xl font-bold text-[#f2cf84]">
                        {s.wavesCleared ?? 0}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-[#e6dfd2]/55">Arena Score</div>
                      <div className="mt-0.5 font-display text-xl font-bold text-[#f7f2e8]">
                        {s.arenaScore ?? 0}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-[#e6dfd2]/55">Damage Dealt</div>
                      <div className="mt-0.5 font-display text-xl font-bold text-[#ff7b6b]">
                        {s.damageDealt}
                      </div>
                    </div>
                  </>
                )}
                <div>
                  <div className="text-xs text-[#e6dfd2]/55">Coins Earned</div>
                  <div className="mt-0.5 inline-flex items-center gap-1 font-display text-xl font-bold text-[#f2cf84]">
                    <Coins className="w-4 h-4" />+{totalCoins}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[#e6dfd2]/55">XP Earned</div>
                  <div className="mt-0.5 font-display text-xl font-bold text-[#7ce6ff]">
                    +{s.xpEarned ?? 0}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[#e6dfd2]/55">Max Combo</div>
                  <div className="mt-0.5 font-display text-xl font-bold text-[#f7f2e8]">
                    {s.maxCombo}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[#e6dfd2]/55">Parries</div>
                  <div className="mt-0.5 font-display text-xl font-bold text-[#5ec9a8]">
                    {s.parries}
                  </div>
                </div>
                {((s.dodges ?? 0) > 0 || (s.shadowForms ?? 0) > 0) && (
                  <div className="col-span-2 sm:col-span-4 flex items-center justify-center gap-4 pt-1 text-[11px] text-[#e6dfd2]/70">
                    <span>Dodges: <strong className="text-[#7ce6ff]">{s.dodges ?? 0}</strong></span>
                    <span>Shadow Forms: <strong className="text-[#e8b8ff]">{s.shadowForms ?? 0}</strong></span>
                  </div>
                )}
              </div>
            ) : (
              <div className="mt-5 grid grid-cols-3 gap-3 border-y border-white/12 py-4 text-center tabular-nums">
                <div>
                  <div className="text-xs text-[#e6dfd2]/55">Score</div>
                  <div className="mt-0.5 font-display text-xl font-bold text-[#f2cf84]">
                    {s.roundsWon} – {s.roundsLost}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[#e6dfd2]/55">Best Combo</div>
                  <div className="mt-0.5 font-display text-xl font-bold text-[#7ce6ff]">
                    {s.maxCombo}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[#e6dfd2]/55">Parries</div>
                  <div className="mt-0.5 font-display text-xl font-bold text-[#5ec9a8]">
                    {s.parries}
                  </div>
                </div>
              </div>
            )}

            {!isPvp && (s.newlyUnlockedFighters.length > 0 || s.newlyUnlockedArenas.length > 0) && (
              <div className="mt-4 rounded-md border border-[#5ec9a8]/35 bg-[#5ec9a8]/12 px-4 py-3 text-xs text-[#d6fff0]">
                <div className="font-semibold text-[#5ec9a8]">New Unlocks</div>
                <ul className="mt-1 space-y-0.5">
                  {s.newlyUnlockedFighters.map((fid) => (
                    <li key={fid}>Warrior unlocked: <strong>{FIGHTERS[fid].name}</strong></li>
                  ))}
                  {s.newlyUnlockedArenas.map((aid) => (
                    <li key={aid}>Realm unlocked: <strong>{ARENAS[aid].name}</strong></li>
                  ))}
                </ul>
              </div>
            )}

            <div className="mt-6 flex flex-col sm:flex-row gap-2.5">
              {!isPvp && s.won && s.hasNextLevel && (
                <button
                  type="button"
                  onClick={onNextLevel}
                  className="btn-gold-sheen flex-1 inline-flex items-center justify-center gap-2 rounded bg-[#d4a24c] px-5 py-3 text-sm font-bold text-[#0a090c] hover:bg-[#f2cf84] transition-colors whitespace-nowrap"
                >
                  {isChapterComplete
                    ? 'Next Chapter'
                    : s.mode === 'tournament'
                    ? 'Next Round'
                    : 'Next Battle'}
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                disabled={rematchWaiting}
                onClick={onRestart}
                className={`flex-1 inline-flex items-center justify-center gap-2 rounded px-5 py-3 text-sm font-bold transition-colors whitespace-nowrap disabled:opacity-60 ${
                  !isPvp && s.won && s.hasNextLevel
                    ? 'border border-white/20 bg-white/5 text-[#f3eee3] hover:bg-white/10'
                    : 'btn-gold-sheen bg-[#d4a24c] text-[#0a090c] hover:bg-[#f2cf84]'
                }`}
              >
                <RotateCcw className="w-4 h-4" />
                {isPvp
                  ? rematchWaiting
                    ? 'Waiting for Opponent...'
                    : 'Rematch'
                  : isArena
                  ? 'Restart Arena'
                  : 'Restart'}
              </button>
              {isPvp && onReturnLobby && s.mode === 'online_mp' && (
                <button
                  type="button"
                  onClick={onReturnLobby}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded border border-[#7ce6ff]/40 bg-[#102430]/80 px-5 py-3 text-sm font-semibold text-[#9deaff] hover:bg-[#173546] transition-colors whitespace-nowrap"
                >
                  Lobby
                </button>
              )}
              <button
                type="button"
                onClick={onQuitMenu}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded border border-white/15 bg-black/50 px-5 py-3 text-sm font-semibold text-[#e6dfd2]/85 hover:bg-white/5 transition-colors whitespace-nowrap"
              >
                <Home className="w-4 h-4" />
                Menu
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
