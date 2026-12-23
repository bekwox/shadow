import { ArmorSetId, ChallengeDef, EquipmentId, EquipmentItem, EquipmentSlot, RarityTier } from './types';
import { ARMOR_SET_MAP } from './catalog/progression';

export const EQUIPMENT_SLOT_LABELS: Record<EquipmentSlot, string> = {
  helmet: 'Helmets',
  armor: 'Chest Armor',
  shoulders: 'Shoulders',
  gloves: 'Gloves',
  legs: 'Leg Armor',
  boots: 'Boots',
  shield: 'Shields',
};

export const EQUIPMENT_SLOTS: EquipmentSlot[] = [
  'helmet',
  'armor',
  'shoulders',
  'gloves',
  'legs',
  'boots',
  'shield',
];

function makeGear(
  id: string,
  name: string,
  slot: EquipmentSlot,
  rarity: RarityTier,
  visualTag: string,
  description: string,
  unlockCost: number,
  accentColor: string,
  hpBonus: number,
  defenseBonus: number,
  damageBonus: number,
  energyGainBonus: number,
  speedBonus: number,
  extra?: { setId?: ArmorSetId; minLevel?: number; requiredBossId?: string; unlockRequirement?: string }
): EquipmentItem {
  const base = rarity === 'legendary' ? 210 : rarity === 'epic' ? 165 : rarity === 'rare' ? 125 : 85;
  const step = rarity === 'legendary' ? 150 : rarity === 'epic' ? 115 : rarity === 'rare' ? 90 : 70;
  return {
    id,
    name,
    slot,
    rarity,
    visualTag,
    description,
    unlockCost,
    maxLevel: 5,
    baseUpgradeCost: base,
    upgradeCostStep: step,
    accentColor,
    hpBonus,
    defenseBonus,
    damageBonus,
    energyGainBonus,
    speedBonus,
    ...extra,
  };
}

/**
 * 36 unique equipment pieces across 7 slots, 4 rarity tiers, and 4 complete Armor Sets.
 * Preserves all 12 original IDs for 100% save compatibility.
 */
export const EQUIPMENT_CATALOG: EquipmentItem[] = [
  // ── HELMETS (5) ─────────────────────────────────────────────
  makeGear('ronin_hat', 'Woven Ronin Hat', 'helmet', 'common', 'default', 'Light reed brim worn by wandering shadow duelists. Balanced poise and sightlines.', 0, '#d4a24c', 8, 0.02, 0, 0.04, 0.02, { setId: 'ronin_wind' }),
  makeGear('iron_kabuto', 'Blackened Iron Kabuto', 'helmet', 'common', 'iron_helm', 'Reinforced samurai helmet dampening overhead weapon blows.', 190, '#b5ada0', 18, 0.05, 0.01, 0, 0),
  makeGear('oni_crest', 'Horned Samurai Crest', 'helmet', 'rare', 'oni_crest', 'Twin-horned lacquered kabuto forged to strike terror and deflect strikes.', 340, '#e05b4c', 26, 0.08, 0.04, 0.02, 0, { setId: 'crimson_oni' }),
  makeGear('frost_crown', 'Glacier Sovereign Crown', 'helmet', 'epic', 'frost_crown', 'Crystalline peaked circlet from the Frozen Mountains. Accelerates spirit flow.', 590, '#76d9ff', 34, 0.1, 0.05, 0.14, 0.02, { setId: 'glacier_sovereign' }),
  makeGear('eclipse_helm', 'Eclipse Sovereign Visage', 'helmet', 'legendary', 'eclipse_crown', 'Regal horned shadow crown radiating lunar power.', 1050, '#b76dff', 52, 0.14, 0.09, 0.18, 0.04, { setId: 'eclipse_lord', minLevel: 7, unlockRequirement: 'Requires Lv.7' }),

  // ── CHEST ARMOR (6) ─────────────────────────────────────────
  makeGear('leather_vest', 'Shadow Cloth Garb', 'armor', 'common', 'default', 'Supple charcoal silk stitched over boiled leather for agile evasion.', 0, '#d4a24c', 14, 0.03, 0, 0, 0.03, { setId: 'ronin_wind' }),
  makeGear('do_cuirass', 'Lacquer Do Cuirass', 'armor', 'common', 'default', 'Layered wooden-and-iron torso slats offering reliable defense.', 220, '#c89e5a', 26, 0.06, 0.01, 0.02, 0.01),
  makeGear('crimson_haori_plate', 'Crimson Oni Brigandine', 'armor', 'rare', 'obsidian_cuirass', 'Scarlet laced chest armor forged for relentless frontline duelists.', 390, '#e04832', 38, 0.1, 0.04, 0.02, 0.01, { setId: 'crimson_oni' }),
  makeGear('obsidian_cuirass', 'Obsidian Shoulder Cuirass', 'armor', 'rare', 'obsidian_cuirass', 'Layered iron pauldrons and chest plates that heavily reduce incoming hits.', 420, '#ff964a', 42, 0.12, 0.02, 0, -0.02),
  makeGear('glacier_chest', 'Glacier Sovereign Mail', 'armor', 'epic', 'eclipse_plate', 'Frost-etched cuirass insulating vitality against fierce assaults.', 710, '#56cfff', 54, 0.14, 0.04, 0.1, 0.02, { setId: 'glacier_sovereign', minLevel: 4, unlockRequirement: 'Requires Lv.4' }),
  makeGear('eclipse_plate', 'Eclipse Mantle Plate', 'armor', 'legendary', 'eclipse_plate', 'Regal darkened battle-plate humming with eclipse energy and massive vitality.', 780, '#b76dff', 62, 0.15, 0.06, 0.08, 0.02, { setId: 'eclipse_lord' }),

  // ── SHOULDERS (5) ───────────────────────────────────────────
  makeGear('reed_sode', 'Woven Wind Sode', 'shoulders', 'common', 'default', 'Light layered shoulder guards allowing effortless katana recovery.', 140, '#5ec9a8', 10, 0.03, 0.01, 0.03, 0.02, { setId: 'ronin_wind' }),
  makeGear('iron_sode', 'Tempered Iron Pauldrons', 'shoulders', 'common', 'default', 'Basic hinged iron shoulder plates absorbing side slashes.', 210, '#b5aba0', 18, 0.05, 0.02, 0, 0),
  makeGear('oni_pauldrons', 'Crimson Oni Pauldrons', 'shoulders', 'rare', 'oni_sode', 'Spiked vermilion shoulder armor amplifying heavy strike leverage.', 370, '#e04832', 24, 0.07, 0.05, 0.02, 0, { setId: 'crimson_oni' }),
  makeGear('glacier_pauldrons', 'Glacier Crest Sode', 'shoulders', 'epic', 'glacier_sode', 'Translucent frost plates radiating chilling poise.', 610, '#56cfff', 32, 0.09, 0.04, 0.09, 0.01, { setId: 'glacier_sovereign', minLevel: 4, unlockRequirement: 'Requires Lv.4' }),
  makeGear('eclipse_mantle_sode', 'Eclipse Sovereign Mantle', 'shoulders', 'legendary', 'eclipse_sode', 'Floating obsidian shoulder crests ringed with royal violet light.', 980, '#b76dff', 44, 0.12, 0.08, 0.12, 0.03, { setId: 'eclipse_lord', minLevel: 7, unlockRequirement: 'Requires Lv.7' }),

  // ── GLOVES (5) ──────────────────────────────────────────────
  makeGear('cloth_wraps', 'Monk Knuckle Wraps', 'gloves', 'common', 'default', 'Tight linen hand-bindings that stabilize light punches and weapon grip.', 0, '#d4a24c', 0, 0, 0.03, 0.05, 0, { setId: 'ronin_wind' }),
  makeGear('iron_gauntlets', 'Spiked Iron Gauntlets', 'gloves', 'rare', 'iron_gauntlets', 'Weighted steel bracers adding brutal impact force and parry deflections.', 290, '#f2cf84', 12, 0.04, 0.1, 0.06, 0),
  makeGear('oni_claws', 'Crimson Oni Gauntlets', 'gloves', 'rare', 'iron_gauntlets', 'Clawed battle bracers forged for blistering combo damage.', 410, '#e04832', 14, 0.04, 0.13, 0.08, 0.02, { setId: 'crimson_oni' }),
  makeGear('ember_fists', 'Crimson Ember Fists', 'gloves', 'epic', 'ember_fists', 'Volcanic battle-gauntlets radiating glowing embers that ignite combo energy.', 560, '#ff5247', 16, 0.05, 0.15, 0.16, 0.02),
  makeGear('eclipse_grasps', 'Eclipse Void Gauntlets', 'gloves', 'legendary', 'ember_fists', 'Mythic gauntlets wrapping every strike in violet starlight.', 960, '#b76dff', 26, 0.08, 0.19, 0.2, 0.03, { setId: 'eclipse_lord', minLevel: 8, unlockRequirement: 'Requires Lv.8' }),

  // ── LEG ARMOR (5) ───────────────────────────────────────────
  makeGear('cloth_hakama', 'Pleated Wind Hakama', 'legs', 'common', 'default', 'Flexible silk battle trousers supporting deep low stances and leaps.', 150, '#5ec9a8', 12, 0.03, 0, 0.02, 0.04, { setId: 'ronin_wind' }),
  makeGear('lacquered_kusazuri', 'Lacquered Kusazuri', 'legs', 'common', 'default', 'Armored hip tassets guarding against low sweeps.', 230, '#c8b288', 22, 0.06, 0.01, 0, 0),
  makeGear('crimson_tassets', 'Crimson Oni Tassets', 'legs', 'rare', 'crimson_legs', 'Blood-trimmed war skirts giving grounded heavy-kick balance.', 390, '#e04832', 28, 0.08, 0.05, 0.02, 0.02, { setId: 'crimson_oni' }),
  makeGear('glacier_legguards', 'Glacier Sovereign Greaves', 'legs', 'epic', 'glacier_legs', 'Armored frost-plates anchoring footing during heavy clashes.', 620, '#56cfff', 38, 0.11, 0.04, 0.08, 0.03, { setId: 'glacier_sovereign', minLevel: 5, unlockRequirement: 'Requires Lv.5' }),
  makeGear('eclipse_cuisses', 'Eclipse Sovereign Cuisses', 'legs', 'legendary', 'eclipse_legs', 'Obsidian war-skirt lined with golden eclipse sigils.', 990, '#b76dff', 48, 0.13, 0.08, 0.12, 0.05, { setId: 'eclipse_lord', minLevel: 8, unlockRequirement: 'Requires Lv.8' }),

  // ── BOOTS (5) ───────────────────────────────────────────────
  makeGear('straw_sandals', 'Dojo Stride Sandals', 'boots', 'common', 'default', 'Light temple footwear built for silent dashes and clean landings.', 0, '#d4a24c', 0, 0, 0.01, 0, 0.04, { setId: 'ronin_wind' }),
  makeGear('wind_greaves', 'Tempest Shin Greaves', 'boots', 'rare', 'wind_greaves', 'Sleek tempered shin-guards amplifying dash speed and snap-kick velocity.', 310, '#5ec9a8', 12, 0.03, 0.06, 0.04, 0.1, { setId: 'ronin_wind' }),
  makeGear('ember_sabatons', 'Ember War Boots', 'boots', 'rare', 'wind_greaves', 'Heated iron sabatons adding fiery punch to low sweeps.', 430, '#ff7a38', 18, 0.05, 0.08, 0.05, 0.08, { setId: 'crimson_oni' }),
  makeGear('frost_sabatons', 'Frostfang War Sabatons', 'boots', 'epic', 'frost_sabatons', 'Armored mountain greaves delivering shattering heavy kicks.', 610, '#56cfff', 24, 0.06, 0.11, 0.06, 0.12, { setId: 'glacier_sovereign' }),
  makeGear('eclipse_boots', 'Eclipse Stride Sabatons', 'boots', 'legendary', 'frost_sabatons', 'Weightless shadow-forged boots that glide effortlessly through combat.', 940, '#b76dff', 32, 0.09, 0.12, 0.12, 0.15, { setId: 'eclipse_lord', minLevel: 7, unlockRequirement: 'Requires Lv.7' }),

  // ── SHIELDS (5) ─────────────────────────────────────────────
  makeGear('wooden_buckler', 'Temple Cedar Buckler', 'shield', 'common', 'wood_shield', 'Small strapped arm-buckler aiding timed parries without slowing strikes.', 160, '#c4a26a', 14, 0.05, 0, 0.02, 0),
  makeGear('iron_targe', 'Bastion Iron Targe', 'shield', 'common', 'iron_shield', 'Heavy forged bracer-shield significantly softening blocked chip damage.', 250, '#b2b8c4', 24, 0.09, 0, 0, -0.01),
  makeGear('crimson_oni_ward', 'Crimson Oni Ward', 'shield', 'rare', 'oni_shield', 'Demon-masked arm shield that reflects fierce spirit energy.', 440, '#e04832', 30, 0.11, 0.04, 0.06, 0, { setId: 'crimson_oni' }),
  makeGear('glacier_aegis', 'Glacier Sovereign Aegis', 'shield', 'epic', 'frost_shield', 'Crystalline barrier plate absorbing crushing boss combos.', 690, '#56cfff', 42, 0.14, 0.03, 0.1, 0.01, { setId: 'glacier_sovereign', minLevel: 5, unlockRequirement: 'Requires Lv.5' }),
  makeGear('eclipse_aegis', 'Eclipse Mirror Aegis', 'shield', 'legendary', 'eclipse_shield', 'Legend-tier obsidian barrier humming with immortal void defense.', 1120, '#b76dff', 56, 0.18, 0.06, 0.14, 0.02, { setId: 'eclipse_lord', requiredBossId: 'boss_hollow_executioner', unlockRequirement: 'Defeat Hollow Executioner' }),
];

export const EQUIPMENT_MAP: Record<EquipmentId, EquipmentItem> = Object.fromEntries(
  EQUIPMENT_CATALOG.map((item) => [item.id, item])
) as Record<EquipmentId, EquipmentItem>;

export const DEFAULT_EQUIPPED_GEAR: Partial<Record<EquipmentSlot, EquipmentId>> = {
  helmet: 'ronin_hat',
  armor: 'leather_vest',
  gloves: 'cloth_wraps',
  boots: 'straw_sandals',
};

export const DEFAULT_EQUIPMENT_LEVELS: Record<EquipmentId, number> = Object.fromEntries(
  EQUIPMENT_CATALOG.map((item) => [item.id, 1])
) as Record<EquipmentId, number>;

export function getEquipmentUpgradeCost(item: EquipmentItem, currentLevel: number): number {
  return item.baseUpgradeCost + Math.max(0, currentLevel - 1) * item.upgradeCostStep;
}

export function getEquipmentEffectiveStats(item: EquipmentItem, level: number) {
  const bonus = Math.max(0, level - 1);
  return {
    hpBonus: Math.round(item.hpBonus * (1 + bonus * 0.25) + bonus * 8),
    defenseBonus: item.defenseBonus + bonus * 0.015,
    damageBonus: item.damageBonus + bonus * 0.02,
    energyGainBonus: item.energyGainBonus + bonus * 0.025,
    speedBonus: item.speedBonus + bonus * 0.012,
  };
}

/**
 * Calculates active Armor Set bonuses (2-piece & 4-piece) based on equipped gear.
 */
export function computeActiveSetBonuses(equippedGear: Partial<Record<EquipmentSlot, EquipmentId>>) {
  const counts: Partial<Record<ArmorSetId, number>> = {};
  for (const slot of EQUIPMENT_SLOTS) {
    const id = equippedGear[slot];
    if (!id) continue;
    const item = EQUIPMENT_MAP[id];
    if (item?.setId) {
      counts[item.setId] = (counts[item.setId] ?? 0) + 1;
    }
  }
  const activeSets: { setId: ArmorSetId; name: string; pieces: number; tier: 2 | 4; label: string; color: string }[] = [];
  let hpBonus = 0;
  let defenseBonus = 0;
  let damageBonus = 0;
  let speedBonus = 0;
  let energyGainBonus = 0;

  (Object.keys(counts) as ArmorSetId[]).forEach((setId) => {
    const n = counts[setId] ?? 0;
    const def = ARMOR_SET_MAP[setId];
    if (!def || n < 2) return;
    if (n >= 4) {
      hpBonus += def.bonus4pc.hpBonus;
      defenseBonus += def.bonus4pc.defenseBonus;
      damageBonus += def.bonus4pc.damageBonus;
      speedBonus += def.bonus4pc.speedBonus;
      energyGainBonus += def.bonus4pc.energyGainBonus;
      activeSets.push({ setId, name: def.name, pieces: n, tier: 4, label: def.bonus4pc.label, color: def.accentColor });
    } else {
      hpBonus += def.bonus2pc.hpBonus;
      defenseBonus += def.bonus2pc.defenseBonus;
      damageBonus += def.bonus2pc.damageBonus;
      speedBonus += def.bonus2pc.speedBonus;
      activeSets.push({ setId, name: def.name, pieces: n, tier: 2, label: def.bonus2pc.label, color: def.accentColor });
    }
  });

  return { activeSets, counts, hpBonus, defenseBonus, damageBonus, speedBonus, energyGainBonus };
}

export const CHALLENGE_DEFS: ChallengeDef[] = [
  {
    id: 'first_blood',
    title: 'Rising Blade',
    description: 'Win 3 total battles across Story, Tournament, Boss, or Survival.',
    target: 3,
    rewardCoins: 180,
    statKey: 'matchesWon',
  },
  {
    id: 'combo_master',
    title: 'Relentless Flow',
    description: 'Land 10 multi-hit combos of 3 or more strikes in real matches.',
    target: 10,
    rewardCoins: 240,
    statKey: 'combosHit',
  },
  {
    id: 'iron_deflector',
    title: 'Perfect Deflection',
    description: 'Execute 5 timed Perfect Parries with Space / Block.',
    target: 5,
    rewardCoins: 260,
    statKey: 'parriesLanded',
  },
  {
    id: 'arena_survivor',
    title: 'Endurance Trial',
    description: 'Clear 4 consecutive waves in a single Survival Arena run.',
    target: 4,
    rewardCoins: 320,
    statKey: 'wavesClearedMax',
  },
  {
    id: 'boss_slayer',
    title: 'Vanquish a Tyrant',
    description: 'Defeat any multi-phase Boss encounter.',
    target: 1,
    rewardCoins: 350,
    statKey: 'bossesSlain',
  },
  {
    id: 'tournament_champ',
    title: 'Championship Crown',
    description: 'Win all 3 rounds and claim the Shadow Tournament title.',
    target: 1,
    rewardCoins: 500,
    statKey: 'tournamentsWon',
  },
];

export const TOURNAMENT_BRACKET = [
  {
    round: 1,
    label: 'Quarterfinal',
    enemyId: 'sora' as const,
    enemyName: 'Sora the Whisper',
    arenaId: 'mountain_dojo' as const,
    difficulty: 'normal' as const,
    hpScale: 1.0,
    powerScale: 0.94,
    rewardCoins: 150,
  },
  {
    round: 2,
    label: 'Semifinal',
    enemyId: 'veyra' as const,
    enemyName: 'Veyra Frost-Palm',
    arenaId: 'frozen_mountains' as const,
    difficulty: 'hard' as const,
    hpScale: 1.15,
    powerScale: 1.05,
    rewardCoins: 240,
  },
  {
    round: 3,
    label: 'Championship Final',
    enemyId: 'draven' as const,
    enemyName: 'Champion Draven',
    arenaId: 'burning_fortress' as const,
    difficulty: 'boss' as const,
    hpScale: 1.32,
    powerScale: 1.16,
    rewardCoins: 420,
  },
];
