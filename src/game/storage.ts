import {
  AbilityId,
  ArenaId,
  ChallengeId,
  EquipmentId,
  EquipmentSlot,
  FighterId,
  GraphicsQuality,
  PlayerProgress,
  WeaponItemId,
} from './types';
import {
  DEFAULT_EQUIPMENT_LEVELS,
  DEFAULT_EQUIPPED_GEAR,
  EQUIPMENT_CATALOG,
  EQUIPMENT_SLOTS,
} from './equipment';
import { WEAPON_CATALOG } from './weapons';
import { getTodayUtcKey } from './catalog/progression';
import { SaveManager } from './core/SaveManager';

const DEFAULT_WEAPON_LEVELS: Record<WeaponItemId, number> = Object.fromEntries(
  WEAPON_CATALOG.map((w) => [w.id, 1])
);

const DEFAULT_CHALLENGE_STATS = {
  matchesWon: 0,
  combosHit: 0,
  parriesLanded: 0,
  wavesClearedMax: 0,
  bossesSlain: 0,
  tournamentsWon: 0,
};

const DEFAULT_DAILY_STATS = {
  dailyWins: 0,
  dailyCombos: 0,
  dailyParries: 0,
  dailyKills: 0,
};

export const DEFAULT_PROGRESS: PlayerProgress = {
  coins: 360,
  xp: 0,
  level: 1,
  unlockedFighters: ['kaelen'],
  unlockedArenas: ['ancient_temple'],
  unlockedWeapons: ['petal_katana'],
  equippedWeapon: 'petal_katana',
  weaponLevels: { ...DEFAULT_WEAPON_LEVELS },
  unlockedEquipment: ['ronin_hat', 'leather_vest', 'cloth_wraps', 'straw_sandals'],
  equippedGear: { ...DEFAULT_EQUIPPED_GEAR },
  equipmentLevels: { ...DEFAULT_EQUIPMENT_LEVELS },
  unlockedAbilities: [],
  selectedFighter: 'kaelen',
  selectedArena: 'ancient_temple',
  upgrades: {
    blade: 0,
    armor: 0,
    energy: 0,
    spirit: 0,
    technique: 0,
  },
  storyCompleted: 0,
  bossesDefeated: [],
  enemiesDefeated: {},
  dailyDate: getTodayUtcKey(),
  dailyStats: { ...DEFAULT_DAILY_STATS },
  claimedDailies: [],
  claimedMilestones: [],
  tournamentTitles: 0,
  tournamentRound: 1,
  survivalBestWave: 0,
  arenaBestScore: 0,
  arenaTotalRuns: 0,
  arenaTotalKills: 0,
  arenaBestCombo: 0,
  arenaTotalParries: 0,
  challengeStats: { ...DEFAULT_CHALLENGE_STATS },
  claimedChallenges: [],
  totalWins: 0,
  totalMatches: 0,
  muted: false,
  musicVolume: 0.7,
  sfxVolume: 0.85,
  graphicsQuality: 'high',
  showTouchControls: 'auto',
  aiDifficulty: 'normal',
};

const VALID_FIGHTERS: FighterId[] = [
  'kaelen',
  'sora',
  'bram',
  'veyra',
  'draven',
  'malakor',
  'kuro',
  'renji',
  'akane',
  'valerius',
  'takeshi',
  'kenzo',
  'vaelor',
  'yuki',
  'boris',
  'ignis',
  'volcan',
  'aether',
];
const VALID_ARENAS: ArenaId[] = [
  'ancient_temple',
  'dark_forest',
  'burning_fortress',
  'mountain_dojo',
  'frozen_mountains',
  'forgotten_village',
  'underground_arena',
  'moonlit_battlefield',
  'dragon_sanctuary',
  'final_shadow',
];
const VALID_WEAPONS: WeaponItemId[] = WEAPON_CATALOG.map((w) => w.id);
const VALID_EQUIPMENT: EquipmentId[] = EQUIPMENT_CATALOG.map((e) => e.id);
const VALID_ABILITIES: AbilityId[] = ['iron_will', 'second_wind', 'shadow_surge'];
const VALID_CHALLENGES: ChallengeId[] = [
  'first_blood',
  'combo_master',
  'iron_deflector',
  'arena_survivor',
  'boss_slayer',
  'tournament_champ',
];

function clampLevel(val: unknown): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return 0;
  return Math.max(0, Math.min(5, Math.floor(val)));
}

function clampItemLevel(val: unknown): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return 1;
  return Math.max(1, Math.min(5, Math.floor(val)));
}

function clampVolume(val: unknown, fallback: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.max(0, Math.min(1, Number(val.toFixed(2))));
}

function clampQuality(val: unknown): GraphicsQuality {
  if (val === 'low' || val === 'medium' || val === 'high') return val;
  return 'high';
}

function clampNonNegInt(val: unknown): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return 0;
  return Math.max(0, Math.floor(val));
}

export function createDefaultProgress(): PlayerProgress {
  return {
    ...DEFAULT_PROGRESS,
    unlockedFighters: ['kaelen'],
    unlockedArenas: ['ancient_temple'],
    unlockedWeapons: ['petal_katana'],
    equippedWeapon: 'petal_katana',
    weaponLevels: { ...DEFAULT_WEAPON_LEVELS },
    unlockedEquipment: ['ronin_hat', 'leather_vest', 'cloth_wraps', 'straw_sandals'],
    equippedGear: { ...DEFAULT_EQUIPPED_GEAR },
    equipmentLevels: { ...DEFAULT_EQUIPMENT_LEVELS },
    unlockedAbilities: [],
    upgrades: { blade: 0, armor: 0, energy: 0, spirit: 0, technique: 0 },
    bossesDefeated: [],
    enemiesDefeated: {},
    dailyDate: getTodayUtcKey(),
    dailyStats: { ...DEFAULT_DAILY_STATS },
    claimedDailies: [],
    claimedMilestones: [],
    challengeStats: { ...DEFAULT_CHALLENGE_STATS },
    claimedChallenges: [],
  };
}

export function sanitizeProgress(parsed: Partial<PlayerProgress>): PlayerProgress {
  const unlockedFighters = Array.isArray(parsed.unlockedFighters)
    ? Array.from(
        new Set([
          'kaelen' as FighterId,
          ...parsed.unlockedFighters.filter((id): id is FighterId => VALID_FIGHTERS.includes(id)),
        ])
      )
    : ['kaelen' as FighterId];

  const unlockedArenas = Array.isArray(parsed.unlockedArenas)
    ? Array.from(
        new Set([
          'ancient_temple' as ArenaId,
          ...parsed.unlockedArenas.filter((id): id is ArenaId => VALID_ARENAS.includes(id)),
        ])
      )
    : ['ancient_temple' as ArenaId];

  const unlockedWeapons = Array.isArray(parsed.unlockedWeapons)
    ? Array.from(
        new Set([
          'petal_katana',
          ...parsed.unlockedWeapons.filter((id): id is WeaponItemId => VALID_WEAPONS.includes(id)),
        ])
      )
    : ['petal_katana'];

  const equippedWeapon =
    parsed.equippedWeapon && unlockedWeapons.includes(parsed.equippedWeapon)
      ? parsed.equippedWeapon
      : 'petal_katana';

  const weaponLevels: Record<WeaponItemId, number> = { ...DEFAULT_WEAPON_LEVELS };
  for (const wid of VALID_WEAPONS) {
    weaponLevels[wid] = clampItemLevel(parsed.weaponLevels?.[wid]);
  }

  const baseGear: EquipmentId[] = ['ronin_hat', 'leather_vest', 'cloth_wraps', 'straw_sandals'];
  const unlockedEquipment = Array.isArray(parsed.unlockedEquipment)
    ? Array.from(
        new Set([
          ...baseGear,
          ...parsed.unlockedEquipment.filter((id): id is EquipmentId => VALID_EQUIPMENT.includes(id)),
        ])
      )
    : baseGear;

  const equippedGear: Partial<Record<EquipmentSlot, EquipmentId>> = {};
  EQUIPMENT_SLOTS.forEach((slot) => {
    const candidate = parsed.equippedGear?.[slot];
    if (candidate && unlockedEquipment.includes(candidate)) {
      equippedGear[slot] = candidate;
    } else if (parsed.equippedGear && Object.prototype.hasOwnProperty.call(parsed.equippedGear, slot)) {
      // Explicitly unequipped by player
      delete equippedGear[slot];
    } else if (DEFAULT_EQUIPPED_GEAR[slot]) {
      equippedGear[slot] = DEFAULT_EQUIPPED_GEAR[slot];
    }
  });

  const equipmentLevels: Record<EquipmentId, number> = { ...DEFAULT_EQUIPMENT_LEVELS };
  for (const eid of VALID_EQUIPMENT) {
    equipmentLevels[eid] = clampItemLevel(parsed.equipmentLevels?.[eid]);
  }

  const unlockedAbilities = Array.isArray(parsed.unlockedAbilities)
    ? Array.from(new Set(parsed.unlockedAbilities.filter((id): id is AbilityId => VALID_ABILITIES.includes(id))))
    : [];

  const claimedChallenges = Array.isArray(parsed.claimedChallenges)
    ? Array.from(new Set(parsed.claimedChallenges.filter((id): id is ChallengeId => VALID_CHALLENGES.includes(id))))
    : [];

  const selectedFighter =
    parsed.selectedFighter && unlockedFighters.includes(parsed.selectedFighter)
      ? parsed.selectedFighter
      : 'kaelen';

  const selectedArena =
    parsed.selectedArena && unlockedArenas.includes(parsed.selectedArena)
      ? parsed.selectedArena
      : 'ancient_temple';

  const enemiesDefeated: Record<string, number> = {};
  if (parsed.enemiesDefeated && typeof parsed.enemiesDefeated === 'object') {
    for (const [k, v] of Object.entries(parsed.enemiesDefeated)) {
      if (typeof k === 'string' && typeof v === 'number' && Number.isFinite(v) && v > 0) {
        enemiesDefeated[k] = Math.floor(v);
      }
    }
  }

  const today = getTodayUtcKey();
  const sameDay = parsed.dailyDate === today;

  return {
    coins:
      typeof parsed.coins === 'number' && Number.isFinite(parsed.coins)
        ? Math.max(0, Math.floor(parsed.coins))
        : DEFAULT_PROGRESS.coins,
    xp: clampNonNegInt(parsed.xp),
    level: Math.max(1, Math.min(60, clampNonNegInt(parsed.level) || 1)),
    unlockedFighters,
    unlockedArenas,
    unlockedWeapons,
    equippedWeapon,
    weaponLevels,
    unlockedEquipment,
    equippedGear,
    equipmentLevels,
    unlockedAbilities,
    selectedFighter,
    selectedArena,
    upgrades: {
      blade: clampLevel(parsed.upgrades?.blade),
      armor: clampLevel(parsed.upgrades?.armor),
      energy: clampLevel(parsed.upgrades?.energy),
      spirit: clampLevel(parsed.upgrades?.spirit),
      technique: clampLevel(parsed.upgrades?.technique),
    },
    storyCompleted: Math.min(5, clampNonNegInt(parsed.storyCompleted)),
    bossesDefeated: Array.isArray(parsed.bossesDefeated)
      ? parsed.bossesDefeated.filter((s): s is string => typeof s === 'string')
      : [],
    enemiesDefeated,
    dailyDate: today,
    dailyStats: sameDay
      ? {
          dailyWins: clampNonNegInt(parsed.dailyStats?.dailyWins),
          dailyCombos: clampNonNegInt(parsed.dailyStats?.dailyCombos),
          dailyParries: clampNonNegInt(parsed.dailyStats?.dailyParries),
          dailyKills: clampNonNegInt(parsed.dailyStats?.dailyKills),
        }
      : { ...DEFAULT_DAILY_STATS },
    claimedDailies:
      sameDay && Array.isArray(parsed.claimedDailies)
        ? parsed.claimedDailies.filter((s): s is string => typeof s === 'string')
        : [],
    claimedMilestones: Array.isArray(parsed.claimedMilestones)
      ? Array.from(new Set(parsed.claimedMilestones.filter((s): s is string => typeof s === 'string')))
      : [],
    tournamentTitles: clampNonNegInt(parsed.tournamentTitles),
    tournamentRound: Math.min(3, Math.max(1, clampNonNegInt(parsed.tournamentRound) || 1)),
    survivalBestWave: clampNonNegInt(parsed.survivalBestWave),
    arenaBestScore: clampNonNegInt(parsed.arenaBestScore),
    arenaTotalRuns: clampNonNegInt(parsed.arenaTotalRuns),
    arenaTotalKills: clampNonNegInt(parsed.arenaTotalKills),
    arenaBestCombo: clampNonNegInt(parsed.arenaBestCombo),
    arenaTotalParries: clampNonNegInt(parsed.arenaTotalParries),
    challengeStats: {
      matchesWon: clampNonNegInt(parsed.challengeStats?.matchesWon),
      combosHit: clampNonNegInt(parsed.challengeStats?.combosHit),
      parriesLanded: clampNonNegInt(parsed.challengeStats?.parriesLanded),
      wavesClearedMax: clampNonNegInt(parsed.challengeStats?.wavesClearedMax),
      bossesSlain: clampNonNegInt(parsed.challengeStats?.bossesSlain),
      tournamentsWon: clampNonNegInt(parsed.challengeStats?.tournamentsWon),
    },
    claimedChallenges,
    totalWins: clampNonNegInt(parsed.totalWins),
    totalMatches: clampNonNegInt(parsed.totalMatches),
    muted: Boolean(parsed.muted),
    musicVolume: clampVolume(parsed.musicVolume, DEFAULT_PROGRESS.musicVolume),
    sfxVolume: clampVolume(parsed.sfxVolume, DEFAULT_PROGRESS.sfxVolume),
    graphicsQuality: clampQuality(parsed.graphicsQuality),
    showTouchControls:
      parsed.showTouchControls === 'on' || parsed.showTouchControls === 'off'
        ? parsed.showTouchControls
        : 'auto',
    aiDifficulty:
      parsed.aiDifficulty === 'easy' || parsed.aiDifficulty === 'hard'
        ? parsed.aiDifficulty
        : 'normal',
    keyBindings: sanitizeKeyBindings(parsed.keyBindings),
    fighterSkins: sanitizeStringMap(parsed.fighterSkins),
    unlockedSkins: sanitizeStringArrayMap(parsed.unlockedSkins),
    fighterXp: sanitizeNumberMap(parsed.fighterXp),
    fighterWins: sanitizeNumberMap(parsed.fighterWins),
  };
}

function sanitizeStringMap(raw: unknown): Partial<Record<FighterId, string>> | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const out: Partial<Record<FighterId, string>> = {};
  for (const id of VALID_FIGHTERS) {
    const val = (raw as Record<string, unknown>)[id];
    if (typeof val === 'string' && val.length > 0 && val.length <= 40) out[id] = val;
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

function sanitizeStringArrayMap(raw: unknown): Partial<Record<FighterId, string[]>> | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const out: Partial<Record<FighterId, string[]>> = {};
  for (const id of VALID_FIGHTERS) {
    const val = (raw as Record<string, unknown>)[id];
    if (Array.isArray(val)) {
      const clean = Array.from(new Set(val.filter((s): s is string => typeof s === 'string' && s.length > 0 && s.length <= 40)));
      if (clean.length > 0) out[id] = clean;
    }
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

function sanitizeNumberMap(raw: unknown): Partial<Record<FighterId, number>> | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const out: Partial<Record<FighterId, number>> = {};
  for (const id of VALID_FIGHTERS) {
    const val = (raw as Record<string, unknown>)[id];
    if (typeof val === 'number' && Number.isFinite(val) && val > 0) out[id] = Math.floor(val);
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

function sanitizeKeyBindings(raw: unknown): Partial<Record<string, string[]>> | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const out: Partial<Record<string, string[]>> = {};
  const allowed = [
    'left',
    'right',
    'up',
    'down',
    'light',
    'heavy',
    'kick',
    'heavyKick',
    'special',
    'block',
    'pause',
  ];
  for (const key of allowed) {
    const val = (raw as Record<string, unknown>)[key];
    if (Array.isArray(val)) {
      const codes = val.filter((c): c is string => typeof c === 'string' && c.length > 0 && c.length <= 24);
      if (codes.length > 0) out[key] = codes;
    }
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

export const saveManager = new SaveManager(sanitizeProgress, createDefaultProgress);

export function loadProgress(): PlayerProgress {
  return saveManager.load();
}

export function saveProgress(progress: PlayerProgress): void {
  saveManager.save(progress);
}

export function resetProgress(): PlayerProgress {
  return saveManager.reset();
}
