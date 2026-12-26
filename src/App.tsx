/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { ArenaHubModal } from './components/ArenaHubModal';
import { ArenaSelectModal } from './components/ArenaSelectModal';
import { DualTouchControls } from './components/DualTouchControls';
import { EquipmentModal } from './components/EquipmentModal';
import { FightHUD } from './components/FightHUD';
import { FightOverlay } from './components/FightOverlay';
import { ModeSelectModal } from './components/ModeSelectModal';
import { MultiplayerModal } from './components/MultiplayerModal';
import { RosterForgeModal } from './components/RosterForgeModal';
import { SettingsModal } from './components/SettingsModal';
import { StoryCinematicModal } from './components/StoryCinematicModal';
import { TitleScreen } from './components/TitleScreen';
import { TouchControls } from './components/TouchControls';
import { TournamentModal } from './components/TournamentModal';
import { soundEngine } from './game/audio';
import {
  OnlineMultiplayerSession,
  OnlineSessionSnapshot,
} from './game/multiplayer/onlineSession';
import { clearRoomIdFromUrl, getRoomIdFromUrl } from './game/multiplayer/validation';
import {
  getFirebaseConfigStatus,
  getMissingFirebaseEnvKeys,
  isFirebaseRtdbConfigured,
  isTurnRelayConfigured,
} from './game/multiplayer/firebaseConfig';
import {
  ARENAS,
  BOSS_ENCOUNTERS,
  FIGHTERS,
  getUpgradeCost,
  STORY_CHAPTERS,
  UPGRADE_DEFS,
} from './game/data';
import { ShadowCombatEngine } from './game/engine';
import {
  CHALLENGE_DEFS,
  EQUIPMENT_MAP,
  getEquipmentUpgradeCost,
  TOURNAMENT_BRACKET,
} from './game/equipment';
import {
  applyXpGain,
  COLLECTION_MILESTONES,
  DAILY_CHALLENGES,
  getMilestoneProgress,
  getTodayUtcKey,
} from './game/catalog/progression';
import { ENEMY_ROSTER, SURVIVAL_ENEMY_ORDER } from './game/catalog/enemies';
import { loadProgress, resetProgress, saveProgress } from './game/storage';
import {
  AbilityId,
  AppScreen,
  ArenaId,
  BossEncounter,
  EnemyTemplate,
  EquipmentId,
  EquipmentSlot,
  FighterId,
  GraphicsQuality,
  HudSnapshot,
  InputState,
  MatchSummary,
  PlayerProgress,
  StoryChapter,
  TrainingBehavior,
  UpgradeLevels,
  WeaponItemId,
} from './game/types';
import { ABILITY_CATALOG, getWeaponUpgradeCost, WEAPON_MAP } from './game/weapons';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<ShadowCombatEngine | null>(null);

  const [progress, setProgress] = useState<PlayerProgress>(() => loadProgress());
  const [screen, setScreen] = useState<AppScreen>('title');
  const [rosterInitialTab, setRosterInitialTab] = useState<'weapons' | 'abilities' | 'upgrades' | 'warriors' | 'bestiary'>('weapons');
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [showPauseSettings, setShowPauseSettings] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [fullscreenSupported, setFullscreenSupported] = useState(false);
  const [engineError, setEngineError] = useState<string | null>(null);
  const [pendingIntro, setPendingIntro] = useState<
    | { kind: 'story'; chapter: StoryChapter }
    | { kind: 'boss'; boss: BossEncounter }
    | null
  >(null);

  // Multiplayer session & UI state
  const mpSessionRef = useRef<OnlineMultiplayerSession | null>(null);
  const lastStartedOnlineRoomRef = useRef<string | null>(null);
  const [inviteRoomCode, setInviteRoomCode] = useState<string>('');
  const [rematchWaiting, setRematchWaiting] = useState(false);
  const [onlineState, setOnlineState] = useState<OnlineSessionSnapshot>(() => {
    const configStatus = getFirebaseConfigStatus();
    return {
      phase: configStatus.configured ? 'idle' : 'unconfigured',
      role: null,
      roomId: null,
      inviteUrl: '',
      room: null,
      pingMs: null,
      error: null,
      statusMessage: configStatus.configured ? null : configStatus.summary,
      authUid: null,
      dataChannelOpen: false,
      turnConfigured: isTurnRelayConfigured(),
      missingEnvKeys: getMissingFirebaseEnvKeys(),
      configStatus,
    };
  });

  // Sync audio mute & volume settings immediately on load/change
  useEffect(() => {
    soundEngine.setMusicVolume(progress.musicVolume);
    soundEngine.setSfxVolume(progress.sfxVolume);
    soundEngine.setMuted(progress.muted);
  }, [progress.muted, progress.musicVolume, progress.sfxVolume]);

  // Start menu soundtrack cleanly on first user interaction (browser autoplay policy)
  useEffect(() => {
    const onFirstGesture = () => {
      soundEngine.unlock();
      window.removeEventListener('pointerdown', onFirstGesture);
      window.removeEventListener('keydown', onFirstGesture);
    };
    window.addEventListener('pointerdown', onFirstGesture, { passive: true });
    window.addEventListener('keydown', onFirstGesture, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', onFirstGesture);
      window.removeEventListener('keydown', onFirstGesture);
    };
  }, []);

  // Track browser fullscreen state safely
  useEffect(() => {
    const supported =
      typeof document !== 'undefined' &&
      Boolean(document.fullscreenEnabled && document.documentElement.requestFullscreen);
    setFullscreenSupported(supported);
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Ensure pause settings sub-modal closes if player resumes via Esc/P
  useEffect(() => {
    if (hud?.phase !== 'paused' && showPauseSettings) {
      setShowPauseSettings(false);
    }
  }, [hud?.phase, showPauseSettings]);

  // Detect touch-capable or narrow viewport for default mobile controls
  useEffect(() => {
    const check = () => {
      const hasTouch =
        typeof window !== 'undefined' &&
        ('ontouchstart' in window || navigator.maxTouchPoints > 0 || window.innerWidth < 900);
      setIsTouchDevice(hasTouch);
    };
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  const persist = useCallback((updater: (prev: PlayerProgress) => PlayerProgress) => {
    setProgress((prev) => {
      const next = updater(prev);
      saveProgress(next);
      engineRef.current?.updateProgress(next);
      return next;
    });
  }, []);

  // Handle match completion rewards, XP/leveling, bestiary & daily tracking
  const handleMatchComplete = useCallback(
    (summary: MatchSummary) => {
      let didLevelUp = false;
      let resultingLevel = 1;
      persist((prev) => {
        const totalCoins = summary.coinsEarned + summary.bonusCoins;
        const unlockedFighters = Array.from(
          new Set([...prev.unlockedFighters, ...summary.newlyUnlockedFighters])
        );
        const unlockedArenas = Array.from(
          new Set([...prev.unlockedArenas, ...summary.newlyUnlockedArenas])
        );
        const bossesDefeated = summary.bossDefeatedId
          ? Array.from(new Set([...prev.bossesDefeated, summary.bossDefeatedId]))
          : prev.bossesDefeated;
        const storyCompleted = summary.chapterCompleted
          ? Math.max(prev.storyCompleted, summary.chapterCompleted)
          : prev.storyCompleted;
        const isArena = summary.mode === 'survival';
        const cleared = summary.wavesCleared ?? 0;
        const survivalBestWave = isArena
          ? Math.max(prev.survivalBestWave, cleared)
          : prev.survivalBestWave;
        const arenaBestScore = isArena
          ? Math.max(prev.arenaBestScore, summary.arenaScore ?? 0)
          : prev.arenaBestScore;
        const arenaTotalRuns = prev.arenaTotalRuns + (isArena ? 1 : 0);
        const arenaTotalKills = prev.arenaTotalKills + (isArena ? cleared : 0);
        const arenaBestCombo = isArena
          ? Math.max(prev.arenaBestCombo, summary.maxCombo)
          : prev.arenaBestCombo;
        const arenaTotalParries = prev.arenaTotalParries + (isArena ? summary.parries : 0);

        let tournamentRound = prev.tournamentRound;
        let tournamentTitles = prev.tournamentTitles;
        if (summary.mode === 'tournament' && summary.won) {
          if (summary.tournamentChampion) {
            tournamentTitles += 1;
            tournamentRound = 1;
          } else if (summary.tournamentRoundWon) {
            tournamentRound = Math.min(3, summary.tournamentRoundWon + 1);
          }
        }

        const prevStats = prev.challengeStats ?? {
          matchesWon: 0,
          combosHit: 0,
          parriesLanded: 0,
          wavesClearedMax: 0,
          bossesSlain: 0,
          tournamentsWon: 0,
        };
        const challengeStats = {
          matchesWon: prevStats.matchesWon + (summary.won ? 1 : 0),
          combosHit: Math.max(prevStats.combosHit, summary.maxCombo),
          parriesLanded: prevStats.parriesLanded + summary.parries,
          wavesClearedMax: Math.max(prevStats.wavesClearedMax, survivalBestWave),
          bossesSlain: bossesDefeated.length,
          tournamentsWon: tournamentTitles,
        };

        // Bestiary defeat count tracking
        const enemiesDefeated = { ...(prev.enemiesDefeated ?? {}) };
        if (summary.won && summary.enemyTemplateId) {
          enemiesDefeated[summary.enemyTemplateId] =
            (enemiesDefeated[summary.enemyTemplateId] ?? 0) + 1;
        }
        if (isArena && cleared > 0) {
          const pool = SURVIVAL_ENEMY_ORDER.length > 0 ? SURVIVAL_ENEMY_ORDER : ENEMY_ROSTER;
          for (let w = 0; w < cleared; w++) {
            if ((w + 1) % 3 !== 0) {
              const tpl = pool[w % pool.length];
              enemiesDefeated[tpl.id] = (enemiesDefeated[tpl.id] ?? 0) + 1;
            }
          }
        }

        // Daily challenge UTC reset & accumulation
        const today = getTodayUtcKey();
        const sameDay = prev.dailyDate === today;
        const prevDaily = sameDay
          ? prev.dailyStats
          : { dailyWins: 0, dailyCombos: 0, dailyParries: 0, dailyKills: 0 };
        const dailyStats = {
          dailyWins: prevDaily.dailyWins + (summary.won ? 1 : 0),
          dailyCombos: prevDaily.dailyCombos + (summary.maxCombo >= 3 ? 1 : 0),
          dailyParries: prevDaily.dailyParries + summary.parries,
          dailyKills: prevDaily.dailyKills + (isArena ? cleared : summary.won ? 1 : 0),
        };
        const claimedDailies = sameDay ? prev.claimedDailies : [];

        const matchXp = summary.xpEarned ?? (summary.won ? 70 : 20);
        const fighterXp = { ...(prev.fighterXp ?? {}) };
        fighterXp[prev.selectedFighter] = (fighterXp[prev.selectedFighter] ?? 0) + matchXp;
        const fighterWins = { ...(prev.fighterWins ?? {}) };
        if (summary.won) {
          fighterWins[prev.selectedFighter] = (fighterWins[prev.selectedFighter] ?? 0) + 1;
        }

        const baseNext: PlayerProgress = {
          ...prev,
          coins: prev.coins + totalCoins,
          unlockedFighters,
          unlockedArenas,
          bossesDefeated,
          storyCompleted,
          enemiesDefeated,
          fighterXp,
          fighterWins,
          dailyDate: today,
          dailyStats,
          claimedDailies,
          survivalBestWave,
          arenaBestScore,
          arenaTotalRuns,
          arenaTotalKills,
          arenaBestCombo,
          arenaTotalParries,
          tournamentRound,
          tournamentTitles,
          challengeStats,
          totalWins: prev.totalWins + (summary.won ? 1 : 0),
          totalMatches: prev.totalMatches + 1,
        };

        const xpGain = applyXpGain(baseNext, matchXp);
        didLevelUp = xpGain.leveledUp;
        resultingLevel = xpGain.next.level;
        return xpGain.next;
      });

      if (didLevelUp) {
        setHud((prevHud) =>
          prevHud && prevHud.summary
            ? {
                ...prevHud,
                summary: { ...prevHud.summary, leveledUp: true, newLevel: resultingLevel },
              }
            : prevHud
        );
      }
    },
    [persist]
  );

  // Mount live game engine once with safe error handling
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let engine: ShadowCombatEngine | null = null;
    try {
      engine = new ShadowCombatEngine(
        canvas,
        loadProgress(),
        (snapshot) => setHud(snapshot),
        handleMatchComplete
      );
      engineRef.current = engine;
      setEngineError(null);
      soundEngine.setMusicMode('menu');
    } catch (err) {
      console.error('[Shadow Legends] Failed to initialize game engine:', err);
      setEngineError('Your browser could not initialize the 2D combat canvas. Please reload or try another browser tab.');
    }

    return () => {
      soundEngine.stopMusic();
      engine?.destroy();
      engineRef.current = null;
    };
  }, [handleMatchComplete]);

  // Launch synchronized Online 1v1 match for both Host and Guest
  const launchOnlineMatchFromRoom = useCallback(
    (room: NonNullable<OnlineSessionSnapshot['room']>, role: 'host' | 'guest') => {
      if (!engineRef.current) return;
      setRematchWaiting(false);
      engineRef.current.startMatch({
        mode: 'online_mp',
        playerId: room.host.fighterId,
        enemyId: room.guest?.fighterId ?? 'draven',
        playerNameOverride: room.host.name,
        enemyNameOverride: room.guest?.name ?? 'Player 2',
        arenaId: room.arenaId,
        difficulty: 'normal',
        enemyHpScale: 1,
        enemyPowerScale: 1,
        onlineRole: role,
        onlineRoomId: room.roomId,
        friendlyMatch: room.matchType === 'friendly',
      });
      engineRef.current.setOnlineStatus(
        mpSessionRef.current?.getSnapshot().phase ?? 'connected',
        mpSessionRef.current?.getSnapshot().pingMs ?? null
      );
      setScreen('playing');
    },
    []
  );

  // Initialize real Firebase RTDB + WebRTC session once & inspect ?room= invite param
  useEffect(() => {
    const inviteCode = getRoomIdFromUrl();
    if (inviteCode) {
      setInviteRoomCode(inviteCode);
      setScreen('multiplayer');
    }

    const session = new OnlineMultiplayerSession({
      onStateChange: (snapshot) => {
        setOnlineState(snapshot);
        engineRef.current?.setOnlineStatus(snapshot.phase, snapshot.pingMs);
        if (
          snapshot.room &&
          snapshot.role &&
          snapshot.room.status === 'playing' &&
          snapshot.room.guest
        ) {
          const matchKey = `${snapshot.room.roomId}:${snapshot.room.matchSeq ?? 0}:${snapshot.room.host.fighterId}:${snapshot.room.guest.fighterId}:${snapshot.room.arenaId}`;
          if (lastStartedOnlineRoomRef.current !== matchKey) {
            lastStartedOnlineRoomRef.current = matchKey;
            launchOnlineMatchFromRoom(snapshot.room, snapshot.role);
          }
        }
        if (snapshot.room && snapshot.room.status === 'lobby') {
          lastStartedOnlineRoomRef.current = null;
        }
      },
      onRemoteInput: (packet) => {
        engineRef.current?.setRemoteInput(packet);
      },
      onRemoteSnapshot: (snap) => {
        engineRef.current?.applyNetworkSnapshot(snap);
      },
      onRematchStart: (arenaId, hostFighter, guestFighter) => {
        const cur = session.getSnapshot();
        if (!cur.room || !cur.role) return;
        const nextSeq = cur.room.matchSeq ?? 0;
        const matchKey = `${cur.room.roomId}:${nextSeq}:${hostFighter}:${guestFighter}:${arenaId}`;
        if (lastStartedOnlineRoomRef.current === matchKey) return;
        lastStartedOnlineRoomRef.current = matchKey;
        const updatedRoom = {
          ...cur.room,
          arenaId,
          host: { ...cur.room.host, fighterId: hostFighter },
          guest: cur.room.guest ? { ...cur.room.guest, fighterId: guestFighter } : null,
          status: 'playing' as const,
        };
        launchOnlineMatchFromRoom(updatedRoom, cur.role);
      },
      onReturnLobby: () => {
        lastStartedOnlineRoomRef.current = null;
        setRematchWaiting(false);
        setHud(null);
        engineRef.current?.setDemoMode();
        setScreen('multiplayer');
      },
      onPeerLeft: () => {
        lastStartedOnlineRoomRef.current = null;
        setRematchWaiting(false);
      },
    });
    mpSessionRef.current = session;

    return () => {
      session.destroy();
      mpSessionRef.current = null;
    };
  }, [launchOnlineMatchFromRoom]);

  // Attach engine WebRTC outgoing callbacks whenever engine & session exist
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.setNetCallbacks({
      onSendInput: (packet) => mpSessionRef.current?.sendInput(packet),
      onSendSnapshot: (snapshot) => mpSessionRef.current?.sendSnapshot(snapshot),
    });
  }, [screen]);

  const handleToggleMute = useCallback(() => {
    soundEngine.unlock();
    persist((prev) => {
      const nextMuted = !prev.muted;
      soundEngine.setMuted(nextMuted);
      return { ...prev, muted: nextMuted };
    });
  }, [persist]);

  const handleChangeMusicVolume = useCallback(
    (v: number) => {
      soundEngine.unlock();
      const clamped = Math.max(0, Math.min(1, v));
      soundEngine.setMusicVolume(clamped);
      persist((prev) => ({
        ...prev,
        musicVolume: clamped,
        muted: clamped > 0 && prev.muted ? false : prev.muted,
      }));
    },
    [persist]
  );

  const handleChangeSfxVolume = useCallback(
    (v: number) => {
      soundEngine.unlock();
      const clamped = Math.max(0, Math.min(1, v));
      soundEngine.setSfxVolume(clamped);
      persist((prev) => ({
        ...prev,
        sfxVolume: clamped,
        muted: clamped > 0 && prev.muted ? false : prev.muted,
      }));
      soundEngine.playUiClick();
    },
    [persist]
  );

  const handleChangeGraphicsQuality = useCallback(
    (q: GraphicsQuality) => {
      soundEngine.playUiClick();
      persist((prev) => ({ ...prev, graphicsQuality: q }));
    },
    [persist]
  );

  const handleChangeTouchControls = useCallback(
    (m: 'auto' | 'on' | 'off') => {
      soundEngine.playUiClick();
      persist((prev) => ({ ...prev, showTouchControls: m }));
    },
    [persist]
  );

  const handleToggleFullscreen = useCallback(() => {
    soundEngine.playUiClick();
    if (typeof document === 'undefined') return;
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    } else {
      document.documentElement.requestFullscreen?.().catch(() => {});
    }
  }, []);

  const handleResetProgress = useCallback(() => {
    soundEngine.playUiClick();
    const fresh = resetProgress();
    soundEngine.setMuted(fresh.muted);
    soundEngine.setMusicVolume(fresh.musicVolume);
    soundEngine.setSfxVolume(fresh.sfxVolume);
    setProgress(fresh);
    engineRef.current?.updateProgress(fresh);
    setShowPauseSettings(false);
    setScreen('title');
    setHud(null);
    engineRef.current?.setDemoMode();
  }, []);

  const handleSetAiDifficulty = useCallback(
    (d: 'easy' | 'normal' | 'hard') => {
      soundEngine.playUiClick();
      engineRef.current?.setTrainingDifficulty(d);
      persist((prev) => ({ ...prev, aiDifficulty: d }));
    },
    [persist]
  );

  const handleRebindKey = useCallback(
    (action: string, code: string) => {
      soundEngine.playUiClick();
      persist((prev) => ({
        ...prev,
        keyBindings: {
          ...(prev.keyBindings ?? {}),
          [action]: [code],
        },
      }));
    },
    [persist]
  );

  const handleResetKeyBindings = useCallback(() => {
    soundEngine.playUiClick();
    persist((prev) => ({
      ...prev,
      keyBindings: undefined,
    }));
  }, [persist]);

  const launchStoryFight = useCallback(
    (ch: StoryChapter) => {
      soundEngine.playUiClick();
      setPendingIntro(null);
      engineRef.current?.startMatch({
        mode: 'story',
        playerId: progress.selectedFighter,
        enemyId: ch.enemyId,
        arenaId: ch.arenaId,
        difficulty: ch.difficulty === 'boss' ? 'boss' : progress.aiDifficulty,
        enemyHpScale: ch.enemyHpScale,
        enemyPowerScale: ch.enemyPowerScale,
        chapterNumber: ch.chapter,
      });
      setScreen('playing');
    },
    [progress.selectedFighter, progress.aiDifficulty]
  );

  const launchBossFight = useCallback(
    (boss: BossEncounter) => {
      soundEngine.playUiClick();
      setPendingIntro(null);
      engineRef.current?.startMatch({
        mode: 'boss',
        playerId: progress.selectedFighter,
        enemyId: boss.bossId,
        enemyNameOverride: boss.name,
        enemyTitleOverride: boss.title,
        bossMusicTheme: boss.musicTheme ?? 'boss',
        enemyWeaponOverride: boss.weaponOverride,
        enemyHeadgearOverride: boss.headgearOverride,
        enemyAccentOverride: boss.accentOverride,
        enemySecondaryOverride: boss.secondaryOverride,
        enemyEyeOverride: boss.eyeOverride,
        enemyHeightOverride: boss.heightOverride,
        enemyBulkOverride: boss.bulkOverride,
        enemyXpReward: boss.xpReward,
        enemyCoinReward: boss.rewardCoins,
        arenaId: boss.arenaId,
        difficulty: 'boss',
        enemyHpScale: boss.hpScale,
        enemyPowerScale: boss.powerScale,
        bossEncounterId: boss.id,
      });
      setScreen('playing');
    },
    [progress.selectedFighter]
  );

  const handleChallengeEnemy = useCallback(
    (enemy: EnemyTemplate) => {
      soundEngine.playUiClick();
      engineRef.current?.startMatch({
        mode: 'story',
        playerId: progress.selectedFighter,
        enemyId: enemy.baseArchetype,
        enemyNameOverride: enemy.name,
        enemyTitleOverride: enemy.title,
        enemyTemplateId: enemy.id,
        enemyWeaponOverride: enemy.weaponKind,
        enemyHeadgearOverride: enemy.headgear,
        enemyAccentOverride: enemy.accentColor,
        enemySecondaryOverride: enemy.secondaryGlow,
        enemyEyeOverride: enemy.eyeColor,
        enemyHeightOverride: enemy.heightScale,
        enemyBulkOverride: enemy.bulkScale,
        enemySpeedScale: enemy.speedScale,
        enemyDefenseScale: enemy.defenseScale,
        enemyAggressionOverride: enemy.aiAggression,
        enemyPersonalityOverride: enemy.aiPersonality,
        enemyBlockSkillOverride: enemy.blockSkill,
        enemyComboDriveOverride: enemy.comboDrive,
        enemyIsElite: Boolean(enemy.isElite),
        enemyCoinReward: enemy.rewardCoins,
        enemyXpReward: enemy.xpReward,
        arenaId: enemy.arenaId,
        difficulty: enemy.difficulty,
        enemyHpScale: enemy.hpScale,
        enemyPowerScale: enemy.powerScale,
      });
      setScreen('playing');
    },
    [progress.selectedFighter]
  );

  const handleStartStoryChapter = useCallback((ch: StoryChapter) => {
    soundEngine.playUiClick();
    setPendingIntro({ kind: 'story', chapter: ch });
    setScreen('story_intro');
  }, []);

  const handleStartBoss = useCallback((boss: BossEncounter) => {
    soundEngine.playUiClick();
    setPendingIntro({ kind: 'boss', boss });
    setScreen('story_intro');
  }, []);

  const handleStartSurvival = useCallback(() => {
    soundEngine.playUiClick();
    const firstEnemy = SURVIVAL_ENEMY_ORDER[0] ?? ENEMY_ROSTER[0];
    engineRef.current?.startMatch({
      mode: 'survival',
      playerId: progress.selectedFighter,
      enemyId: firstEnemy.baseArchetype,
      enemyNameOverride: firstEnemy.name,
      enemyTitleOverride: firstEnemy.title,
      enemyTemplateId: firstEnemy.id,
      enemyWeaponOverride: firstEnemy.weaponKind,
      enemyHeadgearOverride: firstEnemy.headgear,
      enemyAccentOverride: firstEnemy.accentColor,
      enemySecondaryOverride: firstEnemy.secondaryGlow,
      enemyEyeOverride: firstEnemy.eyeColor,
      enemyHeightOverride: firstEnemy.heightScale,
      enemyBulkOverride: firstEnemy.bulkScale,
      enemySpeedScale: firstEnemy.speedScale,
      enemyDefenseScale: firstEnemy.defenseScale,
      enemyAggressionOverride: firstEnemy.aiAggression,
      enemyPersonalityOverride: firstEnemy.aiPersonality,
      enemyBlockSkillOverride: firstEnemy.blockSkill,
      enemyComboDriveOverride: firstEnemy.comboDrive,
      enemyIsElite: Boolean(firstEnemy.isElite),
      arenaId: progress.selectedArena,
      difficulty: progress.aiDifficulty,
      enemyHpScale: firstEnemy.hpScale * 0.9,
      enemyPowerScale: firstEnemy.powerScale * 0.85,
      survivalWave: 1,
      survivalScore: 0,
    });
    setScreen('playing');
  }, [progress.selectedFighter, progress.selectedArena, progress.aiDifficulty]);

  const handleStartTraining = useCallback(() => {
    soundEngine.playUiClick();
    const sparringId: FighterId = progress.selectedFighter === 'kaelen' ? 'bram' : 'kaelen';
    engineRef.current?.setTrainingDifficulty(progress.aiDifficulty);
    engineRef.current?.startMatch({
      mode: 'training',
      playerId: progress.selectedFighter,
      enemyId: sparringId,
      arenaId: progress.selectedArena,
      difficulty: progress.aiDifficulty,
      enemyHpScale: 1.0,
      enemyPowerScale: 0.85,
    });
    setScreen('playing');
  }, [progress.selectedFighter, progress.selectedArena, progress.aiDifficulty]);

  const handleStartTournamentRound = useCallback(
    (roundNum: number) => {
      const entry = TOURNAMENT_BRACKET.find((b) => b.round === roundNum) ?? TOURNAMENT_BRACKET[0];
      soundEngine.playUiClick();
      engineRef.current?.startMatch({
        mode: 'tournament',
        playerId: progress.selectedFighter,
        enemyId: entry.enemyId,
        enemyNameOverride: entry.enemyName,
        arenaId: entry.arenaId,
        difficulty: entry.difficulty,
        enemyHpScale: entry.hpScale,
        enemyPowerScale: entry.powerScale,
        tournamentRound: entry.round,
      });
      setScreen('playing');
    },
    [progress.selectedFighter]
  );

  const handleContinue = useCallback(() => {
    const nextChapterNum = Math.min(STORY_CHAPTERS.length, progress.storyCompleted + 1);
    const ch = STORY_CHAPTERS.find((c) => c.chapter === nextChapterNum) ?? STORY_CHAPTERS[0];
    handleStartStoryChapter(ch);
  }, [progress.storyCompleted, handleStartStoryChapter]);

  const handleStartLocalMatch = useCallback(
    (options: {
      p1Name: string;
      p2Name: string;
      p1Fighter: FighterId;
      p2Fighter: FighterId;
      arenaId: ArenaId;
      friendlyMatch: boolean;
    }) => {
      soundEngine.unlock();
      soundEngine.playUiClick();
      setRematchWaiting(false);
      engineRef.current?.startMatch({
        mode: 'local_mp',
        playerId: options.p1Fighter,
        enemyId: options.p2Fighter,
        playerNameOverride: options.p1Name,
        enemyNameOverride: options.p2Name,
        arenaId: options.arenaId,
        difficulty: 'normal',
        enemyHpScale: 1,
        enemyPowerScale: 1,
        friendlyMatch: options.friendlyMatch,
      });
      setScreen('playing');
    },
    []
  );

  const handleQuitMenu = useCallback(() => {
    soundEngine.playUiClick();
    if (hud?.isOnlineMp) {
      void mpSessionRef.current?.leaveRoom(true);
      clearRoomIdFromUrl();
    }
    lastStartedOnlineRoomRef.current = null;
    setRematchWaiting(false);
    setScreen('title');
    setHud(null);
    engineRef.current?.setDemoMode();
  }, [hud?.isOnlineMp]);

  const handleNextLevel = useCallback(() => {
    const s = hud?.summary;
    if (!s) return;
    if (s.mode === 'story' && s.nextChapter) {
      const nextCh = STORY_CHAPTERS.find((c) => c.chapter === s.nextChapter);
      if (nextCh) {
        handleStartStoryChapter(nextCh);
        return;
      }
    }
    if (s.mode === 'boss' && s.nextBossId) {
      const nextBoss = BOSS_ENCOUNTERS.find((b) => b.id === s.nextBossId);
      if (nextBoss) {
        handleStartBoss(nextBoss);
        return;
      }
    }
    if (s.mode === 'tournament' && s.tournamentRoundWon && s.tournamentRoundWon < TOURNAMENT_BRACKET.length) {
      handleStartTournamentRound(s.tournamentRoundWon + 1);
      return;
    }
    handleQuitMenu();
  }, [hud, handleStartStoryChapter, handleStartBoss, handleStartTournamentRound, handleQuitMenu]);

  const handleSelectFighter = useCallback(
    (id: FighterId) => {
      soundEngine.playUiClick();
      persist((prev) => ({ ...prev, selectedFighter: id }));
    },
    [persist]
  );

  const handleUnlockFighter = useCallback(
    (id: FighterId) => {
      const cost = FIGHTERS[id].unlockCost;
      soundEngine.playUiClick();
      persist((prev) => {
        if (prev.unlockedFighters.includes(id) || prev.coins < cost) return prev;
        return {
          ...prev,
          coins: prev.coins - cost,
          unlockedFighters: [...prev.unlockedFighters, id],
          selectedFighter: id,
        };
      });
    },
    [persist]
  );

  const handleSelectSkin = useCallback(
    (fighterId: FighterId, skinId: string) => {
      soundEngine.playUiClick();
      persist((prev) => ({
        ...prev,
        fighterSkins: {
          ...(prev.fighterSkins ?? {}),
          [fighterId]: skinId,
        },
      }));
    },
    [persist]
  );

  const handleUnlockSkin = useCallback(
    (fighterId: FighterId, skinId: string) => {
      const skin = FIGHTERS[fighterId].skins.find((s) => s.id === skinId);
      if (!skin) return;
      soundEngine.playUiClick();
      persist((prev) => {
        const ownedForFighter = prev.unlockedSkins?.[fighterId] ?? ['default'];
        if (ownedForFighter.includes(skinId)) return prev;
        if (prev.coins < skin.unlockCost) return prev;
        if (skin.requiredLevel && prev.level < skin.requiredLevel) return prev;
        return {
          ...prev,
          coins: prev.coins - skin.unlockCost,
          unlockedSkins: {
            ...(prev.unlockedSkins ?? {}),
            [fighterId]: [...ownedForFighter, skinId],
          },
          fighterSkins: {
            ...(prev.fighterSkins ?? {}),
            [fighterId]: skinId,
          },
        };
      });
    },
    [persist]
  );

  const handleSelectArena = useCallback(
    (id: ArenaId) => {
      soundEngine.playUiClick();
      persist((prev) => ({ ...prev, selectedArena: id }));
    },
    [persist]
  );

  const handleUnlockArena = useCallback(
    (id: ArenaId) => {
      const cost = ARENAS[id].unlockCost;
      soundEngine.playUiClick();
      persist((prev) => {
        if (prev.unlockedArenas.includes(id) || prev.coins < cost) return prev;
        return {
          ...prev,
          coins: prev.coins - cost,
          unlockedArenas: [...prev.unlockedArenas, id],
          selectedArena: id,
        };
      });
    },
    [persist]
  );

  const handleUpgrade = useCallback(
    (key: keyof UpgradeLevels) => {
      const def = UPGRADE_DEFS.find((d) => d.key === key);
      if (!def) return;
      soundEngine.playUiClick();
      persist((prev) => {
        const cur = prev.upgrades[key];
        const cost = getUpgradeCost(def, cur);
        if (cur >= def.maxLevel || prev.coins < cost) return prev;
        return {
          ...prev,
          coins: prev.coins - cost,
          upgrades: { ...prev.upgrades, [key]: cur + 1 },
        };
      });
    },
    [persist]
  );

  const handleUnlockWeapon = useCallback(
    (id: WeaponItemId) => {
      const weapon = WEAPON_MAP[id];
      if (!weapon) return;
      persist((prev) => {
        if (prev.unlockedWeapons.includes(id) || prev.coins < weapon.unlockCost) return prev;
        if (weapon.minLevel && (prev.level || 1) < weapon.minLevel) return prev;
        if (weapon.requiredBossId && !prev.bossesDefeated.includes(weapon.requiredBossId)) return prev;
        soundEngine.playUiClick();
        return {
          ...prev,
          coins: prev.coins - weapon.unlockCost,
          unlockedWeapons: [...prev.unlockedWeapons, id],
          equippedWeapon: id,
          weaponLevels: { ...prev.weaponLevels, [id]: Math.max(1, prev.weaponLevels[id] ?? 1) },
        };
      });
    },
    [persist]
  );

  const handleEquipWeapon = useCallback(
    (id: WeaponItemId) => {
      persist((prev) => {
        if (!prev.unlockedWeapons.includes(id) || prev.equippedWeapon === id) return prev;
        soundEngine.playUiClick();
        return { ...prev, equippedWeapon: id };
      });
    },
    [persist]
  );

  const handleUpgradeWeapon = useCallback(
    (id: WeaponItemId) => {
      const weapon = WEAPON_MAP[id];
      if (!weapon) return;
      persist((prev) => {
        if (!prev.unlockedWeapons.includes(id)) return prev;
        const curLevel = prev.weaponLevels[id] ?? 1;
        if (curLevel >= weapon.maxLevel) return prev;
        const cost = getWeaponUpgradeCost(weapon, curLevel);
        if (prev.coins < cost) return prev;
        soundEngine.playUiClick();
        return {
          ...prev,
          coins: prev.coins - cost,
          weaponLevels: { ...prev.weaponLevels, [id]: curLevel + 1 },
        };
      });
    },
    [persist]
  );

  const handleUnlockAbility = useCallback(
    (id: AbilityId) => {
      const ability = ABILITY_CATALOG.find((a) => a.id === id);
      if (!ability) return;
      persist((prev) => {
        if (prev.unlockedAbilities.includes(id) || prev.coins < ability.cost) return prev;
        soundEngine.playUiClick();
        return {
          ...prev,
          coins: prev.coins - ability.cost,
          unlockedAbilities: [...prev.unlockedAbilities, id],
        };
      });
    },
    [persist]
  );

  const handleUnlockEquipment = useCallback(
    (id: EquipmentId) => {
      const item = EQUIPMENT_MAP[id];
      if (!item) return;
      persist((prev) => {
        if (prev.unlockedEquipment.includes(id) || prev.coins < item.unlockCost) return prev;
        if (item.minLevel && (prev.level || 1) < item.minLevel) return prev;
        if (item.requiredBossId && !prev.bossesDefeated.includes(item.requiredBossId)) return prev;
        soundEngine.playUiClick();
        return {
          ...prev,
          coins: prev.coins - item.unlockCost,
          unlockedEquipment: [...prev.unlockedEquipment, id],
          equippedGear: { ...prev.equippedGear, [item.slot]: id },
          equipmentLevels: { ...prev.equipmentLevels, [id]: Math.max(1, prev.equipmentLevels[id] ?? 1) },
        };
      });
    },
    [persist]
  );

  const handleEquipGear = useCallback(
    (id: EquipmentId) => {
      const item = EQUIPMENT_MAP[id];
      if (!item) return;
      persist((prev) => {
        if (!prev.unlockedEquipment.includes(id) || prev.equippedGear[item.slot] === id) return prev;
        soundEngine.playUiClick();
        return {
          ...prev,
          equippedGear: { ...prev.equippedGear, [item.slot]: id },
        };
      });
    },
    [persist]
  );

  const handleUnequipGear = useCallback(
    (slot: EquipmentSlot) => {
      persist((prev) => {
        if (!prev.equippedGear[slot]) return prev;
        soundEngine.playUiClick();
        const nextGear = { ...prev.equippedGear };
        delete nextGear[slot];
        return { ...prev, equippedGear: nextGear };
      });
    },
    [persist]
  );

  const handleUpgradeEquipment = useCallback(
    (id: EquipmentId) => {
      const item = EQUIPMENT_MAP[id];
      if (!item) return;
      persist((prev) => {
        if (!prev.unlockedEquipment.includes(id)) return prev;
        const curLevel = prev.equipmentLevels[id] ?? 1;
        if (curLevel >= item.maxLevel) return prev;
        const cost = getEquipmentUpgradeCost(item, curLevel);
        if (prev.coins < cost) return prev;
        soundEngine.playUiClick();
        return {
          ...prev,
          coins: prev.coins - cost,
          equipmentLevels: { ...prev.equipmentLevels, [id]: curLevel + 1 },
        };
      });
    },
    [persist]
  );

  const handleClaimChallenge = useCallback(
    (id: string) => {
      const def = CHALLENGE_DEFS.find((c) => c.id === id);
      if (!def) return;
      persist((prev) => {
        if (prev.claimedChallenges.includes(def.id)) return prev;
        const current = prev.challengeStats?.[def.statKey] ?? 0;
        if (current < def.target) return prev;
        soundEngine.playVictory();
        return {
          ...prev,
          coins: prev.coins + def.rewardCoins,
          claimedChallenges: [...prev.claimedChallenges, def.id],
        };
      });
    },
    [persist]
  );

  const handleClaimDaily = useCallback(
    (id: string) => {
      const def = DAILY_CHALLENGES.find((d) => d.id === id);
      if (!def) return;
      persist((prev) => {
        const today = getTodayUtcKey();
        if (prev.dailyDate !== today) return prev;
        if (prev.claimedDailies.includes(def.id)) return prev;
        if ((prev.dailyStats?.[def.statKey] ?? 0) < def.target) return prev;
        soundEngine.playVictory();
        const withCoins: PlayerProgress = {
          ...prev,
          coins: prev.coins + def.rewardCoins,
          claimedDailies: [...prev.claimedDailies, def.id],
        };
        return applyXpGain(withCoins, def.rewardXp).next;
      });
    },
    [persist]
  );

  const handleClaimMilestone = useCallback(
    (id: string) => {
      const def = COLLECTION_MILESTONES.find((m) => m.id === id);
      if (!def) return;
      persist((prev) => {
        if (prev.claimedMilestones.includes(def.id)) return prev;
        if (getMilestoneProgress(def, prev) < def.target) return prev;
        soundEngine.playVictory();
        const withCoins: PlayerProgress = {
          ...prev,
          coins: prev.coins + def.rewardCoins,
          claimedMilestones: [...prev.claimedMilestones, def.id],
        };
        return applyXpGain(withCoins, def.rewardXp).next;
      });
    },
    [persist]
  );

  const handleCycleTouchMode = useCallback(() => {
    soundEngine.playUiClick();
    persist((prev) => ({
      ...prev,
      showTouchControls:
        prev.showTouchControls === 'auto'
          ? 'on'
          : prev.showTouchControls === 'on'
          ? 'off'
          : 'auto',
    }));
  }, [persist]);

  const handleTouchControl = useCallback((control: keyof InputState, pressed: boolean) => {
    engineRef.current?.setTouchControl(control, pressed);
  }, []);

  const handleP2TouchControl = useCallback((control: keyof InputState, pressed: boolean) => {
    engineRef.current?.setP2TouchControl(control, pressed);
  }, []);

  const showTouch =
    screen === 'playing' &&
    hud?.phase === 'fight' &&
    (progress.showTouchControls === 'on' ||
      (progress.showTouchControls === 'auto' && isTouchDevice));

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#0a090c]">
      {/* Live Full-Viewport 2D Combat Canvas */}
      <canvas
        ref={canvasRef}
        className="block h-full w-full"
        aria-label="Shadow Legends combat arena"
      />

      {engineError && (
        <div
          role="alert"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#070609]/95 px-6 text-center text-[#f3eee3]"
        >
          <div className="game-panel w-full max-w-md rounded-sm p-6 sm:p-8">
            <p className="font-display text-xs tracking-[0.26em] text-[#f2cf84] uppercase">
              Shadow Legends
            </p>
            <h2 className="mt-2 font-display text-xl font-bold text-[#faf4e8]">
              Arena Failed to Initialize
            </h2>
            <p className="mt-3 text-sm text-[#e8e1d5]/85">{engineError}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="btn-gold-sheen mt-6 rounded-sm border border-[#f2cf84]/70 bg-[#d4a24c]/25 px-5 py-2.5 font-display text-xs font-bold tracking-[0.18em] text-[#fff6e0] uppercase"
            >
              Reload Game
            </button>
          </div>
        </div>
      )}

      {/* Title Screen */}
      {screen === 'title' && (
        <TitleScreen
          progress={progress}
          isFullscreen={isFullscreen}
          fullscreenSupported={fullscreenSupported}
          onContinue={() => {
            soundEngine.unlock();
            handleContinue();
          }}
          onStartStory={() => {
            soundEngine.unlock();
            soundEngine.playUiClick();
            setScreen('story_select');
          }}
          onStartTournament={() => {
            soundEngine.unlock();
            soundEngine.playUiClick();
            setScreen('tournament');
          }}
          onStartBoss={() => {
            soundEngine.unlock();
            soundEngine.playUiClick();
            setScreen('boss_select');
          }}
          onStartSurvival={() => {
            soundEngine.unlock();
            soundEngine.playUiClick();
            setScreen('arena_hub');
          }}
          onStartTraining={handleStartTraining}
          onOpenMultiplayer={() => {
            soundEngine.unlock();
            soundEngine.playUiClick();
            setScreen('multiplayer');
          }}
          onOpenWeapons={() => {
            soundEngine.unlock();
            soundEngine.playUiClick();
            setRosterInitialTab('weapons');
            setScreen('roster');
          }}
          onOpenEquipment={() => {
            soundEngine.unlock();
            soundEngine.playUiClick();
            setScreen('equipment');
          }}
          onOpenShop={() => {
            soundEngine.unlock();
            soundEngine.playUiClick();
            setRosterInitialTab('upgrades');
            setScreen('roster');
          }}
          onOpenArenas={() => {
            soundEngine.unlock();
            soundEngine.playUiClick();
            setScreen('arenas');
          }}
          onOpenSettings={() => {
            soundEngine.unlock();
            soundEngine.playUiClick();
            setScreen('settings');
          }}
          onToggleMute={handleToggleMute}
          onToggleFullscreen={handleToggleFullscreen}
        />
      )}

      {/* Multiplayer Hub / Online Lobby / Local 2-Player Select */}
      {screen === 'multiplayer' && (
        <MultiplayerModal
          initialRoomCode={inviteRoomCode}
          defaultPlayerName={FIGHTERS[progress.selectedFighter]?.name ?? 'Player 1'}
          defaultFighter={progress.selectedFighter}
          defaultArena={progress.selectedArena}
          online={onlineState}
          isConfigured={isFirebaseRtdbConfigured()}
          onBack={() => {
            soundEngine.playUiClick();
            clearRoomIdFromUrl();
            setInviteRoomCode('');
            setScreen('title');
          }}
          onStartLocalMatch={handleStartLocalMatch}
          onCreateRoom={async (opts) => (await mpSessionRef.current?.createRoom(opts)) ?? false}
          onJoinRoom={async (opts) => (await mpSessionRef.current?.joinRoom(opts)) ?? false}
          onUpdateLocalPlayer={async (patch) => {
            await mpSessionRef.current?.updateLocalPlayer(patch);
          }}
          onUpdateRoomSettings={async (patch) => {
            await mpSessionRef.current?.updateRoomSettings(patch);
          }}
          onStartOnlineMatch={async () => {
            await mpSessionRef.current?.startMatch();
          }}
          onCloseRoom={async () => {
            clearRoomIdFromUrl();
            await mpSessionRef.current?.closeRoom();
          }}
          onLeaveRoom={async () => {
            clearRoomIdFromUrl();
            await mpSessionRef.current?.leaveRoom(true);
          }}
        />
      )}

      {/* Standalone Settings Screen (from Title) */}
      {screen === 'settings' && (
        <SettingsModal
          progress={progress}
          isFullscreen={isFullscreen}
          fullscreenSupported={fullscreenSupported}
          onBack={() => {
            soundEngine.playUiClick();
            setScreen('title');
          }}
          onToggleMute={handleToggleMute}
          onChangeMusicVolume={handleChangeMusicVolume}
          onChangeSfxVolume={handleChangeSfxVolume}
          onChangeGraphicsQuality={handleChangeGraphicsQuality}
          onChangeTouchControls={handleChangeTouchControls}
          onChangeDifficulty={handleSetAiDifficulty}
          onRebindKey={handleRebindKey}
          onResetKeyBindings={handleResetKeyBindings}
          onToggleFullscreen={handleToggleFullscreen}
          onResetProgress={handleResetProgress}
        />
      )}

      {/* Endless Arena Hub */}
      {screen === 'arena_hub' && (
        <ArenaHubModal
          progress={progress}
          onBack={() => {
            soundEngine.playUiClick();
            setScreen('title');
          }}
          onSetDifficulty={handleSetAiDifficulty}
          onStartArena={handleStartSurvival}
        />
      )}

      {/* Story / Boss Cinematic Introduction */}
      {screen === 'story_intro' && pendingIntro && (
        <StoryCinematicModal
          label={
            pendingIntro.kind === 'story'
              ? `Chapter ${pendingIntro.chapter.chapter} · ${pendingIntro.chapter.realm}`
              : `Boss Encounter · ${ARENAS[pendingIntro.boss.arenaId].name}`
          }
          title={
            pendingIntro.kind === 'story'
              ? pendingIntro.chapter.title
              : pendingIntro.boss.name
          }
          subtitle={
            pendingIntro.kind === 'story'
              ? pendingIntro.chapter.synopsis
              : pendingIntro.boss.title
          }
          artworkUrl={
            pendingIntro.kind === 'story'
              ? pendingIntro.chapter.artworkUrl
              : pendingIntro.boss.artworkUrl
          }
          skillFocus={
            pendingIntro.kind === 'story'
              ? pendingIntro.chapter.skillFocus
              : pendingIntro.boss.phaseNote
          }
          slides={
            pendingIntro.kind === 'story'
              ? pendingIntro.chapter.introSlides
              : pendingIntro.boss.introSlides
          }
          onStartFight={() => {
            if (pendingIntro.kind === 'story') launchStoryFight(pendingIntro.chapter);
            else launchBossFight(pendingIntro.boss);
          }}
          onCancel={() => {
            soundEngine.playUiClick();
            const target = pendingIntro.kind === 'story' ? 'story_select' : 'boss_select';
            setPendingIntro(null);
            setScreen(target);
          }}
        />
      )}

      {/* Story Mode Selector */}
      {screen === 'story_select' && (
        <ModeSelectModal
          kind="story"
          progress={progress}
          onBack={() => {
            soundEngine.playUiClick();
            setScreen('title');
          }}
          onPlayStory={handleStartStoryChapter}
          onPlayBoss={handleStartBoss}
          onSetDifficulty={handleSetAiDifficulty}
        />
      )}

      {/* Boss Battles Selector */}
      {screen === 'boss_select' && (
        <ModeSelectModal
          kind="boss"
          progress={progress}
          onBack={() => {
            soundEngine.playUiClick();
            setScreen('title');
          }}
          onPlayStory={handleStartStoryChapter}
          onPlayBoss={handleStartBoss}
        />
      )}

      {/* Armory & Shop */}
      {screen === 'roster' && (
        <RosterForgeModal
          progress={progress}
          initialTab={rosterInitialTab}
          onBack={() => {
            soundEngine.playUiClick();
            setScreen('title');
          }}
          onSelectFighter={handleSelectFighter}
          onUnlockFighter={handleUnlockFighter}
          onSelectSkin={handleSelectSkin}
          onUnlockSkin={handleUnlockSkin}
          onUpgrade={handleUpgrade}
          onUnlockWeapon={handleUnlockWeapon}
          onEquipWeapon={handleEquipWeapon}
          onUpgradeWeapon={handleUpgradeWeapon}
          onUnlockAbility={handleUnlockAbility}
          onChallengeEnemy={handleChallengeEnemy}
        />
      )}

      {/* Shadow Equipment, Sets, Dailies & Milestones */}
      {screen === 'equipment' && (
        <EquipmentModal
          progress={progress}
          onClose={() => {
            soundEngine.playUiClick();
            setScreen('title');
          }}
          onUnlockEquipment={handleUnlockEquipment}
          onEquipGear={handleEquipGear}
          onUnequipGear={handleUnequipGear}
          onUpgradeEquipment={handleUpgradeEquipment}
          onClaimChallenge={handleClaimChallenge}
          onClaimDaily={handleClaimDaily}
          onClaimMilestone={handleClaimMilestone}
        />
      )}

      {/* Shadow Tournament Bracket */}
      {screen === 'tournament' && (
        <TournamentModal
          progress={progress}
          onClose={() => {
            soundEngine.playUiClick();
            setScreen('title');
          }}
          onStartRound={handleStartTournamentRound}
        />
      )}

      {/* Arena Selector */}
      {screen === 'arenas' && (
        <ArenaSelectModal
          progress={progress}
          onBack={() => {
            soundEngine.playUiClick();
            setScreen('title');
          }}
          onSelectArena={handleSelectArena}
          onUnlockArena={handleUnlockArena}
        />
      )}

      {/* Active Combat HUD */}
      {screen === 'playing' && hud && (
        <>
          <FightHUD
            hud={hud}
            muted={progress.muted}
            playerLevel={progress.level}
            onToggleMute={handleToggleMute}
            onTogglePause={() => engineRef.current?.togglePause()}
            onTrainingBehavior={(b: TrainingBehavior) => engineRef.current?.setTrainingBehavior(b)}
            onTrainingDifficulty={handleSetAiDifficulty}
            onTrainingToggleHp={() =>
              engineRef.current?.setTrainingInfiniteHp(!hud.trainingInfiniteHp)
            }
            onTrainingToggleEnergy={() =>
              engineRef.current?.setTrainingInfiniteEnergy(!hud.trainingInfiniteEnergy)
            }
          />

          <FightOverlay
            hud={hud}
            touchMode={progress.showTouchControls}
            rematchWaiting={rematchWaiting}
            onCycleTouchMode={handleCycleTouchMode}
            onOpenSettings={() => {
              soundEngine.playUiClick();
              setShowPauseSettings(true);
            }}
            onResume={() => {
              setShowPauseSettings(false);
              engineRef.current?.togglePause();
            }}
            onRestart={() => {
              setShowPauseSettings(false);
              if (hud.isOnlineMp) {
                setRematchWaiting(true);
                void mpSessionRef.current?.requestRematch();
              } else {
                engineRef.current?.restartMatch();
              }
            }}
            onNextLevel={() => {
              setShowPauseSettings(false);
              handleNextLevel();
            }}
            onReturnLobby={
              hud.isOnlineMp
                ? () => {
                    setShowPauseSettings(false);
                    void mpSessionRef.current?.returnToLobby();
                  }
                : undefined
            }
            onRetryConnection={
              hud.isOnlineMp
                ? () => {
                    void mpSessionRef.current?.retryConnection();
                  }
                : undefined
            }
            onQuitMenu={() => {
              setShowPauseSettings(false);
              handleQuitMenu();
            }}
          />

          {showPauseSettings && hud.phase === 'paused' && (
            <SettingsModal
              progress={progress}
              isFullscreen={isFullscreen}
              fullscreenSupported={fullscreenSupported}
              onBack={() => {
                soundEngine.playUiClick();
                setShowPauseSettings(false);
              }}
              onToggleMute={handleToggleMute}
              onChangeMusicVolume={handleChangeMusicVolume}
              onChangeSfxVolume={handleChangeSfxVolume}
              onChangeGraphicsQuality={handleChangeGraphicsQuality}
              onChangeTouchControls={handleChangeTouchControls}
              onChangeDifficulty={handleSetAiDifficulty}
              onRebindKey={handleRebindKey}
              onResetKeyBindings={handleResetKeyBindings}
              onToggleFullscreen={handleToggleFullscreen}
              onResetProgress={handleResetProgress}
            />
          )}

          {showTouch && hud.isLocalMp && (
            <DualTouchControls
              p1Accent={hud.playerAccent}
              p2Accent={hud.enemyAccent}
              p1SpecialReady={hud.playerEnergy >= hud.playerMaxEnergy}
              p2SpecialReady={hud.enemyEnergy >= hud.enemyMaxEnergy}
              onP1Control={handleTouchControl}
              onP2Control={handleP2TouchControl}
            />
          )}

          {showTouch && !hud.isLocalMp && (
            <TouchControls
              onControl={handleTouchControl}
              specialReady={hud.playerEnergy >= hud.playerMaxEnergy}
              shadowFormActive={hud.playerShadowFormTimer > 0}
              dodgeReady={hud.playerDodgeReady}
              accentColor={hud.playerAccent}
            />
          )}
        </>
      )}
    </main>
  );
}
