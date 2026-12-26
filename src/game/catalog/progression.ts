import { ArmorSetDef, ArmorSetId, DailyChallengeDef, MilestoneDef, PlayerProgress } from '../types';

export function getTodayUtcKey(): string {
  return new Date().toISOString().slice(0, 10);
}

/** XP required to advance FROM `level` to `level + 1`. */
export function getXpForNextLevel(level: number): number {
  return Math.round(120 + Math.max(0, level - 1) * 85 + Math.pow(Math.max(0, level - 1), 1.35) * 28);
}

export function applyXpGain(progress: PlayerProgress, xpEarned: number): { next: PlayerProgress; leveledUp: boolean } {
  let level = Math.max(1, progress.level || 1);
  let xp = Math.max(0, progress.xp || 0) + Math.max(0, Math.round(xpEarned));
  let leveledUp = false;
  while (level < 60 && xp >= getXpForNextLevel(level)) {
    xp -= getXpForNextLevel(level);
    level += 1;
    leveledUp = true;
  }
  return {
    next: { ...progress, level, xp },
    leveledUp,
  };
}

/** Passive stat boost from Player Level (genuine gameplay power). */
export function getPlayerLevelBonuses(level: number) {
  const lv = Math.max(0, level - 1);
  return {
    hpMult: 1 + lv * 0.02,
    damageMult: 1 + lv * 0.012,
    defenseMult: 1 + lv * 0.008,
  };
}

export const ARMOR_SETS: ArmorSetDef[] = [
  {
    id: 'ronin_wind',
    name: 'Ronin Wind Set',
    accentColor: '#5ec9a8',
    description: 'Feather-light traveler gear designed for speed and rapid energy generation.',
    bonus2pc: { label: '2-Pc: +20 HP · +5% Speed', hpBonus: 20, defenseBonus: 0.02, damageBonus: 0.02, speedBonus: 0.05 },
    bonus4pc: { label: '4-Pc: +55 HP · +10% Speed · +14% Energy', hpBonus: 55, defenseBonus: 0.06, damageBonus: 0.05, speedBonus: 0.1, energyGainBonus: 0.14 },
  },
  {
    id: 'crimson_oni',
    name: 'Crimson Oni Set',
    accentColor: '#e04832',
    description: 'Lacquered battle armor that fuels devastating aggression and heavy counters.',
    bonus2pc: { label: '2-Pc: +30 HP · +6% Damage', hpBonus: 30, defenseBonus: 0.03, damageBonus: 0.06, speedBonus: 0 },
    bonus4pc: { label: '4-Pc: +80 HP · +14% Damage · +8% Def', hpBonus: 80, defenseBonus: 0.08, damageBonus: 0.14, speedBonus: 0.02, energyGainBonus: 0.08 },
  },
  {
    id: 'glacier_sovereign',
    name: 'Glacier Sovereign Set',
    accentColor: '#56cfff',
    description: 'Crystalline frostplate built for unyielding defense and spirit flow.',
    bonus2pc: { label: '2-Pc: +40 HP · +7% Defense', hpBonus: 40, defenseBonus: 0.07, damageBonus: 0.02, speedBonus: 0 },
    bonus4pc: { label: '4-Pc: +95 HP · +15% Def · +16% Energy', hpBonus: 95, defenseBonus: 0.15, damageBonus: 0.06, speedBonus: 0.04, energyGainBonus: 0.16 },
  },
  {
    id: 'eclipse_lord',
    name: 'Eclipse Lord Set',
    accentColor: '#b76dff',
    description: 'Legendary shadow regalia worn only by masters of the Eclipse throne.',
    bonus2pc: { label: '2-Pc: +55 HP · +8% DMG · +6% Def', hpBonus: 55, defenseBonus: 0.06, damageBonus: 0.08, speedBonus: 0.02 },
    bonus4pc: { label: '4-Pc: +130 HP · +18% DMG · +16% Def · +20% Energy', hpBonus: 130, defenseBonus: 0.16, damageBonus: 0.18, speedBonus: 0.08, energyGainBonus: 0.2 },
  },
];

export const ARMOR_SET_MAP: Record<ArmorSetId, ArmorSetDef> = Object.fromEntries(
  ARMOR_SETS.map((s) => [s.id, s])
) as Record<ArmorSetId, ArmorSetDef>;

export const DAILY_CHALLENGES: DailyChallengeDef[] = [
  {
    id: 'daily_wins',
    title: 'Daily Duelist',
    description: 'Win 2 battles in any mode today.',
    target: 2,
    rewardCoins: 160,
    rewardXp: 120,
    statKey: 'dailyWins',
  },
  {
    id: 'daily_combos',
    title: 'Blade Rhythm',
    description: 'Land 4 combos of 3+ hits today.',
    target: 4,
    rewardCoins: 140,
    rewardXp: 100,
    statKey: 'dailyCombos',
  },
  {
    id: 'daily_parries',
    title: 'Still Water Guard',
    description: 'Execute 3 Perfect Parries today.',
    target: 3,
    rewardCoins: 180,
    rewardXp: 130,
    statKey: 'dailyParries',
  },
  {
    id: 'daily_kills',
    title: 'Shadow Harvest',
    description: 'Defeat 3 enemies across Arena, Bestiary, or Story today.',
    target: 3,
    rewardCoins: 170,
    rewardXp: 125,
    statKey: 'dailyKills',
  },
];

export const COLLECTION_MILESTONES: MilestoneDef[] = [
  // Weapon Collection
  { id: 'wpn_3', category: 'weapons', title: 'Novice Armory', description: 'Unlock 3 unique weapons.', target: 3, rewardCoins: 200, rewardXp: 120 },
  { id: 'wpn_10', category: 'weapons', title: 'Steel Collector', description: 'Unlock 10 unique weapons.', target: 10, rewardCoins: 420, rewardXp: 240 },
  { id: 'wpn_20', category: 'weapons', title: 'Grand Weaponsmith', description: 'Unlock 20 unique weapons.', target: 20, rewardCoins: 750, rewardXp: 400 },
  { id: 'wpn_30', category: 'weapons', title: 'Master of Steel', description: 'Unlock 30 unique weapons.', target: 30, rewardCoins: 1100, rewardXp: 600 },
  { id: 'wpn_40', category: 'weapons', title: 'Mythic Arsenal', description: 'Unlock 40 unique weapons.', target: 40, rewardCoins: 1800, rewardXp: 900 },

  // Armor Collection
  { id: 'arm_6', category: 'armor', title: 'Prepared Warrior', description: 'Unlock 6 unique equipment pieces.', target: 6, rewardCoins: 180, rewardXp: 110 },
  { id: 'arm_15', category: 'armor', title: 'Iron Wardrobe', description: 'Unlock 15 unique equipment pieces.', target: 15, rewardCoins: 460, rewardXp: 260 },
  { id: 'arm_25', category: 'armor', title: 'Sovereign Vault', description: 'Unlock 25 unique equipment pieces.', target: 25, rewardCoins: 820, rewardXp: 450 },
  { id: 'arm_35', category: 'armor', title: 'Immortal Bulwark', description: 'Unlock 35 unique equipment pieces.', target: 35, rewardCoins: 1600, rewardXp: 850 },

  // Bestiary / Enemy Collection
  { id: 'bst_5', category: 'bestiary', title: 'Shadow Hunter', description: 'Defeat 5 unique enemy classes.', target: 5, rewardCoins: 220, rewardXp: 150 },
  { id: 'bst_15', category: 'bestiary', title: 'Realm Vanquisher', description: 'Defeat 15 unique enemy classes.', target: 15, rewardCoins: 560, rewardXp: 350 },
  { id: 'bst_30', category: 'bestiary', title: 'Legend of the Bestiary', description: 'Defeat 30 unique enemy classes.', target: 30, rewardCoins: 1400, rewardXp: 800 },
  { id: 'bst_45', category: 'bestiary', title: 'Faction Breaker', description: 'Defeat 45 unique enemy classes.', target: 45, rewardCoins: 1950, rewardXp: 1100 },
  { id: 'bst_60', category: 'bestiary', title: 'Supreme Bestiary Master', description: 'Defeat all 60 unique enemies.', target: 60, rewardCoins: 3000, rewardXp: 1600 },

  // Boss Progression
  { id: 'bss_3', category: 'bosses', title: 'Giant Breaker', description: 'Defeat 3 unique bosses.', target: 3, rewardCoins: 360, rewardXp: 240 },
  { id: 'bss_6', category: 'bosses', title: 'Warlord Slayer', description: 'Defeat 6 unique bosses.', target: 6, rewardCoins: 720, rewardXp: 460 },
  { id: 'bss_10', category: 'bosses', title: 'Pantheon Conqueror', description: 'Defeat 10 unique bosses.', target: 10, rewardCoins: 1300, rewardXp: 800 },
  { id: 'bss_12', category: 'bosses', title: 'Gatekeeper Bane', description: 'Defeat 12 unique bosses.', target: 12, rewardCoins: 2200, rewardXp: 1200 },
  { id: 'bss_16', category: 'bosses', title: 'God-Tier Legend', description: 'Defeat all 16 bosses.', target: 16, rewardCoins: 3200, rewardXp: 1800 },

  // Player Level
  { id: 'lvl_5', category: 'level', title: 'Adept Spirit', description: 'Reach Player Level 5.', target: 5, rewardCoins: 260, rewardXp: 100 },
  { id: 'lvl_10', category: 'level', title: 'Veteran Blade', description: 'Reach Player Level 10.', target: 10, rewardCoins: 520, rewardXp: 200 },
  { id: 'lvl_20', category: 'level', title: 'Grandmaster', description: 'Reach Player Level 20.', target: 20, rewardCoins: 1100, rewardXp: 350 },
];

export function getMilestoneProgress(milestone: MilestoneDef, progress: PlayerProgress): number {
  switch (milestone.category) {
    case 'weapons':
      return progress.unlockedWeapons.length;
    case 'armor':
      return progress.unlockedEquipment.length;
    case 'bestiary':
      return Object.values(progress.enemiesDefeated || {}).filter((v) => v > 0).length;
    case 'bosses':
      return progress.bossesDefeated.length;
    case 'level':
      return progress.level || 1;
  }
}

export const RARITY_COLORS = {
  common: { text: 'text-[#d4cfc4]', border: 'border-white/20', badge: 'bg-white/10 text-[#e6dfd2]', hex: '#b8b2a6' },
  rare: { text: 'text-[#6bd0ff]', border: 'border-[#56cfff]/50', badge: 'bg-[#103247]/80 text-[#89e2ff]', hex: '#56cfff' },
  epic: { text: 'text-[#cf94ff]', border: 'border-[#b76dff]/55', badge: 'bg-[#2c1545]/80 text-[#dfb3ff]', hex: '#b76dff' },
  legendary: { text: 'text-[#f2cf84]', border: 'border-[#f2cf84]/75', badge: 'bg-[#473110]/85 text-[#ffe6a8]', hex: '#f2cf84' },
} as const;
