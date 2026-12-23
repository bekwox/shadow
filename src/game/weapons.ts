import {
  AbilityDef,
  AbilityId,
  RarityTier,
  WeaponCatalogItem,
  WeaponCategory,
  WeaponItemId,
  WeaponKind,
} from './types';

export const WEAPON_CATEGORY_LABELS: Record<WeaponCategory, string> = {
  katana: 'Katana',
  dual_blades: 'Dual Blades',
  heavy_sword: 'Heavy Sword',
  short_blade: 'Short Blade',
  spear: 'Spear',
  combat_staff: 'Combat Staff',
  naginata: 'Naginata',
  energy_blade: 'Energy Blade',
};

const ART = {
  katana: '/assets/aistudio/______________2026-12-22_100247_d3b7418c.png',
  dual_blades: '/assets/aistudio/______________2026-12-22_100217_f1b2ebea.png',
  heavy_sword: '/assets/aistudio/______________2026-12-22_100237_55088df4.png',
  combat_staff: '/assets/aistudio/______________2026-12-22_100311_24ace83a.png',
  energy_red: '/assets/aistudio/______________2026-12-22_100410_f0b444d7.png',
  energy_void: '/assets/aistudio/______________2026-12-22_100206_4b016d84.png',
} as const;

function makeWpn(
  id: string,
  name: string,
  category: WeaponCategory,
  visualKind: WeaponKind,
  rarity: RarityTier,
  artworkUrl: string,
  description: string,
  specialName: string,
  specialDesc: string,
  specialKind: WeaponCatalogItem['specialKind'],
  unlockCost: number,
  accentColor: string,
  secondaryGlow: string,
  attackSpeedMult: number,
  rangeMult: number,
  damageMult: number,
  energyGainMult: number,
  specialMult: number,
  extra?: { minLevel?: number; requiredBossId?: string; unlockRequirement?: string }
): WeaponCatalogItem {
  const tierBase = rarity === 'legendary' ? 230 : rarity === 'epic' ? 180 : rarity === 'rare' ? 140 : 105;
  const tierStep = rarity === 'legendary' ? 165 : rarity === 'epic' ? 130 : rarity === 'rare' ? 105 : 80;
  return {
    id,
    name,
    category,
    visualKind,
    rarity,
    artworkUrl,
    description,
    specialName,
    specialDesc,
    specialKind,
    unlockCost,
    maxLevel: 5,
    baseUpgradeCost: tierBase,
    upgradeCostStep: tierStep,
    accentColor,
    secondaryGlow,
    attackSpeedMult,
    rangeMult,
    damageMult,
    energyGainMult,
    specialMult,
    ...extra,
  };
}

/**
 * 42 unique weapons across 8 categories & 4 rarity tiers.
 * Preserves all 6 original IDs for 100% save compatibility.
 */
export const WEAPON_CATALOG: WeaponCatalogItem[] = [
  // ── KATANA (6) ──────────────────────────────────────────────
  makeWpn('petal_katana', 'Petal Steel Katana', 'katana', 'katana', 'common', ART.katana, 'Balanced steel forged under silent blossoms. Clean reach and crisp parries.', 'Sakura Crescent', 'Launches a swift crimson-gold blade wave.', 'crescent', 0, '#d4a24c', '#f29cb0', 1.0, 1.02, 1.0, 1.0, 1.0),
  makeWpn('bamboo_wind_katana', 'Bamboo Wind Katana', 'katana', 'katana', 'common', ART.katana, 'Feather-light folded edge built for clean footwork and quick counters.', 'Gale Arc', 'Slices forward with a crisp jade wind wave.', 'crescent', 180, '#6ed9a4', '#d8ffec', 1.08, 1.0, 0.96, 1.06, 1.0),
  makeWpn('ashfall_odachi', 'Ashfall Katana', 'katana', 'katana', 'rare', ART.katana, 'Tempered in temple embers for sharp follow-through and rising crit momentum.', 'Ember Draw', 'Hurls a heated slash wave across the stage.', 'ember_wave', 360, '#ff8842', '#ffd29e', 1.04, 1.06, 1.08, 1.06, 1.08),
  makeWpn('frost_lotus_katana', 'Frost Lotus Blade', 'katana', 'katana', 'rare', ART.katana, 'Chill-folded steel leaving crystalline arcs in the moonlit air.', 'Glacial Crescent', 'Sends a freezing crescent blade down the lane.', 'crescent', 460, '#56cfff', '#ccf4ff', 1.05, 1.08, 1.1, 1.12, 1.12),
  makeWpn('thunder_kensei_blade', 'Storm-Draw Katana', 'katana', 'katana', 'epic', ART.energy_red, 'Crackling golden edge forged for blinding iaijutsu counter slashes.', 'Lightning Flash', 'Dashes swiftly through foes with electric steel.', 'dash', 760, '#f2cf56', '#66d9ff', 1.16, 1.08, 1.18, 1.2, 1.2, { minLevel: 4, unlockRequirement: 'Requires Lv.4' }),
  makeWpn('muramasa_eclipse', 'Moonshadow Muramasa', 'katana', 'katana', 'legendary', ART.energy_void, 'Cursed blood-moon katana whispered to split silence itself.', 'Blood Moon Sever', 'Unleashes a devastating crimson eclipse beam.', 'shadow_beam', 1420, '#ff3b5c', '#ffd2a8', 1.18, 1.14, 1.28, 1.26, 1.34, { minLevel: 8, requiredBossId: 'boss_crimson_reaper', unlockRequirement: 'Lv.8 & Defeat Draven' }),

  // ── DUAL BLADES (6) ─────────────────────────────────────────
  makeWpn('wraith_twin', 'Wraith Twin Blades', 'dual_blades', 'twin_sai', 'rare', ART.dual_blades, 'Curved silver-gold dual blades built for blinding attack speed.', 'Phantom Rend', 'Vanishes forward through your foe in a shadow dash.', 'dash', 320, '#a8b8ff', '#f2cf84', 1.26, 0.9, 0.92, 1.22, 1.04),
  makeWpn('iron_twin_sai', 'Iron Fang Sai', 'dual_blades', 'twin_sai', 'common', ART.dual_blades, 'Short parrying forks ideal for intercepting heavy attacks.', 'Twin Deflect', 'Quick forward flurry cutting past low guards.', 'dash', 200, '#c2c8d4', '#f2cf84', 1.2, 0.86, 0.88, 1.14, 0.96),
  makeWpn('jade_viper_twins', 'Jade Viper Twins', 'dual_blades', 'twin_sai', 'rare', ART.dual_blades, 'Venom-tinted twin curved knives with relentless combo speed.', 'Viper Fang', 'Slices twice forward in a venomous jade blur.', 'dash', 430, '#4fd6a4', '#b8ffe0', 1.3, 0.89, 0.97, 1.24, 1.08),
  makeWpn('crimson_sparrows', 'Crimson Sparrow Twins', 'dual_blades', 'twin_sai', 'epic', ART.energy_red, 'Feather-balanced scarlet twin blades humming with fiery speed.', 'Scarlet Flurry', 'Blazing twin-crescent dash attack.', 'crescent', 720, '#ff564a', '#ffd096', 1.32, 0.94, 1.08, 1.28, 1.18, { minLevel: 3, unlockRequirement: 'Requires Lv.3' }),
  makeWpn('frostbite_fangs', 'Frostbite Twin Katanas', 'dual_blades', 'twin_sai', 'epic', ART.heavy_sword, 'Paired mountain ice-blades slicing smoothly through armor.', 'Blizzard Rush', 'Freezing phantom rush striking twice.', 'dash', 840, '#6ed8ff', '#e0f8ff', 1.28, 0.98, 1.12, 1.26, 1.22, { minLevel: 5, unlockRequirement: 'Requires Lv.5' }),
  makeWpn('celestial_dragons', 'Twin Celestial Dragons', 'dual_blades', 'twin_sai', 'legendary', ART.energy_void, 'Mythic twin dragon-blades pulsing with twin solar and lunar currents.', 'Twin Dragon Fang', 'Launches a massive violet reaping crescent.', 'scythe_wave', 1480, '#c46dff', '#f2cf84', 1.36, 1.02, 1.22, 1.38, 1.34, { minLevel: 9, requiredBossId: 'boss_whisper_blade', unlockRequirement: 'Lv.9 & Defeat Sora' }),

  // ── HEAVY SWORD (6) ─────────────────────────────────────────
  makeWpn('glacier_greatsword', 'Glacier Greatsword', 'heavy_sword', 'eclipse_blade', 'epic', ART.heavy_sword, 'Massive runic heavy sword infused with pale frostfire.', 'Riftbreaker Wave', 'Wide low shockwave that shatters standing guards.', 'shockwave', 480, '#56cfff', '#b5efff', 0.87, 1.18, 1.28, 0.94, 1.16),
  makeWpn('iron_nodachi', 'Iron Bastion Greatsword', 'heavy_sword', 'heavy_sword', 'common', ART.heavy_sword, 'Broad slab of tempered iron trading agility for sheer impact.', 'Heavy Cleave', 'Low stone-shaking shockwave.', 'shockwave', 220, '#b5aba0', '#f2cf84', 0.82, 1.15, 1.2, 0.9, 1.04),
  makeWpn('obsidian_cleaver', 'Obsidian Cleaver', 'heavy_sword', 'heavy_sword', 'rare', ART.heavy_sword, 'Volcanic-glass broadsword that leaves molten sparks in its wake.', 'Magma Breaker', 'Fires a scorching ember wave across the ground.', 'ember_wave', 440, '#ff6a33', '#ffc266', 0.84, 1.18, 1.26, 0.95, 1.14),
  makeWpn('grave_reaper_blade', 'Gravebound Claymore', 'heavy_sword', 'heavy_sword', 'rare', ART.energy_void, 'Heavy crypt blade soaked in spectral ash.', 'Soul Quake', 'Sends a violet tremor ripping along the floor.', 'shockwave', 540, '#9b6ee8', '#e5ccff', 0.85, 1.2, 1.28, 1.0, 1.18),
  makeWpn('inferno_shogun_blade', 'Ember Shogun Greatsword', 'heavy_sword', 'heavy_sword', 'epic', ART.energy_red, 'Warlord blade glowing cherry-red from endless siege fires.', 'Siege Eruption', 'Erupts an ember wave backed by blazing pillars.', 'ember_wave', 860, '#ff4824', '#ffe082', 0.88, 1.22, 1.36, 1.04, 1.26, { minLevel: 5, unlockRequirement: 'Requires Lv.5' }),
  makeWpn('eclipse_sovereign', 'Eclipse Sovereign Blade', 'heavy_sword', 'eclipse_blade', 'legendary', ART.energy_void, 'Colossal royal blade forged from the shattered heart of the moon.', 'Eclipse Judgment', 'Calls down a colossal shockwave and pillar.', 'scythe_wave', 1550, '#b85eff', '#f2cf84', 0.92, 1.26, 1.44, 1.14, 1.38, { minLevel: 10, requiredBossId: 'boss_sovereign_eclipse', unlockRequirement: 'Lv.10 & Defeat Malakor' }),

  // ── SHORT BLADE (5) ─────────────────────────────────────────
  makeWpn('shinobi_tanto', 'Shinobi Tanto', 'short_blade', 'short_blade', 'common', ART.dual_blades, 'Concealed straight dagger tuned for snappy close-quarters pokes.', 'Quickstep Cut', 'Instant short-range forward dash strike.', 'dash', 160, '#a8b0bc', '#f2cf84', 1.28, 0.82, 0.86, 1.18, 0.96),
  makeWpn('bamboo_kunai', 'Whisper Kunai Blade', 'short_blade', 'short_blade', 'common', ART.dual_blades, 'Lightweight assassin knife granting fast energy charge.', 'Mist Needle', 'Piercing forward thrust through low guards.', 'dash', 240, '#6ad9a8', '#d9ffed', 1.32, 0.84, 0.9, 1.24, 1.0),
  makeWpn('blood_wakizashi', 'Crimson Wakizashi', 'short_blade', 'short_blade', 'rare', ART.energy_red, 'Companion blade forged for punishing missed heavy swings.', 'Sever Step', 'Fires a sharp short crimson wave.', 'crescent', 410, '#e0424a', '#ffa8ad', 1.26, 0.88, 1.04, 1.2, 1.1),
  makeWpn('rime_dirk', 'Rime Fang Dirk', 'short_blade', 'short_blade', 'epic', ART.heavy_sword, 'Frozen crystalline dirk that shatters guards cleanly.', 'Frost Blink', 'Blinding icy dash straight through the target.', 'dash', 710, '#66d9ff', '#e0faff', 1.34, 0.9, 1.1, 1.28, 1.18, { minLevel: 4, unlockRequirement: 'Requires Lv.4' }),
  makeWpn('night_fang_dagger', 'Abyssal Night Fang', 'short_blade', 'short_blade', 'legendary', ART.energy_void, 'Mythic shadow dagger said to erase its bearer from moonlight.', 'Void Execution', 'Calls a violet beam surge at close-mid range.', 'shadow_beam', 1290, '#b76dff', '#8ce8ff', 1.4, 0.95, 1.2, 1.36, 1.3, { minLevel: 7, unlockRequirement: 'Requires Lv.7' }),

  // ── SPEAR (5) ───────────────────────────────────────────────
  makeWpn('bamboo_yari', 'Ashwood Yari Spear', 'spear', 'spear', 'common', ART.combat_staff, 'Long balanced spear holding enemies firmly beyond sword reach.', 'Piercing Thrust', 'Projects a narrow wind-lance downrange.', 'crescent', 210, '#c4a878', '#f5e2ba', 1.04, 1.26, 0.96, 1.04, 1.0),
  makeWpn('frost_pike', 'Glacier Pike', 'spear', 'spear', 'rare', ART.heavy_sword, 'Ice-tipped war spear honed for brutal mid-range spacing.', 'Glacier Lance', 'Fires a wide frost shockwave forward.', 'shockwave', 450, '#56cfff', '#ccf5ff', 1.02, 1.3, 1.08, 1.08, 1.12),
  makeWpn('crimson_partisan', 'Crimson Banner Spear', 'spear', 'spear', 'rare', ART.energy_red, 'War banner pike radiating fierce heat across long thrusts.', 'Red Meteor', 'Sends an ember wave slicing along the stone.', 'ember_wave', 540, '#ff4d42', '#ffc299', 1.06, 1.3, 1.12, 1.12, 1.16),
  makeWpn('storm_lance', 'Tempest Dragon Spear', 'spear', 'spear', 'epic', ART.combat_staff, 'Crackling lightning lance delivering blistering poke chains.', 'Thunder Bolt', 'Piercing golden-cyan energy beam.', 'shadow_beam', 820, '#f2cf56', '#72d8ff', 1.12, 1.32, 1.2, 1.22, 1.24, { minLevel: 5, unlockRequirement: 'Requires Lv.5' }),
  makeWpn('empress_ice_spear', 'Sovereign Frost Spear', 'spear', 'spear', 'legendary', ART.heavy_sword, 'Crystalline heirloom spear of the frozen peaks.', 'Absolute Zero', 'Massive sweeping glacier shockwave.', 'shockwave', 1460, '#72e6ff', '#ffffff', 1.14, 1.36, 1.28, 1.28, 1.34, { minLevel: 8, requiredBossId: 'boss_glacial_empress', unlockRequirement: 'Lv.8 & Defeat Yuki-Onna' }),

  // ── COMBAT STAFF (5) ────────────────────────────────────────
  makeWpn('monolith_staff', 'Monolith War Staff', 'combat_staff', 'bo_staff', 'epic', ART.combat_staff, 'Ancient temple war staff inlaid with living lightning.', 'Storm Cyclone', 'Sweeps the arena with a blazing golden-ember wave.', 'ember_wave', 620, '#f2cf84', '#ff9d4a', 1.06, 1.26, 1.0, 1.18, 1.12),
  makeWpn('oak_bo_staff', 'Temple Bo Staff', 'combat_staff', 'bo_staff', 'common', ART.combat_staff, 'Polished ironwood staff carried by shrine initiates.', 'Zen Sweep', 'Wide defensive shockwave knocking foes back.', 'shockwave', 170, '#b89464', '#f2cf84', 1.1, 1.22, 0.9, 1.12, 0.96),
  makeWpn('jade_monk_staff', 'Jade Lotus Staff', 'combat_staff', 'bo_staff', 'rare', ART.combat_staff, 'Carved green-jade quarterstaff enhancing energy recovery.', 'Emerald Gale', 'Swift jade wave clearing rushdown pressure.', 'crescent', 420, '#4fd6a4', '#c9ffe8', 1.14, 1.24, 0.98, 1.24, 1.08),
  makeWpn('ashen_vajra_staff', 'Ashen Vajra Staff', 'combat_staff', 'bo_staff', 'rare', ART.combat_staff, 'Bronze-capped monk staff ringing with deep temple resonance.', 'Bell Tremor', 'Shattering floor shockwave.', 'shockwave', 530, '#e0a448', '#fff0ba', 1.08, 1.28, 1.08, 1.22, 1.16),
  makeWpn('celestial_bo', 'Immortal Cloud Staff', 'combat_staff', 'bo_staff', 'legendary', ART.energy_void, 'Mythic gold-banded staff humming with serene dragon spirit.', 'Heavenly Spiral', 'Radiant crescent storm tearing forward.', 'scythe_wave', 1390, '#f2cf84', '#7ce6ff', 1.18, 1.34, 1.18, 1.38, 1.32, { minLevel: 7, requiredBossId: 'boss_jade_abbot', unlockRequirement: 'Lv.7 & Defeat Kurokawa' }),

  // ── NAGINATA (5) ────────────────────────────────────────────
  makeWpn('iron_naginata', 'Shrine Guard Naginata', 'naginata', 'naginata', 'common', ART.combat_staff, 'Curved polearm slicing wide sweeping arcs above shields.', 'Sweeping Arc', 'Long horizontal crescent slash.', 'crescent', 230, '#c8b89a', '#f2cf84', 0.96, 1.28, 1.04, 1.02, 1.04),
  makeWpn('blood_naginata_wpn', 'Crimson Reaver Naginata', 'naginata', 'naginata', 'rare', ART.energy_red, 'Scarlet polearm feared on moonlit battlefields.', 'Blood Sweep', 'Sends a wide crimson wave forward.', 'ember_wave', 490, '#d92f3c', '#ff969e', 1.02, 1.3, 1.14, 1.1, 1.16),
  makeWpn('dawn_halberd', 'Gilded Phoenix Halberd', 'naginata', 'halberd', 'epic', ART.heavy_sword, 'Heavy gilded poleaxe burning with dawn flame.', 'Phoenix Slam', 'Massive blazing ember shockwave.', 'ember_wave', 790, '#ff8e38', '#ffe88a', 0.94, 1.3, 1.26, 1.06, 1.24, { minLevel: 4, unlockRequirement: 'Requires Lv.4' }),
  makeWpn('eclipse_reaper_scythe', 'Dusk Reaper Scythe', 'naginata', 'scythe', 'epic', ART.energy_void, 'Long curved reaping scythe favored by Dusk Wardens.', 'Reaper Wave', 'Twin violet reaping crescent wave.', 'scythe_wave', 890, '#a85cff', '#ff7096', 1.0, 1.32, 1.24, 1.18, 1.28, { minLevel: 6, unlockRequirement: 'Requires Lv.6' }),
  makeWpn('dragon_shogun_naginata', 'Dragon Shogun Naginata', 'naginata', 'naginata', 'legendary', ART.energy_red, 'Imperial war-naginata glowing with volcanic dragon fire.', 'Dragon Roar', 'Piercing crimson fire beam & pillar.', 'shadow_beam', 1520, '#ff4838', '#f2cf84', 1.08, 1.36, 1.34, 1.24, 1.36, { minLevel: 9, requiredBossId: 'boss_ember_shogun', unlockRequirement: 'Lv.9 & Defeat Akaza' }),

  // ── ENERGY BLADE (4) ────────────────────────────────────────
  makeWpn('crimson_pulse', 'Crimson Pulse Blade', 'energy_blade', 'katana', 'epic', ART.energy_red, 'Volatile energy blade forged from eclipse plasma.', 'Nova Beam', 'Fires a piercing crimson beam backed by a rising pillar.', 'shadow_beam', 950, '#ff425b', '#ff9da8', 1.14, 1.12, 1.18, 1.26, 1.28),
  makeWpn('voidsmoke_fang', 'Voidsmoke Fang', 'energy_blade', 'eclipse_blade', 'legendary', ART.energy_void, 'Mythic violet shadowblade steeped in abyssal smoke.', 'Abyssal Judgment', 'Calls down twin violet pillars and a wide reaping wave.', 'scythe_wave', 1350, '#b76dff', '#f2cf84', 1.18, 1.16, 1.25, 1.34, 1.35),
  makeWpn('azure_plasma_saber', 'Azure Pulse Saber', 'energy_blade', 'katana', 'epic', ART.heavy_sword, 'High-frequency sapphire edge slicing cleanly through heavy guards.', 'Plasma Arc', 'High-velocity cyan shadow beam.', 'shadow_beam', 980, '#48beff', '#ffffff', 1.22, 1.14, 1.18, 1.3, 1.28, { minLevel: 5, unlockRequirement: 'Requires Lv.5' }),
  makeWpn('immortal_dragon_blade', 'Immortal Dragon Edge', 'energy_blade', 'eclipse_blade', 'legendary', ART.energy_red, 'Ultimate weapon woven from starlight, flame, and shadow.', 'Zenith Cataclysm', 'Unleashes an unstoppable crimson-gold reaping storm.', 'scythe_wave', 1950, '#ff6242', '#7cf0ff', 1.24, 1.22, 1.38, 1.4, 1.45, { minLevel: 12, requiredBossId: 'boss_dragon_immortal', unlockRequirement: 'Lv.12 & Defeat Dragon Lord' }),
];

export const WEAPON_MAP: Record<WeaponItemId, WeaponCatalogItem> = Object.fromEntries(
  WEAPON_CATALOG.map((w) => [w.id, w])
) as Record<WeaponItemId, WeaponCatalogItem>;

export function getWeaponUpgradeCost(weapon: WeaponCatalogItem, currentLevel: number): number {
  return weapon.baseUpgradeCost + Math.max(0, currentLevel - 1) * weapon.upgradeCostStep;
}

export function getWeaponEffectiveStats(weapon: WeaponCatalogItem, level: number) {
  const bonusLv = Math.max(0, level - 1);
  return {
    damageMult: weapon.damageMult * (1 + bonusLv * 0.08),
    rangeMult: weapon.rangeMult * (1 + bonusLv * 0.025),
    attackSpeedMult: weapon.attackSpeedMult * (1 + bonusLv * 0.02),
    energyGainMult: weapon.energyGainMult * (1 + bonusLv * 0.05),
    specialMult: weapon.specialMult * (1 + bonusLv * 0.1),
  };
}

export const ABILITY_CATALOG: AbilityDef[] = [
  {
    id: 'iron_will',
    name: 'Iron Will',
    cost: 260,
    description: 'Widens your Perfect Parry timing window and increases energy restored on every parry by +25%.',
    effectTag: 'Parry Window +33% · Energy +25%',
  },
  {
    id: 'second_wind',
    name: 'Second Wind',
    cost: 380,
    description: 'Channels shadow resilience between Endless Arena waves, restoring an additional +18% Max HP each wave.',
    effectTag: '+18% HP Recovery Between Arena Waves',
  },
  {
    id: 'shadow_surge',
    name: 'Shadow Surge',
    cost: 540,
    description: 'Begin every battle with 55% starting Energy and boost all Special Attack damage by +12%.',
    effectTag: 'Start 55% Energy · Special +12%',
  },
];

export const ABILITY_IDS: AbilityId[] = ABILITY_CATALOG.map((a) => a.id);
