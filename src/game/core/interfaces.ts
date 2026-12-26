import {
  ArenaId,
  AttackHeight,
  DifficultyLevel,
  EquipmentId,
  EquipmentSlot,
  FighterAction,
  FighterId,
  GraphicsQuality,
  InputState,
  PlayerProgress,
  WeaponItemId,
} from '../types';

export type CharacterRole = 'player' | 'ai' | 'boss';

export type MovementState =
  | 'grounded_idle'
  | 'walking'
  | 'running'
  | 'crouching'
  | 'airborne_rising'
  | 'airborne_falling'
  | 'landing'
  | 'knocked_down';

export type CombatState =
  | 'neutral'
  | 'blocking'
  | 'startup'
  | 'active'
  | 'recovery'
  | 'hitstun'
  | 'blockstun'
  | 'parry_stun'
  | 'victory'
  | 'defeat';

export interface CharacterEntity {
  readonly id: string;
  readonly role: CharacterRole;
  readonly fighterId: FighterId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  energy: number;
  maxEnergy: number;
  movementState: MovementState;
  combatState: CombatState;
  currentAnimation: FighterAction;
  equippedWeaponId?: WeaponItemId;
  equippedGear: Partial<Record<EquipmentSlot, EquipmentId>>;
}

export interface AnimationEvent {
  type: 'enter' | 'exit' | 'frame' | 'complete' | 'attack_event';
  clipId: FighterAction;
  frameIndex: number;
  time: number;
  attackEvent?: AttackFrameEvent;
}

export type AttackFramePhase = 'startup' | 'active_start' | 'active_end' | 'recovery' | 'special_trigger';

export interface AttackFrameEvent {
  id: string;
  time: number;
  phase: AttackFramePhase;
  triggered?: boolean;
}

export interface SpriteSheetDefinition {
  id: string;
  src: string;
  cellWidth: number;
  cellHeight: number;
  columns: number;
  rows: number;
  pivotX: number; // 0..1 horizontal anchor (default 0.5)
  pivotY: number; // 0..1 feet anchor (default 0.96)
}

export interface AnimationClip {
  id: FighterAction;
  frames: number[];
  fps: number;
  loop: boolean;
  transitionDuration: number; // seconds to blend from previous pose
  spriteSheetId?: string;
  row?: number;
  nextOnComplete?: FighterAction;
  events: AttackFrameEvent[];
}

export type BindableInputAction =
  | 'left'
  | 'right'
  | 'up'
  | 'down'
  | 'light'
  | 'heavy'
  | 'kick'
  | 'heavyKick'
  | 'special'
  | 'dodge'
  | 'transform'
  | 'block'
  | 'pause';

export type InputBindingMap = Record<BindableInputAction, string[]>;

export type BufferedActionKey =
  | 'light'
  | 'heavy'
  | 'kick'
  | 'heavyKick'
  | 'special'
  | 'dodge'
  | 'transform'
  | 'jump';

export interface BufferedInputEntry {
  action: BufferedActionKey;
  timestamp: number;
}

export interface SaveEnvelopeV2 {
  schemaVersion: 2;
  updatedAt: string;
  data: PlayerProgress;
}

export interface ViewportMetrics {
  cssWidth: number;
  cssHeight: number;
  dpr: number;
  scale: number;
  groundY: number;
  quality: GraphicsQuality;
}

export interface CameraState {
  x: number;
  y: number;
  zoom: number;
  targetX: number;
  targetZoom: number;
  shakeX: number;
  shakeY: number;
  shakeTime: number;
  shakeIntensity: number;
}

export interface CollisionRect {
  left: number;
  right: number;
  bottom: number;
  top: number;
}

export interface HitCheckResult {
  connected: boolean;
  distance: number;
  contactX: number;
  contactY: number;
}

export interface CombatCalculationInput {
  baseDamage: number;
  chipDamage: number;
  attackerPower: number;
  defenderDefense: number;
  defenderComboCount: number;
  isBlocked: boolean;
  isCounterHit: boolean;
  isCriticalHit: boolean;
  attackHeight: AttackHeight;
}

export interface CombatCalculationOutput {
  finalDamage: number;
  isGuardBreak: boolean;
  critMultiplier: number;
  counterMultiplier: number;
  comboScale: number;
}

export interface MatchSnapshotQuery {
  arenaId: ArenaId;
  difficulty: DifficultyLevel;
  playerInput: InputState;
}
