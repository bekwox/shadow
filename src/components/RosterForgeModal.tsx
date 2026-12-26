import { useState } from 'react';
import {
  ArrowLeft,
  BatteryCharging,
  Check,
  Coins,
  Flame,
  HeartPulse,
  Lock,
  Shield,
  ShieldCheck,
  Sparkles,
  Sword,
  Swords,
  Zap,
} from 'lucide-react';
import { ARENAS, FIGHTER_LIST, getUpgradeCost, UPGRADE_DEFS } from '../game/data';
import {
  AI_PERSONALITY_META,
  ENEMY_FACTION_MAP,
  ENEMY_FACTIONS,
  ENEMY_ROSTER,
} from '../game/catalog/enemies';
import {
  applySkinToFighterConfig,
  getWarriorLevel,
  WARRIOR_FACTION_MAP,
  WARRIOR_FACTIONS,
} from '../game/catalog/warriors';
import { RARITY_COLORS } from '../game/catalog/progression';
import {
  AbilityId,
  EnemyFactionId,
  EnemyTemplate,
  FighterId,
  PlayerProgress,
  RarityTier,
  UpgradeLevels,
  WarriorFactionId,
  WeaponCategory,
  WeaponItemId,
} from '../game/types';
import {
  ABILITY_CATALOG,
  getWeaponEffectiveStats,
  getWeaponUpgradeCost,
  WEAPON_CATALOG,
  WEAPON_CATEGORY_LABELS,
  WEAPON_MAP,
} from '../game/weapons';
import { WarriorPortrait } from './WarriorPortrait';
import { PreviewAnimId, WarriorPreviewCanvas } from './WarriorPreviewCanvas';

type ShopTab = 'weapons' | 'bestiary' | 'abilities' | 'upgrades' | 'warriors';

interface RosterForgeModalProps {
  progress: PlayerProgress;
  initialTab?: ShopTab;
  onBack: () => void;
  onSelectFighter: (id: FighterId) => void;
  onUnlockFighter: (id: FighterId) => void;
  onSelectSkin?: (fighterId: FighterId, skinId: string) => void;
  onUnlockSkin?: (fighterId: FighterId, skinId: string) => void;
  onUpgrade: (key: keyof UpgradeLevels) => void;
  onUnlockWeapon: (id: WeaponItemId) => void;
  onEquipWeapon: (id: WeaponItemId) => void;
  onUpgradeWeapon: (id: WeaponItemId) => void;
  onUnlockAbility: (id: AbilityId) => void;
  onChallengeEnemy: (enemy: EnemyTemplate) => void;
}

type CategoryFilter = 'all' | WeaponCategory;

const CATEGORY_FILTERS: { id: CategoryFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'katana', label: WEAPON_CATEGORY_LABELS.katana },
  { id: 'dual_blades', label: WEAPON_CATEGORY_LABELS.dual_blades },
  { id: 'heavy_sword', label: WEAPON_CATEGORY_LABELS.heavy_sword },
  { id: 'short_blade', label: WEAPON_CATEGORY_LABELS.short_blade },
  { id: 'spear', label: WEAPON_CATEGORY_LABELS.spear },
  { id: 'combat_staff', label: WEAPON_CATEGORY_LABELS.combat_staff },
  { id: 'naginata', label: WEAPON_CATEGORY_LABELS.naginata },
  { id: 'energy_blade', label: WEAPON_CATEGORY_LABELS.energy_blade },
];

const RARITY_FILTERS: Array<{ id: 'all' | RarityTier; label: string }> = [
  { id: 'all', label: 'All Rarities' },
  { id: 'common', label: 'Common' },
  { id: 'rare', label: 'Rare' },
  { id: 'epic', label: 'Epic' },
  { id: 'legendary', label: 'Legendary' },
];

function statDeltaBadge(diff: number) {
  const pct = Math.round(diff * 100);
  if (Math.abs(pct) < 1) return null;
  return (
    <span className={`ml-1 text-[10px] font-bold ${pct > 0 ? 'text-[#5ec9a8]' : 'text-[#e07a7a]'}`}>
      ({pct > 0 ? '+' : ''}{pct}%)
    </span>
  );
}

export function RosterForgeModal({
  progress,
  initialTab = 'weapons',
  onBack,
  onSelectFighter,
  onUnlockFighter,
  onSelectSkin,
  onUnlockSkin,
  onUpgrade,
  onUnlockWeapon,
  onEquipWeapon,
  onUpgradeWeapon,
  onUnlockAbility,
  onChallengeEnemy,
}: RosterForgeModalProps) {
  const [tab, setTab] = useState<ShopTab>(initialTab);
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [rarityFilter, setRarityFilter] = useState<'all' | RarityTier>('all');
  const [ownedOnly, setOwnedOnly] = useState(false);
  const [bestiaryFaction, setBestiaryFaction] = useState<'all' | EnemyFactionId>('all');
  const [bestiaryDiff, setBestiaryDiff] = useState<'all' | 'easy' | 'normal' | 'hard'>('all');
  const [bestiaryElitesOnly, setBestiaryElitesOnly] = useState(false);
  const [warriorFaction, setWarriorFaction] = useState<'all' | WarriorFactionId>('all');
  const [warriorRarity, setWarriorRarity] = useState<'all' | RarityTier>('all');
  const [inspectedWarriorId, setInspectedWarriorId] = useState<FighterId>(progress.selectedFighter);
  const [previewAnim, setPreviewAnim] = useState<PreviewAnimId>('idle');

  const equippedWeapon = WEAPON_MAP[progress.equippedWeapon] ?? WEAPON_CATALOG[0];
  const equippedLevel = progress.weaponLevels[equippedWeapon.id] ?? 1;
  const equippedStats = getWeaponEffectiveStats(equippedWeapon, equippedLevel);

  const filteredWeapons = WEAPON_CATALOG.filter((w) => {
    if (categoryFilter !== 'all' && w.category !== categoryFilter) return false;
    if (rarityFilter !== 'all' && w.rarity !== rarityFilter) return false;
    if (ownedOnly && !progress.unlockedWeapons.includes(w.id)) return false;
    return true;
  });

  const bestiaryDefeatedCount = Object.values(progress.enemiesDefeated ?? {}).filter((n) => n > 0).length;

  const filteredEnemies = ENEMY_ROSTER.filter((e) => {
    if (bestiaryFaction !== 'all' && e.faction !== bestiaryFaction) return false;
    if (bestiaryDiff !== 'all' && e.difficulty !== bestiaryDiff) return false;
    if (bestiaryElitesOnly && !e.isElite) return false;
    return true;
  });

  const activeFactionMeta =
    bestiaryFaction !== 'all' ? ENEMY_FACTION_MAP[bestiaryFaction] : null;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#070609]/90 backdrop-blur-md p-3 sm:p-6">
      <div className="game-panel flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-sm animate-fade-in">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="flex h-9 w-9 items-center justify-center rounded border border-white/15 text-[#f3eee3]/80 hover:border-[#d4a24c]/60 hover:text-[#f2cf84] transition-colors"
              aria-label="Back to menu"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold tracking-wide text-[#f7f2e8] leading-tight">
                Armory &amp; Bestiary
              </h2>
              <p className="hidden sm:block text-[11px] text-[#e6dfd2]/55">
                Equipped: <span className="text-[#f2cf84]">{equippedWeapon.name}</span> · Lv {equippedLevel} · Player Lv.{progress.level}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 sm:gap-4">
            <div className="flex items-center gap-1 rounded-md bg-black/50 p-1 border border-white/10 overflow-x-auto">
              {(
                [
                  { id: 'weapons', label: 'Weapons' },
                  { id: 'bestiary', label: `Bestiary (${bestiaryDefeatedCount}/${ENEMY_ROSTER.length})` },
                  { id: 'abilities', label: 'Abilities' },
                  { id: 'upgrades', label: 'Upgrades' },
                  { id: 'warriors', label: 'Warriors' },
                ] as { id: ShopTab; label: string }[]
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`px-2.5 sm:px-3 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap ${
                    tab === item.id
                      ? 'bg-[#d4a24c] text-[#0a090c]'
                      : 'text-[#f3eee3]/75 hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div
              className="inline-flex items-center gap-1.5 rounded border border-[#d4a24c]/30 bg-black/45 px-2.5 py-1.5 text-sm font-bold tabular-nums text-[#f2cf84] shrink-0"
              aria-label={`${progress.coins} coins`}
            >
              <Coins className="w-4 h-4" />
              {progress.coins}
            </div>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="shadow-scroll overflow-y-auto p-4 sm:p-6">
          {/* WEAPONS TAB (42 weapons across 8 categories & 4 rarities) */}
          {tab === 'weapons' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1">
                  {CATEGORY_FILTERS.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategoryFilter(cat.id)}
                      className={`border-b-2 px-2 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                        categoryFilter === cat.id
                          ? 'border-[#d4a24c] text-[#f2cf84]'
                          : 'border-transparent text-[#f3eee3]/60 hover:text-[#f3eee3]'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-[#e6dfd2]/55 tabular-nums">
                  {progress.unlockedWeapons.length}/{WEAPON_CATALOG.length} unlocked
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {RARITY_FILTERS.map((rf) => (
                    <button
                      key={rf.id}
                      type="button"
                      onClick={() => setRarityFilter(rf.id)}
                      className={`rounded border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                        rarityFilter === rf.id
                          ? 'border-[#d4a24c] bg-[#d4a24c]/18 text-[#f2cf84]'
                          : 'border-white/12 bg-black/35 text-[#e6dfd2]/65 hover:text-white'
                      }`}
                    >
                      {rf.label}
                    </button>
                  ))}
                </div>
                <label className="inline-flex items-center gap-2 text-xs text-[#e6dfd2]/75 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={ownedOnly}
                    onChange={(e) => setOwnedOnly(e.target.checked)}
                    className="accent-[#d4a24c]"
                  />
                  Owned Only
                </label>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {filteredWeapons.map((weapon) => {
                  const unlocked = progress.unlockedWeapons.includes(weapon.id);
                  const equipped = progress.equippedWeapon === weapon.id;
                  const level = progress.weaponLevels[weapon.id] ?? 1;
                  const maxed = level >= weapon.maxLevel;
                  const upgradeCost = getWeaponUpgradeCost(weapon, level);
                  const meetsLevel = !weapon.minLevel || progress.level >= weapon.minLevel;
                  const meetsBoss = !weapon.requiredBossId || progress.bossesDefeated.includes(weapon.requiredBossId);
                  const gateLocked = !unlocked && (!meetsLevel || !meetsBoss);
                  const canAffordUnlock = progress.coins >= weapon.unlockCost && !gateLocked;
                  const canAffordUpgrade = !maxed && progress.coins >= upgradeCost;
                  const unlockShortfall = Math.max(0, weapon.unlockCost - progress.coins);
                  const upgradeShortfall = Math.max(0, upgradeCost - progress.coins);
                  const stats = getWeaponEffectiveStats(weapon, unlocked ? level : 1);
                  const rarity = RARITY_COLORS[weapon.rarity];

                  return (
                    <article
                      key={weapon.id}
                      className={`flex flex-col overflow-hidden rounded-lg border transition-colors ${
                        equipped
                          ? 'border-[#d4a24c] bg-[#19151d]'
                          : `${rarity.border} bg-[#0d0b10] hover:border-white/35`
                      }`}
                    >
                      <div className="relative h-36 w-full bg-[#08070a] border-b border-white/10 overflow-hidden">
                        <div
                          className="absolute inset-0 opacity-28 pointer-events-none"
                          style={{
                            background: `radial-gradient(circle at 50% 55%, ${weapon.accentColor}55, transparent 68%)`,
                          }}
                        />
                        <img
                          src={weapon.artworkUrl}
                          alt={weapon.name}
                          className={`relative z-10 h-full w-full object-contain p-2 transition-transform duration-300 ${
                            unlocked ? 'opacity-100' : 'opacity-70 grayscale-[20%]'
                          }`}
                        />
                        <div className="absolute left-3 top-2 z-20 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em]">
                          <span className="text-[#f2cf84]/95">{WEAPON_CATEGORY_LABELS[weapon.category]}</span>
                          <span className={`rounded px-1.5 py-0.5 text-[9px] ${rarity.badge}`}>{weapon.rarity}</span>
                        </div>
                        <div className="absolute right-3 top-2 z-20 flex items-center gap-1.5">
                          {equipped ? (
                            <span className="inline-flex items-center gap-1 rounded bg-[#0a090c]/85 px-2 py-0.5 text-[11px] font-semibold text-[#5ec9a8] border border-[#5ec9a8]/35">
                              <Check className="w-3 h-3" />Equipped
                            </span>
                          ) : unlocked ? (
                            <span className="rounded bg-[#0a090c]/80 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-[#f3eee3]/85 border border-white/15">
                              Lv {level}/{weapon.maxLevel}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded bg-[#0a090c]/85 px-2 py-0.5 text-[11px] font-semibold text-[#e6dfd2]/70 border border-white/15">
                              <Lock className="w-3 h-3" />Locked
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-1 flex-col p-4">
                        <h3 className={`font-display text-base font-bold leading-snug ${rarity.text}`}>
                          {weapon.name}
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-[#e6dfd2]/70">
                          {weapon.description}
                        </p>

                        <div className="mt-2.5 rounded border border-white/10 bg-black/35 px-3 py-1.5">
                          <p className="text-[11px] font-semibold text-[#f2cf84]">
                            Special · {weapon.specialName}
                          </p>
                          <p className="mt-0.5 text-[11px] leading-snug text-[#e6dfd2]/65">
                            {weapon.specialDesc}
                          </p>
                        </div>

                        {/* Stats with live comparison deltas vs Equipped */}
                        <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-[11px] tabular-nums text-[#f3eee3]/70">
                          <div>
                            <div className="flex justify-between">
                              <span>Damage</span>
                              <span className="text-[#f7f2e8]">
                                {Math.round(stats.damageMult * 100)}%
                                {!equipped && statDeltaBadge(stats.damageMult - equippedStats.damageMult)}
                              </span>
                            </div>
                            <div className="mt-0.5 h-1.5 rounded-full bg-white/10 overflow-hidden">
                              <div className="h-full bg-[#c43b3b]" style={{ width: `${Math.min(100, (stats.damageMult / 1.85) * 100)}%` }} />
                            </div>
                          </div>

                          <div>
                            <div className="flex justify-between">
                              <span>Speed</span>
                              <span className="text-[#f7f2e8]">
                                {Math.round(stats.attackSpeedMult * 100)}%
                                {!equipped && statDeltaBadge(stats.attackSpeedMult - equippedStats.attackSpeedMult)}
                              </span>
                            </div>
                            <div className="mt-0.5 h-1.5 rounded-full bg-white/10 overflow-hidden">
                              <div className="h-full bg-[#5ec9a8]" style={{ width: `${Math.min(100, (stats.attackSpeedMult / 1.45) * 100)}%` }} />
                            </div>
                          </div>

                          <div>
                            <div className="flex justify-between">
                              <span>Range</span>
                              <span className="text-[#f7f2e8]">
                                {Math.round(stats.rangeMult * 100)}%
                                {!equipped && statDeltaBadge(stats.rangeMult - equippedStats.rangeMult)}
                              </span>
                            </div>
                            <div className="mt-0.5 h-1.5 rounded-full bg-white/10 overflow-hidden">
                              <div className="h-full bg-[#d4a24c]" style={{ width: `${Math.min(100, (stats.rangeMult / 1.45) * 100)}%` }} />
                            </div>
                          </div>

                          <div>
                            <div className="flex justify-between">
                              <span>Energy</span>
                              <span className="text-[#f7f2e8]">
                                {Math.round(stats.energyGainMult * 100)}%
                                {!equipped && statDeltaBadge(stats.energyGainMult - equippedStats.energyGainMult)}
                              </span>
                            </div>
                            <div className="mt-0.5 h-1.5 rounded-full bg-white/10 overflow-hidden">
                              <div className="h-full" style={{ backgroundColor: weapon.accentColor, width: `${Math.min(100, (stats.energyGainMult / 1.65) * 100)}%` }} />
                            </div>
                          </div>
                        </div>

                        {unlocked && (
                          <div className="mt-3 flex gap-1.5">
                            {Array.from({ length: weapon.maxLevel }).map((_, i) => (
                              <div key={i} className={`h-1.5 flex-1 rounded-sm ${i < level ? 'bg-[#d4a24c]' : 'bg-white/10'}`} />
                            ))}
                          </div>
                        )}

                        <div className="mt-4 pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
                          {!unlocked ? (
                            <>
                              <div className="text-xs tabular-nums">
                                <span className="inline-flex items-center gap-1 font-bold text-[#f2cf84]">
                                  <Coins className="w-3.5 h-3.5" />{weapon.unlockCost}
                                </span>
                                {gateLocked && weapon.unlockRequirement ? (
                                  <p className="text-[10px] font-semibold text-[#e07a7a]">{weapon.unlockRequirement}</p>
                                ) : !canAffordUnlock ? (
                                  <p className="text-[11px] text-[#e07a7a]">Need {unlockShortfall} more</p>
                                ) : null}
                              </div>
                              <button
                                type="button"
                                onClick={() => onUnlockWeapon(weapon.id)}
                                disabled={!canAffordUnlock}
                                className={`inline-flex items-center gap-1.5 rounded px-4 py-2 text-xs font-bold transition-colors whitespace-nowrap ${
                                  canAffordUnlock
                                    ? 'bg-[#d4a24c] text-[#0a090c] hover:bg-[#f2cf84]'
                                    : 'bg-white/10 text-[#f3eee3]/40 cursor-not-allowed'
                                }`}
                              >
                                <Lock className="w-3.5 h-3.5" />
                                {gateLocked ? 'Locked Req.' : 'Unlock'}
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => onEquipWeapon(weapon.id)}
                                disabled={equipped}
                                className={`rounded px-3.5 py-2 text-xs font-bold transition-colors whitespace-nowrap ${
                                  equipped
                                    ? 'bg-[#5ec9a8]/15 text-[#5ec9a8] border border-[#5ec9a8]/30 cursor-default'
                                    : 'border border-white/20 bg-white/5 text-[#f7f2e8] hover:border-[#d4a24c] hover:text-[#f2cf84]'
                                }`}
                              >
                                {equipped ? 'Equipped' : 'Equip'}
                              </button>
                              {maxed ? (
                                <span className="text-xs font-semibold text-[#5ec9a8]">Max Level</span>
                              ) : (
                                <div className="flex flex-col items-end">
                                  <button
                                    type="button"
                                    onClick={() => onUpgradeWeapon(weapon.id)}
                                    disabled={!canAffordUpgrade}
                                    className={`inline-flex items-center gap-1.5 rounded px-3.5 py-2 text-xs font-bold tabular-nums transition-colors whitespace-nowrap ${
                                      canAffordUpgrade
                                        ? 'bg-[#d4a24c] text-[#0a090c] hover:bg-[#f2cf84]'
                                        : 'bg-white/10 text-[#f3eee3]/40 cursor-not-allowed'
                                    }`}
                                  >
                                    <Coins className="w-3.5 h-3.5" />
                                    Lv {level}→{level + 1} · {upgradeCost}
                                  </button>
                                  {!canAffordUpgrade && (
                                    <span className="mt-1 text-[10px] tabular-nums text-[#e07a7a]">Need {upgradeShortfall} more</span>
                                  )}
                                </div>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
              {filteredWeapons.length === 0 && (
                <p className="text-center text-sm text-[#e6dfd2]/50 py-8">No weapons match the selected filters.</p>
              )}
            </div>
          )}

          {/* BESTIARY TAB (All 60 unique enemies across 6 factions + live Fight button) */}
          {tab === 'bestiary' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-[#e6dfd2]/70">
                  Challenge any of the {ENEMY_ROSTER.length} unique shadow warriors across {ENEMY_FACTIONS.length} factions to earn Coins, XP, and Bestiary milestones.
                </p>
                <span className="text-xs font-bold text-[#f2cf84] tabular-nums">
                  {bestiaryDefeatedCount}/{ENEMY_ROSTER.length} Defeated
                </span>
              </div>

              {/* Faction filter pills */}
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setBestiaryFaction('all')}
                  className={`rounded border px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap tabular-nums ${
                    bestiaryFaction === 'all'
                      ? 'border-[#d4a24c] bg-[#d4a24c]/18 text-[#f2cf84]'
                      : 'border-white/12 bg-black/35 text-[#e6dfd2]/70 hover:text-white'
                  }`}
                >
                  All ({bestiaryDefeatedCount}/{ENEMY_ROSTER.length})
                </button>
                {ENEMY_FACTIONS.map((fac) => {
                  const facEnemies = ENEMY_ROSTER.filter((e) => e.faction === fac.id);
                  const facCleared = facEnemies.filter((e) => (progress.enemiesDefeated?.[e.id] ?? 0) > 0).length;
                  const active = bestiaryFaction === fac.id;
                  return (
                    <button
                      key={fac.id}
                      type="button"
                      onClick={() => setBestiaryFaction(fac.id)}
                      className={`rounded border px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap tabular-nums ${
                        active
                          ? 'bg-white/10 text-white'
                          : 'border-white/12 bg-black/35 text-[#e6dfd2]/70 hover:text-white'
                      }`}
                      style={active ? { borderColor: fac.accentColor, color: fac.accentColor } : undefined}
                    >
                      {fac.shortName} ({facCleared}/{facEnemies.length})
                    </button>
                  );
                })}
              </div>

              {/* Secondary filters: Difficulty + Elites */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(['all', 'easy', 'normal', 'hard'] as const).map((diff) => (
                    <button
                      key={diff}
                      type="button"
                      onClick={() => setBestiaryDiff(diff)}
                      className={`rounded border px-2.5 py-1 text-[11px] font-semibold capitalize transition-colors ${
                        bestiaryDiff === diff
                          ? 'border-[#d4a24c] bg-[#d4a24c]/18 text-[#f2cf84]'
                          : 'border-white/12 bg-black/35 text-[#e6dfd2]/65 hover:text-white'
                      }`}
                    >
                      {diff === 'all' ? 'All Tiers' : diff}
                    </button>
                  ))}
                </div>
                <label className="inline-flex items-center gap-2 text-xs text-[#e6dfd2]/75 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={bestiaryElitesOnly}
                    onChange={(e) => setBestiaryElitesOnly(e.target.checked)}
                    className="accent-[#d4a24c]"
                  />
                  Elites Only
                </label>
              </div>

              {activeFactionMeta && (
                <div
                  className="rounded-md border bg-black/35 px-3.5 py-2.5 text-xs"
                  style={{ borderColor: `${activeFactionMeta.accentColor}44` }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-display font-bold" style={{ color: activeFactionMeta.accentColor }}>
                      {activeFactionMeta.name}
                    </span>
                    <span className="text-[11px] text-[#e6dfd2]/55">{activeFactionMeta.realm}</span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-[#e6dfd2]/75">{activeFactionMeta.description}</p>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {filteredEnemies.map((enemy) => {
                  const defeats = progress.enemiesDefeated?.[enemy.id] ?? 0;
                  const arena = ARENAS[enemy.arenaId];
                  const faction = ENEMY_FACTION_MAP[enemy.faction];
                  const personality = AI_PERSONALITY_META[enemy.aiPersonality];
                  return (
                    <div
                      key={enemy.id}
                      className={`flex flex-col rounded-lg border bg-[#0d0b10] p-3.5 transition-colors ${
                        enemy.isElite
                          ? 'border-[#d4a24c]/45 hover:border-[#f2cf84]/80'
                          : 'border-white/12 hover:border-[#d4a24c]/55'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className="text-[9px] font-bold uppercase tracking-widest"
                              style={{ color: faction?.accentColor ?? enemy.accentColor }}
                            >
                              {faction?.shortName} · {enemy.difficulty}
                            </span>
                            {enemy.isElite && (
                              <span className="rounded border border-[#d4a24c]/60 bg-[#d4a24c]/18 px-1 py-0 text-[9px] font-bold uppercase tracking-wider text-[#f2cf84]">
                                Elite
                              </span>
                            )}
                          </div>
                          <h3 className="font-display text-sm font-bold text-[#f7f2e8] truncate">{enemy.name}</h3>
                          <p className="text-[11px] text-[#e6dfd2]/55 truncate">{enemy.title}</p>
                        </div>
                        {defeats > 0 && (
                          <span className="rounded border border-[#5ec9a8]/40 bg-[#5ec9a8]/12 px-1.5 py-0.5 text-[10px] font-bold text-[#5ec9a8] tabular-nums shrink-0">
                            ×{defeats}
                          </span>
                        )}
                      </div>

                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[10px]">
                        <span
                          className="rounded border border-white/12 bg-black/40 px-1.5 py-0.5 font-semibold"
                          style={{ color: personality.color, borderColor: `${personality.color}40` }}
                          title={personality.description}
                        >
                          AI: {personality.label}
                        </span>
                        <span className="text-[#e6dfd2]/50">{enemy.className}</span>
                      </div>

                      <p className="mt-2 text-[11px] leading-relaxed text-[#e6dfd2]/65 flex-1">
                        {enemy.lore}
                      </p>

                      {/* Stat bars */}
                      <div className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-1.5 text-[10px] tabular-nums text-[#e6dfd2]/70">
                        <div>
                          <div className="flex justify-between">
                            <span>HP</span>
                            <span>{Math.round(enemy.hpScale * 100)}%</span>
                          </div>
                          <div className="mt-0.5 h-1 rounded-full bg-white/10 overflow-hidden">
                            <div className="h-full bg-[#c43b3b]" style={{ width: `${Math.min(100, (enemy.hpScale / 1.55) * 100)}%` }} />
                          </div>
                        </div>
                        <div>
                          <div className="flex justify-between">
                            <span>PWR</span>
                            <span>{Math.round(enemy.powerScale * 100)}%</span>
                          </div>
                          <div className="mt-0.5 h-1 rounded-full bg-white/10 overflow-hidden">
                            <div className="h-full bg-[#d4a24c]" style={{ width: `${Math.min(100, (enemy.powerScale / 1.4) * 100)}%` }} />
                          </div>
                        </div>
                        <div>
                          <div className="flex justify-between">
                            <span>SPD</span>
                            <span>{Math.round(enemy.speedScale * 100)}%</span>
                          </div>
                          <div className="mt-0.5 h-1 rounded-full bg-white/10 overflow-hidden">
                            <div className="h-full bg-[#56cfff]" style={{ width: `${Math.min(100, (enemy.speedScale / 1.35) * 100)}%` }} />
                          </div>
                        </div>
                        <div>
                          <div className="flex justify-between">
                            <span>DEF</span>
                            <span>{Math.round(enemy.defenseScale * 100)}%</span>
                          </div>
                          <div className="mt-0.5 h-1 rounded-full bg-white/10 overflow-hidden">
                            <div className="h-full bg-[#5ec9a8]" style={{ width: `${Math.min(100, (enemy.defenseScale / 1.35) * 100)}%` }} />
                          </div>
                        </div>
                      </div>

                      <div className="mt-2.5 text-[10px] text-[#e6dfd2]/60 space-y-0.5">
                        <div>Style: <span className="text-[#f3eee3]/85">{enemy.attackStyle}</span></div>
                        <div>Arena: <span className="text-[#f3eee3]/85">{arena?.name}</span></div>
                        <div className="tabular-nums text-[#f2cf84]">Reward: {enemy.rewardCoins}g · {enemy.xpReward} XP</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onChallengeEnemy(enemy)}
                        className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded bg-[#c43b3b] px-3 py-2 text-xs font-bold text-white hover:bg-[#d9504a] transition-colors"
                      >
                        <Swords className="w-3.5 h-3.5" />
                        Fight Now
                      </button>
                    </div>
                  );
                })}
              </div>
              {filteredEnemies.length === 0 && (
                <p className="text-center text-sm text-[#e6dfd2]/50 py-8">No enemies match the selected filters.</p>
              )}
            </div>
          )}

          {/* ABILITIES TAB */}
          {tab === 'abilities' && (
            <div className="space-y-4">
              <p className="text-sm text-[#e6dfd2]/75">
                Unlock permanent shadow techniques that trigger automatically in every battle.
              </p>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {ABILITY_CATALOG.map((ability) => {
                  const unlocked = progress.unlockedAbilities.includes(ability.id);
                  const canAfford = !unlocked && progress.coins >= ability.cost;
                  const shortfall = Math.max(0, ability.cost - progress.coins);
                  const Icon = ability.id === 'iron_will' ? ShieldCheck : ability.id === 'second_wind' ? HeartPulse : Flame;
                  return (
                    <div
                      key={ability.id}
                      className={`flex flex-col justify-between rounded-lg border p-5 transition-colors ${
                        unlocked ? 'border-[#5ec9a8]/45 bg-[#121a18]' : 'border-white/10 bg-[#0d0b10]'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className={`flex h-10 w-10 items-center justify-center rounded border ${unlocked ? 'border-[#5ec9a8]/45 bg-[#5ec9a8]/15 text-[#5ec9a8]' : 'border-[#d4a24c]/35 bg-[#d4a24c]/10 text-[#f2cf84]'}`}>
                            <Icon className="w-5 h-5" />
                          </div>
                          {unlocked && <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#5ec9a8]"><Check className="w-3.5 h-3.5" />Active</span>}
                        </div>
                        <h3 className="mt-3 font-display text-lg font-bold text-[#f7f2e8]">{ability.name}</h3>
                        <p className="mt-1 text-xs font-semibold text-[#d4a24c]">{ability.effectTag}</p>
                        <p className="mt-2.5 text-xs leading-relaxed text-[#e6dfd2]/70">{ability.description}</p>
                      </div>
                      <div className="mt-5 pt-3 border-t border-white/10">
                        {unlocked ? (
                          <div className="text-center text-xs font-semibold text-[#5ec9a8]">Unlocked &amp; Active</div>
                        ) : (
                          <div className="space-y-1.5">
                            <button type="button" onClick={() => onUnlockAbility(ability.id)} disabled={!canAfford} className={`flex w-full items-center justify-center gap-1.5 rounded px-4 py-2.5 text-xs font-bold tabular-nums transition-colors ${canAfford ? 'bg-[#d4a24c] text-[#0a090c] hover:bg-[#f2cf84]' : 'bg-white/10 text-[#f3eee3]/40 cursor-not-allowed'}`}>
                              <Coins className="w-3.5 h-3.5" />Unlock · {ability.cost}
                            </button>
                            {!canAfford && <p className="text-center text-[11px] tabular-nums text-[#e07a7a]">Need {shortfall} more coins</p>}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* CHARACTER UPGRADES TAB */}
          {tab === 'upgrades' && (
            <div className="space-y-4">
              <p className="text-sm text-[#e6dfd2]/75">
                Permanent training upgrades boost Health, Energy regeneration, Special mastery, Weapon power, and Footwork for every warrior.
              </p>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {UPGRADE_DEFS.map((def) => {
                  const level = progress.upgrades[def.key];
                  const maxed = level >= def.maxLevel;
                  const cost = getUpgradeCost(def, level);
                  const canAfford = !maxed && progress.coins >= cost;
                  const shortfall = Math.max(0, cost - progress.coins);
                  const Icon = def.key === 'blade' ? Sword : def.key === 'armor' ? Shield : def.key === 'energy' ? BatteryCharging : def.key === 'spirit' ? Sparkles : Zap;
                  return (
                    <div key={def.key} className="flex flex-col justify-between rounded-lg border border-white/10 bg-[#0d0b10] p-5">
                      <div>
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-2.5">
                            <div className="flex h-9 w-9 items-center justify-center rounded border border-[#d4a24c]/35 bg-[#d4a24c]/10 text-[#f2cf84]"><Icon className="w-4 h-4" /></div>
                            <div>
                              <h3 className="font-display text-base font-bold text-[#f7f2e8]">{def.label}</h3>
                              <p className="text-xs text-[#d4a24c]">{def.statPerLevel}</p>
                            </div>
                          </div>
                          <span className="text-xs font-semibold tabular-nums text-[#f3eee3]/70">Lv {level}/{def.maxLevel}</span>
                        </div>
                        <p className="mt-3 text-xs leading-relaxed text-[#e6dfd2]/70">{def.description}</p>
                        <div className="mt-3 flex gap-1.5">
                          {Array.from({ length: def.maxLevel }).map((_, i) => (
                            <div key={i} className={`h-2 flex-1 rounded-sm ${i < level ? 'bg-[#d4a24c]' : 'bg-white/10'}`} />
                          ))}
                        </div>
                      </div>
                      <div className="mt-4 flex flex-col items-end">
                        {maxed ? (
                          <span className="text-xs font-semibold text-[#5ec9a8]">Max Level</span>
                        ) : (
                          <>
                            <button type="button" onClick={() => onUpgrade(def.key)} disabled={!canAfford} className={`inline-flex items-center gap-1.5 rounded px-4 py-2 text-xs font-bold transition-colors whitespace-nowrap tabular-nums ${canAfford ? 'bg-[#d4a24c] text-[#0a090c] hover:bg-[#f2cf84]' : 'bg-white/10 text-[#f3eee3]/40 cursor-not-allowed'}`}>
                              <Coins className="w-3.5 h-3.5" />Upgrade · {cost}
                            </button>
                            {!canAfford && <span className="mt-1 text-[10px] tabular-nums text-[#e07a7a]">Need {shortfall} more coins</span>}
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* WARRIORS TAB — ULTIMATE ROSTER 2.0 */}
          {tab === 'warriors' && (() => {
            const filteredWarriors = FIGHTER_LIST.filter((f) => {
              if (warriorFaction !== 'all' && f.faction !== warriorFaction) return false;
              if (warriorRarity !== 'all' && f.rarity !== warriorRarity) return false;
              return true;
            });
            const inspected =
              FIGHTER_LIST.find((f) => f.id === inspectedWarriorId) ??
              FIGHTER_LIST.find((f) => f.id === progress.selectedFighter) ??
              FIGHTER_LIST[0];
            const inspectedFaction = WARRIOR_FACTION_MAP[inspected.faction];
            const inspectedUnlocked = progress.unlockedFighters.includes(inspected.id);
            const inspectedSelected = progress.selectedFighter === inspected.id;
            const inspectedCanAfford = progress.coins >= inspected.unlockCost;
            const inspectedShortfall = Math.max(0, inspected.unlockCost - progress.coins);
            const activeSkinId = progress.fighterSkins?.[inspected.id] ?? 'default';
            const ownedSkins = progress.unlockedSkins?.[inspected.id] ?? ['default'];
            const previewConfig = applySkinToFighterConfig(inspected, activeSkinId);
            const mastery = getWarriorLevel(progress.fighterXp?.[inspected.id]);
            const wins = progress.fighterWins?.[inspected.id] ?? 0;
            const unlockedCount = FIGHTER_LIST.filter((f) =>
              progress.unlockedFighters.includes(f.id)
            ).length;

            const animButtons: Array<{ id: PreviewAnimId; label: string }> = [
              { id: 'idle', label: 'Idle' },
              { id: 'walk_fwd', label: 'Walk' },
              { id: 'light1', label: 'Light' },
              { id: 'heavy', label: 'Heavy' },
              { id: 'kick', label: 'Kick' },
              { id: 'dodge', label: 'Dodge' },
              { id: 'special', label: 'Special' },
              { id: 'shadow_form', label: 'Form' },
              { id: 'victory', label: 'Victory' },
            ];

            const statRows = [
              { label: 'HP', val: `${inspected.stats.maxHp}`, pct: (inspected.stats.maxHp / 170) * 100, color: '#e05252' },
              { label: 'Power', val: `${Math.round(inspected.stats.power * 100)}`, pct: (inspected.stats.power / 1.45) * 100, color: '#d4a24c' },
              { label: 'Speed', val: `${Math.round(inspected.stats.speed / 4.5)}`, pct: (inspected.stats.speed / 470) * 100, color: '#4fd6ff' },
              { label: 'Range', val: `${Math.round(inspected.stats.range)}`, pct: (inspected.stats.range / 155) * 100, color: '#b76dff' },
              { label: 'Defense', val: `${Math.round(inspected.stats.defense * 100)}`, pct: (inspected.stats.defense / 1.35) * 100, color: '#5ec9a8' },
              { label: 'Energy', val: `${Math.round(inspected.stats.energyGain * 100)}`, pct: (inspected.stats.energyGain / 1.45) * 100, color: '#ff9640' },
            ];

            return (
              <div className="space-y-4">
                {/* Summary & Filters */}
                <div className="space-y-3 rounded-lg border border-white/10 bg-[#0d0b10]/90 p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs text-[#e6dfd2]/75 tabular-nums">
                      Roster unlocked: <strong className="text-[#f2cf84]">{unlockedCount}</strong> / {FIGHTER_LIST.length} warriors · {WARRIOR_FACTIONS.length} factions
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(['all', 'rare', 'epic', 'legendary'] as const).map((rar) => (
                        <button
                          key={rar}
                          type="button"
                          onClick={() => setWarriorRarity(rar)}
                          className={`rounded px-2.5 py-1 text-[11px] font-semibold capitalize transition-colors whitespace-nowrap ${
                            warriorRarity === rar
                              ? 'bg-[#f2cf84] text-[#0a090c]'
                              : 'border border-white/10 bg-[#141118] text-[#e6dfd2]/70 hover:border-white/25'
                          }`}
                        >
                          {rar === 'all' ? 'All Tiers' : rar}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setWarriorFaction('all')}
                      className={`rounded px-2.5 py-1.5 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                        warriorFaction === 'all'
                          ? 'bg-[#d4a24c] text-[#0a090c]'
                          : 'border border-white/10 bg-[#141118] text-[#e6dfd2]/75 hover:border-white/30'
                      }`}
                    >
                      All ({FIGHTER_LIST.length})
                    </button>
                    {WARRIOR_FACTIONS.map((fac) => {
                      const count = FIGHTER_LIST.filter((f) => f.faction === fac.id).length;
                      const active = warriorFaction === fac.id;
                      return (
                        <button
                          key={fac.id}
                          type="button"
                          onClick={() => setWarriorFaction(fac.id)}
                          className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1.5 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                            active
                              ? 'text-[#0a090c]'
                              : 'border border-white/10 bg-[#141118] text-[#e6dfd2]/75 hover:border-white/30'
                          }`}
                          style={active ? { backgroundColor: fac.accentColor } : undefined}
                        >
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: active ? '#0a090c' : fac.accentColor }}
                          />
                          {fac.shortName} ({count})
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Split Roster Grid + Live Animated Preview */}
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.15fr_1fr] items-start">
                  {/* Left: Portrait Grid */}
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {filteredWarriors.length === 0 ? (
                      <div className="col-span-full rounded-lg border border-white/10 bg-[#0d0b10] p-8 text-center text-xs text-[#e6dfd2]/60">
                        No warriors match this faction and rarity filter.
                      </div>
                    ) : (
                      filteredWarriors.map((f) => {
                        const unlocked = progress.unlockedFighters.includes(f.id);
                        const activeBattle = progress.selectedFighter === f.id;
                        const isInspected = inspected.id === f.id;
                        const fac = WARRIOR_FACTION_MAP[f.faction];
                        const wMastery = getWarriorLevel(progress.fighterXp?.[f.id]);
                        const skinId = progress.fighterSkins?.[f.id];
                        const skinObj = skinId ? f.skins.find((s) => s.id === skinId) : undefined;
                        return (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => setInspectedWarriorId(f.id)}
                            className={`group flex items-center gap-3 rounded-lg border p-3 text-left transition-all ${
                              isInspected
                                ? 'bg-[#1a1520] shadow-lg'
                                : activeBattle
                                  ? 'border-[#d4a24c]/70 bg-[#15121a] hover:border-[#d4a24c]'
                                  : 'border-white/10 bg-[#0d0b10] hover:border-white/25 hover:bg-[#141118]'
                            }`}
                            style={isInspected ? { borderColor: fac.accentColor } : undefined}
                          >
                            <div className="relative shrink-0">
                              <WarriorPortrait
                                fighterId={f.id}
                                size={76}
                                accentOverride={skinObj?.accentColor ?? f.accentColor}
                              />
                              {!unlocked && (
                                <span className="absolute inset-0 flex items-center justify-center rounded-md bg-black/55">
                                  <Lock className="h-5 w-5 text-[#f2cf84]" />
                                </span>
                              )}
                              <span
                                className="absolute -bottom-1 left-1/2 -translate-x-1/2 rounded bg-[#0a090c] px-1.5 py-0.5 text-[9px] font-bold tabular-nums text-[#f2cf84] border border-white/15 whitespace-nowrap"
                              >
                                Lv.{wMastery.level}
                              </span>
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-1.5">
                                <h3 className="font-display text-base font-bold text-[#f7f2e8] truncate">
                                  {f.name}
                                </h3>
                                {activeBattle && (
                                  <Check className="h-3.5 w-3.5 shrink-0 text-[#5ec9a8]" />
                                )}
                              </div>
                              <p
                                className="text-[11px] font-semibold truncate"
                                style={{ color: fac.accentColor }}
                              >
                                {fac.shortName} ·{' '}
                                <span
                                  className="capitalize"
                                  style={{ color: RARITY_COLORS[f.rarity].hex }}
                                >
                                  {f.rarity}
                                </span>
                              </p>
                              <p className="mt-0.5 text-[11px] text-[#e6dfd2]/65 truncate">
                                {f.title} · {f.weaponName}
                              </p>
                              <div className="mt-2 flex items-center justify-between text-[10px] tabular-nums text-[#f3eee3]/60">
                                <span>HP {f.stats.maxHp}</span>
                                <span>PWR {Math.round(f.stats.power * 100)}</span>
                                <span>SPD {Math.round(f.stats.speed / 4.5)}</span>
                              </div>
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>

                  {/* Right: Live Animated Detail Panel */}
                  <div
                    className="lg:sticky lg:top-4 rounded-xl border bg-[#0d0b10] p-4 space-y-4"
                    style={{ borderColor: `${inspectedFaction.accentColor}55` }}
                  >
                    {/* Live Full-Body Canvas Preview */}
                    <div className="space-y-2">
                      <WarriorPreviewCanvas
                        fighter={previewConfig}
                        animation={previewAnim}
                        height={230}
                      />
                      <div className="flex flex-wrap gap-1">
                        {animButtons.map((ab) => (
                          <button
                            key={ab.id}
                            type="button"
                            onClick={() => setPreviewAnim(ab.id)}
                            className={`rounded px-2 py-1 text-[10px] font-semibold transition-colors whitespace-nowrap ${
                              previewAnim === ab.id
                                ? 'bg-[#d4a24c] text-[#0a090c]'
                                : 'border border-white/10 bg-[#141118] text-[#e6dfd2]/70 hover:text-[#f7f2e8]'
                            }`}
                          >
                            {ab.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Header & Bio */}
                    <div className="flex items-start gap-3">
                      <WarriorPortrait
                        fighterId={inspected.id}
                        size={68}
                        shape="circle"
                        accentOverride={previewConfig.accentColor}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-display text-2xl font-black text-[#f7f2e8] leading-tight">
                            {inspected.name}
                          </h3>
                          <span
                            className="text-[11px] font-bold uppercase tracking-wider"
                            style={{ color: RARITY_COLORS[inspected.rarity].hex }}
                          >
                            {inspected.rarity}
                          </span>
                        </div>
                        <p className="text-xs font-semibold" style={{ color: inspectedFaction.accentColor }}>
                          {inspected.title} · {inspectedFaction.name}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#e6dfd2]/65">
                          {inspected.style} · {inspected.weaponName}
                        </p>
                      </div>
                    </div>

                    <p className="text-xs leading-relaxed text-[#e6dfd2]/80">
                      {inspected.bio ?? inspected.lore}
                    </p>

                    {/* Special Ability */}
                    <div className="rounded-lg border border-white/10 bg-[#141118] p-2.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-[#f2cf84] inline-flex items-center gap-1.5">
                          <Sparkles className="h-3.5 w-3.5" />
                          {inspected.specialName}
                        </span>
                        <span className="text-[10px] uppercase tracking-wider text-[#e6dfd2]/50">
                          Signature Art
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-[#e6dfd2]/70">{inspected.specialDesc}</p>
                    </div>

                    {/* Mastery Progress */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] tabular-nums">
                        <span className="font-semibold text-[#f3eee3]/85">
                          Mastery Lv.{mastery.level} · {wins} {wins === 1 ? 'win' : 'wins'}
                        </span>
                        <span className="text-[#e6dfd2]/55">
                          {mastery.level >= 20 ? 'MAX' : `${mastery.current} / ${mastery.needed} XP`}
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full transition-all"
                          style={{
                            width: `${mastery.pct}%`,
                            backgroundColor: inspectedFaction.accentColor,
                          }}
                        />
                      </div>
                      {inspected.masteryAchievement && (
                        <p className="text-[10px] text-[#e6dfd2]/55">
                          Achievement: {inspected.masteryAchievement}
                        </p>
                      )}
                    </div>

                    {/* Skins Selector */}
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-[#f3eee3]/60">
                        Outfits & Color Schemes
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        {inspected.skins.map((skin) => {
                          const skinOwned = ownedSkins.includes(skin.id) || skin.unlockCost === 0;
                          const skinActive = activeSkinId === skin.id;
                          const lvlLocked = Boolean(skin.requiredLevel && progress.level < skin.requiredLevel);
                          const skinCanAfford = progress.coins >= skin.unlockCost && !lvlLocked;
                          return (
                            <button
                              key={skin.id}
                              type="button"
                              disabled={!inspectedUnlocked || (!skinOwned && !skinCanAfford)}
                              onClick={() => {
                                if (!inspectedUnlocked) return;
                                if (skinOwned) {
                                  onSelectSkin?.(inspected.id, skin.id);
                                } else {
                                  onUnlockSkin?.(inspected.id, skin.id);
                                }
                              }}
                              className={`flex flex-col items-start gap-1 rounded-lg border p-2 text-left transition-colors ${
                                skinActive
                                  ? 'border-[#f2cf84] bg-[#1e1924]'
                                  : skinOwned && inspectedUnlocked
                                    ? 'border-white/15 bg-[#141118] hover:border-white/35'
                                    : 'border-white/10 bg-[#0b090e] opacity-75'
                              }`}
                            >
                              <div className="flex w-full items-center justify-between gap-1">
                                <span
                                  className="h-3.5 w-3.5 rounded-full border border-white/30"
                                  style={{
                                    background: `linear-gradient(135deg, ${skin.accentColor}, ${skin.secondaryGlow})`,
                                  }}
                                />
                                {skinActive ? (
                                  <Check className="h-3 w-3 text-[#5ec9a8]" />
                                ) : !skinOwned ? (
                                  <Lock className="h-3 w-3 text-[#e6dfd2]/50" />
                                ) : null}
                              </div>
                              <span className="text-[10px] font-semibold text-[#f7f2e8] truncate w-full">
                                {skin.name}
                              </span>
                              <span className="text-[9px] tabular-nums text-[#e6dfd2]/60">
                                {skinActive
                                  ? 'Equipped'
                                  : skinOwned
                                    ? 'Equip'
                                    : lvlLocked
                                      ? `Lv.${skin.requiredLevel}`
                                      : `${skin.unlockCost}c`}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* 6 Stat Bars */}
                    <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-[11px] tabular-nums">
                      {statRows.map((s) => (
                        <div key={s.label}>
                          <div className="flex justify-between text-[#f3eee3]/75">
                            <span>{s.label}</span>
                            <span className="font-semibold text-[#f7f2e8]">{s.val}</span>
                          </div>
                          <div className="mt-0.5 h-1.5 rounded-full bg-white/10 overflow-hidden">
                            <div
                              className="h-full transition-all"
                              style={{
                                width: `${Math.min(100, Math.max(12, s.pct))}%`,
                                backgroundColor: s.color,
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Action Button */}
                    <div className="pt-1">
                      {inspectedUnlocked ? (
                        <button
                          type="button"
                          onClick={() => onSelectFighter(inspected.id)}
                          disabled={inspectedSelected}
                          className={`w-full rounded-lg py-2.5 text-sm font-bold transition-colors whitespace-nowrap ${
                            inspectedSelected
                              ? 'bg-white/10 text-[#5ec9a8] cursor-default'
                              : 'bg-[#d4a24c] text-[#0a090c] hover:bg-[#f2cf84]'
                          }`}
                        >
                          {inspectedSelected ? 'Selected Warrior' : `Select ${inspected.name}`}
                        </button>
                      ) : (
                        <div className="space-y-1">
                          <button
                            type="button"
                            onClick={() => onUnlockFighter(inspected.id)}
                            disabled={!inspectedCanAfford}
                            className={`inline-flex w-full items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-bold transition-colors whitespace-nowrap tabular-nums ${
                              inspectedCanAfford
                                ? 'bg-[#d4a24c] text-[#0a090c] hover:bg-[#f2cf84]'
                                : 'bg-white/10 text-[#f3eee3]/45 cursor-not-allowed'
                            }`}
                          >
                            <Lock className="h-4 w-4" />
                            Unlock {inspected.name} · {inspected.unlockCost} Coins
                          </button>
                          {!inspectedCanAfford && (
                            <p className="text-center text-[11px] tabular-nums text-[#e07a7a]">
                              Need {inspectedShortfall} more coins
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      </div>
    </div>
  );
}
