import { useState } from 'react';
import {
  Award,
  Calendar,
  Check,
  Coins,
  Crown,
  Footprints,
  Hand,
  Layers,
  Lock,
  Shield,
  ShieldCheck,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import {
  CHALLENGE_DEFS,
  computeActiveSetBonuses,
  EQUIPMENT_CATALOG,
  EQUIPMENT_MAP,
  EQUIPMENT_SLOT_LABELS,
  EQUIPMENT_SLOTS,
  getEquipmentEffectiveStats,
  getEquipmentUpgradeCost,
} from '../game/equipment';
import {
  ARMOR_SET_MAP,
  ARMOR_SETS,
  COLLECTION_MILESTONES,
  DAILY_CHALLENGES,
  getMilestoneProgress,
  getTodayUtcKey,
  RARITY_COLORS,
} from '../game/catalog/progression';
import { FIGHTERS } from '../game/data';
import { EquipmentId, EquipmentSlot, PlayerProgress, RarityTier } from '../game/types';

type EquipTab = EquipmentSlot | 'sets' | 'dailies' | 'milestones' | 'missions';

interface EquipmentModalProps {
  progress: PlayerProgress;
  initialTab?: EquipTab;
  onClose: () => void;
  onUnlockEquipment: (id: EquipmentId) => void;
  onEquipGear: (id: EquipmentId) => void;
  onUnequipGear: (slot: EquipmentSlot) => void;
  onUpgradeEquipment: (id: EquipmentId) => void;
  onClaimChallenge: (id: string) => void;
  onClaimDaily: (id: string) => void;
  onClaimMilestone: (id: string) => void;
}

const SLOT_ICONS: Record<EquipmentSlot, React.ComponentType<{ className?: string }>> = {
  helmet: Crown,
  armor: Shield,
  shoulders: Layers,
  gloves: Hand,
  legs: ShieldCheck,
  boots: Footprints,
  shield: Shield,
};

const RARITY_FILTERS: Array<{ id: 'all' | RarityTier; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'common', label: 'Common' },
  { id: 'rare', label: 'Rare' },
  { id: 'epic', label: 'Epic' },
  { id: 'legendary', label: 'Legendary' },
];

function ShadowMannequin({
  helmetColor,
  armorColor,
  shouldersColor,
  glovesColor,
  legsColor,
  bootsColor,
  shieldColor,
  hasShield,
  helmetTag,
  armorTag,
  weaponAccent,
}: {
  helmetColor: string;
  armorColor: string;
  shouldersColor: string;
  glovesColor: string;
  legsColor: string;
  bootsColor: string;
  shieldColor: string;
  hasShield: boolean;
  helmetTag: string;
  armorTag: string;
  weaponAccent: string;
}) {
  return (
    <svg
      viewBox="0 0 180 214"
      className="h-[158px] w-[140px] sm:h-[184px] sm:w-[158px] drop-shadow-[0_12px_28px_rgba(0,0,0,0.85)]"
      aria-label="Equipped shadow warrior preview"
    >
      <defs>
        <radialGradient id="mannequinMoon" cx="50%" cy="42%" r="46%">
          <stop offset="0%" stopColor={weaponAccent} stopOpacity="0.28" />
          <stop offset="62%" stopColor="#d4a24c" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="90" cy="88" r="68" fill="url(#mannequinMoon)" />
      <ellipse cx="90" cy="198" rx="44" ry="7" fill="rgba(0,0,0,0.72)" />
      <ellipse cx="90" cy="198" rx="34" ry="3.5" fill={weaponAccent} opacity="0.22" />

      {/* Slanted katana silhouette behind shoulder */}
      <path d="M52 134 L132 34 L138 38 L58 139 Z" fill="#08070b" stroke={weaponAccent} strokeWidth="1.2" />

      {/* Legs / Kusazuri */}
      <path d="M74 128 L66 188 L78 188 L85 134 Z" fill="#09080c" stroke={legsColor} strokeWidth="1.5" />
      <path d="M106 128 L114 188 L102 188 L95 134 Z" fill="#09080c" stroke={legsColor} strokeWidth="1.5" />
      <path d="M68 124 L62 152 L84 146 L86 124 Z" fill="#0a090e" stroke={legsColor} strokeWidth="1.2" opacity="0.92" />
      <path d="M112 124 L118 152 L96 146 L94 124 Z" fill="#0a090e" stroke={legsColor} strokeWidth="1.2" opacity="0.92" />

      {/* Boots */}
      <rect x="64" y="158" width="14" height="30" rx="3" fill="#09080c" stroke={bootsColor} strokeWidth="1.8" />
      <rect x="102" y="158" width="14" height="30" rx="3" fill="#09080c" stroke={bootsColor} strokeWidth="1.8" />

      {/* Torso / armor cuirass */}
      <path
        d={
          armorTag === 'obsidian_cuirass' || armorTag === 'eclipse_plate'
            ? 'M62 66 L118 66 L108 130 L72 130 Z'
            : 'M68 68 L112 68 L104 128 L76 128 Z'
        }
        fill="#08070b"
        stroke={armorColor}
        strokeWidth={armorTag === 'eclipse_plate' ? '2.2' : '1.6'}
      />

      {/* Shoulder Pauldrons */}
      <path d="M68 66 Q45 70 46 92 L65 88 Z" fill="#08070b" stroke={shouldersColor} strokeWidth="1.7" />
      <path d="M112 66 Q135 70 134 92 L115 88 Z" fill="#08070b" stroke={shouldersColor} strokeWidth="1.7" />

      {/* Waist sash */}
      <rect x="72" y="120" width="36" height="8" rx="2" fill={weaponAccent} opacity="0.88" />

      {/* Arms / gloves */}
      <path d="M66 72 L46 118 L57 122 L72 86 Z" fill="#09080c" stroke="rgba(255,255,255,0.14)" strokeWidth="1" />
      <path d="M114 72 L134 118 L123 122 L108 86 Z" fill="#09080c" stroke="rgba(255,255,255,0.14)" strokeWidth="1" />
      <circle cx="51" cy="122" r="8" fill="#09080c" stroke={glovesColor} strokeWidth="2" />
      <circle cx="129" cy="122" r="8" fill="#09080c" stroke={glovesColor} strokeWidth="2" />

      {/* Equipped Shield on off-hand */}
      {hasShield && (
        <path
          d="M32 104 L52 96 L56 126 L42 146 L28 128 Z"
          fill="#0a0910"
          stroke={shieldColor}
          strokeWidth="2"
          opacity="0.95"
        />
      )}

      {/* Head & Helmet */}
      <circle cx="90" cy="48" r="16" fill="#08070b" stroke={helmetColor} strokeWidth="1.4" />
      {(helmetTag === 'oni_crest' || helmetTag === 'eclipse_crown') && (
        <>
          <path d="M78 36 Q66 20 71 10 Q76 24 83 34 Z" fill="#08070b" stroke={helmetColor} strokeWidth="1.6" />
          <path d="M102 36 Q114 20 109 10 Q104 24 97 34 Z" fill="#08070b" stroke={helmetColor} strokeWidth="1.6" />
        </>
      )}
      {helmetTag === 'frost_crown' && (
        <>
          <circle cx="90" cy="42" r="24" fill="none" stroke={helmetColor} strokeWidth="1.4" opacity="0.8" />
          <path d="M76 34 L82 14 L90 30 L98 14 L104 34 Z" fill="#08070b" stroke={helmetColor} strokeWidth="1.5" />
        </>
      )}
      {helmetTag === 'default' && (
        <path d="M62 38 Q90 22 118 38 L104 41 L76 41 Z" fill="#08070b" stroke={helmetColor} strokeWidth="1.5" />
      )}
      <ellipse cx="84" cy="48" rx="3" ry="1.3" fill={weaponAccent} />
      <ellipse cx="96" cy="48" rx="3" ry="1.3" fill={weaponAccent} />
    </svg>
  );
}

function renderDelta(delta: number, isPct: boolean) {
  if (Math.abs(delta) < (isPct ? 0.001 : 1)) return null;
  const val = isPct ? `${delta > 0 ? '+' : ''}${Math.round(delta * 100)}%` : `${delta > 0 ? '+' : ''}${Math.round(delta)}`;
  return (
    <span className={`ml-1 text-[10px] font-bold ${delta > 0 ? 'text-[#5ec9a8]' : 'text-[#e07a7a]'}`}>
      ({val})
    </span>
  );
}

export function EquipmentModal({
  progress,
  initialTab = 'helmet',
  onClose,
  onUnlockEquipment,
  onEquipGear,
  onUnequipGear,
  onUpgradeEquipment,
  onClaimChallenge,
  onClaimDaily,
  onClaimMilestone,
}: EquipmentModalProps) {
  const [tab, setTab] = useState<EquipTab>(initialTab);
  const [rarityFilter, setRarityFilter] = useState<'all' | RarityTier>('all');
  const [ownedOnly, setOwnedOnly] = useState(false);

  const isSlotTab = (t: EquipTab): t is EquipmentSlot => EQUIPMENT_SLOTS.includes(t as EquipmentSlot);

  const today = getTodayUtcKey();
  const activeDailyStats =
    progress.dailyDate === today
      ? progress.dailyStats
      : { dailyWins: 0, dailyCombos: 0, dailyParries: 0, dailyKills: 0 };
  const activeClaimedDailies = progress.dailyDate === today ? progress.claimedDailies : [];

  const claimableDailies = DAILY_CHALLENGES.filter(
    (d) => !activeClaimedDailies.includes(d.id) && (activeDailyStats?.[d.statKey] ?? 0) >= d.target
  ).length;
  const claimableMilestones = COLLECTION_MILESTONES.filter(
    (m) => !progress.claimedMilestones.includes(m.id) && getMilestoneProgress(m, progress) >= m.target
  ).length;
  const claimableMissions = CHALLENGE_DEFS.filter(
    (c) => !progress.claimedChallenges.includes(c.id) && (progress.challengeStats?.[c.statKey] ?? 0) >= c.target
  ).length;

  const setSummary = computeActiveSetBonuses(progress.equippedGear);
  const equippedFighter = FIGHTERS[progress.selectedFighter] ?? FIGHTERS.kaelen;

  const totals = EQUIPMENT_SLOTS.reduce(
    (acc, slot) => {
      const id = progress.equippedGear[slot];
      if (!id) return acc;
      const gear = EQUIPMENT_MAP[id];
      if (!gear) return acc;
      const lvl = progress.equipmentLevels[id] ?? 1;
      const eff = getEquipmentEffectiveStats(gear, lvl);
      return {
        hp: acc.hp + eff.hpBonus,
        def: acc.def + eff.defenseBonus,
        dmg: acc.dmg + eff.damageBonus,
        eng: acc.eng + eff.energyGainBonus,
        spd: acc.spd + eff.speedBonus,
      };
    },
    {
      hp: setSummary.hpBonus,
      def: setSummary.defenseBonus,
      dmg: setSummary.damageBonus,
      eng: setSummary.energyGainBonus,
      spd: setSummary.speedBonus,
    }
  );

  const slotColor = (slot: EquipmentSlot, fallback: string) => {
    const id = progress.equippedGear[slot];
    return id && EQUIPMENT_MAP[id] ? EQUIPMENT_MAP[id].accentColor : fallback;
  };

  const renderSlotChip = (slot: EquipmentSlot) => {
    const Icon = SLOT_ICONS[slot];
    const id = progress.equippedGear[slot];
    const item = id ? EQUIPMENT_MAP[id] : undefined;
    const lvl = id ? (progress.equipmentLevels[id] ?? 1) : 0;
    const isSelected = tab === slot;
    return (
      <button
        key={slot}
        type="button"
        onClick={() => setTab(slot)}
        className={`flex w-full items-center gap-2 rounded-lg border px-2.5 py-2 text-left transition-all ${
          isSelected
            ? 'border-[#d4a24c] bg-[#211912] shadow-[0_0_16px_rgba(212,162,76,0.18)]'
            : 'border-white/12 bg-black/45 hover:border-[#d4a24c]/55'
        }`}
      >
        <span
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded border border-white/15 bg-black/60"
          style={{ color: item?.accentColor ?? '#6d6870' }}
        >
          <Icon className="w-3.5 h-3.5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[9px] font-bold uppercase tracking-wider text-[#e6dfd2]/55">
            {EQUIPMENT_SLOT_LABELS[slot]}{item ? ` · Lv.${lvl}` : ' · Empty'}
          </span>
          <span className="block truncate font-display text-[11px] font-bold text-[#f7f2e8]">
            {item?.name ?? 'None Equipped'}
          </span>
        </span>
      </button>
    );
  };

  const currentItems = isSlotTab(tab)
    ? EQUIPMENT_CATALOG.filter((e) => {
        if (e.slot !== tab) return false;
        if (rarityFilter !== 'all' && e.rarity !== rarityFilter) return false;
        if (ownedOnly && !progress.unlockedEquipment.includes(e.id)) return false;
        return true;
      })
    : [];

  const equippedInActiveSlot = isSlotTab(tab) && progress.equippedGear[tab]
    ? EQUIPMENT_MAP[progress.equippedGear[tab]!]
    : undefined;
  const equippedInActiveSlotEff = equippedInActiveSlot
    ? getEquipmentEffectiveStats(equippedInActiveSlot, progress.equipmentLevels[equippedInActiveSlot.id] ?? 1)
    : { hpBonus: 0, defenseBonus: 0, damageBonus: 0, energyGainBonus: 0, speedBonus: 0 };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/82 backdrop-blur-sm p-3 sm:p-6">
      <div className="game-panel flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-sm animate-fade-in">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-3.5">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold tracking-wider text-[#f7f2e8]">
              Shadow Vault &amp; Progression
            </h2>
            <p className="text-xs text-[#e6dfd2]/60">
              {progress.unlockedEquipment.length}/{EQUIPMENT_CATALOG.length} Equipment · 7 Slots · Lv.{progress.level}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded border border-[#d4a24c]/45 bg-[#d4a24c]/12 px-3 py-1.5 text-sm font-bold tabular-nums text-[#f2cf84]">
              <Coins className="w-4 h-4" />
              {progress.coins}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close equipment modal"
              className="flex h-9 w-9 items-center justify-center rounded border border-white/15 bg-black/40 text-[#e6dfd2]/80 hover:border-[#d4a24c]/60 hover:text-[#f2cf84]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Slot & Progression Tabs */}
        <div className="flex gap-1.5 overflow-x-auto border-b border-white/10 px-5 py-2.5">
          {EQUIPMENT_SLOTS.map((s) => {
            const Icon = SLOT_ICONS[s];
            const active = tab === s;
            return (
              <button
                key={s}
                type="button"
                onClick={() => setTab(s)}
                className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1.5 text-[11px] font-bold tracking-wider uppercase whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-[#d4a24c] text-[#0a090c]'
                    : 'border border-white/10 bg-black/35 text-[#e6dfd2]/75 hover:border-[#d4a24c]/45 hover:text-[#f2cf84]'
                }`}
              >
                <Icon className="w-3 h-3" />
                {EQUIPMENT_SLOT_LABELS[s]}
              </button>
            );
          })}
          <span className="mx-1 w-px bg-white/15" />
          {[
            { id: 'sets' as const, label: 'Sets', icon: Layers, count: setSummary.activeSets.length },
            { id: 'dailies' as const, label: 'Dailies', icon: Calendar, count: claimableDailies },
            { id: 'milestones' as const, label: 'Milestones', icon: Award, count: claimableMilestones },
            { id: 'missions' as const, label: 'Missions', icon: Trophy, count: claimableMissions },
          ].map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1.5 text-[11px] font-bold tracking-wider uppercase whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-[#d4a24c] text-[#0a090c]'
                    : 'border border-white/10 bg-black/35 text-[#e6dfd2]/75 hover:border-[#d4a24c]/45 hover:text-[#f2cf84]'
                }`}
              >
                <Icon className="w-3 h-3" />
                {t.label}
                {t.count > 0 && t.id !== 'sets' && (
                  <span className="ml-0.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#e05248] px-1 text-[10px] font-extrabold text-white">
                    {t.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Scrollable Body */}
        <div className="shadow-scroll flex-1 overflow-y-auto p-5 space-y-5">
          {/* RPG Character Mannequin Preview + 7 Slots + Set Bonus Bar */}
          {isSlotTab(tab) && (
            <>
              <div className="rounded-lg border border-white/12 bg-gradient-to-b from-[#17131d] via-[#100e14] to-[#0c0a0f] p-4">
                <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] items-center gap-3">
                  <div className="flex flex-col gap-1.5">
                    {renderSlotChip('helmet')}
                    {renderSlotChip('armor')}
                    {renderSlotChip('shoulders')}
                    {renderSlotChip('gloves')}
                  </div>

                  <div className="flex flex-col items-center justify-center">
                    <ShadowMannequin
                      helmetColor={slotColor('helmet', '#55505a')}
                      armorColor={slotColor('armor', '#55505a')}
                      shouldersColor={slotColor('shoulders', '#48444e')}
                      glovesColor={slotColor('gloves', '#55505a')}
                      legsColor={slotColor('legs', '#48444e')}
                      bootsColor={slotColor('boots', '#55505a')}
                      shieldColor={slotColor('shield', '#55505a')}
                      hasShield={Boolean(progress.equippedGear.shield)}
                      helmetTag={progress.equippedGear.helmet ? EQUIPMENT_MAP[progress.equippedGear.helmet]?.visualTag ?? 'default' : 'none'}
                      armorTag={progress.equippedGear.armor ? EQUIPMENT_MAP[progress.equippedGear.armor]?.visualTag ?? 'default' : 'none'}
                      weaponAccent={equippedFighter.accentColor}
                    />
                    <span className="mt-0.5 text-[11px] font-semibold tracking-wider text-[#e6dfd2]/65">
                      {equippedFighter.name} · Lv.{progress.level}
                    </span>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    {renderSlotChip('legs')}
                    {renderSlotChip('boots')}
                    {renderSlotChip('shield')}
                  </div>
                </div>

                {/* Aggregated Total Stats + Active Set Bonuses */}
                <div className="mt-3.5 flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 border-t border-white/10 pt-3 text-xs tabular-nums">
                  <span className="text-[#e6dfd2]/60">Total Gear + Sets:</span>
                  <span className="text-[#e6dfd2]/80">HP <strong className="text-[#5ec9a8]">+{totals.hp}</strong></span>
                  <span className="text-[#e6dfd2]/80">DEF <strong className="text-[#88c4ff]">+{Math.round(totals.def * 100)}%</strong></span>
                  <span className="text-[#e6dfd2]/80">DMG <strong className="text-[#ff8f66]">+{Math.round(totals.dmg * 100)}%</strong></span>
                  <span className="text-[#e6dfd2]/80">ENG <strong className="text-[#f2cf84]">+{Math.round(totals.eng * 100)}%</strong></span>
                  <span className="text-[#e6dfd2]/80">SPD <strong className="text-[#d6b3ff]">+{Math.round(totals.spd * 100)}%</strong></span>
                </div>
                {setSummary.activeSets.length > 0 && (
                  <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
                    {setSummary.activeSets.map((s) => (
                      <span
                        key={s.setId}
                        className="rounded border px-2 py-0.5 text-[10px] font-bold"
                        style={{ borderColor: s.color, color: s.color, backgroundColor: `${s.color}18` }}
                      >
                        {s.name} ({s.tier}-Pc Active)
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Filter Strip */}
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

              {/* Equipment Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {currentItems.map((item) => {
                  const unlocked = progress.unlockedEquipment.includes(item.id);
                  const equipped = progress.equippedGear[item.slot] === item.id;
                  const level = progress.equipmentLevels[item.id] ?? 1;
                  const eff = getEquipmentEffectiveStats(item, unlocked ? level : 1);
                  const upgradeCost = getEquipmentUpgradeCost(item, level);
                  const isMax = level >= item.maxLevel;
                  const meetsLevel = !item.minLevel || progress.level >= item.minLevel;
                  const meetsBoss = !item.requiredBossId || progress.bossesDefeated.includes(item.requiredBossId);
                  const gateLocked = !unlocked && (!meetsLevel || !meetsBoss);
                  const canAffordUnlock = progress.coins >= item.unlockCost && !gateLocked;
                  const canAffordUpgrade = progress.coins >= upgradeCost;
                  const SlotIcon = SLOT_ICONS[item.slot];
                  const rarity = RARITY_COLORS[item.rarity];
                  const setDef = item.setId ? ARMOR_SET_MAP[item.setId] : undefined;

                  return (
                    <div
                      key={item.id}
                      className={`flex flex-col rounded-lg border p-4 transition-all ${
                        equipped
                          ? 'border-[#d4a24c] bg-[#1e1812] shadow-[0_0_24px_rgba(212,162,76,0.16)]'
                          : unlocked
                          ? `${rarity.border} bg-black/45`
                          : 'border-white/10 bg-black/60'
                      }`}
                    >
                      <div
                        className="mb-3 flex h-20 items-center justify-center rounded-md border border-white/10 relative overflow-hidden"
                        style={{
                          background: `radial-gradient(circle at 50% 40%, ${item.accentColor}38, #0b090d 78%)`,
                        }}
                      >
                        <div className="flex items-center justify-center" style={{ color: item.accentColor }}>
                          <SlotIcon className="w-9 h-9 opacity-90 drop-shadow-[0_0_12px_currentColor]" />
                        </div>
                        <span className={`absolute top-1.5 right-2 rounded px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider ${rarity.badge}`}>
                          {item.rarity}
                        </span>
                        {equipped && (
                          <span className="absolute top-1.5 left-2 rounded bg-[#d4a24c] px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-[#0a090c]">
                            Equipped
                          </span>
                        )}
                      </div>

                      <h3 className={`font-display text-sm font-bold ${rarity.text}`}>{item.name}</h3>
                      {setDef && (
                        <span className="mt-0.5 text-[10px] font-semibold" style={{ color: setDef.accentColor }}>
                          {setDef.name}
                        </span>
                      )}
                      <p className="mt-1 text-xs leading-relaxed text-[#e6dfd2]/65 min-h-[34px]">
                        {item.description}
                      </p>

                      <div className="mt-2.5 flex items-center justify-between text-[11px]">
                        <span className="text-[#e6dfd2]/60">Level {level}/{item.maxLevel}</span>
                        <div className="flex gap-1">
                          {Array.from({ length: item.maxLevel }).map((_, i) => (
                            <span
                              key={i}
                              className={`h-1.5 w-3.5 rounded-sm ${i < level ? 'bg-[#d4a24c]' : 'bg-white/15'}`}
                            />
                          ))}
                        </div>
                      </div>

                      {/* Side-by-Side Stat Comparison vs Equipped */}
                      <div className="mt-3 grid grid-cols-2 gap-1.5 rounded border border-white/10 bg-black/40 p-2 text-[11px] tabular-nums">
                        <span className="text-[#e6dfd2]/70">
                          HP <strong className="text-[#5ec9a8]">+{eff.hpBonus}</strong>
                          {!equipped && renderDelta(eff.hpBonus - equippedInActiveSlotEff.hpBonus, false)}
                        </span>
                        <span className="text-[#e6dfd2]/70">
                          DEF <strong className="text-[#88c4ff]">+{Math.round(eff.defenseBonus * 100)}%</strong>
                          {!equipped && renderDelta(eff.defenseBonus - equippedInActiveSlotEff.defenseBonus, true)}
                        </span>
                        <span className="text-[#e6dfd2]/70">
                          DMG <strong className="text-[#ff8f66]">+{Math.round(eff.damageBonus * 100)}%</strong>
                          {!equipped && renderDelta(eff.damageBonus - equippedInActiveSlotEff.damageBonus, true)}
                        </span>
                        <span className="text-[#e6dfd2]/70">
                          ENG <strong className="text-[#f2cf84]">+{Math.round(eff.energyGainBonus * 100)}%</strong>
                          {!equipped && renderDelta(eff.energyGainBonus - equippedInActiveSlotEff.energyGainBonus, true)}
                        </span>
                        <span className="col-span-2 text-[#e6dfd2]/70">
                          SPD <strong className="text-[#d6b3ff]">+{Math.round(eff.speedBonus * 100)}%</strong>
                          {!equipped && renderDelta(eff.speedBonus - equippedInActiveSlotEff.speedBonus, true)}
                        </span>
                      </div>

                      {/* Actions */}
                      <div className="mt-auto pt-3.5 flex flex-col gap-2">
                        {!unlocked ? (
                          <>
                            {item.unlockRequirement && gateLocked && (
                              <div className="text-[10px] font-semibold text-[#e07a7a] text-center">
                                {item.unlockRequirement}
                              </div>
                            )}
                            <button
                              type="button"
                              disabled={!canAffordUnlock}
                              onClick={() => onUnlockEquipment(item.id)}
                              className={`inline-flex items-center justify-center gap-1.5 rounded px-3 py-2 text-xs font-bold transition-colors ${
                                canAffordUnlock
                                  ? 'bg-[#d4a24c] text-[#0a090c] hover:bg-[#f2cf84]'
                                  : 'cursor-not-allowed border border-white/10 bg-white/5 text-[#e6dfd2]/45'
                              }`}
                            >
                              <Lock className="w-3.5 h-3.5" />
                              {gateLocked
                                ? 'Locked Requirement'
                                : canAffordUnlock
                                ? `Unlock · ${item.unlockCost}`
                                : `Need ${item.unlockCost - progress.coins} more`}
                            </button>
                          </>
                        ) : (
                          <>
                            <div className="flex gap-1.5">
                              {equipped ? (
                                <button
                                  type="button"
                                  onClick={() => onUnequipGear(item.slot)}
                                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded border border-[#e07a7a]/45 bg-[#2a1414] px-3 py-2 text-xs font-bold text-[#ffb0a8] hover:bg-[#3d1b1b] transition-colors"
                                >
                                  Unequip
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => onEquipGear(item.id)}
                                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded border border-white/25 bg-white/10 px-3 py-2 text-xs font-bold text-[#f7f2e8] hover:border-[#d4a24c] hover:text-[#f2cf84] transition-colors"
                                >
                                  Equip Gear
                                </button>
                              )}
                            </div>

                            {!isMax ? (
                              <button
                                type="button"
                                disabled={!canAffordUpgrade}
                                onClick={() => onUpgradeEquipment(item.id)}
                                className={`inline-flex items-center justify-center gap-1 rounded px-3 py-1.5 text-[11px] font-bold transition-colors tabular-nums ${
                                  canAffordUpgrade
                                    ? 'bg-[#2a2216] border border-[#d4a24c]/65 text-[#f2cf84] hover:bg-[#3e311d]'
                                    : 'cursor-not-allowed border border-white/10 bg-black/40 text-[#e6dfd2]/40'
                                }`}
                              >
                                <Coins className="w-3 h-3" />
                                {canAffordUpgrade
                                  ? `Upgrade Lv.${level + 1} · ${upgradeCost}`
                                  : `Need ${upgradeCost - progress.coins} more`}
                              </button>
                            ) : (
                              <div className="text-center text-[11px] font-bold text-[#5ec9a8]">
                                MAX LEVEL
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
              {currentItems.length === 0 && (
                <p className="text-center text-sm text-[#e6dfd2]/50 py-8">
                  No equipment pieces match the active filters.
                </p>
              )}
            </>
          )}

          {/* ARMOR SETS TAB */}
          {tab === 'sets' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {ARMOR_SETS.map((set) => {
                const pieces = EQUIPMENT_CATALOG.filter((e) => e.setId === set.id);
                const equippedCount = setSummary.counts[set.id] ?? 0;
                const active2 = equippedCount >= 2;
                const active4 = equippedCount >= 4;
                return (
                  <div
                    key={set.id}
                    className="rounded-lg border p-4 bg-black/45"
                    style={{ borderColor: active2 ? set.accentColor : 'rgba(255,255,255,0.12)' }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-display text-base font-bold" style={{ color: set.accentColor }}>
                          {set.name}
                        </h3>
                        <p className="mt-0.5 text-xs text-[#e6dfd2]/65">{set.description}</p>
                      </div>
                      <span className="text-xs font-bold tabular-nums text-[#f2cf84] shrink-0">
                        {equippedCount} Equipped
                      </span>
                    </div>

                    <div className="mt-3 space-y-1.5 text-xs">
                      <div className={`rounded border px-2.5 py-1.5 ${active2 ? 'border-[#5ec9a8]/55 bg-[#11241e] text-[#9ff0d6]' : 'border-white/10 bg-black/35 text-[#e6dfd2]/55'}`}>
                        {set.bonus2pc.label} {active2 && '· ACTIVE'}
                      </div>
                      <div className={`rounded border px-2.5 py-1.5 ${active4 ? 'border-[#f2cf84]/65 bg-[#261d10] text-[#ffe29e]' : 'border-white/10 bg-black/35 text-[#e6dfd2]/55'}`}>
                        {set.bonus4pc.label} {active4 && '· ACTIVE'}
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {pieces.map((p) => {
                        const isOwned = progress.unlockedEquipment.includes(p.id);
                        const isEq = progress.equippedGear[p.slot] === p.id;
                        return (
                          <span
                            key={p.id}
                            className={`rounded border px-2 py-0.5 text-[10px] font-semibold ${
                              isEq
                                ? 'border-[#f2cf84] bg-[#d4a24c]/20 text-[#f2cf84]'
                                : isOwned
                                ? 'border-white/25 bg-white/5 text-[#e6dfd2]/85'
                                : 'border-white/10 bg-black/40 text-[#e6dfd2]/40'
                            }`}
                          >
                            {p.name}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* DAILY CHALLENGES TAB */}
          {tab === 'dailies' && (
            <div className="space-y-3">
              <p className="text-xs text-[#e6dfd2]/65">
                Daily battles reset every UTC day ({today}). Rewards grant both Coins and XP.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {DAILY_CHALLENGES.map((d) => {
                  const current = Math.min(d.target, activeDailyStats?.[d.statKey] ?? 0);
                  const pct = Math.round((current / d.target) * 100);
                  const claimed = activeClaimedDailies.includes(d.id);
                  const ready = current >= d.target && !claimed;
                  return (
                    <div
                      key={d.id}
                      className={`rounded-lg border p-4 ${
                        claimed
                          ? 'border-white/10 bg-black/30 opacity-75'
                          : ready
                          ? 'border-[#d4a24c]/70 bg-[#221a12]'
                          : 'border-white/12 bg-black/45'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="font-display text-sm font-bold text-[#f7f2e8]">{d.title}</h3>
                          <p className="mt-0.5 text-xs text-[#e6dfd2]/65">{d.description}</p>
                        </div>
                        <span className="text-right text-[11px] font-bold tabular-nums text-[#f2cf84] shrink-0">
                          +{d.rewardCoins}g · +{d.rewardXp} XP
                        </span>
                      </div>
                      <div className="mt-3 flex items-center gap-3">
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-black/70 border border-white/10">
                          <div className={`h-full transition-all ${claimed ? 'bg-[#5ec9a8]' : ready ? 'bg-[#f2cf84]' : 'bg-[#d4a24c]/80'}`} style={{ width: `${pct}%` }} />
                        </div>
                        <span className="text-[11px] font-bold tabular-nums text-[#e6dfd2]/80">{current}/{d.target}</span>
                      </div>
                      <div className="mt-3 flex justify-end">
                        {claimed ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#5ec9a8]"><Check className="w-3.5 h-3.5" />Claimed</span>
                        ) : ready ? (
                          <button type="button" onClick={() => onClaimDaily(d.id)} className="btn-gold-sheen inline-flex items-center gap-1.5 rounded bg-[#d4a24c] px-4 py-1.5 text-xs font-bold text-[#0a090c] hover:bg-[#f2cf84]">
                            <Sparkles className="w-3.5 h-3.5" />Claim Reward
                          </button>
                        ) : (
                          <span className="text-[11px] text-[#e6dfd2]/50">In Progress</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* COLLECTION MILESTONES TAB */}
          {tab === 'milestones' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {COLLECTION_MILESTONES.map((m) => {
                const raw = getMilestoneProgress(m, progress);
                const current = Math.min(m.target, raw);
                const pct = Math.round((current / m.target) * 100);
                const claimed = progress.claimedMilestones.includes(m.id);
                const ready = raw >= m.target && !claimed;
                return (
                  <div
                    key={m.id}
                    className={`rounded-lg border p-4 ${
                      claimed
                        ? 'border-white/10 bg-black/30 opacity-75'
                        : ready
                        ? 'border-[#d4a24c]/70 bg-[#221a12]'
                        : 'border-white/12 bg-black/45'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[9px] font-bold uppercase tracking-widest text-[#d4a24c]">{m.category}</span>
                        <h3 className="font-display text-sm font-bold text-[#f7f2e8]">{m.title}</h3>
                        <p className="mt-0.5 text-xs text-[#e6dfd2]/65">{m.description}</p>
                      </div>
                      <span className="text-right text-[11px] font-bold tabular-nums text-[#f2cf84] shrink-0">
                        +{m.rewardCoins}g · +{m.rewardXp} XP
                      </span>
                    </div>
                    <div className="mt-3 flex items-center gap-3">
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-black/70 border border-white/10">
                        <div className={`h-full transition-all ${claimed ? 'bg-[#5ec9a8]' : ready ? 'bg-[#f2cf84]' : 'bg-[#d4a24c]/80'}`} style={{ width: `${pct}%` }} />
                      </div>
                      <span className="text-[11px] font-bold tabular-nums text-[#e6dfd2]/80">{current}/{m.target}</span>
                    </div>
                    <div className="mt-3 flex justify-end">
                      {claimed ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#5ec9a8]"><Check className="w-3.5 h-3.5" />Claimed</span>
                      ) : ready ? (
                        <button type="button" onClick={() => onClaimMilestone(m.id)} className="btn-gold-sheen inline-flex items-center gap-1.5 rounded bg-[#d4a24c] px-4 py-1.5 text-xs font-bold text-[#0a090c] hover:bg-[#f2cf84]">
                          <Sparkles className="w-3.5 h-3.5" />Claim Reward
                        </button>
                      ) : (
                        <span className="text-[11px] text-[#e6dfd2]/50">In Progress</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* LEGACY MISSIONS TAB */}
          {tab === 'missions' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {CHALLENGE_DEFS.map((ch) => {
                const current = Math.min(ch.target, progress.challengeStats?.[ch.statKey] ?? 0);
                const pct = Math.round((current / ch.target) * 100);
                const claimed = progress.claimedChallenges.includes(ch.id);
                const ready = current >= ch.target && !claimed;

                return (
                  <div
                    key={ch.id}
                    className={`rounded-lg border p-4 transition-colors ${
                      claimed
                        ? 'border-white/10 bg-black/30 opacity-75'
                        : ready
                        ? 'border-[#d4a24c]/70 bg-[#221a12]'
                        : 'border-white/12 bg-black/45'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-display text-sm font-bold text-[#f7f2e8]">{ch.title}</h3>
                        <p className="mt-0.5 text-xs text-[#e6dfd2]/65">{ch.description}</p>
                      </div>
                      <span className="inline-flex items-center gap-1 rounded bg-black/60 px-2 py-1 text-xs font-bold text-[#f2cf84] shrink-0 tabular-nums">
                        <Coins className="w-3.5 h-3.5" />+{ch.rewardCoins}
                      </span>
                    </div>

                    <div className="mt-3 flex items-center gap-3">
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-black/70 border border-white/10">
                        <div
                          className={`h-full transition-all duration-300 ${
                            claimed ? 'bg-[#5ec9a8]' : ready ? 'bg-[#f2cf84]' : 'bg-[#d4a24c]/80'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-[11px] font-bold tabular-nums text-[#e6dfd2]/80">
                        {current}/{ch.target}
                      </span>
                    </div>

                    <div className="mt-3 flex justify-end">
                      {claimed ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#5ec9a8]">
                          <Check className="w-3.5 h-3.5" />Claimed
                        </span>
                      ) : ready ? (
                        <button
                          type="button"
                          onClick={() => onClaimChallenge(ch.id)}
                          className="btn-gold-sheen inline-flex items-center gap-1.5 rounded bg-[#d4a24c] px-4 py-1.5 text-xs font-bold text-[#0a090c] hover:bg-[#f2cf84]"
                        >
                          <Sparkles className="w-3.5 h-3.5" />Claim Reward
                        </button>
                      ) : (
                        <span className="text-[11px] text-[#e6dfd2]/50">In Progress</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
