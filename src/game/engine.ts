import {
  AI_PERSONALITIES,
  computeIntelligentAiInput,
  ENEMY_PERSONALITY_PROFILES,
  evaluateBossPhase,
} from './ai';
import { drawArena, drawForegroundFog } from './arenas';
import { soundEngine } from './audio';
import { BOSS_ENCOUNTERS, FIGHTERS, STORY_CHAPTERS } from './data';
import {
  drawAmbientParticles,
  drawCallout,
  drawFighter,
  drawParticle,
  drawProjectile,
  updateFighterCloth,
  updateFighterPose,
} from './renderer';
import { ENEMY_ROSTER, SURVIVAL_ENEMY_ORDER } from './catalog/enemies';
import { getPlayerLevelBonuses } from './catalog/progression';
import {
  computeActiveSetBonuses,
  EQUIPMENT_MAP,
  EQUIPMENT_SLOTS,
  getEquipmentEffectiveStats,
  TOURNAMENT_BRACKET,
} from './equipment';
import { getWeaponEffectiveStats, WEAPON_MAP } from './weapons';
import { CharacterController } from './core/CharacterController';
import { CollisionSystem } from './core/CollisionSystem';
import { CombatSystem } from './core/CombatSystem';
import { GameRenderer } from './core/GameRenderer';
import { DEFAULT_INPUT_BINDINGS, InputManager } from './core/InputManager';
import { BindableInputAction, SpriteSheetDefinition } from './core/interfaces';
import {
  ArenaId,
  AttackSpec,
  ClothNode,
  ConnectionPhase,
  DifficultyLevel,
  EnemyPersonality,
  FighterAction,
  FighterConfig,
  FighterId,
  FighterRuntime,
  FloatingCallout,
  GameMode,
  HeadgearKind,
  HudSnapshot,
  InputState,
  MatchPhase,
  MatchSummary,
  MultiplayerRole,
  MusicTheme,
  NetFighterSnapshot,
  NetInputPacket,
  NetMatchSnapshot,
  Particle,
  PlayerProgress,
  Projectile,
  TrainingBehavior,
  WeaponKind,
} from './types';

const STAGE_HALF_WIDTH = 560;
const GRAVITY = 2100;
const JUMP_VELOCITY = 820;
const ROUND_TIME = 99;
const MAX_ENERGY = 100;
const PUSHBOX_MIN_DIST = 64;

const ATTACK_SPECS: Record<string, AttackSpec> = {
  light1: {
    id: 'light1',
    startup: 0.08,
    active: 0.1,
    recovery: 0.15,
    damage: 9,
    chipDamage: 1,
    reach: 122,
    rangeMin: -10,
    height: 'high',
    knockbackX: 160,
    knockbackY: 0,
    hitstun: 0.24,
    blockstun: 0.14,
    energyGain: 10,
    lungeX: 120,
  },
  light2: {
    id: 'light2',
    startup: 0.09,
    active: 0.1,
    recovery: 0.16,
    damage: 11,
    chipDamage: 1.5,
    reach: 132,
    rangeMin: -10,
    height: 'mid',
    knockbackX: 195,
    knockbackY: 0,
    hitstun: 0.27,
    blockstun: 0.16,
    energyGain: 12,
    lungeX: 145,
  },
  light3: {
    id: 'light3',
    startup: 0.12,
    active: 0.12,
    recovery: 0.24,
    damage: 16,
    chipDamage: 3,
    reach: 148,
    rangeMin: -10,
    height: 'mid',
    knockbackX: 390,
    knockbackY: 220,
    hitstun: 0.42,
    blockstun: 0.22,
    energyGain: 15,
    causesKnockdown: true,
    lungeX: 210,
  },
  air_light: {
    id: 'air_light',
    startup: 0.07,
    active: 0.14,
    recovery: 0.12,
    damage: 10,
    chipDamage: 2,
    reach: 118,
    rangeMin: -20,
    height: 'high',
    knockbackX: 210,
    knockbackY: 0,
    hitstun: 0.26,
    blockstun: 0.15,
    energyGain: 10,
  },
  crouch_light: {
    id: 'crouch_light',
    startup: 0.08,
    active: 0.11,
    recovery: 0.15,
    damage: 8,
    chipDamage: 1,
    reach: 112,
    rangeMin: -10,
    height: 'low',
    knockbackX: 140,
    knockbackY: 0,
    hitstun: 0.24,
    blockstun: 0.14,
    energyGain: 9,
  },
  heavy: {
    id: 'heavy',
    startup: 0.22,
    active: 0.13,
    recovery: 0.3,
    damage: 24,
    chipDamage: 5,
    reach: 164,
    rangeMin: -15,
    height: 'mid',
    knockbackX: 480,
    knockbackY: 280,
    hitstun: 0.48,
    blockstun: 0.28,
    energyGain: 18,
    causesKnockdown: true,
    lungeX: 240,
  },
  air_heavy: {
    id: 'air_heavy',
    startup: 0.13,
    active: 0.18,
    recovery: 0.16,
    damage: 18,
    chipDamage: 4,
    reach: 142,
    rangeMin: -20,
    height: 'high',
    knockbackX: 310,
    knockbackY: -220,
    hitstun: 0.38,
    blockstun: 0.22,
    energyGain: 15,
    causesKnockdown: true,
  },
  crouch_heavy: {
    id: 'crouch_heavy',
    startup: 0.18,
    active: 0.14,
    recovery: 0.28,
    damage: 18,
    chipDamage: 3.5,
    reach: 146,
    rangeMin: -10,
    height: 'low',
    knockbackX: 250,
    knockbackY: 260,
    hitstun: 0.44,
    blockstun: 0.24,
    energyGain: 14,
    causesKnockdown: true,
    lungeX: 110,
  },
  kick: {
    id: 'kick',
    startup: 0.09,
    active: 0.12,
    recovery: 0.16,
    damage: 12,
    chipDamage: 2,
    reach: 132,
    rangeMin: -10,
    height: 'mid',
    knockbackX: 250,
    knockbackY: 0,
    hitstun: 0.29,
    blockstun: 0.17,
    energyGain: 12,
    lungeX: 140,
  },
  heavy_kick: {
    id: 'heavy_kick',
    startup: 0.17,
    active: 0.14,
    recovery: 0.26,
    damage: 21,
    chipDamage: 4,
    reach: 152,
    rangeMin: -10,
    height: 'high',
    knockbackX: 460,
    knockbackY: 250,
    hitstun: 0.44,
    blockstun: 0.25,
    energyGain: 17,
    causesKnockdown: true,
    lungeX: 205,
  },
  air_kick: {
    id: 'air_kick',
    startup: 0.08,
    active: 0.18,
    recovery: 0.15,
    damage: 15,
    chipDamage: 3,
    reach: 140,
    rangeMin: -18,
    height: 'high',
    knockbackX: 350,
    knockbackY: 160,
    hitstun: 0.34,
    blockstun: 0.2,
    energyGain: 14,
    lungeX: 165,
  },
  special: {
    id: 'special',
    startup: 0.24,
    active: 0.2,
    recovery: 0.3,
    damage: 34,
    chipDamage: 10,
    reach: 195,
    rangeMin: -15,
    height: 'mid',
    knockbackX: 520,
    knockbackY: 320,
    hitstun: 0.56,
    blockstun: 0.3,
    energyGain: 0,
    isSpecial: true,
    causesKnockdown: true,
    lungeX: 180,
  },
};

export interface MatchConfig {
  mode: GameMode;
  playerId: FighterId;
  enemyId: FighterId;
  enemyNameOverride?: string;
  enemyTitleOverride?: string;
  enemyTemplateId?: string;
  bossMusicTheme?: MusicTheme;
  enemyWeaponOverride?: WeaponKind;
  enemyHeadgearOverride?: HeadgearKind;
  enemyAccentOverride?: string;
  enemySecondaryOverride?: string;
  enemyEyeOverride?: string;
  enemyHeightOverride?: number;
  enemyBulkOverride?: number;
  enemySpeedScale?: number;
  enemyDefenseScale?: number;
  enemyAggressionOverride?: number;
  enemyPersonalityOverride?: EnemyPersonality;
  enemyBlockSkillOverride?: number;
  enemyComboDriveOverride?: number;
  enemyIsElite?: boolean;
  enemyXpReward?: number;
  enemyCoinReward?: number;
  arenaId: ArenaId;
  difficulty: DifficultyLevel;
  enemyHpScale: number;
  enemyPowerScale: number;
  chapterNumber?: number;
  bossEncounterId?: string;
  survivalWave?: number;
  survivalScore?: number;
  tournamentRound?: number;
  playerNameOverride?: string;
  onlineRole?: MultiplayerRole;
  onlineRoomId?: string;
  friendlyMatch?: boolean;
}

export class ShadowCombatEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private onHudUpdate: (snapshot: HudSnapshot) => void;
  private onMatchComplete: (summary: MatchSummary) => void;

  private rafId: number | null = null;
  private lastTimestamp = 0;
  private globalTime = 0;
  private hudEmitTimer = 0;
  private destroyed = false;

  // Viewport
  private width = 1280;
  private height = 720;
  private dpr = 1;

  // Camera
  private camX = 0;
  private camZoom = 1;
  private shakeTime = 0;
  private shakeIntensity = 0;
  private hitstop = 0;
  private flashAlpha = 0;
  private flashColor = '#ffffff';
  private slowMoTimer = 0;

  // Match State
  private demoMode = true;
  private phase: MatchPhase = 'intro';
  private phaseTimer = 0;
  private matchConfig: MatchConfig;
  private round = 1;
  private timer = ROUND_TIME;
  private playerRounds = 0;
  private enemyRounds = 0;
  private bannerText = '';
  private bannerSubtext = '';
  private summary: MatchSummary | null = null;
  private matchResultEmitted = false;
  private survivalWave = 1;
  private survivalScore = 0;
  private arenaRunDamage = 0;
  private arenaRunMaxCombo = 0;
  private arenaRunParries = 0;

  // Training settings
  private trainingBehavior: TrainingBehavior = 'spar';
  private trainingInfiniteHp = false;
  private trainingInfiniteEnergy = false;
  private trainingDifficulty: 'easy' | 'normal' | 'hard' = 'normal';

  // Entities
  private player!: FighterRuntime;
  private enemy!: FighterRuntime;
  private projectiles: Projectile[] = [];
  private particles: Particle[] = [];
  private callouts: FloatingCallout[] = [];
  private nextId = 1;

  // Progress reference (updated when player upgrades or changes loadout)
  private progress: PlayerProgress;

  // Modular Core Architecture Systems
  public readonly collisionSystem = new CollisionSystem(STAGE_HALF_WIDTH, PUSHBOX_MIN_DIST);
  public readonly combatSystem = new CombatSystem();
  public readonly gameRenderer = new GameRenderer();
  public readonly inputManager = new InputManager();
  private playerController: CharacterController | null = null;
  private enemyController: CharacterController | null = null;

  // Inputs (kept in sync with InputManager for backwards compatibility)
  private keyInput: InputState = this.emptyInput();
  private touchInput: InputState = this.emptyInput();

  // Multiplayer networking state
  private onlineConnectionPhase: ConnectionPhase = 'idle';
  private onlinePingMs: number | null = null;
  private remoteInputState: InputState = this.emptyInput();
  private remoteInputUpdatedAt = -10;
  private netSendTimer = 0;
  private netSeq = 0;
  private lastRemoteInputSeq = -1;
  private lastAppliedSnapshotSeq = -1;
  private netTargetPlayer: { x: number; y: number } | null = null;
  private netTargetEnemy: { x: number; y: number } | null = null;
  private lastSentInputKey = '';
  private onNetInputSend?: (packet: NetInputPacket) => void;
  private onNetSnapshotSend?: (snapshot: NetMatchSnapshot) => void;

  constructor(
    canvas: HTMLCanvasElement,
    progress: PlayerProgress,
    onHudUpdate: (snapshot: HudSnapshot) => void,
    onMatchComplete: (summary: MatchSummary) => void
  ) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not acquire 2D canvas context');
    this.ctx = ctx;
    this.progress = progress;
    this.onHudUpdate = onHudUpdate;
    this.onMatchComplete = onMatchComplete;
    this.inputManager.setPauseCallback(() => this.togglePause());
    this.applySavedKeyBindings(progress.keyBindings);

    this.matchConfig = {
      mode: 'story',
      playerId: progress.selectedFighter,
      enemyId: 'draven',
      arenaId: progress.selectedArena,
      difficulty: progress.aiDifficulty ?? 'normal',
      enemyHpScale: 1,
      enemyPowerScale: 1,
    };

    this.resize();
    this.setupDemoFight();
    this.syncCharacterControllers();
    this.bindEvents();
    this.lastTimestamp = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  private syncCharacterControllers(): void {
    if (!this.player || !this.enemy) return;
    if (!this.playerController || this.playerController.runtime !== this.player) {
      this.playerController = new CharacterController(this.player, 'player');
    }
    if (!this.enemyController || this.enemyController.runtime !== this.enemy) {
      this.enemyController = new CharacterController(
        this.enemy,
        this.enemy.isBossFighter ? 'boss' : 'ai'
      );
    }
    this.playerController.syncAnimation();
    this.enemyController.syncAnimation();
  }

  private emptyInput(): InputState {
    return {
      left: false,
      right: false,
      up: false,
      down: false,
      light: false,
      heavy: false,
      kick: false,
      heavyKick: false,
      special: false,
      block: false,
      dodge: false,
      transform: false,
      lightPressed: false,
      heavyPressed: false,
      kickPressed: false,
      heavyKickPressed: false,
      specialPressed: false,
      dodgePressed: false,
      transformPressed: false,
      jumpPressed: false,
      runDir: 0,
    };
  }

  private applySavedKeyBindings(custom?: Partial<Record<string, string[]>>): void {
    (Object.keys(DEFAULT_INPUT_BINDINGS) as BindableInputAction[]).forEach((action) => {
      const override = custom?.[action];
      this.inputManager.rebind(
        action,
        override && override.length > 0 ? override : DEFAULT_INPUT_BINDINGS[action]
      );
    });
  }

  public registerSpriteSheet(def: SpriteSheetDefinition): void {
    this.gameRenderer.sprites.register(def);
  }

  public updateProgress(progress: PlayerProgress): void {
    const prevArena = this.progress.selectedArena;
    const prevFighter = this.progress.selectedFighter;
    const prevQuality = this.progress.graphicsQuality;
    this.progress = progress;
    this.applySavedKeyBindings(progress.keyBindings);
    if (prevQuality !== progress.graphicsQuality) {
      this.resize();
    }
    if (this.demoMode && (prevArena !== progress.selectedArena || prevFighter !== progress.selectedFighter)) {
      this.setupDemoFight();
    }
  }

  public setDemoMode(arenaId?: ArenaId): void {
    this.demoMode = true;
    this.phase = 'fight';
    this.summary = null;
    this.inputManager.setLocalMultiplayer(false);
    this.remoteInputState = this.emptyInput();
    if (arenaId) {
      this.matchConfig.arenaId = arenaId;
    }
    this.setupDemoFight();
    soundEngine.setMusicMode('menu');
  }

  private setupDemoFight(): void {
    const arenaId = this.progress.selectedArena;
    const playerId = this.progress.selectedFighter;
    const demoEnemyPool: FighterId[] = ['draven', 'sora', 'bram', 'veyra', 'malakor'];
    const enemyId = demoEnemyPool.find((id) => id !== playerId) ?? 'draven';

    this.matchConfig = {
      mode: 'training',
      playerId,
      enemyId,
      arenaId,
      difficulty: 'normal',
      enemyHpScale: 1,
      enemyPowerScale: 0.9,
    };
    this.player = this.createFighter('player', FIGHTERS[playerId], -170, 1, 1, 1, false);
    this.enemy = this.createFighter('enemy', FIGHTERS[enemyId], 170, -1, 1, 0.9, false);
    this.enemy.aiDifficulty = 'normal';
    this.player.aiDifficulty = 'normal';
    this.projectiles = [];
    this.particles = [];
    this.callouts = [];
    this.phase = 'fight';
    this.camX = 0;
  }

  public startMatch(config: MatchConfig): void {
    soundEngine.unlock();
    const isBossMatch = config.difficulty === 'boss' || config.mode === 'boss';
    soundEngine.setMusicMode(isBossMatch ? (config.bossMusicTheme ?? 'boss') : 'fight');
    this.demoMode = false;
    this.matchConfig = { ...config };
    this.round = 1;
    this.playerRounds = 0;
    this.enemyRounds = 0;
    this.survivalWave = config.survivalWave ?? 1;
    this.survivalScore = config.survivalScore ?? 0;
    this.arenaRunDamage = 0;
    this.arenaRunMaxCombo = 0;
    this.arenaRunParries = 0;
    this.summary = null;
    this.matchResultEmitted = false;
    this.inputManager.setLocalMultiplayer(config.mode === 'local_mp');
    this.remoteInputState = this.emptyInput();
    this.remoteInputUpdatedAt = -10;
    this.netSendTimer = 0;
    this.netSeq = 0;
    this.lastRemoteInputSeq = -1;
    this.lastAppliedSnapshotSeq = -1;
    this.netTargetPlayer = null;
    this.netTargetEnemy = null;
    this.lastSentInputKey = '';
    this.clearInputEdges();
    this.setupRound(true);
    this.emitHud();
  }

  public restartMatch(): void {
    this.startMatch({
      ...this.matchConfig,
      survivalWave: this.matchConfig.mode === 'survival' ? 1 : undefined,
      survivalScore: this.matchConfig.mode === 'survival' ? 0 : undefined,
    });
  }

  public togglePause(): void {
    if (this.demoMode) return;
    if (this.matchConfig.mode === 'online_mp') return;
    if (this.phase === 'fight') {
      this.phase = 'paused';
      this.keyInput = this.emptyInput();
      this.touchInput = this.emptyInput();
      this.inputManager.clearAll();
      soundEngine.setPaused(true);
      this.emitHud();
    } else if (this.phase === 'paused') {
      this.phase = 'fight';
      this.clearInputEdges();
      soundEngine.setPaused(false);
      this.lastTimestamp = performance.now();
      this.emitHud();
    }
  }

  public setTrainingBehavior(b: TrainingBehavior): void {
    this.trainingBehavior = b;
    this.emitHud();
  }

  public setTrainingDifficulty(d: 'easy' | 'normal' | 'hard'): void {
    this.trainingDifficulty = d;
    if (this.matchConfig.mode === 'training') {
      this.matchConfig.difficulty = d;
      if (this.enemy) {
        this.enemy.aiDifficulty = d;
        this.enemy.aiPendingReaction = 'none';
        this.enemy.aiReactionTimer = 0;
        this.enemy.aiRecoverTimer = 0;
      }
    }
    this.emitHud();
  }

  public setTrainingInfiniteHp(v: boolean): void {
    this.trainingInfiniteHp = v;
    if (v) {
      this.player.hp = this.player.maxHp;
      this.enemy.hp = this.enemy.maxHp;
    }
    this.emitHud();
  }

  public setTrainingInfiniteEnergy(v: boolean): void {
    this.trainingInfiniteEnergy = v;
    if (v) {
      this.player.energy = this.player.maxEnergy;
      this.enemy.energy = this.enemy.maxEnergy;
    }
    this.emitHud();
  }

  public setTouchControl(control: keyof InputState, pressed: boolean): void {
    soundEngine.unlock();
    this.inputManager.setTouchControl(control, pressed, this.globalTime);
  }

  public setP2TouchControl(control: keyof InputState, pressed: boolean): void {
    soundEngine.unlock();
    this.inputManager.setP2TouchControl(control, pressed, this.globalTime);
  }

  public setNetCallbacks(callbacks: {
    onSendInput?: (packet: NetInputPacket) => void;
    onSendSnapshot?: (snapshot: NetMatchSnapshot) => void;
  }): void {
    this.onNetInputSend = callbacks.onSendInput;
    this.onNetSnapshotSend = callbacks.onSendSnapshot;
  }

  public setOnlineStatus(phase: ConnectionPhase, pingMs: number | null): void {
    this.onlineConnectionPhase = phase;
    this.onlinePingMs = pingMs;
    if (this.matchConfig.mode === 'online_mp' && !this.demoMode) {
      this.emitHud();
    }
  }

  public setRemoteInput(packet: NetInputPacket): void {
    // Discard stale out-of-order input packets while still accepting sequence reset on rematch
    const isReset = packet.seq <= 5 && this.lastRemoteInputSeq > 20;
    if (!isReset && packet.seq <= this.lastRemoteInputSeq) return;
    this.lastRemoteInputSeq = packet.seq;
    this.remoteInputState = {
      left: Boolean(packet.left),
      right: Boolean(packet.right),
      up: Boolean(packet.up),
      down: Boolean(packet.down),
      light: Boolean(packet.light),
      heavy: Boolean(packet.heavy),
      kick: Boolean(packet.kick),
      heavyKick: Boolean(packet.heavyKick),
      special: Boolean(packet.special),
      block: Boolean(packet.block),
      dodge: Boolean(packet.dodge),
      transform: Boolean(packet.transform),
      // Preserve buffered edge taps arriving between simulation ticks
      lightPressed: this.remoteInputState.lightPressed || Boolean(packet.lightPressed),
      heavyPressed: this.remoteInputState.heavyPressed || Boolean(packet.heavyPressed),
      kickPressed: this.remoteInputState.kickPressed || Boolean(packet.kickPressed),
      heavyKickPressed: this.remoteInputState.heavyKickPressed || Boolean(packet.heavyKickPressed),
      specialPressed: this.remoteInputState.specialPressed || Boolean(packet.specialPressed),
      dodgePressed: this.remoteInputState.dodgePressed || Boolean(packet.dodgePressed),
      transformPressed: this.remoteInputState.transformPressed || Boolean(packet.transformPressed),
      jumpPressed: this.remoteInputState.jumpPressed || Boolean(packet.jumpPressed),
      runDir: packet.runDir === -1 || packet.runDir === 1 ? packet.runDir : 0,
    };
    this.remoteInputUpdatedAt = this.globalTime;
  }

  private consumeRemoteInput(): InputState {
    if (this.globalTime - this.remoteInputUpdatedAt > 0.65) {
      this.remoteInputState = this.emptyInput();
      return this.emptyInput();
    }
    const copy: InputState = { ...this.remoteInputState };
    this.remoteInputState.lightPressed = false;
    this.remoteInputState.heavyPressed = false;
    this.remoteInputState.kickPressed = false;
    this.remoteInputState.heavyKickPressed = false;
    this.remoteInputState.specialPressed = false;
    this.remoteInputState.dodgePressed = false;
    this.remoteInputState.transformPressed = false;
    this.remoteInputState.jumpPressed = false;
    return copy;
  }

  private serializeFighter(f: FighterRuntime): NetFighterSnapshot {
    return {
      x: Math.round(f.x * 10) / 10,
      y: Math.round(f.y * 10) / 10,
      vx: Math.round(f.vx),
      vy: Math.round(f.vy),
      facing: f.facing,
      hp: Math.round(f.hp),
      maxHp: Math.round(f.maxHp),
      energy: Math.round(f.energy),
      maxEnergy: Math.round(f.maxEnergy),
      action: f.action,
      actionTime: Math.round(f.actionTime * 1000) / 1000,
      hitFlash: Math.round(f.hitFlash * 100) / 100,
      parryFlash: Math.round(f.parryFlash * 100) / 100,
      invulnTime: Math.round(f.invulnTime * 100) / 100,
      comboCount: f.comboCount,
      maxCombo: f.maxCombo,
      parries: f.parries,
      damageDealt: Math.round(f.damageDealt),
      sprinting: f.sprinting,
      auraAlpha: Math.round(f.auraAlpha * 100) / 100,
      shadowFormTimer: Math.round(f.shadowFormTimer * 100) / 100,
    };
  }

  private applyFighterSnapshot(target: FighterRuntime, snap: NetFighterSnapshot, interpolate: boolean): void {
    const prevHp = target.hp;
    const prevParry = target.parryFlash;
    const dx = snap.x - target.x;
    const dy = snap.y - target.y;
    // Snap immediately on round resets or large dashes; interpolate small movements smoothly
    if (!interpolate || Math.hypot(dx, dy) > 110) {
      target.x = snap.x;
      target.y = snap.y;
    }
    if (target.side === 'player') {
      this.netTargetPlayer = { x: snap.x, y: snap.y };
    } else {
      this.netTargetEnemy = { x: snap.x, y: snap.y };
    }
    target.vx = snap.vx;
    target.vy = snap.vy;
    target.facing = snap.facing;
    target.hp = snap.hp;
    target.maxHp = snap.maxHp;
    target.energy = snap.energy;
    target.maxEnergy = snap.maxEnergy;
    if (target.action !== snap.action) {
      target.action = snap.action;
      target.actionTime = snap.actionTime;
    } else {
      target.actionTime = snap.actionTime;
    }
    target.hitFlash = snap.hitFlash;
    target.parryFlash = snap.parryFlash;
    target.invulnTime = snap.invulnTime;
    target.comboCount = snap.comboCount;
    target.maxCombo = snap.maxCombo;
    target.parries = snap.parries;
    target.damageDealt = snap.damageDealt;
    target.sprinting = snap.sprinting;
    target.auraAlpha = snap.auraAlpha;
    if (typeof snap.shadowFormTimer === 'number') {
      target.shadowFormTimer = snap.shadowFormTimer;
    }

    if (snap.hp < prevHp) {
      this.spawnSparks(target.x, target.y + 84, 8, target.config.accentColor);
      soundEngine.playHit(prevHp - snap.hp > 12);
    }
    if (snap.parryFlash > prevParry + 0.08) {
      this.spawnSparks(target.x + target.facing * 26, target.y + 92, 12, '#7ce6ff');
      soundEngine.playSwordClash();
    }
  }

  public applyNetworkSnapshot(snap: NetMatchSnapshot): void {
    if (this.matchConfig.mode !== 'online_mp' || this.matchConfig.onlineRole !== 'guest') return;
    if (this.demoMode) return;

    // Discard out-of-order snapshots; allow sequence reset on rematch/new match
    const isReset = snap.seq <= 5 && this.lastAppliedSnapshotSeq > 20;
    if (!isReset && snap.seq <= this.lastAppliedSnapshotSeq) return;
    this.lastAppliedSnapshotSeq = snap.seq;

    const prevPhase = this.phase;
    const snapRoundChange = snap.round !== this.round || (prevPhase !== snap.phase && snap.phase === 'intro');
    this.phase = snap.phase;
    this.round = snap.round;
    this.timer = snap.timer;
    this.playerRounds = snap.playerRounds;
    this.enemyRounds = snap.enemyRounds;
    this.bannerText = snap.bannerText;
    this.bannerSubtext = snap.bannerSubtext;
    this.applyFighterSnapshot(this.player, snap.player, !snapRoundChange && snap.phase === 'fight');
    this.applyFighterSnapshot(this.enemy, snap.enemy, !snapRoundChange && snap.phase === 'fight');
    this.projectiles = snap.projectiles.map((p) => ({ ...p }));
    this.summary = snap.summary;

    if (prevPhase !== snap.phase) {
      if (snap.phase === 'round_end' || (snap.phase === 'intro' && snap.round > 1)) {
        soundEngine.playGong();
      } else if (snap.phase === 'match_end' && snap.summary) {
        if (snap.summary.winnerSide === 'enemy') soundEngine.playVictory();
        else soundEngine.playDefeat();
      }
    }
    this.emitHud();
  }

  public getArenaId(): ArenaId {
    return this.matchConfig.arenaId;
  }

  private setupRound(freshMatch: boolean): void {
    const rawPCfg = FIGHTERS[this.matchConfig.playerId];
    const activeSkinId = this.progress.fighterSkins?.[rawPCfg.id];
    const activeSkin = activeSkinId ? rawPCfg.skins?.find((s) => s.id === activeSkinId) : undefined;
    const pCfg = activeSkin
      ? {
          ...rawPCfg,
          accentColor: activeSkin.accentColor,
          secondaryGlow: activeSkin.secondaryGlow,
          eyeColor: activeSkin.eyeColor,
        }
      : rawPCfg;
    const eCfg = FIGHTERS[this.matchConfig.enemyId];

    const secondWindBonus = this.progress.unlockedAbilities.includes('second_wind') ? 0.18 : 0;
    const carryHpRatio =
      this.matchConfig.mode === 'survival' && !freshMatch && this.player
        ? Math.min(1, this.player.hp / this.player.maxHp + 0.35 + secondWindBonus)
        : 1;

    const isPvp = this.matchConfig.mode === 'local_mp' || this.matchConfig.mode === 'online_mp';
    this.player = this.createFighter('player', pCfg, -210, 1, 1, 1, !isPvp);
    this.player.hp = Math.max(25, Math.round(this.player.maxHp * carryHpRatio));
    this.player.displayHp = this.player.hp;

    if (this.matchConfig.mode === 'training' && this.trainingInfiniteEnergy) {
      this.player.energy = this.player.maxEnergy;
    }

    this.enemy = this.createFighter(
      'enemy',
      eCfg,
      210,
      -1,
      isPvp ? 1 : this.matchConfig.enemyHpScale,
      isPvp ? 1 : this.matchConfig.enemyPowerScale,
      false
    );
    this.enemy.aiDifficulty =
      this.matchConfig.mode === 'training' ? this.trainingDifficulty : this.matchConfig.difficulty;
    this.enemy.isBossFighter =
      !isPvp && (this.matchConfig.difficulty === 'boss' || this.matchConfig.mode === 'boss');
    this.enemy.bossPhase = 1;
    this.enemy.aiAggression = this.matchConfig.enemyAggressionOverride ?? AI_PERSONALITIES[eCfg.id].aggression;
    this.enemy.aiPersonalityOverride = this.matchConfig.enemyPersonalityOverride;
    this.enemy.aiBlockSkillOverride = this.matchConfig.enemyBlockSkillOverride;
    this.enemy.aiComboDriveOverride = this.matchConfig.enemyComboDriveOverride;
    if (this.enemy.isBossFighter) {
      this.enemy.auraAlpha = 0.55;
    } else if (this.matchConfig.enemyIsElite) {
      this.enemy.auraAlpha = 0.35;
    }

    this.projectiles = [];
    this.particles = [];
    this.callouts = [];
    this.timer = ROUND_TIME;
    this.slowMoTimer = 0;
    this.hitstop = 0;
    this.camX = 0;

    if (this.matchConfig.mode === 'training') {
      this.phase = 'fight';
      this.bannerText = '';
      this.bannerSubtext = '';
    } else {
      const isBossEntrance = this.enemy.isBossFighter && this.round === 1 && !this.demoMode;
      this.phase = 'intro';
      this.phaseTimer = isBossEntrance ? 2.6 : 1.65;
      if (isBossEntrance) {
        soundEngine.setMusicMode(this.matchConfig.bossMusicTheme ?? 'boss');
        soundEngine.playBossIntro();
        this.bannerText = this.matchConfig.enemyNameOverride ?? eCfg.name;
        this.bannerSubtext = this.matchConfig.enemyTitleOverride ?? eCfg.title;
        this.spawnPillar(this.enemy.x, this.matchConfig.enemySecondaryOverride ?? eCfg.secondaryGlow, 96);
        this.spawnLightningStar(this.enemy.x, 96, 86, this.matchConfig.enemyAccentOverride ?? eCfg.accentColor);
        this.shake(0.28, 8);
      } else if (this.matchConfig.mode === 'survival') {
        const isBossWave = this.survivalWave % 3 === 0;
        const isEliteWave = !isBossWave && (Boolean(this.matchConfig.enemyIsElite) || this.survivalWave % 5 === 0);
        const isRewardWave = !isBossWave && this.survivalWave % 4 === 0;
        soundEngine.setMusicMode(isBossWave ? (this.matchConfig.bossMusicTheme ?? 'boss') : 'fight');
        this.bannerText = isBossWave
          ? `Wave ${this.survivalWave} · Boss`
          : isEliteWave
          ? `Wave ${this.survivalWave} · Elite`
          : isRewardWave
          ? `Wave ${this.survivalWave} · Bonus`
          : `Wave ${this.survivalWave}`;
        this.bannerSubtext = this.matchConfig.enemyNameOverride ?? eCfg.name;
        if (isBossWave) {
          soundEngine.playBossIntro();
          this.spawnPillar(this.enemy.x, this.matchConfig.enemySecondaryOverride ?? eCfg.secondaryGlow, 72);
        } else if (isEliteWave) {
          soundEngine.playGong();
          this.spawnPillar(this.enemy.x, this.matchConfig.enemyAccentOverride ?? eCfg.accentColor, 48);
        } else {
          soundEngine.playGong();
        }
      } else if (this.matchConfig.mode === 'tournament') {
        const tRound = TOURNAMENT_BRACKET.find((b) => b.round === (this.matchConfig.tournamentRound ?? 1));
        this.bannerText = tRound ? tRound.label : `Round ${this.round}`;
        this.bannerSubtext = `Round ${this.round} · ${this.matchConfig.enemyNameOverride ?? eCfg.name}`;
        soundEngine.playGong();
      } else if (isPvp) {
        const p1Label = this.matchConfig.playerNameOverride ?? pCfg.name;
        const p2Label = this.matchConfig.enemyNameOverride ?? eCfg.name;
        this.bannerText = `Round ${this.round}`;
        this.bannerSubtext = this.matchConfig.friendlyMatch
          ? `Friendly · ${p1Label} vs ${p2Label}`
          : this.matchConfig.mode === 'local_mp'
          ? `Local 1v1 · ${p1Label} vs ${p2Label}`
          : `Online 1v1 · ${p1Label} vs ${p2Label}`;
        soundEngine.playGong();
      } else {
        this.bannerText = `Round ${this.round}`;
        this.bannerSubtext = this.enemy.isBossFighter ? (this.matchConfig.enemyNameOverride ?? eCfg.name) : 'Prepare Your Blade';
        soundEngine.playGong();
      }
    }
  }

  private createCloth(x: number, y: number, len: number): ClothNode[] {
    const nodes: ClothNode[] = [];
    for (let i = 0; i < len; i++) {
      nodes.push({ x: x - i * 8, y: y + i * 2, oldX: x - i * 8, oldY: y + i * 2 });
    }
    return nodes;
  }

  private createFighter(
    side: 'player' | 'enemy',
    config: FighterConfig,
    x: number,
    facing: 1 | -1,
    hpScale: number,
    powerScale: number,
    applyUpgrades: boolean
  ): FighterRuntime {
    const up = applyUpgrades
      ? this.progress.upgrades
      : { blade: 0, armor: 0, energy: 0, spirit: 0, technique: 0 };

    const weaponItem = applyUpgrades ? WEAPON_MAP[this.progress.equippedWeapon] : undefined;
    const weaponLv = weaponItem ? (this.progress.weaponLevels[weaponItem.id] ?? 1) : 1;
    const wStats = weaponItem ? getWeaponEffectiveStats(weaponItem, weaponLv) : null;

    const hasIronWill = applyUpgrades && this.progress.unlockedAbilities.includes('iron_will');
    const hasSecondWind = applyUpgrades && this.progress.unlockedAbilities.includes('second_wind');
    const hasShadowSurge = applyUpgrades && this.progress.unlockedAbilities.includes('shadow_surge');

    const effectiveConfig: FighterConfig = weaponItem
      ? {
          ...config,
          weapon: weaponItem.visualKind,
          weaponName: weaponItem.name,
          specialName: weaponItem.specialName,
          accentColor: weaponItem.accentColor,
          secondaryGlow: weaponItem.secondaryGlow,
        }
      : side === 'player' && !this.demoMode && this.matchConfig.playerNameOverride
      ? {
          ...config,
          name: this.matchConfig.playerNameOverride,
        }
      : side === 'enemy' && !this.demoMode
      ? {
          ...config,
          name: this.matchConfig.enemyNameOverride ?? config.name,
          title: this.matchConfig.enemyTitleOverride ?? config.title,
          weapon: this.matchConfig.enemyWeaponOverride ?? config.weapon,
          headgear: this.matchConfig.enemyHeadgearOverride ?? config.headgear,
          accentColor: this.matchConfig.enemyAccentOverride ?? config.accentColor,
          secondaryGlow: this.matchConfig.enemySecondaryOverride ?? config.secondaryGlow,
          eyeColor: this.matchConfig.enemyEyeOverride ?? config.eyeColor,
          heightScale: this.matchConfig.enemyHeightOverride ?? config.heightScale,
          bulkScale: this.matchConfig.enemyBulkOverride ?? config.bulkScale,
        }
      : config;

    // Apply all 7 equipped armor/gear slots + Armor Set Bonuses (2pc / 4pc)
    const gearHp = { hp: 0, def: 0, dmg: 0, eng: 0, spd: 0 };
    const equippedTags: {
      helmet?: string;
      armor?: string;
      shoulders?: string;
      gloves?: string;
      legs?: string;
      boots?: string;
      shield?: string;
    } = {};
    if (applyUpgrades && this.progress.equippedGear) {
      EQUIPMENT_SLOTS.forEach((slot) => {
        const id = this.progress.equippedGear[slot];
        const item = id ? EQUIPMENT_MAP[id] : undefined;
        if (id && item) {
          const lv = this.progress.equipmentLevels?.[id] ?? 1;
          const eff = getEquipmentEffectiveStats(item, lv);
          gearHp.hp += eff.hpBonus;
          gearHp.def += eff.defenseBonus;
          gearHp.dmg += eff.damageBonus;
          gearHp.eng += eff.energyGainBonus;
          gearHp.spd += eff.speedBonus;
          equippedTags[slot] = item.visualTag;
        }
      });
      const setBonuses = computeActiveSetBonuses(this.progress.equippedGear);
      gearHp.hp += setBonuses.hpBonus;
      gearHp.def += setBonuses.defenseBonus;
      gearHp.dmg += setBonuses.damageBonus;
      gearHp.eng += setBonuses.energyGainBonus;
      gearHp.spd += setBonuses.speedBonus;
    }

    const levelBonuses = applyUpgrades
      ? getPlayerLevelBonuses(this.progress.level)
      : { hpMult: 1, damageMult: 1, defenseMult: 1 };
    const enemySpeedScale = side === 'enemy' && !this.demoMode ? (this.matchConfig.enemySpeedScale ?? 1) : 1;
    const enemyDefenseScale = side === 'enemy' && !this.demoMode ? (this.matchConfig.enemyDefenseScale ?? 1) : 1;

    const maxHp = Math.round(
      (effectiveConfig.stats.maxHp * hpScale * (1 + up.armor * 0.1) + gearHp.hp) * levelBonuses.hpMult
    );
    const startingEnergy =
      side === 'player'
        ? this.matchConfig.mode === 'training'
          ? MAX_ENERGY
          : hasShadowSurge
          ? 55
          : 25
        : 15;

    return {
      side,
      config: effectiveConfig,
      x,
      y: 0,
      vx: 0,
      vy: 0,
      facing,
      hp: maxHp,
      maxHp,
      displayHp: maxHp,
      energy: startingEnergy,
      maxEnergy: MAX_ENERGY,
      action: 'idle',
      actionTime: 0,
      hitConfirmed: false,
      comboBuffer: false,
      hitFlash: 0,
      parryFlash: 0,
      invulnTime: 0,
      blockStartTime: -10,
      wasBlocking: false,
      lastTapDir: 0,
      lastTapTime: -10,
      sprinting: false,
      powerMultiplier:
        effectiveConfig.stats.power *
        powerScale *
        (1 + up.blade * 0.09 + gearHp.dmg) *
        levelBonuses.damageMult *
        (wStats?.damageMult ?? 1),
      defenseMultiplier:
        effectiveConfig.stats.defense *
        (1 + up.armor * 0.08 + gearHp.def) *
        levelBonuses.defenseMult *
        enemyDefenseScale,
      energyMultiplier:
        effectiveConfig.stats.energyGain *
        (1 + up.energy * 0.14 + up.spirit * 0.04 + gearHp.eng) *
        (wStats?.energyGainMult ?? 1),
      speedMultiplier: (1 + up.technique * 0.04 + gearHp.spd) * enemySpeedScale,
      attackSpeedMultiplier:
        (1 + up.technique * 0.03 + gearHp.spd * 0.35) * (wStats?.attackSpeedMult ?? 1) * enemySpeedScale,
      rangeMultiplier: wStats?.rangeMult ?? 1,
      specialMultiplier: (1 + up.spirit * 0.15) * (wStats?.specialMult ?? 1) * (hasShadowSurge ? 1.12 : 1),
      equippedWeaponId: weaponItem?.id,
      equippedSpecialKind: weaponItem?.specialKind,
      equippedSpecialName: weaponItem?.specialName,
      equippedHelmetTag: equippedTags.helmet,
      equippedArmorTag: equippedTags.armor,
      equippedShouldersTag: equippedTags.shoulders,
      equippedGlovesTag: equippedTags.gloves,
      equippedLegsTag: equippedTags.legs,
      equippedBootsTag: equippedTags.boots,
      equippedShieldTag: equippedTags.shield,
      hasIronWill,
      hasSecondWind,
      comboCount: 0,
      comboTimer: 0,
      cloth: this.createCloth(x, 0, effectiveConfig.scarfLength),
      trailPoints: [],
      eyeTrail: [],
      afterimages: [],
      afterimageTimer: 0,
      poseState: null,
      specialTriggered: false,
      aiTimer: 0.35,
      aiIntent: 'approach',
      aiDifficulty: 'normal',
      aiAggression: AI_PERSONALITIES[config.id].aggression,
      aiReactionTimer: 0,
      aiRecoverTimer: 0,
      aiLastAttack: 'none',
      aiRepeatCount: 0,
      aiComboTarget: 1,
      aiPendingReaction: 'none',
      aiWallEscapeCooldown: 0,
      bossPhase: 1,
      isBossFighter: false,
      maxCombo: 0,
      parries: 0,
      damageDealt: 0,
      dodgeCount: 0,
      shadowFormActivations: 0,
      dodgeCooldown: 0,
      dodgeDir: 1,
      perfectDodgeAwarded: false,
      shadowFormTimer: 0,
      shadowFormDuration: 8.0,
      auraAlpha: 0,
    };
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('orientationchange', this.handleOrientationChange);
    window.addEventListener('keydown', this.handleKeyDown, { passive: false });
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
  }

  public destroy(): void {
    this.destroyed = true;
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('orientationchange', this.handleOrientationChange);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    soundEngine.setPaused(false);
  }

  private handleResize = (): void => {
    this.resize();
  };

  private handleOrientationChange = (): void => {
    window.setTimeout(() => {
      if (!this.destroyed) this.resize();
    }, 120);
  };

  private handleVisibilityChange = (): void => {
    if (document.hidden) {
      this.keyInput = this.emptyInput();
      this.touchInput = this.emptyInput();
      this.inputManager.clearAll();
      if (!this.demoMode && this.phase === 'fight') {
        this.togglePause();
      }
    }
  };

  private resize(): void {
    const vp = this.gameRenderer.resize(this.canvas, this.progress.graphicsQuality);
    this.width = vp.cssWidth;
    this.height = vp.cssHeight;
    this.dpr = vp.dpr;
  }

  private handleBlur = (): void => {
    this.keyInput = this.emptyInput();
    this.touchInput = this.emptyInput();
    this.inputManager.clearAll();
  };

  private clearInputEdges(): void {
    this.keyInput.lightPressed = false;
    this.keyInput.heavyPressed = false;
    this.keyInput.kickPressed = false;
    this.keyInput.heavyKickPressed = false;
    this.keyInput.specialPressed = false;
    this.keyInput.dodgePressed = false;
    this.keyInput.transformPressed = false;
    this.keyInput.jumpPressed = false;
    this.touchInput.lightPressed = false;
    this.touchInput.heavyPressed = false;
    this.touchInput.kickPressed = false;
    this.touchInput.heavyKickPressed = false;
    this.touchInput.specialPressed = false;
    this.touchInput.dodgePressed = false;
    this.touchInput.transformPressed = false;
    this.touchInput.jumpPressed = false;
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (this.demoMode) return;
    if (this.inputManager.shouldPreventDefault(e.code)) {
      e.preventDefault();
    }
    if (e.repeat) return;
    soundEngine.unlock();
    this.inputManager.handleKeyDown(e.code, e.repeat, this.globalTime);
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.inputManager.handleKeyUp(e.code);
  };

  private getCombinedPlayerInput(): InputState {
    const merged = this.inputManager.getCombinedInput(this.globalTime);
    this.clearInputEdges();
    return merged;
  }

  private loop = (ts: number): void => {
    if (this.destroyed) return;
    try {
      const rawDt = Math.min(0.05, Math.max(0.001, (ts - this.lastTimestamp) / 1000));
      this.lastTimestamp = ts;

      if (this.phase !== 'paused') {
        const timeScale = this.slowMoTimer > 0 ? 0.3 : 1;
        const dt = rawDt * timeScale;
        this.globalTime += dt;

        if (this.slowMoTimer > 0) this.slowMoTimer = Math.max(0, this.slowMoTimer - rawDt);
        if (this.flashAlpha > 0) this.flashAlpha = Math.max(0, this.flashAlpha - rawDt * 2.8);
        if (this.shakeTime > 0) this.shakeTime = Math.max(0, this.shakeTime - rawDt);

        if (this.hitstop > 0) {
          this.hitstop = Math.max(0, this.hitstop - rawDt);
        } else {
          this.stepSimulation(dt);
        }
      }

      this.render();

      this.hudEmitTimer += rawDt;
      if (this.hudEmitTimer >= 0.05 && !this.demoMode) {
        this.hudEmitTimer = 0;
        this.emitHud();
      }
    } catch (err) {
      console.error('[Shadow Legends] Stopped combat loop after unexpected frame error:', err);
      return;
    }

    this.rafId = requestAnimationFrame(this.loop);
  };

  private stepSimulation(dt: number): void {
    const isOnlineGuest =
      !this.demoMode &&
      this.matchConfig.mode === 'online_mp' &&
      this.matchConfig.onlineRole === 'guest';
    const isOnlineHost =
      !this.demoMode &&
      this.matchConfig.mode === 'online_mp' &&
      this.matchConfig.onlineRole === 'host';

    const isOnlineDisconnected =
      !this.demoMode &&
      this.matchConfig.mode === 'online_mp' &&
      this.phase !== 'match_end' &&
      this.onlineConnectionPhase !== 'connected';

    // Online guest streams its own inputs to host & smoothly interpolates host-authoritative snapshots
    if (isOnlineGuest) {
      if (this.phase === 'fight' && !isOnlineDisconnected) {
        const localInput = this.getCombinedPlayerInput();
        const inputKey = `${+localInput.left}${+localInput.right}${+localInput.up}${+localInput.down}${+localInput.light}${+localInput.heavy}${+localInput.kick}${+localInput.heavyKick}${+localInput.special}${+localInput.dodge}${+localInput.transform}${+localInput.block}${localInput.runDir}`;
        const hasEdge =
          localInput.lightPressed ||
          localInput.heavyPressed ||
          localInput.kickPressed ||
          localInput.heavyKickPressed ||
          localInput.specialPressed ||
          localInput.dodgePressed ||
          localInput.transformPressed ||
          localInput.jumpPressed;
        this.netSendTimer += dt;
        if (hasEdge || inputKey !== this.lastSentInputKey || this.netSendTimer >= 0.033) {
          this.lastSentInputKey = inputKey;
          this.netSendTimer = 0;
          this.netSeq += 1;
          this.onNetInputSend?.({
            type: 'input',
            seq: this.netSeq,
            t: this.globalTime,
            ...localInput,
          });
        }
      } else {
        this.inputManager.getCombinedInput(this.globalTime);
      }

      // Smooth frame-rate independent interpolation toward latest host snapshot
      if (!isOnlineDisconnected) {
        const lerpAlpha = Math.min(1, dt * 18);
        if (this.netTargetPlayer) {
          this.player.x += (this.netTargetPlayer.x - this.player.x) * lerpAlpha;
          this.player.y += (this.netTargetPlayer.y - this.player.y) * lerpAlpha;
        }
        if (this.netTargetEnemy) {
          this.enemy.x += (this.netTargetEnemy.x - this.enemy.x) * lerpAlpha;
          this.enemy.y += (this.netTargetEnemy.y - this.enemy.y) * lerpAlpha;
        }
      }
      this.syncCharacterControllers();
    } else if (isOnlineDisconnected) {
      // Never advance round timer, deal hits, or declare a fake victory while peer is disconnected
      this.remoteInputState = this.emptyInput();
      this.inputManager.getCombinedInput(this.globalTime);
      return;
    } else {
      // Phase timers
      if (!this.demoMode) {
        if (this.phase === 'intro') {
          this.phaseTimer -= dt;
          if (this.phaseTimer < 0.55 && this.bannerText !== 'Fight!') {
            this.bannerText = 'Fight!';
            this.bannerSubtext = '';
            this.emitHud();
          }
          if (this.phaseTimer <= 0) {
            this.phase = 'fight';
            this.bannerText = '';
            this.bannerSubtext = '';
            this.emitHud();
          }
        } else if (this.phase === 'round_end') {
          this.phaseTimer -= dt;
          if (this.phaseTimer <= 0) {
            this.advanceAfterRound();
          }
        }
      }

      const canControl = this.phase === 'fight';

      if (canControl) {
        // Round timer (not in training)
        if (!this.demoMode && this.matchConfig.mode !== 'training') {
          this.timer = Math.max(0, this.timer - dt);
          if (this.timer <= 0) {
            this.resolveTimeOut();
          }
        }

        const pInput = this.demoMode
          ? computeIntelligentAiInput(this.player, this.enemy, {
              dt,
              projectiles: this.projectiles,
            })
          : this.getCombinedPlayerInput();
        const eInput =
          !this.demoMode && this.matchConfig.mode === 'local_mp'
            ? this.inputManager.getCombinedP2Input(this.globalTime)
            : isOnlineHost
            ? this.consumeRemoteInput()
            : computeIntelligentAiInput(this.enemy, this.player, {
                dt,
                projectiles: this.projectiles,
                isTraining: !this.demoMode && this.matchConfig.mode === 'training',
                trainingBehavior: this.trainingBehavior,
              });

        this.updateFighter(this.player, this.enemy, pInput, dt);
        this.updateFighter(this.enemy, this.player, eInput, dt);
        this.syncCharacterControllers();

        // Keep fighters facing each other when not locked in mid-attack
        this.updateFacing(this.player, this.enemy);
        this.updateFacing(this.enemy, this.player);

        // Resolve overlapping pushboxes so they feel solid
        this.resolvePushboxes();

        // Check melee hits
        this.checkAttackHit(this.player, this.enemy);
        this.checkAttackHit(this.enemy, this.player);

        // Special triggers (projectiles / dashes / pillars)
        this.processSpecialTriggers(this.player, this.enemy);
        this.processSpecialTriggers(this.enemy, this.player);

        // Update projectiles & check collision
        this.updateProjectiles(dt);

        // Infinite modes / Demo keep fighters alive
        if (this.demoMode) {
          if (this.player.hp < this.player.maxHp * 0.25) this.player.hp = this.player.maxHp;
          if (this.enemy.hp < this.enemy.maxHp * 0.25) this.enemy.hp = this.enemy.maxHp;
        } else if (this.matchConfig.mode === 'training') {
          if (this.trainingInfiniteHp) {
            this.player.hp = this.player.maxHp;
            this.enemy.hp = this.enemy.maxHp;
          } else {
            if (this.player.hp <= 0) this.player.hp = this.player.maxHp;
            if (this.enemy.hp <= 0) this.enemy.hp = this.enemy.maxHp;
          }
          if (this.trainingInfiniteEnergy) {
            this.player.energy = this.player.maxEnergy;
          }
        } else {
          // Real match KO check!
          if (this.enemy.hp <= 0 || this.player.hp <= 0) {
            this.resolveRoundKo();
          }
        }
      } else {
        // Idle/post-round settling physics
        this.settleFighterPhysics(this.player, dt);
        this.settleFighterPhysics(this.enemy, dt);
      }

      // Authoritative host broadcasts throttled snapshot (~30Hz) over WebRTC DataChannel
      if (isOnlineHost) {
        this.netSendTimer += dt;
        if (this.netSendTimer >= 0.033) {
          this.netSendTimer = 0;
          this.netSeq += 1;
          this.onNetSnapshotSend?.({
            type: 'snapshot',
            seq: this.netSeq,
            t: this.globalTime,
            phase: this.phase,
            round: this.round,
            timer: this.timer,
            playerRounds: this.playerRounds,
            enemyRounds: this.enemyRounds,
            bannerText: this.bannerText,
            bannerSubtext: this.bannerSubtext,
            player: this.serializeFighter(this.player),
            enemy: this.serializeFighter(this.enemy),
            projectiles: this.projectiles.map((p) => ({ ...p })),
            summary: this.summary,
          });
        }
      }
    }

    // Trailing ghost health bars, trails, cloth, particles, callouts
    const groundY = this.getGroundY();
    [this.player, this.enemy].forEach((f) => {
      f.displayHp += (f.hp - f.displayHp) * Math.min(1, dt * 6);
      if (f.hitFlash > 0) f.hitFlash = Math.max(0, f.hitFlash - dt);
      if (f.parryFlash > 0) f.parryFlash = Math.max(0, f.parryFlash - dt);
      if (f.invulnTime > 0) f.invulnTime = Math.max(0, f.invulnTime - dt);
      if (f.dodgeCooldown > 0) f.dodgeCooldown = Math.max(0, f.dodgeCooldown - dt);
      if (f.shadowFormTimer > 0) {
        f.shadowFormTimer = Math.max(0, f.shadowFormTimer - dt);
        f.energy = Math.max(0, (f.shadowFormTimer / f.shadowFormDuration) * f.maxEnergy);
        if (this.progress.graphicsQuality !== 'low' && Math.random() < dt * 18) {
          this.particles.push({
            x: f.x + (Math.random() - 0.5) * 44,
            y: f.y + 18 + Math.random() * 88,
            vx: (Math.random() - 0.5) * 35,
            vy: 65 + Math.random() * 85,
            size: 2.5 + Math.random() * 3,
            color: Math.random() < 0.5 ? '#c87cff' : f.config.accentColor,
            alpha: 0.9,
            life: 0.34,
            maxLife: 0.34,
            gravity: -18,
            kind: 'ember',
          });
        }
      }
      const auraFloor =
        f.shadowFormTimer > 0
          ? 0.85
          : f.isBossFighter && f.bossPhase >= 2
          ? f.bossPhase === 3
            ? 0.52
            : 0.28
          : 0;
      if (f.auraAlpha > auraFloor) {
        f.auraAlpha = Math.max(auraFloor, f.auraAlpha - dt * 1.4);
      } else if (auraFloor > 0) {
        f.auraAlpha = auraFloor;
      }
      if (f.comboTimer > 0) {
        f.comboTimer -= dt;
        if (f.comboTimer <= 0) f.comboCount = 0;
      }
      // Fade blade trail points & eye trails
      f.trailPoints.forEach((tp) => (tp.alpha -= dt * 5.2));
      f.trailPoints = f.trailPoints.filter((tp) => tp.alpha > 0.04);
      f.eyeTrail.forEach((et) => (et.alpha -= dt * 4.5));
      f.eyeTrail = f.eyeTrail.filter((et) => et.alpha > 0.04);

      // Update smooth skeletal pose interpolation
      updateFighterPose(f, this.globalTime, dt);

      // Spawn motion afterimages when running, dodging, in Shadow Form, or executing Special Attacks
      const fastMove =
        this.progress.graphicsQuality !== 'low' &&
        (f.action === 'run' ||
          f.action === 'dodge' ||
          f.action === 'special' ||
          f.shadowFormTimer > 0 ||
          (f.action === 'heavy' && Math.abs(f.vx) > 150) ||
          Math.abs(f.vx) > 420);
      f.afterimageTimer -= dt;
      if (fastMove && f.poseState && f.afterimageTimer <= 0) {
        const qualityMult = this.progress.graphicsQuality === 'medium' ? 1.8 : 1;
        f.afterimageTimer =
          (f.action === 'special' || f.action === 'dodge' ? 0.036 : f.shadowFormTimer > 0 ? 0.075 : 0.06) *
          qualityMult;
        f.afterimages.push({
          x: f.x,
          y: f.y,
          facing: f.facing,
          alpha: f.action === 'special' || f.action === 'dodge' ? 0.78 : f.shadowFormTimer > 0 ? 0.56 : 0.42,
          color:
            f.shadowFormTimer > 0
              ? '#b86cff'
              : f.action === 'special'
              ? f.config.secondaryGlow
              : f.config.accentColor,
          pose: { ...f.poseState },
        });
        if (f.afterimages.length > 7) f.afterimages.shift();
      }
      f.afterimages.forEach((img) => (img.alpha -= dt * 3.1));
      f.afterimages = f.afterimages.filter((img) => img.alpha > 0.04);

      const wind = Math.sin(this.globalTime * 1.8) * 35 + (this.matchConfig.arenaId === 'burning_fortress' ? -60 : 18);
      updateFighterCloth(f, dt, groundY, wind);
    });

    this.updateParticles(dt);
    this.updateCallouts(dt);
    this.updateCamera(dt);
  }

  private settleFighterPhysics(f: FighterRuntime, dt: number): void {
    f.actionTime += dt;
    f.x += f.vx * dt;
    f.vx *= Math.pow(0.08, dt);
    if (f.y > 0 || f.vy !== 0) {
      f.vy -= GRAVITY * dt;
      f.y += f.vy * dt;
      if (f.y <= 0) {
        f.y = 0;
        f.vy = 0;
      }
    }
    f.x = Math.max(-STAGE_HALF_WIDTH, Math.min(STAGE_HALF_WIDTH, f.x));
  }

  private updateFacing(a: FighterRuntime, b: FighterRuntime): void {
    if (
      a.y === 0 &&
      (a.action === 'idle' || a.action === 'walk_fwd' || a.action === 'walk_back' || a.action === 'crouch' || a.action === 'block')
    ) {
      a.facing = b.x >= a.x ? 1 : -1;
    }
  }

  private resolvePushboxes(): void {
    this.collisionSystem.resolvePushboxes(this.player, this.enemy);
  }

  private updateFighter(f: FighterRuntime, opp: FighterRuntime, input: InputState, dt: number): void {
    f.actionTime += dt;

    // Handle active hitstun / blockstun / knockdown / getup / land
    if (f.action === 'hitstun') {
      f.vx *= Math.pow(0.04, dt);
      if (f.actionTime >= 0.32) {
        this.setAction(f, 'idle');
        f.invulnTime = Math.max(f.invulnTime, 0.12);
      }
    } else if (f.action === 'blockstun') {
      f.vx *= Math.pow(0.02, dt);
      if (f.actionTime >= 0.18) this.setAction(f, 'idle');
    } else if (f.action === 'parry_stun') {
      f.vx *= Math.pow(0.05, dt);
      if (f.actionTime >= 0.58) this.setAction(f, 'idle');
    } else if (f.action === 'knockdown') {
      f.vx *= Math.pow(0.08, dt);
      if (f.y <= 0 && f.actionTime >= 0.62) {
        this.setAction(f, 'getup');
        f.invulnTime = 0.42;
      }
    } else if (f.action === 'getup') {
      f.vx = 0;
      if (f.actionTime >= 0.32) this.setAction(f, 'idle');
    } else if (f.action === 'dodge') {
      const formBoost = f.shadowFormTimer > 0 ? 1.2 : 1;
      const dashSpeed = f.config.stats.speed * f.speedMultiplier * 2.15 * formBoost;
      f.vx = f.dodgeDir * dashSpeed * Math.max(0.28, 1 - f.actionTime * 2.4);
      if (f.actionTime >= 0.26) {
        this.setAction(f, 'idle');
      }
    } else if (f.action === 'land') {
      f.vx *= Math.pow(0.02, dt);
      // Allow responsive instant cancel out of landing squash
      if (input.transformPressed && f.energy >= f.maxEnergy && f.shadowFormTimer <= 0) {
        this.activateShadowForm(f, opp);
      } else if (input.specialPressed && f.energy >= f.maxEnergy) {
        f.energy = 0;
        f.auraAlpha = 1;
        this.startAttack(f, 'special');
        this.flashColor = f.config.accentColor;
        this.flashAlpha = 0.38;
        this.hitstop = 0.09;
        this.shake(0.24, 9);
        this.spawnCallout(f.x, 145, f.config.specialName, f.config.accentColor, 1.15);
        this.spawnRing(f.x, 64, 48, f.config.accentColor);
        if (!this.demoMode) soundEngine.playSpecial();
      } else if (input.dodgePressed && f.dodgeCooldown <= 0) {
        this.startDodge(f, input);
      } else if (input.lightPressed) {
        this.startAttack(f, input.down ? 'crouch_light' : 'light1');
      } else if (input.kickPressed) {
        this.startAttack(f, 'kick');
      } else if (input.heavyKickPressed) {
        this.startAttack(f, 'heavy_kick');
      } else if (input.heavyPressed) {
        this.startAttack(f, input.down ? 'crouch_heavy' : 'heavy');
      } else if (input.block) {
        this.setAction(f, 'block');
      } else if (f.actionTime >= 0.13) {
        this.setAction(f, 'idle');
      }
    } else if (this.isAttackAction(f.action)) {
      const spec = ATTACK_SPECS[f.action];
      const formAtkBoost = f.shadowFormTimer > 0 ? 1.2 : 1;
      const atkSpd = Math.max(0.75, Math.min(1.75, (f.attackSpeedMultiplier || 1) * formAtkBoost));
      const total = (spec.startup + spec.active + spec.recovery) / atkSpd;
      const effStartup = spec.startup / atkSpd;
      const effActive = spec.active / atkSpd;

      // Super cancel out of light/kick chains!
      if (
        input.specialPressed &&
        f.energy >= f.maxEnergy &&
        f.y <= 0 &&
        (f.action === 'light1' || f.action === 'light2' || f.action === 'kick') &&
        f.actionTime >= effStartup + effActive * 0.5
      ) {
        f.energy = 0;
        f.auraAlpha = 1;
        this.startAttack(f, 'special');
        this.flashColor = f.config.accentColor;
        this.flashAlpha = 0.38;
        this.hitstop = 0.09;
        this.shake(0.24, 9);
        this.spawnCallout(f.x, 145, f.equippedSpecialName || f.config.specialName, f.config.accentColor, 1.15);
        this.spawnRing(f.x, 64, 48, f.config.accentColor);
        if (!this.demoMode) soundEngine.playSpecial();
        return;
      }

      // Dodge-cancel light attack recovery for fluid martial arts feel!
      if (
        input.dodgePressed &&
        f.dodgeCooldown <= 0 &&
        f.y <= 0 &&
        (f.action === 'light1' || f.action === 'light2' || f.action === 'kick' || f.action === 'crouch_light') &&
        f.actionTime >= effStartup + effActive
      ) {
        this.startDodge(f, input);
        return;
      }

      // Jump-cancel on hit for aerial combos (J -> J -> W -> J -> K)!
      if (
        input.jumpPressed &&
        f.hitConfirmed &&
        f.y <= 0 &&
        (f.action === 'light1' || f.action === 'light2' || f.action === 'kick') &&
        f.actionTime >= effStartup + effActive * 0.7
      ) {
        const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
        f.vy = JUMP_VELOCITY;
        f.vx = moveDir * f.config.stats.speed * f.speedMultiplier * (f.shadowFormTimer > 0 ? 1.2 : 0.95);
        this.setAction(f, 'jump');
        this.spawnDust(f.x, 0, 7);
        if (!this.demoMode) soundEngine.playJump();
        return;
      }

      // Expanded martial-arts combo chaining: J->J->J, J->K (launcher), J->S+K (sweep), J->U->I!
      if (
        (input.lightPressed || input.kickPressed || input.heavyKickPressed || input.heavyPressed) &&
        (f.action === 'light1' || f.action === 'light2' || f.action === 'kick') &&
        f.actionTime >= effStartup * 0.85
      ) {
        f.comboBuffer = true;
        if (input.heavyKickPressed) f.pendingComboAction = 'heavy_kick';
        else if (input.heavyPressed) f.pendingComboAction = input.down ? 'crouch_heavy' : 'heavy';
        else if (input.kickPressed) f.pendingComboAction = f.action === 'kick' ? 'heavy_kick' : 'kick';
        else if (f.action === 'light1') f.pendingComboAction = 'light2';
        else if (f.action === 'light2') f.pendingComboAction = 'light3';
        else f.pendingComboAction = 'light2';
      }

      // Forward lunge during active startup
      if (spec.lungeX && f.actionTime >= effStartup * 0.7 && f.actionTime <= effStartup + effActive) {
        f.vx = f.facing * spec.lungeX;
      } else {
        f.vx *= Math.pow(0.06, dt);
      }

      // Trigger combo follow-up right after active window
      if (f.comboBuffer && f.actionTime >= effStartup + effActive + 0.032 / atkSpd) {
        const nextAct =
          f.pendingComboAction ??
          (f.action === 'light1' ? 'light2' : f.action === 'light2' ? 'light3' : 'heavy_kick');
        f.pendingComboAction = undefined;
        this.startAttack(f, nextAct);
      } else if (f.actionTime >= total) {
        f.pendingComboAction = undefined;
        this.setAction(f, f.y > 0 ? 'jump' : 'idle');
      }

      // Allow air attack to land smoothly with landing recovery squash
      if (f.y <= 0 && f.vy < 0 && (f.action === 'air_light' || f.action === 'air_heavy' || f.action === 'air_kick')) {
        this.setAction(f, 'land');
        this.spawnDust(f.x, 0, 6);
        if (!this.demoMode) soundEngine.playLand();
      }
    } else {
      // Free movement / guarding / starting attacks
      const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      const isGrounded = f.y <= 0;

      // Track block press timestamp for Perfect Parry window!
      if (input.block && !f.wasBlocking) {
        f.blockStartTime = this.globalTime;
      }
      f.wasBlocking = input.block;

      // Priority 0: Shadow Transformation (Awakened Shadow Form at 100% energy!)
      if (input.transformPressed && f.energy >= f.maxEnergy && f.shadowFormTimer <= 0 && isGrounded) {
        this.activateShadowForm(f, opp);
      }
      // Priority 1: Special Attack
      else if (input.specialPressed && f.energy >= f.maxEnergy && isGrounded) {
        f.energy = 0;
        f.auraAlpha = 1;
        this.startAttack(f, 'special');
        this.flashColor = f.config.accentColor;
        this.flashAlpha = 0.38;
        this.hitstop = 0.09;
        this.shake(0.24, 9);
        this.spawnCallout(
          f.x,
          145,
          f.equippedSpecialName || f.config.specialName,
          f.config.accentColor,
          1.15
        );
        this.spawnRing(f.x, 64, 48, f.config.accentColor);
        if (!this.demoMode) soundEngine.playSpecial();
      }
      // Priority 1b: Shadow Dodge (i-frame dash!)
      else if (input.dodgePressed && f.dodgeCooldown <= 0 && isGrounded) {
        this.startDodge(f, input);
      }
      // Priority 2: Light Attack
      else if (input.lightPressed) {
        if (!isGrounded) this.startAttack(f, 'air_light');
        else if (input.down) this.startAttack(f, 'crouch_light');
        else this.startAttack(f, 'light1');
      }
      // Priority 2b: Kick / Heavy Kick
      else if (input.kickPressed) {
        if (!isGrounded) this.startAttack(f, 'air_kick');
        else this.startAttack(f, 'kick');
      }
      else if (input.heavyKickPressed) {
        if (!isGrounded) this.startAttack(f, 'air_kick');
        else this.startAttack(f, 'heavy_kick');
      }
      // Priority 3: Heavy Attack
      else if (input.heavyPressed) {
        if (!isGrounded) this.startAttack(f, 'air_heavy');
        else if (input.down) this.startAttack(f, 'crouch_heavy');
        else this.startAttack(f, 'heavy');
      }
      // Priority 4: Block
      else if (input.block && isGrounded) {
        f.vx *= Math.pow(0.02, dt);
        this.setAction(f, 'block');
      }
      // Priority 5: Jump
      else if (input.jumpPressed && isGrounded) {
        const formSpd = f.shadowFormTimer > 0 ? 1.22 : 1;
        f.vy = JUMP_VELOCITY;
        f.vx = moveDir * f.config.stats.speed * f.speedMultiplier * formSpd * 0.95;
        this.setAction(f, 'jump');
        this.spawnDust(f.x, 0, 7);
        if (!this.demoMode) soundEngine.playJump();
      }
      // Priority 6: Crouch
      else if (input.down && isGrounded) {
        f.vx *= Math.pow(0.02, dt);
        this.setAction(f, 'crouch');
      }
      // Priority 7: Walk / Run
      else if (moveDir !== 0) {
        const sprinting = input.runDir === moveDir && isGrounded;
        const speedMult = (sprinting ? 1.52 : moveDir === f.facing ? 1.0 : 0.78) * (f.shadowFormTimer > 0 ? 1.22 : 1);
        f.vx = moveDir * f.config.stats.speed * f.speedMultiplier * speedMult;
        if (isGrounded) {
          if (sprinting) this.setAction(f, 'run');
          else this.setAction(f, moveDir === f.facing ? 'walk_fwd' : 'walk_back');
        }
      } else {
        f.vx *= Math.pow(0.008, dt);
        if (isGrounded) this.setAction(f, 'idle');
      }
    }

    // Apply physics & bounds
    f.x += f.vx * dt;
    if (f.y > 0 || f.vy !== 0) {
      f.vy -= GRAVITY * dt;
      f.y += f.vy * dt;
      // Transition cleanly from ascending jump to falling pose
      if (f.action === 'jump' && f.vy < -40) {
        this.setAction(f, 'fall');
      }
      if (f.y <= 0) {
        f.y = 0;
        if (f.vy < -280) {
          this.spawnDust(f.x, 0, 8);
          if (!this.demoMode) soundEngine.playLand();
          if (f.action === 'jump' || f.action === 'fall') {
            this.setAction(f, 'land');
          }
        } else if (f.action === 'jump' || f.action === 'fall') {
          this.setAction(f, 'idle');
        }
        f.vy = 0;
      }
    }

    // Wall bounce on heavy knockback
    if (f.x < -STAGE_HALF_WIDTH) {
      f.x = -STAGE_HALF_WIDTH;
      if (f.action === 'knockdown' && f.vx < -240) {
        f.vx = 180;
        this.spawnDust(-STAGE_HALF_WIDTH, 32, 6);
        this.shake(0.1, 4);
      } else {
        f.vx = 0;
      }
    } else if (f.x > STAGE_HALF_WIDTH) {
      f.x = STAGE_HALF_WIDTH;
      if (f.action === 'knockdown' && f.vx > 240) {
        f.vx = -180;
        this.spawnDust(STAGE_HALF_WIDTH, 32, 6);
        this.shake(0.1, 4);
      } else {
        f.vx = 0;
      }
    }

    // Keep slight proximity awareness for cloth
    void opp;
  }

  private setAction(f: FighterRuntime, next: FighterAction): void {
    if (f.action !== next) {
      f.action = next;
      f.actionTime = 0;
      f.hitConfirmed = false;
      f.comboBuffer = false;
      f.specialTriggered = false;
    }
  }

  private startDodge(f: FighterRuntime, input: InputState): void {
    const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    f.dodgeDir = moveDir !== 0 ? (moveDir > 0 ? 1 : -1) : (-f.facing as 1 | -1);
    f.dodgeCooldown = 0.65;
    f.invulnTime = Math.max(f.invulnTime, 0.24);
    f.perfectDodgeAwarded = false;
    f.dodgeCount += 1;
    this.setAction(f, 'dodge');
    this.spawnDust(f.x, 0, 9);
    this.spawnRing(f.x, 42, 34, f.shadowFormTimer > 0 ? '#c87cff' : '#7ce6ff');
    if (!this.demoMode) soundEngine.playDodge();
  }

  private activateShadowForm(f: FighterRuntime, opp: FighterRuntime): void {
    f.shadowFormTimer = f.shadowFormDuration;
    f.shadowFormActivations += 1;
    f.auraAlpha = 1;
    f.invulnTime = Math.max(f.invulnTime, 0.38);
    this.flashColor = '#a855f7';
    this.flashAlpha = 0.34;
    this.hitstop = 0.1;
    if (!this.demoMode) this.slowMoTimer = Math.max(this.slowMoTimer, 0.26);
    this.shake(0.3, 12);
    this.spawnPillar(f.x, '#b86cff', 72);
    this.spawnRing(f.x, 66, 98, '#e8b8ff');
    this.spawnLightningStar(f.x, 76, 86, f.config.accentColor);
    this.spawnCallout(f.x, 158, f.isBossFighter ? 'AWAKENED!' : 'SHADOW FORM!', '#e8b8ff', 1.32);
    if (!this.demoMode) soundEngine.playTransform();
    // Shockwave pushback if opponent stands right next to the awakening burst
    const dist = Math.abs(opp.x - f.x);
    if (dist < 175 && opp.action !== 'knockdown' && opp.invulnTime <= 0) {
      const pushDir = opp.x >= f.x ? 1 : -1;
      opp.vx = pushDir * 360;
      this.setAction(opp, 'hitstun');
      this.spawnSparks(opp.x, 62, 12, '#e8b8ff');
    }
  }

  private awardPerfectDodge(defender: FighterRuntime): void {
    if (defender.perfectDodgeAwarded) return;
    defender.perfectDodgeAwarded = true;
    defender.energy = Math.min(defender.maxEnergy, defender.energy + 12 * defender.energyMultiplier);
    if (!this.demoMode) this.slowMoTimer = Math.max(this.slowMoTimer, 0.09);
    this.spawnRing(defender.x, 56, 46, '#7ce6ff');
    this.spawnCallout(defender.x, 132, 'DODGE!', '#7ce6ff', 1.1);
  }

  private startAttack(f: FighterRuntime, attack: FighterAction): void {
    this.setAction(f, attack);
    const isHeavy =
      attack === 'heavy' ||
      attack === 'air_heavy' ||
      attack === 'crouch_heavy' ||
      attack === 'heavy_kick' ||
      attack === 'light3';
    if (!this.demoMode && attack !== 'special') {
      soundEngine.playSwing(isHeavy);
    }
  }

  private isAttackAction(a: FighterAction): boolean {
    return a in ATTACK_SPECS;
  }

  private checkAttackHit(attacker: FighterRuntime, defender: FighterRuntime): void {
    if (!this.isAttackAction(attacker.action) || attacker.hitConfirmed) return;
    if (defender.action === 'knockdown' || defender.action === 'defeat') return;

    const spec = ATTACK_SPECS[attacker.action];
    const formAtkBoost = attacker.shadowFormTimer > 0 ? 1.2 : 1;
    const atkSpd = Math.max(0.75, Math.min(1.75, (attacker.attackSpeedMultiplier || 1) * formAtkBoost));
    if (attacker.actionTime < spec.startup / atkSpd || attacker.actionTime > (spec.startup + spec.active) / atkSpd) return;

    const hit = this.collisionSystem.checkMeleeHit(attacker, defender, spec);
    if (!hit.connected) return;

    if (defender.action === 'dodge' && defender.invulnTime > 0) {
      this.awardPerfectDodge(defender);
      return;
    }
    if (defender.invulnTime > 0) return;

    attacker.hitConfirmed = true;
    this.applyHit(
      attacker,
      defender,
      spec.damage,
      spec.chipDamage,
      spec.knockbackX,
      spec.knockbackY,
      spec.height,
      Boolean(spec.causesKnockdown),
      spec.energyGain,
      spec.isSpecial ? true : spec.damage >= 18
    );
  }

  private processSpecialTriggers(attacker: FighterRuntime, defender: FighterRuntime): void {
    if (attacker.action !== 'special' || attacker.specialTriggered) return;
    if (attacker.actionTime < 0.24) return;
    attacker.specialTriggered = true;

    const id = attacker.config.id;
    const f = attacker.facing;
    const dmg = Math.round(30 * attacker.powerMultiplier * attacker.specialMultiplier);

    // If player has an equipped shop weapon (or fighter is one of the 12 expanded warriors), fire its distinct special ability!
    const sk =
      attacker.equippedSpecialKind ??
      (id !== 'kaelen' && id !== 'sora' && id !== 'bram' && id !== 'veyra' && id !== 'draven' && id !== 'malakor'
        ? attacker.config.specialKind
        : undefined);
    if (sk) {
      const accent = attacker.config.accentColor;
      const secondary = attacker.config.secondaryGlow;
      if (sk === 'crescent') {
        this.spawnProjectile({
          ownerSide: attacker.side,
          x: attacker.x + f * 65,
          y: 66,
          vx: f * 780,
          vy: 0,
          width: 78,
          height: 114,
          damage: dmg,
          color: accent,
          secondaryColor: secondary,
          kind: 'crescent',
          life: 1.15,
          facing: f,
        });
      } else if (sk === 'dash') {
        this.spawnRing(attacker.x, 60, 44, accent);
        this.spawnSparks(attacker.x, 60, 16, secondary);
        attacker.x = Math.max(-STAGE_HALF_WIDTH, Math.min(STAGE_HALF_WIDTH, defender.x + f * 72));
        attacker.facing = defender.x >= attacker.x ? 1 : -1;
        this.spawnRing(attacker.x, 60, 50, secondary);
        this.applyHit(attacker, defender, dmg * 0.95, 10, 380, 260, 'mid', true, 0, true);
      } else if (sk === 'shockwave') {
        this.shake(0.3, 13);
        this.spawnDust(attacker.x + f * 60, 0, 14);
        this.spawnProjectile({
          ownerSide: attacker.side,
          x: attacker.x + f * 72,
          y: 26,
          vx: f * 660,
          vy: 0,
          width: 108,
          height: 94,
          damage: dmg * 1.08,
          color: accent,
          secondaryColor: secondary,
          kind: 'shockwave',
          life: 1.1,
          facing: f,
        });
      } else if (sk === 'ember_wave') {
        this.spawnProjectile({
          ownerSide: attacker.side,
          x: attacker.x + f * 68,
          y: 64,
          vx: f * 720,
          vy: 0,
          width: 96,
          height: 96,
          damage: dmg * 1.04,
          color: accent,
          secondaryColor: secondary,
          kind: 'ember_wave',
          life: 1.18,
          facing: f,
        });
      } else if (sk === 'shadow_beam') {
        this.shake(0.32, 13);
        this.spawnPillar(defender.x, accent, 48);
        this.spawnProjectile({
          ownerSide: attacker.side,
          x: attacker.x + f * 96,
          y: 70,
          vx: f * 860,
          vy: 0,
          width: 150,
          height: 90,
          damage: dmg * 1.12,
          color: accent,
          secondaryColor: secondary,
          kind: 'shadow_beam',
          life: 1.05,
          facing: f,
        });
      } else if (sk === 'scythe_wave') {
        this.shake(0.34, 14);
        this.spawnPillar(defender.x, accent, 44);
        this.spawnPillar(attacker.x + f * 155, secondary, 38);
        this.spawnProjectile({
          ownerSide: attacker.side,
          x: attacker.x + f * 75,
          y: 70,
          vx: f * 760,
          vy: 0,
          width: 96,
          height: 126,
          damage: dmg * 1.15,
          color: accent,
          secondaryColor: secondary,
          kind: 'scythe_wave',
          life: 1.2,
          facing: f,
        });
      }
      return;
    }

    if (id === 'kaelen') {
      // Crimson Crescent slash projectile
      this.spawnProjectile({
        ownerSide: attacker.side,
        x: attacker.x + f * 65,
        y: 66,
        vx: f * 760,
        vy: 0,
        width: 72,
        height: 112,
        damage: dmg,
        color: '#ff5252',
        secondaryColor: '#d4a24c',
        kind: 'crescent',
        life: 1.1,
        facing: f,
      });
    } else if (id === 'sora') {
      // Tempest Flurry blinking shadow dash through opponent
      this.spawnRing(attacker.x, 60, 42, '#5ec9a8');
      this.spawnSparks(attacker.x, 60, 14, '#8ef5d6');
      attacker.x = Math.max(-STAGE_HALF_WIDTH, Math.min(STAGE_HALF_WIDTH, defender.x + f * 72));
      attacker.facing = defender.x >= attacker.x ? 1 : -1;
      this.spawnRing(attacker.x, 60, 46, '#8ef5d6');
      this.applyHit(attacker, defender, dmg * 0.9, 8, 360, 260, 'mid', true, 0, true);
    } else if (id === 'bram') {
      // Earthbreaker shockwave along the ground (Boss Phase II+ ignites siege pillar, Phase III fires faster tremor)
      this.shake(0.28, attacker.isBossFighter ? 15 : 12);
      this.spawnDust(attacker.x + f * 60, 0, 14);
      if (attacker.isBossFighter && attacker.bossPhase >= 2) {
        this.spawnPillar(defender.x, '#e08b3e', attacker.bossPhase === 3 ? 64 : 46);
      }
      this.spawnProjectile({
        ownerSide: attacker.side,
        x: attacker.x + f * 72,
        y: 26,
        vx: f * (attacker.isBossFighter && attacker.bossPhase === 3 ? 760 : 620),
        vy: 0,
        width: attacker.isBossFighter && attacker.bossPhase === 3 ? 116 : 96,
        height: 92,
        damage: dmg * 1.05,
        color: '#f5be6b',
        secondaryColor: '#e08b3e',
        kind: 'shockwave',
        life: 1.05,
        facing: f,
      });
    } else if (id === 'veyra') {
      // Phoenix Spiral ember wave
      this.spawnProjectile({
        ownerSide: attacker.side,
        x: attacker.x + f * 68,
        y: 64,
        vx: f * 690,
        vy: 0,
        width: 90,
        height: 92,
        damage: dmg,
        color: '#ff7838',
        secondaryColor: '#ffce6b',
        kind: 'ember_wave',
        life: 1.15,
        facing: f,
      });
    } else if (id === 'draven') {
      // Reaper Arc violet crescent (Boss Final Phase unleashes twin crescent volley!)
      this.spawnProjectile({
        ownerSide: attacker.side,
        x: attacker.x + f * 75,
        y: 70,
        vx: f * 710,
        vy: 0,
        width: 82,
        height: 122,
        damage: dmg * 1.04,
        color: '#b87cff',
        secondaryColor: '#f2cf84',
        kind: 'scythe_wave',
        life: 1.15,
        facing: f,
      });
      if (attacker.isBossFighter && attacker.bossPhase === 3) {
        this.spawnProjectile({
          ownerSide: attacker.side,
          x: attacker.x + f * 18,
          y: 34,
          vx: f * 580,
          vy: 0,
          width: 72,
          height: 82,
          damage: Math.round(dmg * 0.7),
          color: '#f2cf84',
          secondaryColor: '#a66cf0',
          kind: 'scythe_wave',
          life: 1.25,
          facing: f,
        });
      }
    } else if (id === 'malakor') {
      // Eclipse Judgment: Phase I twin pillars + beam, Phase II adds sweeping ground shockwave, Phase III triple pillars!
      this.shake(0.34, 15);
      this.spawnPillar(defender.x, '#b876ff', 44);
      this.spawnPillar(attacker.x + f * 160, '#f2cf84', 38);
      if (attacker.isBossFighter && attacker.bossPhase >= 3) {
        this.spawnPillar(defender.x + f * 120, '#d95f4a', 52);
      }
      this.spawnProjectile({
        ownerSide: attacker.side,
        x: attacker.x + f * 105,
        y: 72,
        vx: f * 840,
        vy: 0,
        width: 148,
        height: 90,
        damage: dmg * 1.12,
        color: '#f2cf84',
        secondaryColor: '#b876ff',
        kind: 'shadow_beam',
        life: 1.0,
        facing: f,
      });
      if (attacker.isBossFighter && attacker.bossPhase >= 2) {
        this.spawnProjectile({
          ownerSide: attacker.side,
          x: attacker.x + f * 55,
          y: 26,
          vx: f * 640,
          vy: 0,
          width: 96,
          height: 86,
          damage: Math.round(dmg * 0.72),
          color: '#b876ff',
          secondaryColor: '#f2cf84',
          kind: 'shockwave',
          life: 1.1,
          facing: f,
        });
      }
    }
  }

  private applyHit(
    attacker: FighterRuntime,
    defender: FighterRuntime,
    baseDamage: number,
    chipDamage: number,
    kbX: number,
    kbY: number,
    height: 'high' | 'mid' | 'low',
    causesKnockdown: boolean,
    energyGain: number,
    isHeavy: boolean
  ): void {
    const dir = defender.x >= attacker.x ? 1 : -1;
    const isBlocking = defender.action === 'block' || defender.action === 'blockstun';
    // Low hits break standing block! (must crouch or jump)
    const blocked = isBlocking && height !== 'low';
    const isPerfectParry = this.combatSystem.isPerfectParry(
      blocked,
      this.globalTime,
      defender.blockStartTime,
      Boolean(defender.hasIronWill)
    );

    const hitX = (attacker.x + defender.x) * 0.5 + dir * 16;
    const hitY = 66 + defender.y * 0.5;

    if (isPerfectParry) {
      defender.parryFlash = 0.28;
      const parryGain = defender.hasIronWill ? 35 : 28;
      defender.energy = Math.min(defender.maxEnergy, defender.energy + parryGain * defender.energyMultiplier);
      defender.parries += 1;
      attacker.vx = -dir * 260;
      this.setAction(attacker, 'parry_stun');
      this.hitstop = 0.1;
      if (!this.demoMode) this.slowMoTimer = Math.max(this.slowMoTimer, 0.22);
      this.shake(0.16, 7);
      this.spawnRing(hitX, hitY, 54, '#f2cf84');
      this.spawnLightningStar(hitX, hitY, 74, '#8ce8ff');
      this.spawnSparks(hitX, hitY, 20, '#fff2b0');
      this.spawnCallout(defender.x, 128, 'PARRY!', '#f2cf84', 1.15);
      if (!this.demoMode) soundEngine.playSwordClash();
      return;
    }

    if (blocked) {
      const chip = Math.max(1, Math.round((chipDamage * attacker.powerMultiplier) / defender.defenseMultiplier));
      defender.hp = Math.max(1, defender.hp - chip);
      defender.vx = dir * kbX * 0.45;
      defender.energy = Math.min(defender.maxEnergy, defender.energy + 7 * defender.energyMultiplier);
      attacker.energy = Math.min(attacker.maxEnergy, attacker.energy + energyGain * 0.45 * attacker.energyMultiplier);
      this.setAction(defender, 'blockstun');
      this.hitstop = 0.045;
      this.shake(0.08, 3);
      this.spawnSparks(hitX, hitY, 9, '#f2cf84');
      if (!this.demoMode) soundEngine.playBlock(false);
      return;
    }

    // Clean hit! Delegate Counter Hit, Crit Chance & Combo Scaling to CombatSystem
    const isCounter = this.combatSystem.isAttackingAction(defender.action) && defender.action !== 'special';
    const critChance = this.combatSystem.calculateCritChance(
      isHeavy || attacker.action === 'light3',
      isCounter,
      attacker.attackSpeedMultiplier
    );
    const isCrit = attacker.action !== 'special' && Math.random() < critChance;

    attacker.comboCount += 1;
    attacker.comboTimer = 1.65;
    attacker.maxCombo = Math.max(attacker.maxCombo, attacker.comboCount);
    const attackerFormMult = attacker.shadowFormTimer > 0 ? 1.32 : 1;
    const defenderFormBonus = defender.shadowFormTimer > 0 ? 0.15 : 0;
    const defenderDefenseFrac = Math.max(
      0,
      Math.min(0.68, 1 - 1 / Math.max(1, defender.defenseMultiplier) + defenderFormBonus)
    );
    const calc = this.combatSystem.calculateDamage({
      baseDamage,
      chipDamage,
      attackerPower: attacker.powerMultiplier * attackerFormMult,
      defenderDefense: defenderDefenseFrac,
      defenderComboCount: attacker.comboCount,
      isBlocked: false,
      isCounterHit: isCounter,
      isCriticalHit: isCrit,
      attackHeight: height,
    });
    const damage = Math.max(2, Math.round(calc.finalDamage));

    defender.hp = Math.max(0, defender.hp - damage);
    attacker.damageDealt += damage;
    // Shadow Form lifesteal rewards aggressive combo pressure!
    if (attacker.shadowFormTimer > 0 && attacker.hp > 0) {
      attacker.hp = Math.min(attacker.maxHp, attacker.hp + 2);
    }
    if (attacker.shadowFormTimer <= 0) {
      attacker.energy = Math.min(
        attacker.maxEnergy,
        attacker.energy + energyGain * attacker.energyMultiplier * (isCrit ? 1.25 : 1)
      );
    }
    if (defender.shadowFormTimer <= 0) {
      defender.energy = Math.min(
        defender.maxEnergy,
        defender.energy + energyGain * 0.6 * defender.energyMultiplier
      );
    }

    // Combo Tier milestone callouts!
    const cc = attacker.comboCount;
    if (cc === 4 || cc === 6 || cc === 8 || cc === 10) {
      const label =
        cc >= 10 ? 'GODLIKE!' : cc >= 8 ? 'SHADOW MASTER!' : cc >= 6 ? 'BRUTAL!' : 'SAVAGE!';
      const col = cc >= 10 ? '#ff6eff' : cc >= 8 ? '#ffe484' : cc >= 6 ? '#ff7b6b' : '#7ce6ff';
      this.spawnCallout(attacker.x, 168, label, col, cc >= 8 ? 1.32 : 1.16);
      if (!this.demoMode) soundEngine.playComboTier(cc);
    }

    // Boss multi-phase escalation (Phase II at 65% HP, Final Phase at 30% HP)
    if (defender.side === 'enemy' && defender.hp > 0 && evaluateBossPhase(defender)) {
      const isFinal = defender.bossPhase === 3;
      this.slowMoTimer = Math.max(this.slowMoTimer, 0.42);
      this.shake(0.32, 11);
      this.flashColor = isFinal ? '#c43b3b' : defender.config.secondaryGlow;
      this.flashAlpha = 0.28;
      this.spawnRing(defender.x, 70, isFinal ? 130 : 95, defender.config.accentColor);
      this.spawnPillar(defender.x, defender.config.secondaryGlow, isFinal ? 84 : 62);
      this.spawnCallout(defender.x, 158, isFinal ? 'FINAL PHASE' : 'PHASE II', '#f2cf84', 1.35);
      defender.energy = Math.min(defender.maxEnergy, defender.energy + 35);
      if (!this.demoMode) soundEngine.playGong();
    }

    const triggerHeavyFeel = isHeavy || isCrit;
    defender.hitFlash = triggerHeavyFeel ? 0.18 : 0.11;
    defender.vx = dir * kbX * (isCrit ? 1.18 : 1);
    if (kbY > 0 || (isCrit && causesKnockdown)) defender.vy = Math.max(kbY, isCrit ? 220 : 0);

    this.setAction(defender, causesKnockdown || isCrit || defender.hp <= 0 ? 'knockdown' : 'hitstun');
    this.hitstop = isCrit ? 0.105 : isHeavy ? 0.085 : 0.048;
    if (!this.demoMode && triggerHeavyFeel && (causesKnockdown || isCrit)) {
      this.slowMoTimer = Math.max(this.slowMoTimer, attacker.action === 'special' ? 0.24 : isCrit ? 0.15 : 0.11);
    }
    this.shake(triggerHeavyFeel ? 0.22 : 0.1, isCrit ? 13 : isHeavy ? 10 : 4.5);

    this.spawnSparks(hitX, hitY, triggerHeavyFeel ? 22 : 12, triggerHeavyFeel ? attacker.config.secondaryGlow : attacker.config.accentColor);
    this.spawnInkBurst(hitX, hitY, dir, isCrit ? 16 : isHeavy ? 11 : 7, isCrit ? '#ffffff' : '#f4f7fb');
    this.spawnRing(hitX, hitY, isCrit ? 58 : isHeavy ? 42 : 26, isCrit ? '#fff2b0' : attacker.config.accentColor);

    if (isCrit) {
      this.flashColor = '#fff5d6';
      this.flashAlpha = 0.22;
      this.spawnLightningStar(hitX, hitY, 82, '#ffe484');
      this.spawnCallout(defender.x, 146 + defender.y * 0.5, 'CRITICAL!', '#ffe484', 1.28);
      if (!this.demoMode) soundEngine.playSwordClash();
    } else if (attacker.action === 'special') {
      this.spawnLightningStar(hitX, hitY, 76, attacker.config.secondaryGlow);
    } else if (isCounter) {
      this.spawnLightningStar(hitX, hitY, 52, '#8ef2ff');
      this.spawnCallout(defender.x, 142 + defender.y * 0.5, 'COUNTER!', '#8ef2ff', 1.12);
    }
    this.spawnCallout(
      defender.x,
      118 + defender.y * 0.5,
      `-${damage}`,
      isCrit ? '#ffe484' : isHeavy ? '#ffcf70' : '#f3eee3',
      isCrit ? 1.28 : isHeavy ? 1.15 : 0.92
    );

    if (!this.demoMode) soundEngine.playHit(triggerHeavyFeel);
  }

  private spawnProjectile(p: Omit<Projectile, 'id' | 'maxLife' | 'hit'>): void {
    this.projectiles.push({
      ...p,
      id: this.nextId++,
      maxLife: p.life,
      hit: false,
    });
  }

  private updateProjectiles(dt: number): void {
    for (const p of this.projectiles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      if (Math.random() < 0.65) {
        this.particles.push({
          x: p.x - p.facing * 20,
          y: p.y + (Math.random() - 0.5) * 44,
          vx: -p.facing * (40 + Math.random() * 80),
          vy: (Math.random() - 0.5) * 60,
          size: 3 + Math.random() * 3,
          color: p.color,
          alpha: 0.85,
          life: 0.28,
          maxLife: 0.28,
          gravity: 0,
          kind: 'ember',
        });
      }

      if (!p.hit) {
        const target = p.ownerSide === 'player' ? this.enemy : this.player;
        const owner = p.ownerSide === 'player' ? this.player : this.enemy;
        if (target.action !== 'knockdown' && this.collisionSystem.checkProjectileHit(p, target)) {
          if (target.action === 'dodge' && target.invulnTime > 0) {
            this.awardPerfectDodge(target);
          } else if (target.invulnTime <= 0) {
            p.hit = true;
            p.life = 0.05;
            this.applyHit(
              owner,
              target,
              p.damage / Math.max(0.5, owner.powerMultiplier),
              12,
              440,
              260,
              p.kind === 'shockwave' ? 'low' : 'mid',
              true,
              0,
              true
            );
          }
        }
      }
    }
    this.projectiles = this.projectiles.filter((p) => p.life > 0 && Math.abs(p.x) < STAGE_HALF_WIDTH + 220);
  }

  private resolveTimeOut(): void {
    if (this.player.hp >= this.enemy.hp) {
      this.endRound('player', 'Time Over');
    } else {
      this.endRound('enemy', 'Time Over');
    }
  }

  private resolveRoundKo(): void {
    const winner: 'player' | 'enemy' = this.enemy.hp <= 0 ? 'player' : 'enemy';
    this.endRound(winner, 'K.O.');
  }

  private endRound(winner: 'player' | 'enemy', reason: string): void {
    if (this.phase !== 'fight') return;
    this.phase = 'round_end';
    this.phaseTimer = 1.9;
    this.slowMoTimer = 0.72;
    this.flashColor = '#ffffff';
    this.flashAlpha = 0.45;
    this.shake(0.32, 13);
    soundEngine.playGong();

    if (winner === 'player') {
      this.playerRounds += 1;
      this.setAction(this.player, 'victory');
      this.setAction(this.enemy, 'defeat');
      this.bannerText = reason;
      this.bannerSubtext = `${this.player.config.name} Wins`;
    } else {
      this.enemyRounds += 1;
      this.setAction(this.enemy, 'victory');
      this.setAction(this.player, 'defeat');
      this.bannerText = reason;
      this.bannerSubtext = `${this.enemy.config.name} Wins`;
    }
    this.emitHud();
  }

  private advanceAfterRound(): void {
    if (this.matchConfig.mode === 'survival') {
      if (this.playerRounds >= 1) {
        // Record cumulative Arena run stats before advancing!
        this.arenaRunDamage += this.player.damageDealt;
        this.arenaRunMaxCombo = Math.max(this.arenaRunMaxCombo, this.player.maxCombo);
        this.arenaRunParries += this.player.parries;
        const clearedBoss = this.survivalWave % 3 === 0;
        const clearedRewardWave = !clearedBoss && this.survivalWave % 4 === 0;
        this.survivalScore += clearedBoss
          ? 420 + this.survivalWave * 75
          : clearedRewardWave
          ? 280 + this.survivalWave * 55
          : 160 + this.survivalWave * 45;

        // Next Endless Arena Wave — cycles through all 60 unique enemies & 16 bosses!
        this.survivalWave += 1;
        const isBossWave = this.survivalWave % 3 === 0;
        const isEliteWave = !isBossWave && this.survivalWave % 5 === 0;

        if (isBossWave) {
          const bossIdx = (Math.floor(this.survivalWave / 3) - 1) % BOSS_ENCOUNTERS.length;
          const boss = BOSS_ENCOUNTERS[bossIdx];
          this.matchConfig.enemyId = boss.bossId;
          this.matchConfig.enemyNameOverride = boss.name;
          this.matchConfig.enemyTitleOverride = boss.title;
          this.matchConfig.enemyTemplateId = undefined;
          this.matchConfig.bossMusicTheme = boss.musicTheme ?? 'boss';
          this.matchConfig.enemyWeaponOverride = boss.weaponOverride;
          this.matchConfig.enemyHeadgearOverride = boss.headgearOverride;
          this.matchConfig.enemyAccentOverride = boss.accentOverride;
          this.matchConfig.enemySecondaryOverride = boss.secondaryOverride;
          this.matchConfig.enemyEyeOverride = boss.eyeOverride;
          this.matchConfig.enemyHeightOverride = boss.heightOverride;
          this.matchConfig.enemyBulkOverride = boss.bulkOverride;
          this.matchConfig.enemySpeedScale = 1;
          this.matchConfig.enemyDefenseScale = 1;
          this.matchConfig.enemyAggressionOverride = undefined;
          this.matchConfig.enemyPersonalityOverride = undefined;
          this.matchConfig.enemyBlockSkillOverride = undefined;
          this.matchConfig.enemyComboDriveOverride = undefined;
          this.matchConfig.enemyIsElite = false;
          this.matchConfig.arenaId = boss.arenaId;
          this.matchConfig.difficulty = 'boss';
          this.matchConfig.enemyHpScale = 1.05 + this.survivalWave * 0.08;
          this.matchConfig.enemyPowerScale = 0.96 + this.survivalWave * 0.06;
        } else {
          const pool = SURVIVAL_ENEMY_ORDER.length > 0 ? SURVIVAL_ENEMY_ORDER : ENEMY_ROSTER;
          const tpl = pool[(this.survivalWave - 1) % pool.length];
          const eliteMult = isEliteWave ? 1.15 : 1;
          this.matchConfig.enemyId = tpl.baseArchetype;
          this.matchConfig.enemyNameOverride = isEliteWave && !tpl.isElite ? `Elite ${tpl.name}` : tpl.name;
          this.matchConfig.enemyTitleOverride = tpl.title;
          this.matchConfig.enemyTemplateId = tpl.id;
          this.matchConfig.bossMusicTheme = undefined;
          this.matchConfig.enemyWeaponOverride = tpl.weaponKind;
          this.matchConfig.enemyHeadgearOverride = tpl.headgear;
          this.matchConfig.enemyAccentOverride = tpl.accentColor;
          this.matchConfig.enemySecondaryOverride = tpl.secondaryGlow;
          this.matchConfig.enemyEyeOverride = tpl.eyeColor;
          this.matchConfig.enemyHeightOverride = tpl.heightScale;
          this.matchConfig.enemyBulkOverride = tpl.bulkScale;
          this.matchConfig.enemySpeedScale = tpl.speedScale;
          this.matchConfig.enemyDefenseScale = tpl.defenseScale;
          this.matchConfig.enemyAggressionOverride = tpl.aiAggression;
          this.matchConfig.enemyPersonalityOverride = tpl.aiPersonality;
          this.matchConfig.enemyBlockSkillOverride = tpl.blockSkill;
          this.matchConfig.enemyComboDriveOverride = tpl.comboDrive;
          this.matchConfig.enemyIsElite = isEliteWave || Boolean(tpl.isElite);
          this.matchConfig.arenaId = tpl.arenaId;
          this.matchConfig.enemyHpScale = tpl.hpScale * eliteMult * (0.85 + this.survivalWave * 0.075);
          this.matchConfig.enemyPowerScale = tpl.powerScale * eliteMult * (0.8 + this.survivalWave * 0.055);
          this.matchConfig.difficulty =
            this.survivalWave >= 8 || isEliteWave
              ? 'hard'
              : this.survivalWave >= 4
              ? 'normal'
              : tpl.difficulty;
        }
        this.playerRounds = 0;
        this.enemyRounds = 0;
        this.setupRound(false);
        this.emitHud();
      } else {
        this.finishMatch(false);
      }
      return;
    }

    // Standard Best-of-3 rounds (first to 2 round wins!)
    if (this.playerRounds >= 2) {
      this.finishMatch(true);
    } else if (this.enemyRounds >= 2) {
      this.finishMatch(false);
    } else {
      this.round += 1;
      this.setupRound(false);
      this.emitHud();
    }
  }

  private finishMatch(won: boolean): void {
    if (this.matchResultEmitted) return;
    this.matchResultEmitted = true;
    this.phase = 'match_end';
    this.bannerText = '';
    this.bannerSubtext = '';

    if (won) soundEngine.playVictory();
    else soundEngine.playDefeat();

    let coinsEarned = won ? 90 : 30;
    const bonusCoins = this.player.parries * 15 + this.player.maxCombo * 8;
    let chapterCompleted: number | undefined;
    let bossDefeatedId: string | undefined;
    const newlyUnlockedFighters: FighterId[] = [];
    const newlyUnlockedArenas: ArenaId[] = [];
    let hasNextLevel = false;
    let nextChapter: number | undefined;
    let nextBossId: string | undefined;

    let tournamentRoundWon: number | undefined;
    let tournamentChampion = false;

    if (this.matchConfig.mode === 'story' && this.matchConfig.chapterNumber) {
      const ch = STORY_CHAPTERS.find((c) => c.chapter === this.matchConfig.chapterNumber);
      if (ch) {
        coinsEarned = won ? ch.rewardCoins : Math.round(ch.rewardCoins * 0.2);
        if (won) {
          chapterCompleted = ch.chapter;
          if (ch.unlocksFighter && !this.progress.unlockedFighters.includes(ch.unlocksFighter)) {
            newlyUnlockedFighters.push(ch.unlocksFighter);
          }
          if (ch.unlocksArena && !this.progress.unlockedArenas.includes(ch.unlocksArena)) {
            newlyUnlockedArenas.push(ch.unlocksArena);
          }
          if (ch.chapter < STORY_CHAPTERS.length) {
            hasNextLevel = true;
            nextChapter = ch.chapter + 1;
          }
        }
      }
    } else if (this.matchConfig.mode === 'boss' && this.matchConfig.bossEncounterId) {
      const idx = BOSS_ENCOUNTERS.findIndex((b) => b.id === this.matchConfig.bossEncounterId);
      const boss = BOSS_ENCOUNTERS[idx];
      if (boss) {
        coinsEarned = won ? boss.rewardCoins : Math.round(boss.rewardCoins * 0.2);
        if (won) {
          bossDefeatedId = boss.id;
          if (boss.unlocksFighter && !this.progress.unlockedFighters.includes(boss.unlocksFighter)) {
            newlyUnlockedFighters.push(boss.unlocksFighter);
          }
          if (idx >= 0 && idx + 1 < BOSS_ENCOUNTERS.length) {
            hasNextLevel = true;
            nextBossId = BOSS_ENCOUNTERS[idx + 1].id;
          }
        }
      }
    } else if (this.matchConfig.mode === 'tournament') {
      const tRound = this.matchConfig.tournamentRound ?? 1;
      const entry = TOURNAMENT_BRACKET.find((b) => b.round === tRound);
      if (entry) {
        coinsEarned = won ? entry.rewardCoins : Math.round(entry.rewardCoins * 0.25);
        if (won) {
          tournamentRoundWon = tRound;
          if (tRound === 2 && !this.progress.unlockedArenas.includes('frozen_mountains')) {
            newlyUnlockedArenas.push('frozen_mountains');
          }
          if (tRound >= TOURNAMENT_BRACKET.length) {
            tournamentChampion = true;
            hasNextLevel = false;
          } else {
            hasNextLevel = true;
          }
        }
      }
    }

    const isArena = this.matchConfig.mode === 'survival';
    const totalDamage = isArena ? this.arenaRunDamage + this.player.damageDealt : this.player.damageDealt;
    const totalMaxCombo = isArena ? Math.max(this.arenaRunMaxCombo, this.player.maxCombo) : this.player.maxCombo;
    const totalParries = isArena ? this.arenaRunParries + this.player.parries : this.player.parries;
    const wavesCleared = isArena ? Math.max(0, this.survivalWave - 1) : undefined;
    const isNewRecord = isArena && wavesCleared !== undefined && wavesCleared > this.progress.survivalBestWave;

    let xpEarned = won ? 75 : 22;
    if (this.matchConfig.enemyCoinReward !== undefined) {
      coinsEarned = won ? this.matchConfig.enemyCoinReward : Math.round(this.matchConfig.enemyCoinReward * 0.25);
    }
    if (this.matchConfig.enemyXpReward !== undefined) {
      xpEarned = won ? this.matchConfig.enemyXpReward : Math.round(this.matchConfig.enemyXpReward * 0.28);
    } else if (this.matchConfig.mode === 'boss' && this.matchConfig.bossEncounterId) {
      const boss = BOSS_ENCOUNTERS.find((b) => b.id === this.matchConfig.bossEncounterId);
      if (boss?.xpReward) xpEarned = won ? boss.xpReward : Math.round(boss.xpReward * 0.25);
    } else if (this.matchConfig.mode === 'story' && this.matchConfig.chapterNumber) {
      xpEarned = won ? 95 + this.matchConfig.chapterNumber * 35 : 30;
    } else if (this.matchConfig.mode === 'tournament') {
      xpEarned = won ? 110 + (this.matchConfig.tournamentRound ?? 1) * 45 : 35;
    }
    xpEarned += totalParries * 8 + totalMaxCombo * 4;

    if (isArena) {
      coinsEarned = Math.max(35, (wavesCleared ?? 0) * 105 + 35);
      xpEarned = Math.max(30, (wavesCleared ?? 0) * 65 + 25 + totalParries * 8);
    }

    const isMultiplayer =
      this.matchConfig.mode === 'local_mp' || this.matchConfig.mode === 'online_mp';
    const winnerSide: 'player' | 'enemy' = won ? 'player' : 'enemy';

    this.summary = {
      won,
      mode: this.matchConfig.mode,
      coinsEarned: isMultiplayer ? 0 : coinsEarned,
      bonusCoins: isMultiplayer ? 0 : isArena ? totalParries * 15 + totalMaxCombo * 8 : bonusCoins,
      xpEarned: isMultiplayer ? 0 : xpEarned,
      roundsWon: this.playerRounds,
      roundsLost: this.enemyRounds,
      maxCombo: totalMaxCombo,
      parries: totalParries,
      dodges: this.player.dodgeCount,
      shadowForms: this.player.shadowFormActivations,
      waveReached: isArena ? this.survivalWave : undefined,
      wavesCleared,
      arenaScore: isArena ? this.survivalScore : undefined,
      damageDealt: Math.round(totalDamage),
      isNewRecord,
      chapterCompleted,
      bossDefeatedId,
      enemyTemplateId: this.matchConfig.enemyTemplateId,
      tournamentRoundWon,
      tournamentChampion,
      newlyUnlockedFighters,
      newlyUnlockedArenas,
      playerName: this.matchConfig.playerNameOverride ?? this.player.config.name,
      enemyName: this.matchConfig.enemyNameOverride ?? this.enemy.config.name,
      winnerSide,
      isMultiplayer,
      friendlyMatch: this.matchConfig.friendlyMatch,
      arenaId: this.matchConfig.arenaId,
      hasNextLevel: isMultiplayer ? false : hasNextLevel,
      nextChapter,
      nextBossId,
    };

    // Broadcast final match_end snapshot immediately so guest sees the result without delay
    if (this.matchConfig.mode === 'online_mp' && this.matchConfig.onlineRole === 'host') {
      this.netSeq += 1;
      this.onNetSnapshotSend?.({
        type: 'snapshot',
        seq: this.netSeq,
        t: this.globalTime,
        phase: this.phase,
        round: this.round,
        timer: this.timer,
        playerRounds: this.playerRounds,
        enemyRounds: this.enemyRounds,
        bannerText: this.bannerText,
        bannerSubtext: this.bannerSubtext,
        player: this.serializeFighter(this.player),
        enemy: this.serializeFighter(this.enemy),
        projectiles: this.projectiles.map((p) => ({ ...p })),
        summary: this.summary,
      });
    }

    // Never allow local/online multiplayer matches to mutate single-player saved progress
    if (!isMultiplayer) {
      this.onMatchComplete(this.summary);
    }
    this.emitHud();
  }

  private shake(duration: number, intensity: number): void {
    this.shakeTime = Math.max(this.shakeTime, duration);
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
  }

  private spawnSparks(x: number, y: number, count: number, color: string): void {
    const scale =
      this.progress.graphicsQuality === 'low'
        ? 0.45
        : this.progress.graphicsQuality === 'medium'
        ? 0.72
        : 1;
    const finalCount = Math.max(2, Math.round(count * scale));
    for (let i = 0; i < finalCount; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 220 + Math.random() * 520;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd + 110,
        size: 1.8 + Math.random() * 2.2,
        color: i % 3 === 0 ? '#ffffff' : color,
        alpha: 1,
        life: 0.25 + Math.random() * 0.22,
        maxLife: 0.45,
        gravity: 980,
        kind: 'spark',
      });
    }
  }

  private spawnInkBurst(x: number, y: number, dir: number, count: number, color: string): void {
    const scale =
      this.progress.graphicsQuality === 'low'
        ? 0.45
        : this.progress.graphicsQuality === 'medium'
        ? 0.72
        : 1;
    const finalCount = Math.max(2, Math.round(count * scale));
    for (let i = 0; i < finalCount; i++) {
      const spread = (Math.random() - 0.5) * 1.65;
      const spd = 200 + Math.random() * 540;
      const vx = Math.cos(spread) * spd * dir;
      const vy = Math.sin(spread) * spd + 120 + Math.random() * 110;
      this.particles.push({
        x,
        y,
        vx,
        vy,
        size: 3.5 + Math.random() * 5.2,
        color,
        alpha: 0.94,
        life: 0.2 + Math.random() * 0.18,
        maxLife: 0.36,
        gravity: 620,
        kind: 'ink',
        rotation: Math.atan2(-vy, vx),
      });
    }
  }

  private spawnDust(x: number, y: number, count: number): void {
    const scale =
      this.progress.graphicsQuality === 'low'
        ? 0.45
        : this.progress.graphicsQuality === 'medium'
        ? 0.75
        : 1;
    const finalCount = Math.max(2, Math.round(count * scale));
    for (let i = 0; i < finalCount; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 32,
        y: y + Math.random() * 8,
        vx: (Math.random() - 0.5) * 140,
        vy: 30 + Math.random() * 90,
        size: 7 + Math.random() * 10,
        color: 'rgba(205, 192, 175, 0.55)',
        alpha: 0.5,
        life: 0.38 + Math.random() * 0.2,
        maxLife: 0.55,
        gravity: -40,
        kind: 'dust',
      });
    }
  }

  private spawnRing(x: number, y: number, size: number, color: string): void {
    this.particles.push({
      x,
      y,
      vx: 0,
      vy: 0,
      size,
      color,
      alpha: 0.9,
      life: 0.32,
      maxLife: 0.32,
      gravity: 0,
      kind: 'ring',
    });
  }

  private spawnPillar(x: number, color: string, size: number): void {
    this.particles.push({
      x,
      y: 0,
      vx: 0,
      vy: 0,
      size,
      color,
      alpha: 0.85,
      life: 0.52,
      maxLife: 0.52,
      gravity: 0,
      kind: 'pillar',
    });
  }

  private spawnLightningStar(x: number, y: number, size: number, color: string): void {
    this.particles.push({
      x,
      y,
      vx: 0,
      vy: 0,
      size,
      color,
      alpha: 1,
      life: 0.26,
      maxLife: 0.26,
      gravity: 0,
      kind: 'lightning_star',
      rotation: (Math.random() - 0.5) * 0.55,
      vRot: 0.8,
    });
  }

  private spawnCallout(x: number, y: number, text: string, color: string, scale = 1): void {
    if (this.demoMode) return;
    this.callouts.push({
      id: this.nextId++,
      x,
      y,
      text,
      color,
      life: 0.72,
      maxLife: 0.72,
      scale,
    });
  }

  private updateParticles(dt: number): void {
    for (const pt of this.particles) {
      pt.life -= dt;
      pt.vy -= pt.gravity * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      if (pt.rotation !== undefined && pt.vRot !== undefined) {
        pt.rotation += pt.vRot * dt;
      }
    }
    this.particles = this.particles.filter((p) => p.life > 0);
  }

  private updateCallouts(dt: number): void {
    for (const c of this.callouts) {
      c.life -= dt;
      c.y += dt * 42;
    }
    this.callouts = this.callouts.filter((c) => c.life > 0);
  }

  private updateCamera(dt: number): void {
    const isBossIntro =
      !this.demoMode &&
      this.phase === 'intro' &&
      this.enemy.isBossFighter &&
      this.round === 1 &&
      this.phaseTimer > 0.65;
    const midX = isBossIntro
      ? this.enemy.x * 0.62
      : (this.player.x + this.enemy.x) * 0.5;
    // On widescreen Title Screen demo mode, offset camera left so the two large animated
    // warriors frame cleanly on the RIGHT side beside the left navigation menu.
    const demoOffset = this.demoMode && this.width >= 960 ? -190 : 0;
    const targetCamX = Math.max(-280, Math.min(280, midX * 0.55 + demoOffset));
    this.camX += (targetCamX - this.camX) * Math.min(1, dt * 6);

    const dist = Math.abs(this.player.x - this.enemy.x);
    const idealZoom =
      this.height < 500
        ? 0.9
        : this.width < 680
        ? 0.92
        : this.width < 920
        ? 1.08
        : this.width < 1200
        ? 1.24
        : 1.42;
    const demoBoost = this.demoMode && this.width >= 960 ? 1.08 : 1.0;
    const bossZoomBoost = isBossIntro ? 1.15 : 1.0;
    const dynamicZoom = idealZoom * demoBoost * bossZoomBoost * (1.06 - Math.min(0.22, Math.max(0, (dist - 190) / 1150)));
    this.camZoom += (dynamicZoom - this.camZoom) * Math.min(1, dt * 4.5);
  }

  private getGroundY(): number {
    if (this.height < 520) return this.height * 0.7;
    return this.height * (this.width < 700 ? 0.74 : 0.81);
  }

  private render(): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    const groundY = this.getGroundY();
    const arenaId = this.matchConfig.arenaId;
    const arena = this.getArenaData(arenaId);

    // Arena backdrop with parallax (skip eager raster download while opaque TitleScreen covers canvas)
    drawArena(ctx, arenaId, this.width, this.height, groundY, this.camX, this.globalTime, false, !this.demoMode);

    // Ambient falling petals / embers / fireflies / void sparks (skipped on Low quality)
    if (this.progress.graphicsQuality !== 'low') {
      drawAmbientParticles(ctx, arena, this.width, this.height, this.globalTime);
    }

    // Screen shake offset
    const sx = this.shakeTime > 0 ? (Math.random() - 0.5) * this.shakeIntensity * 2 : 0;
    const sy = this.shakeTime > 0 ? (Math.random() - 0.5) * this.shakeIntensity * 2 : 0;

    // World space transform centered on camera
    ctx.save();
    ctx.translate(this.width * 0.5 + sx, groundY + sy);
    ctx.scale(this.camZoom, this.camZoom);
    ctx.translate(-this.camX, -groundY);

    // Draw particles behind fighters (pillars/rings)
    for (const pt of this.particles) {
      if (pt.kind === 'pillar' || pt.kind === 'dust') drawParticle(ctx, pt, groundY);
    }

    // Keep GameRenderer camera state synchronized
    this.gameRenderer.camera.x = this.camX;
    this.gameRenderer.camera.zoom = this.camZoom;

    // Draw fighters through GameRenderer (supports raster sprite sheets + skeletal silhouette fallback)
    if (this.enemyController) {
      this.gameRenderer.drawFighterEntity(ctx, this.enemy, this.enemyController.animator, groundY, arena, this.globalTime);
    } else {
      drawFighter(ctx, this.enemy, groundY, arena, this.globalTime);
    }
    if (this.playerController) {
      this.gameRenderer.drawFighterEntity(ctx, this.player, this.playerController.animator, groundY, arena, this.globalTime);
    } else {
      drawFighter(ctx, this.player, groundY, arena, this.globalTime);
    }

    // Draw projectiles
    for (const pr of this.projectiles) {
      drawProjectile(ctx, pr, groundY);
    }

    // Draw foreground sparks & rings
    for (const pt of this.particles) {
      if (pt.kind !== 'pillar' && pt.kind !== 'dust') drawParticle(ctx, pt, groundY);
    }

    // Draw floating damage & parry callouts
    for (const c of this.callouts) {
      drawCallout(ctx, c, groundY);
    }

    ctx.restore();

    // Subtle drifting foreground mist along lower combat plane (High quality only)
    if (this.progress.graphicsQuality === 'high') {
      drawForegroundFog(ctx, arenaId, this.width, this.height, groundY, this.camX, this.globalTime);
    }

    // Boss Phase II / Final Phase dramatic atmospheric vignette shift
    if (!this.demoMode && this.enemy.isBossFighter && this.enemy.bossPhase >= 2) {
      const pulse = 0.08 + Math.sin(this.globalTime * (this.enemy.bossPhase === 3 ? 4.2 : 2.2)) * 0.035;
      const edgeGrad = ctx.createRadialGradient(
        this.width * 0.5,
        this.height * 0.45,
        this.width * 0.24,
        this.width * 0.5,
        this.height * 0.5,
        this.width * 0.68
      );
      edgeGrad.addColorStop(0, 'rgba(0,0,0,0)');
      edgeGrad.addColorStop(
        1,
        this.enemy.bossPhase === 3
          ? `rgba(180, 32, 32, ${pulse + 0.16})`
          : `rgba(130, 72, 180, ${pulse + 0.1})`
      );
      ctx.fillStyle = edgeGrad;
      ctx.fillRect(0, 0, this.width, this.height);
    }

    // Screen flash (Special / KO dramatic pulse)
    if (this.flashAlpha > 0.01) {
      ctx.fillStyle = this.flashColor;
      ctx.globalAlpha = this.flashAlpha;
      ctx.fillRect(0, 0, this.width, this.height);
      ctx.globalAlpha = 1;
    }

    // Asymmetric directional ink gradient when on Title Menu: dark left for crisp nav, open right for live duel!
    if (this.demoMode) {
      const sideScrim = ctx.createLinearGradient(0, 0, this.width, 0);
      sideScrim.addColorStop(0, 'rgba(6, 5, 9, 0.92)');
      sideScrim.addColorStop(0.32, 'rgba(6, 5, 9, 0.74)');
      sideScrim.addColorStop(0.55, 'rgba(6, 5, 9, 0.22)');
      sideScrim.addColorStop(1, 'rgba(6, 5, 9, 0.26)');
      ctx.fillStyle = sideScrim;
      ctx.fillRect(0, 0, this.width, this.height);

      const topBot = ctx.createLinearGradient(0, 0, 0, this.height);
      topBot.addColorStop(0, 'rgba(6, 5, 9, 0.56)');
      topBot.addColorStop(0.2, 'rgba(6, 5, 9, 0.0)');
      topBot.addColorStop(0.8, 'rgba(6, 5, 9, 0.0)');
      topBot.addColorStop(1, 'rgba(6, 5, 9, 0.68)');
      ctx.fillStyle = topBot;
      ctx.fillRect(0, 0, this.width, this.height);
    }

    ctx.restore();
  }

  private getArenaData(id: ArenaId) {
    // Inline minimal metadata lookup without circular imports
    const map = {
      ancient_temple: { id, name: 'Ancient Temple', subtitle: '', lore: '', unlockCost: 0, unlockHint: '', ambientColor: '#1b161c', rimLightColor: '#f0c87e', groundColor: '#121014', fogColor: 'rgba(218,185,130,0.14)', particleType: 'petals' as const },
      dark_forest: { id, name: 'Bamboo Forest', subtitle: '', lore: '', unlockCost: 0, unlockHint: '', ambientColor: '#0e171a', rimLightColor: '#a6f0e4', groundColor: '#0b1214', fogColor: 'rgba(130,220,205,0.16)', particleType: 'fireflies' as const },
      burning_fortress: { id, name: 'Burning Fortress', subtitle: '', lore: '', unlockCost: 0, unlockHint: '', ambientColor: '#24120f', rimLightColor: '#ff9d52', groundColor: '#140c0b', fogColor: 'rgba(255,128,62,0.18)', particleType: 'embers' as const },
      mountain_dojo: { id, name: 'Mountain Dojo', subtitle: '', lore: '', unlockCost: 0, unlockHint: '', ambientColor: '#1f1622', rimLightColor: '#f4b878', groundColor: '#181214', fogColor: 'rgba(235,170,120,0.15)', particleType: 'leaves' as const },
      frozen_mountains: { id, name: 'Frozen Mountains', subtitle: '', lore: '', unlockCost: 0, unlockHint: '', ambientColor: '#122130', rimLightColor: '#98ebff', groundColor: '#0e1722', fogColor: 'rgba(155,228,255,0.18)', particleType: 'snow' as const },
      forgotten_village: { id, name: 'Forgotten Village', subtitle: '', lore: '', unlockCost: 0, unlockHint: '', ambientColor: '#121820', rimLightColor: '#f0cc8e', groundColor: '#0b0e14', fogColor: 'rgba(182,198,212,0.18)', particleType: 'rain' as const },
      underground_arena: { id, name: 'Dark Underground Arena', subtitle: '', lore: '', unlockCost: 0, unlockHint: '', ambientColor: '#1a1210', rimLightColor: '#ffad5e', groundColor: '#0d0908', fogColor: 'rgba(240,145,72,0.16)', particleType: 'embers' as const },
      moonlit_battlefield: { id, name: 'Moonlit Battlefield', subtitle: '', lore: '', unlockCost: 0, unlockHint: '', ambientColor: '#1a1620', rimLightColor: '#e8b6bc', groundColor: '#0d0b10', fogColor: 'rgba(218,200,210,0.18)', particleType: 'petals' as const },
      dragon_sanctuary: { id, name: 'Dragon Sanctuary', subtitle: '', lore: '', unlockCost: 0, unlockHint: '', ambientColor: '#241410', rimLightColor: '#ffb85c', groundColor: '#120a08', fogColor: 'rgba(255,168,86,0.18)', particleType: 'embers' as const },
      final_shadow: { id, name: "Shadow Emperor's Palace", subtitle: '', lore: '', unlockCost: 0, unlockHint: '', ambientColor: '#130f1e', rimLightColor: '#e2ccff', groundColor: '#09070d', fogColor: 'rgba(188,142,255,0.18)', particleType: 'void_sparks' as const },
    };
    return map[id] ?? map.ancient_temple;
  }

  private emitHud(): void {
    this.onHudUpdate({
      phase: this.phase,
      mode: this.matchConfig.mode,
      arenaId: this.matchConfig.arenaId,
      round: this.round,
      maxRounds: 3,
      timer: Math.ceil(this.timer),
      playerName: this.player.config.name,
      playerTitle: this.player.config.title,
      playerId: this.player.config.id,
      playerAccent: this.player.config.accentColor,
      playerHp: Math.ceil(this.player.hp),
      playerMaxHp: this.player.maxHp,
      playerDisplayHp: this.player.displayHp,
      playerEnergy: this.player.energy,
      playerMaxEnergy: this.player.maxEnergy,
      playerRounds: this.playerRounds,
      playerCombo: this.player.comboCount,
      playerShadowFormTimer: this.player.shadowFormTimer,
      playerShadowFormMax: this.player.shadowFormDuration,
      playerDodgeReady: this.player.dodgeCooldown <= 0,
      enemyName: this.matchConfig.enemyNameOverride ?? this.enemy.config.name,
      enemyTitle: this.enemy.config.title,
      enemyId: this.enemy.config.id,
      enemyAccent: this.enemy.config.accentColor,
      enemyHp: Math.ceil(this.enemy.hp),
      enemyMaxHp: this.enemy.maxHp,
      enemyDisplayHp: this.enemy.displayHp,
      enemyEnergy: this.enemy.energy,
      enemyMaxEnergy: this.enemy.maxEnergy,
      enemyRounds: this.enemyRounds,
      enemyCombo: this.enemy.comboCount,
      enemyShadowFormTimer: this.enemy.shadowFormTimer,
      enemyShadowFormMax: this.enemy.shadowFormDuration,
      bannerText: this.bannerText,
      bannerSubtext: this.bannerSubtext,
      survivalWave: this.survivalWave,
      survivalScore: this.survivalScore,
      trainingBehavior: this.trainingBehavior,
      trainingInfiniteHp: this.trainingInfiniteHp,
      trainingInfiniteEnergy: this.trainingInfiniteEnergy,
      trainingDifficulty: this.trainingDifficulty,
      enemyArchetypeLabel: this.enemy.aiPersonalityOverride
        ? `${ENEMY_PERSONALITY_PROFILES[this.enemy.aiPersonalityOverride].label}${this.matchConfig.enemyIsElite ? ' · Elite' : ''}`
        : AI_PERSONALITIES[this.enemy.config.id].label,
      aiDifficultyLabel: this.enemy.aiDifficulty,
      bossPhase: this.enemy.bossPhase,
      isBossFight: this.enemy.isBossFighter,
      chapterNumber: this.matchConfig.chapterNumber,
      tournamentRound: this.matchConfig.tournamentRound,
      isLocalMp: this.matchConfig.mode === 'local_mp',
      isOnlineMp: this.matchConfig.mode === 'online_mp',
      onlineRole: this.matchConfig.onlineRole,
      onlineConnectionPhase: this.onlineConnectionPhase,
      onlinePingMs: this.onlinePingMs,
      onlineRoomId: this.matchConfig.onlineRoomId,
      friendlyMatch: this.matchConfig.friendlyMatch,
      summary: this.summary,
    });
  }
}
