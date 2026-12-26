import {
  AiPersonalityProfile,
  DifficultyLevel,
  EnemyPersonality,
  FighterAction,
  FighterId,
  FighterRuntime,
  InputState,
  Projectile,
  TrainingBehavior,
} from './types';

const STAGE_HALF_WIDTH = 560;
const CORNER_THRESHOLD = 115;

/**
 * Distinct fighting personalities for every shadow warrior.
 * Real gameplay tuning — drives spacing, attack choice, combo follow-ups,
 * defensive posture, and recovery habits.
 */
export const AI_PERSONALITIES: Record<FighterId, AiPersonalityProfile> = {
  kaelen: {
    archetype: 'duelist',
    label: 'Balanced Duelist',
    description: 'Measured katana footwork with clean pokes and steady guard discipline.',
    preferredRangeMin: 95,
    preferredRangeMax: 155,
    aggression: 0.56,
    blockSkill: 0.54,
    lightWeight: 0.45,
    heavyWeight: 0.25,
    lowSweepWeight: 0.16,
    jumpInWeight: 0.14,
    retreatAfterAttack: 0.35,
    comboDrive: 0.55,
    specialIdealMaxDist: 440,
  },
  sora: {
    archetype: 'rushdown',
    label: 'Rushdown Skirmisher',
    description: 'Relentless speed, fast twin-sai chains, aerial dives, and quick disengages.',
    preferredRangeMin: 68,
    preferredRangeMax: 118,
    aggression: 0.78,
    blockSkill: 0.42,
    lightWeight: 0.52,
    heavyWeight: 0.14,
    lowSweepWeight: 0.16,
    jumpInWeight: 0.18,
    retreatAfterAttack: 0.46,
    comboDrive: 0.82,
    specialIdealMaxDist: 280,
  },
  bram: {
    archetype: 'juggernaut',
    label: 'Iron Juggernaut',
    description: 'Patient guard wall who crushes careless rushdown with heavy halberd cleaves.',
    preferredRangeMin: 115,
    preferredRangeMax: 182,
    aggression: 0.48,
    blockSkill: 0.74,
    lightWeight: 0.24,
    heavyWeight: 0.46,
    lowSweepWeight: 0.22,
    jumpInWeight: 0.08,
    retreatAfterAttack: 0.14,
    comboDrive: 0.36,
    specialIdealMaxDist: 480,
  },
  veyra: {
    archetype: 'counter',
    label: 'Counter Acrobat',
    description: 'Reads openings carefully and punishes whiffs with sweeping staff combos.',
    preferredRangeMin: 105,
    preferredRangeMax: 168,
    aggression: 0.58,
    blockSkill: 0.64,
    lightWeight: 0.36,
    heavyWeight: 0.24,
    lowSweepWeight: 0.2,
    jumpInWeight: 0.2,
    retreatAfterAttack: 0.44,
    comboDrive: 0.66,
    specialIdealMaxDist: 460,
  },
  draven: {
    archetype: 'zoner',
    label: 'Shadow Reaper',
    description: 'Controls mid-range space with long scythe arcs and punishing wave zoning.',
    preferredRangeMin: 132,
    preferredRangeMax: 205,
    aggression: 0.52,
    blockSkill: 0.6,
    lightWeight: 0.28,
    heavyWeight: 0.4,
    lowSweepWeight: 0.22,
    jumpInWeight: 0.1,
    retreatAfterAttack: 0.56,
    comboDrive: 0.52,
    specialIdealMaxDist: 520,
  },
  malakor: {
    archetype: 'sovereign',
    label: 'Eclipse Sovereign',
    description: 'Multi-phase boss master who escalates from measured probes to relentless overdrive.',
    preferredRangeMin: 115,
    preferredRangeMax: 195,
    aggression: 0.68,
    blockSkill: 0.68,
    lightWeight: 0.32,
    heavyWeight: 0.36,
    lowSweepWeight: 0.2,
    jumpInWeight: 0.12,
    retreatAfterAttack: 0.3,
    comboDrive: 0.72,
    specialIdealMaxDist: 540,
  },
  kuro: {
    archetype: 'rushdown',
    label: 'Shadow Assassin',
    description: 'Explosive blink-dash bursts and lethal twin-blade follow-ups.',
    preferredRangeMin: 72,
    preferredRangeMax: 124,
    aggression: 0.76,
    blockSkill: 0.48,
    lightWeight: 0.5,
    heavyWeight: 0.18,
    lowSweepWeight: 0.16,
    jumpInWeight: 0.16,
    retreatAfterAttack: 0.5,
    comboDrive: 0.8,
    specialIdealMaxDist: 310,
  },
  renji: {
    archetype: 'duelist',
    label: 'Flash Duelist',
    description: 'Lightning quick pokes, feints, and surgical whiff punishes.',
    preferredRangeMin: 86,
    preferredRangeMax: 142,
    aggression: 0.66,
    blockSkill: 0.56,
    lightWeight: 0.48,
    heavyWeight: 0.2,
    lowSweepWeight: 0.16,
    jumpInWeight: 0.16,
    retreatAfterAttack: 0.48,
    comboDrive: 0.7,
    specialIdealMaxDist: 420,
  },
  akane: {
    archetype: 'rushdown',
    label: 'Chakram Acrobat',
    description: 'Circular aerial pressure with rapid mid-range chakram strings.',
    preferredRangeMin: 90,
    preferredRangeMax: 150,
    aggression: 0.7,
    blockSkill: 0.5,
    lightWeight: 0.44,
    heavyWeight: 0.2,
    lowSweepWeight: 0.16,
    jumpInWeight: 0.2,
    retreatAfterAttack: 0.44,
    comboDrive: 0.72,
    specialIdealMaxDist: 460,
  },
  valerius: {
    archetype: 'zoner',
    label: 'Crimson Harvester',
    description: 'Sweeping scythe control paired with guard-shattering crescent waves.',
    preferredRangeMin: 128,
    preferredRangeMax: 200,
    aggression: 0.56,
    blockSkill: 0.58,
    lightWeight: 0.28,
    heavyWeight: 0.42,
    lowSweepWeight: 0.2,
    jumpInWeight: 0.1,
    retreatAfterAttack: 0.5,
    comboDrive: 0.52,
    specialIdealMaxDist: 520,
  },
  takeshi: {
    archetype: 'juggernaut',
    label: 'Armored Shogun',
    description: 'Disciplined iron defense waiting to unleash devastating odachi draws.',
    preferredRangeMin: 112,
    preferredRangeMax: 176,
    aggression: 0.54,
    blockSkill: 0.72,
    lightWeight: 0.3,
    heavyWeight: 0.42,
    lowSweepWeight: 0.18,
    jumpInWeight: 0.1,
    retreatAfterAttack: 0.2,
    comboDrive: 0.48,
    specialIdealMaxDist: 450,
  },
  kenzo: {
    archetype: 'counter',
    label: 'Reach Tactician',
    description: 'Controls space effortlessly with long naginata sweeps and crisp parries.',
    preferredRangeMin: 122,
    preferredRangeMax: 188,
    aggression: 0.52,
    blockSkill: 0.66,
    lightWeight: 0.36,
    heavyWeight: 0.28,
    lowSweepWeight: 0.22,
    jumpInWeight: 0.14,
    retreatAfterAttack: 0.46,
    comboDrive: 0.58,
    specialIdealMaxDist: 480,
  },
  vaelor: {
    archetype: 'juggernaut',
    label: 'Glacial Sovereign',
    description: 'Unflinching titan who crushes rushing foes with frost greatsword cleaves.',
    preferredRangeMin: 118,
    preferredRangeMax: 186,
    aggression: 0.5,
    blockSkill: 0.74,
    lightWeight: 0.22,
    heavyWeight: 0.48,
    lowSweepWeight: 0.22,
    jumpInWeight: 0.08,
    retreatAfterAttack: 0.14,
    comboDrive: 0.38,
    specialIdealMaxDist: 490,
  },
  yuki: {
    archetype: 'zoner',
    label: 'Glacier Lancer',
    description: 'Surgical long-range spear pokes that keep aggressive fighters pinned out.',
    preferredRangeMin: 132,
    preferredRangeMax: 204,
    aggression: 0.48,
    blockSkill: 0.64,
    lightWeight: 0.4,
    heavyWeight: 0.28,
    lowSweepWeight: 0.2,
    jumpInWeight: 0.12,
    retreatAfterAttack: 0.58,
    comboDrive: 0.56,
    specialIdealMaxDist: 540,
  },
  boris: {
    archetype: 'juggernaut',
    label: 'Siege Breaker',
    description: 'Relentless heavy axe strikes built to punish timid blocking.',
    preferredRangeMin: 102,
    preferredRangeMax: 162,
    aggression: 0.6,
    blockSkill: 0.62,
    lightWeight: 0.26,
    heavyWeight: 0.48,
    lowSweepWeight: 0.18,
    jumpInWeight: 0.08,
    retreatAfterAttack: 0.12,
    comboDrive: 0.36,
    specialIdealMaxDist: 440,
  },
  ignis: {
    archetype: 'counter',
    label: 'Ember Tactician',
    description: 'Fluid defensive spacing erupted by sudden spinning flame counters.',
    preferredRangeMin: 108,
    preferredRangeMax: 170,
    aggression: 0.58,
    blockSkill: 0.64,
    lightWeight: 0.36,
    heavyWeight: 0.26,
    lowSweepWeight: 0.2,
    jumpInWeight: 0.18,
    retreatAfterAttack: 0.42,
    comboDrive: 0.64,
    specialIdealMaxDist: 480,
  },
  volcan: {
    archetype: 'juggernaut',
    label: 'Ash Warlord',
    description: 'Volcanic pressure combining armored approaches with magma waves.',
    preferredRangeMin: 110,
    preferredRangeMax: 174,
    aggression: 0.62,
    blockSkill: 0.68,
    lightWeight: 0.24,
    heavyWeight: 0.48,
    lowSweepWeight: 0.2,
    jumpInWeight: 0.08,
    retreatAfterAttack: 0.15,
    comboDrive: 0.4,
    specialIdealMaxDist: 480,
  },
  aether: {
    archetype: 'sovereign',
    label: 'Starlight Warden',
    description: 'Regal eclipse knight balancing immense sword reach with astral beams.',
    preferredRangeMin: 118,
    preferredRangeMax: 196,
    aggression: 0.64,
    blockSkill: 0.7,
    lightWeight: 0.3,
    heavyWeight: 0.38,
    lowSweepWeight: 0.2,
    jumpInWeight: 0.12,
    retreatAfterAttack: 0.34,
    comboDrive: 0.66,
    specialIdealMaxDist: 560,
  },
};

export const ENEMY_PERSONALITY_PROFILES: Record<EnemyPersonality, AiPersonalityProfile> = {
  aggressive: {
    archetype: 'rushdown',
    label: 'Aggressive',
    description: 'Applies relentless forward pressure and favors crushing follow-ups.',
    preferredRangeMin: 74,
    preferredRangeMax: 138,
    aggression: 0.78,
    blockSkill: 0.36,
    lightWeight: 0.36,
    heavyWeight: 0.34,
    lowSweepWeight: 0.16,
    jumpInWeight: 0.14,
    retreatAfterAttack: 0.14,
    comboDrive: 0.74,
    specialIdealMaxDist: 440,
  },
  defensive: {
    archetype: 'counter',
    label: 'Defensive',
    description: 'Holds disciplined guard, reads attacks, and punishes openings.',
    preferredRangeMin: 108,
    preferredRangeMax: 172,
    aggression: 0.42,
    blockSkill: 0.74,
    lightWeight: 0.38,
    heavyWeight: 0.24,
    lowSweepWeight: 0.24,
    jumpInWeight: 0.14,
    retreatAfterAttack: 0.48,
    comboDrive: 0.5,
    specialIdealMaxDist: 470,
  },
  fast: {
    archetype: 'rushdown',
    label: 'Fast',
    description: 'Darting skirmisher relying on rapid chains, jump-ins, and quick retreats.',
    preferredRangeMin: 64,
    preferredRangeMax: 118,
    aggression: 0.74,
    blockSkill: 0.34,
    lightWeight: 0.54,
    heavyWeight: 0.12,
    lowSweepWeight: 0.14,
    jumpInWeight: 0.2,
    retreatAfterAttack: 0.52,
    comboDrive: 0.84,
    specialIdealMaxDist: 320,
  },
  heavy: {
    archetype: 'juggernaut',
    label: 'Heavy',
    description: 'Unflinching powerhouse executing crushing cleaves and sweeps.',
    preferredRangeMin: 116,
    preferredRangeMax: 186,
    aggression: 0.52,
    blockSkill: 0.66,
    lightWeight: 0.2,
    heavyWeight: 0.48,
    lowSweepWeight: 0.24,
    jumpInWeight: 0.08,
    retreatAfterAttack: 0.12,
    comboDrive: 0.38,
    specialIdealMaxDist: 490,
  },
  tactical: {
    archetype: 'zoner',
    label: 'Tactical',
    description: 'Controls mid-range spacing and adapts between parries, sweeps, and waves.',
    preferredRangeMin: 122,
    preferredRangeMax: 196,
    aggression: 0.58,
    blockSkill: 0.64,
    lightWeight: 0.32,
    heavyWeight: 0.32,
    lowSweepWeight: 0.22,
    jumpInWeight: 0.14,
    retreatAfterAttack: 0.54,
    comboDrive: 0.64,
    specialIdealMaxDist: 520,
  },
  balanced: {
    archetype: 'duelist',
    label: 'Balanced',
    description: 'Well-rounded warrior combining clean spacing, guard, and chains.',
    preferredRangeMin: 95,
    preferredRangeMax: 155,
    aggression: 0.58,
    blockSkill: 0.54,
    lightWeight: 0.42,
    heavyWeight: 0.26,
    lowSweepWeight: 0.18,
    jumpInWeight: 0.14,
    retreatAfterAttack: 0.34,
    comboDrive: 0.58,
    specialIdealMaxDist: 450,
  },
};

function getEffectiveProfile(ai: FighterRuntime): AiPersonalityProfile {
  const base = ai.aiPersonalityOverride
    ? ENEMY_PERSONALITY_PROFILES[ai.aiPersonalityOverride]
    : AI_PERSONALITIES[ai.config.id];
  return {
    ...base,
    aggression: ai.aiAggression ?? base.aggression,
    blockSkill: ai.aiBlockSkillOverride ?? base.blockSkill,
    comboDrive: ai.aiComboDriveOverride ?? base.comboDrive,
  };
}

export interface DifficultyTuning {
  reactionMin: number;
  reactionMax: number;
  blockChance: number;
  projectileReactChance: number;
  whiffPunishChance: number;
  comboChainChance: number;
  decisionIntervalMin: number;
  decisionIntervalMax: number;
  recoveryPauseMin: number;
  recoveryPauseMax: number;
  specialUseChance: number;
  aggressionMult: number;
  antiRepeatStrength: number; // higher = refuses repeating moves
}

export const DIFFICULTY_TUNING: Record<DifficultyLevel, DifficultyTuning> = {
  easy: {
    reactionMin: 0.44,
    reactionMax: 0.68,
    blockChance: 0.18,
    projectileReactChance: 0.22,
    whiffPunishChance: 0.18,
    comboChainChance: 0.2,
    decisionIntervalMin: 0.52,
    decisionIntervalMax: 0.88,
    recoveryPauseMin: 0.48,
    recoveryPauseMax: 0.8,
    specialUseChance: 0.22,
    aggressionMult: 0.66,
    antiRepeatStrength: 0.45,
  },
  normal: {
    reactionMin: 0.24,
    reactionMax: 0.38,
    blockChance: 0.38,
    projectileReactChance: 0.5,
    whiffPunishChance: 0.46,
    comboChainChance: 0.5,
    decisionIntervalMin: 0.3,
    decisionIntervalMax: 0.54,
    recoveryPauseMin: 0.28,
    recoveryPauseMax: 0.5,
    specialUseChance: 0.52,
    aggressionMult: 0.92,
    antiRepeatStrength: 0.72,
  },
  hard: {
    reactionMin: 0.15,
    reactionMax: 0.25,
    blockChance: 0.58,
    projectileReactChance: 0.76,
    whiffPunishChance: 0.74,
    comboChainChance: 0.76,
    decisionIntervalMin: 0.2,
    decisionIntervalMax: 0.36,
    recoveryPauseMin: 0.18,
    recoveryPauseMax: 0.34,
    specialUseChance: 0.78,
    aggressionMult: 1.12,
    antiRepeatStrength: 0.9,
  },
  boss: {
    reactionMin: 0.16,
    reactionMax: 0.26,
    blockChance: 0.56,
    projectileReactChance: 0.74,
    whiffPunishChance: 0.72,
    comboChainChance: 0.78,
    decisionIntervalMin: 0.22,
    decisionIntervalMax: 0.38,
    recoveryPauseMin: 0.2,
    recoveryPauseMax: 0.36,
    specialUseChance: 0.82,
    aggressionMult: 1.08,
    antiRepeatStrength: 0.92,
  },
};

function randRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function emptyInput(): InputState {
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

function isAttackAction(a: FighterAction): boolean {
  return (
    a === 'light1' ||
    a === 'light2' ||
    a === 'light3' ||
    a === 'kick' ||
    a === 'heavy_kick' ||
    a === 'air_kick' ||
    a === 'air_light' ||
    a === 'crouch_light' ||
    a === 'heavy' ||
    a === 'air_heavy' ||
    a === 'crouch_heavy' ||
    a === 'special'
  );
}

/**
 * Checks whether the opponent is committed to recovery or knocked off-balance.
 */
function isOpponentVulnerable(opp: FighterRuntime): boolean {
  if (opp.action === 'parry_stun' || opp.action === 'hitstun') return true;
  if (opp.action === 'heavy' && opp.actionTime > 0.36) return true;
  if (opp.action === 'crouch_heavy' && opp.actionTime > 0.3) return true;
  if (opp.action === 'special' && opp.actionTime > 0.44) return true;
  return false;
}

/**
 * Picks an attack option weighted by personality, distance, and anti-repetition.
 */
function chooseAttack(
  ai: FighterRuntime,
  profile: AiPersonalityProfile,
  tuning: DifficultyTuning,
  absDx: number
): 'attack_light' | 'attack_heavy' | 'attack_low' | 'jump_in' {
  const reachScale = ai.config.stats.range;
  const closeDist = 115 * reachScale;
  const midDist = 165 * reachScale;

  let wLight = profile.lightWeight;
  let wHeavy = profile.heavyWeight;
  let wLow = profile.lowSweepWeight;
  let wJump = profile.jumpInWeight;

  // Adjust by distance!
  if (absDx <= closeDist) {
    wLight *= 1.4;
    wLow *= 1.25;
    wJump *= 0.45;
  } else if (absDx <= midDist) {
    wHeavy *= 1.35;
    wLow *= 1.1;
  } else {
    wJump *= 1.75;
    wLight *= 0.55;
    wHeavy *= 0.8;
  }

  // Boss Phase escalation shifts tactics meaningfully
  if (ai.isBossFighter && ai.bossPhase === 2) {
    wHeavy *= 1.25;
    wLow *= 1.3;
  } else if (ai.isBossFighter && ai.bossPhase === 3) {
    wLight *= 1.2;
    wHeavy *= 1.35;
    wJump *= 1.25;
  }

  // Anti-repetition: penalize choosing the exact same move repeatedly!
  const penalty = Math.max(0.08, 1 - tuning.antiRepeatStrength * Math.min(2, ai.aiRepeatCount) * 0.48);
  if (ai.aiLastAttack === 'light') wLight *= penalty;
  if (ai.aiLastAttack === 'heavy') wHeavy *= penalty;
  if (ai.aiLastAttack === 'low') wLow *= penalty;
  if (ai.aiLastAttack === 'jump') wJump *= penalty;

  const total = wLight + wHeavy + wLow + wJump;
  let roll = Math.random() * total;
  if ((roll -= wLight) <= 0) return 'attack_light';
  if ((roll -= wHeavy) <= 0) return 'attack_heavy';
  if ((roll -= wLow) <= 0) return 'attack_low';
  return 'jump_in';
}

function recordAttackChoice(ai: FighterRuntime, kind: 'light' | 'heavy' | 'low' | 'jump' | 'special'): void {
  if (ai.aiLastAttack === kind) {
    ai.aiRepeatCount += 1;
  } else {
    ai.aiLastAttack = kind;
    ai.aiRepeatCount = 1;
  }
}

/**
 * Evaluates and updates boss phase thresholds (1 -> 2 at 65% HP, 2 -> 3 at 30% HP).
 * Returns true if a phase transition just happened so the engine can trigger VFX & callout.
 */
export function evaluateBossPhase(ai: FighterRuntime): boolean {
  if (!ai.isBossFighter) return false;
  const ratio = ai.hp / Math.max(1, ai.maxHp);
  const nextPhase: 1 | 2 | 3 = ratio <= 0.3 ? 3 : ratio <= 0.65 ? 2 : 1;
  if (nextPhase > ai.bossPhase) {
    ai.bossPhase = nextPhase;
    ai.auraAlpha = 1;
    return true;
  }
  return false;
}

export interface AiContext {
  dt: number;
  projectiles: Projectile[];
  trainingBehavior?: TrainingBehavior;
  isTraining?: boolean;
}

/**
 * Main AI decision engine. Reads real game state (distance, arena bounds,
 * opponent action phase, incoming projectiles, energy, HP phase) and returns
 * virtual controller inputs identical to a human player's controller.
 */
export function computeIntelligentAiInput(
  ai: FighterRuntime,
  opp: FighterRuntime,
  ctx: AiContext
): InputState {
  const { dt, projectiles, trainingBehavior, isTraining } = ctx;
  const input = emptyInput();

  // Training overrides
  if (isTraining && trainingBehavior === 'passive') return input;
  if (isTraining && trainingBehavior === 'guard') {
    input.block = true;
    return input;
  }

  const profile = getEffectiveProfile(ai);
  const baseTuning = DIFFICULTY_TUNING[ai.aiDifficulty];

  // Phase scaling for Bosses (stays fair: never frame-1 impossible reactions!)
  const phaseAggroBonus = ai.isBossFighter ? (ai.bossPhase === 3 ? 0.24 : ai.bossPhase === 2 ? 0.12 : 0) : 0;
  const phaseReactScale = ai.isBossFighter ? (ai.bossPhase === 3 ? 0.78 : ai.bossPhase === 2 ? 0.88 : 1) : 1;

  const tuning: DifficultyTuning = {
    ...baseTuning,
    reactionMin: Math.max(0.12, baseTuning.reactionMin * phaseReactScale),
    reactionMax: Math.max(0.2, baseTuning.reactionMax * phaseReactScale),
    blockChance: Math.min(0.76, baseTuning.blockChance + phaseAggroBonus * 0.45),
    aggressionMult: baseTuning.aggressionMult + phaseAggroBonus,
    comboChainChance: Math.min(0.9, baseTuning.comboChainChance + phaseAggroBonus * 0.5),
  };

  const dx = opp.x - ai.x;
  const absDx = Math.abs(dx);
  const towards: 'left' | 'right' = dx >= 0 ? 'right' : 'left';
  const away: 'left' | 'right' = dx >= 0 ? 'left' : 'right';

  // Arena boundary awareness (never retreat into the wall!)
  const nearLeftWall = ai.x < -STAGE_HALF_WIDTH + CORNER_THRESHOLD;
  const nearRightWall = ai.x > STAGE_HALF_WIDTH - CORNER_THRESHOLD;
  const cornered = (away === 'left' && nearLeftWall) || (away === 'right' && nearRightWall);

  if (ai.aiWallEscapeCooldown > 0) ai.aiWallEscapeCooldown -= dt;
  if (ai.aiRecoverTimer > 0) ai.aiRecoverTimer -= dt;
  if (ai.aiReactionTimer > 0) ai.aiReactionTimer -= dt;

  // --- 1. CONTINUE ACTIVE LIGHT COMBO CHAIN ---
  // Wait for natural combo timing rather than mashing instantly
  if ((ai.action === 'light1' || ai.action === 'light2') && ai.actionTime > 0.11) {
    const chainLimit = ai.aiDifficulty === 'easy' ? 1 : ai.aiDifficulty === 'normal' ? 2 : 3;
    const hitIndex = ai.action === 'light1' ? 1 : 2;
    if (
      hitIndex < chainLimit &&
      ai.hitConfirmed &&
      absDx < profile.preferredRangeMax + 25 &&
      Math.random() < tuning.comboChainChance * profile.comboDrive
    ) {
      input.lightPressed = true;
      return input;
    }
  }

  // --- 2. AERIAL ATTACK DURING JUMP-IN ---
  if (ai.y > 40 && (ai.action === 'jump' || ai.action === 'fall') && absDx < 145) {
    if (Math.random() < (ai.aiDifficulty === 'easy' ? 0.08 : 0.22)) {
      if (Math.random() < 0.45) input.heavyPressed = true;
      else input.lightPressed = true;
      input[towards] = true;
      return input;
    }
  }

  // --- 3. SPECIAL ABILITY OR BOSS SHADOW FORM WHEN ENERGY IS FULL ---
  const oppSafeToSpecial =
    opp.action !== 'knockdown' &&
    opp.invulnTime <= 0.05 &&
    absDx >= 55 &&
    absDx <= profile.specialIdealMaxDist;
  if (
    ai.energy >= ai.maxEnergy &&
    ai.y === 0 &&
    ai.aiRecoverTimer <= 0 &&
    !isAttackAction(ai.action) &&
    ai.action !== 'dodge'
  ) {
    // Bosses in Phase II/III can awaken Shadow Form for intense multi-phase escalation
    if (
      ai.isBossFighter &&
      ai.bossPhase >= 2 &&
      ai.shadowFormTimer <= 0 &&
      Math.random() < (ai.bossPhase === 3 ? 0.55 : 0.35) * dt * 2.2
    ) {
      input.transformPressed = true;
      ai.aiRecoverTimer = randRange(tuning.recoveryPauseMin * 0.7, tuning.recoveryPauseMax * 0.8);
      return input;
    }
    if (oppSafeToSpecial) {
      const triggerChance = tuning.specialUseChance * (ai.isBossFighter && ai.bossPhase === 3 ? 1.25 : 1) * dt * 2.1;
      if (Math.random() < triggerChance) {
        input.specialPressed = true;
        recordAttackChoice(ai, 'special');
        ai.aiRecoverTimer = randRange(tuning.recoveryPauseMin, tuning.recoveryPauseMax);
        return input;
      }
    }
  }

  // --- 3b. INTELLIGENT SHADOW DODGE (evade projectiles or heavy swings!) ---
  const dodgeEligible =
    ai.dodgeCooldown <= 0 &&
    ai.y === 0 &&
    ai.action !== 'dodge' &&
    !isAttackAction(ai.action) &&
    ai.action !== 'hitstun' &&
    ai.action !== 'parry_stun' &&
    ai.action !== 'knockdown';
  if (dodgeEligible) {
    const threatProj = projectiles.find(
      (p) =>
        p.ownerSide !== ai.side &&
        Math.abs(p.x - ai.x) < 165 &&
        Math.sign(p.vx) === Math.sign(ai.x - p.x)
    );
    const threatHeavy =
      (opp.action === 'heavy' || opp.action === 'heavy_kick' || opp.action === 'special') &&
      opp.actionTime > 0.1 &&
      opp.actionTime < 0.32 &&
      absDx < 190 * opp.config.stats.range;
    const dodgeSkill =
      (ai.aiPersonalityOverride === 'fast' || ai.aiPersonalityOverride === 'tactical' ? 0.95 : 0.55) *
      (ai.aiDifficulty === 'easy' ? 0.18 : ai.aiDifficulty === 'normal' ? 0.42 : 0.68);
    if ((threatProj || threatHeavy) && Math.random() < dodgeSkill * dt * 6.5) {
      input.dodgePressed = true;
      input[threatProj && !cornered ? towards : away] = true;
      ai.aiRecoverTimer = randRange(0.14, 0.24);
      return input;
    }
  }

  // --- 4. HUMAN-LIKE DELAYED REACTION TO PROJECTILES ---
  const incomingProj = projectiles.find(
    (p) =>
      p.ownerSide !== ai.side &&
      Math.abs(p.x - ai.x) < 250 &&
      Math.sign(p.vx) === Math.sign(ai.x - p.x)
  );
  if (incomingProj && ai.aiPendingReaction === 'none' && ai.aiReactionTimer <= 0) {
    if (Math.random() < tuning.projectileReactChance) {
      ai.aiReactionTimer = randRange(tuning.reactionMin, tuning.reactionMax);
      ai.aiPendingReaction = incomingProj.kind === 'shockwave' ? 'jump' : 'block';
    }
  }

  // --- 5. HUMAN-LIKE DELAYED REACTION TO PLAYER ATTACKS ---
  const playerSwingingClose = isAttackAction(opp.action) && absDx < 185 * opp.config.stats.range;
  if (
    playerSwingingClose &&
    ai.aiPendingReaction === 'none' &&
    ai.aiReactionTimer <= 0 &&
    !isAttackAction(ai.action)
  ) {
    const blockProb = tuning.blockChance * (0.65 + profile.blockSkill * 0.5);
    if (Math.random() < blockProb) {
      ai.aiReactionTimer = randRange(tuning.reactionMin, tuning.reactionMax);
      ai.aiPendingReaction = opp.action === 'crouch_light' || opp.action === 'crouch_heavy' ? 'crouch' : 'block';
    }
  } else if (isOpponentVulnerable(opp) && absDx < profile.preferredRangeMax + 30 && ai.aiRecoverTimer <= 0) {
    // Whiff punish opportunity!
    if (ai.aiPendingReaction === 'none' && Math.random() < tuning.whiffPunishChance * dt * 8) {
      ai.aiPendingReaction = 'punish';
      ai.aiReactionTimer = randRange(tuning.reactionMin * 0.85, tuning.reactionMax * 0.9);
    }
  }

  // Execute pending reaction once reaction timer expires!
  if (ai.aiPendingReaction !== 'none' && ai.aiReactionTimer <= 0) {
    const r = ai.aiPendingReaction;
    ai.aiPendingReaction = 'none';
    if (r === 'jump' && ai.y === 0) {
      input.jumpPressed = true;
      input.up = true;
      input[towards] = true;
      return input;
    }
    if (r === 'block') {
      ai.aiIntent = 'block';
      ai.aiTimer = randRange(0.24, 0.44);
    } else if (r === 'crouch') {
      ai.aiIntent = 'crouch_block';
      ai.aiTimer = randRange(0.22, 0.36);
    } else if (r === 'punish') {
      ai.aiIntent = absDx > profile.preferredRangeMin + 24 ? 'attack_heavy' : 'attack_light';
      ai.aiTimer = 0.25;
    }
  }

  // Respect recovery breathing room after attacking!
  if (ai.aiRecoverTimer > 0 && ai.aiIntent !== 'block' && ai.aiIntent !== 'crouch_block') {
    if (!cornered && Math.random() < 0.35) {
      input[away] = true;
    }
    return input;
  }

  // Training Aggressive mode keeps pressure brisk for practicing parries
  if (isTraining && trainingBehavior === 'aggressive') {
    if (absDx > profile.preferredRangeMax) {
      input[towards] = true;
      if (absDx > 290) input.runDir = dx >= 0 ? 1 : -1;
    } else if (ai.aiRecoverTimer <= 0) {
      const choice = chooseAttack(ai, profile, tuning, absDx);
      if (choice === 'attack_light') {
        if (Math.random() < 0.35) input.kickPressed = true;
        else input.lightPressed = true;
        recordAttackChoice(ai, 'light');
      } else if (choice === 'attack_heavy') {
        if (Math.random() < 0.32) input.heavyKickPressed = true;
        else input.heavyPressed = true;
        recordAttackChoice(ai, 'heavy');
      } else {
        input.down = true;
        if (Math.random() < 0.35) input.kickPressed = true;
        else input.heavyPressed = true;
        recordAttackChoice(ai, 'low');
      }
      ai.aiRecoverTimer = randRange(0.24, 0.42);
    }
    return input;
  }

  // --- 6. MAIN TACTICAL DECISION LOOP ---
  ai.aiTimer -= dt;
  if (ai.aiTimer <= 0) {
    const r = Math.random();
    const effAggro = Math.min(0.95, profile.aggression * tuning.aggressionMult);

    // If cornered near edge and opponent is pressing in, escape intelligently!
    if (cornered && absDx < 150 && ai.aiWallEscapeCooldown <= 0 && r < 0.45) {
      ai.aiIntent = 'escape_corner';
      ai.aiTimer = 0.38;
      ai.aiWallEscapeCooldown = 2.4;
    }
    // Far from opponent: close distance!
    else if (absDx > profile.preferredRangeMax + 95) {
      ai.aiIntent = r < 0.8 ? 'approach' : r < 0.92 ? 'jump_in' : 'idle';
      ai.aiTimer = randRange(tuning.decisionIntervalMin, tuning.decisionIntervalMax);
    }
    // Too close for comfort (zoners / mid-range fighters step back!)
    else if (absDx < profile.preferredRangeMin * 0.78 && !cornered && r < profile.retreatAfterAttack * 0.9) {
      ai.aiIntent = 'retreat';
      ai.aiTimer = randRange(0.24, 0.4);
    }
    // Inside effective combat range: choose attack, guard, or reposition
    else if (absDx <= profile.preferredRangeMax + 35) {
      if (opp.action === 'knockdown' || opp.action === 'getup') {
        // Respect knockdown slightly (fair wake-up spacing!)
        ai.aiIntent = cornered ? 'strafe_hold' : r < 0.55 ? 'retreat' : 'idle';
        ai.aiTimer = randRange(0.26, 0.45);
      } else if (r < effAggro) {
        ai.aiIntent = chooseAttack(ai, profile, tuning, absDx);
        ai.aiTimer = randRange(0.22, 0.36);
      } else if (r < effAggro + (1 - effAggro) * profile.blockSkill) {
        ai.aiIntent = 'block';
        ai.aiTimer = randRange(0.28, 0.48);
      } else {
        ai.aiIntent = cornered ? 'idle' : 'retreat';
        ai.aiTimer = randRange(0.24, 0.4);
      }
    } else {
      // Slightly outside sweet spot: advance smoothly
      ai.aiIntent = r < 0.78 ? 'approach' : 'idle';
      ai.aiTimer = randRange(tuning.decisionIntervalMin, tuning.decisionIntervalMax);
    }
  }

  // --- 7. EXECUTE ACTIVE INTENT ---
  switch (ai.aiIntent) {
    case 'approach':
      input[towards] = true;
      if (absDx > 275 && (profile.archetype === 'rushdown' || ai.aiDifficulty !== 'easy') && Math.random() < 0.55) {
        input.runDir = dx >= 0 ? 1 : -1;
      }
      break;
    case 'retreat':
      // Never push into wall bounds!
      if (!cornered) input[away] = true;
      else input.block = true;
      break;
    case 'escape_corner':
      if (ai.y === 0) {
        input.jumpPressed = true;
        input.up = true;
      }
      input[towards] = true;
      break;
    case 'block':
      input.block = true;
      break;
    case 'crouch_block':
      input.down = true;
      break;
    case 'jump_in':
      input[towards] = true;
      if (ai.y === 0) {
        input.jumpPressed = true;
        recordAttackChoice(ai, 'jump');
        ai.aiRecoverTimer = randRange(tuning.recoveryPauseMin * 0.6, tuning.recoveryPauseMax * 0.7);
      }
      ai.aiIntent = 'approach';
      break;
    case 'attack_light':
      if (Math.random() < 0.34) input.kickPressed = true;
      else input.lightPressed = true;
      if (absDx > profile.preferredRangeMin * 0.85) input[towards] = true;
      recordAttackChoice(ai, 'light');
      ai.aiRecoverTimer = randRange(tuning.recoveryPauseMin, tuning.recoveryPauseMax);
      ai.aiIntent = !cornered && Math.random() < profile.retreatAfterAttack ? 'retreat' : 'idle';
      ai.aiTimer = randRange(0.24, 0.42);
      break;
    case 'attack_heavy':
      if (Math.random() < 0.36) input.heavyKickPressed = true;
      else input.heavyPressed = true;
      recordAttackChoice(ai, 'heavy');
      ai.aiRecoverTimer = randRange(tuning.recoveryPauseMin * 1.15, tuning.recoveryPauseMax * 1.25);
      ai.aiIntent = !cornered && Math.random() < profile.retreatAfterAttack ? 'retreat' : 'idle';
      ai.aiTimer = randRange(0.32, 0.5);
      break;
    case 'attack_low':
      input.down = true;
      if (Math.random() < 0.52) input.heavyPressed = true;
      else input.lightPressed = true;
      recordAttackChoice(ai, 'low');
      ai.aiRecoverTimer = randRange(tuning.recoveryPauseMin, tuning.recoveryPauseMax * 1.1);
      ai.aiIntent = 'idle';
      ai.aiTimer = randRange(0.26, 0.45);
      break;
    default:
      break;
  }

  return input;
}
