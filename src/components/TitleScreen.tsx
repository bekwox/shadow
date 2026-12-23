import { useState } from 'react';
import {
  ChevronRight,
  Coins,
  Crown,
  Map,
  Maximize,
  Minimize,
  Play,
  Settings,
  Shield,
  ShoppingBag,
  Sword,
  Swords,
  Target,
  Trophy,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ARENA_LIST, ARENAS, BOSS_ENCOUNTERS, FIGHTERS, KEY_ART } from '../game/data';
import { CHALLENGE_DEFS, EQUIPMENT_CATALOG } from '../game/equipment';
import {
  COLLECTION_MILESTONES,
  DAILY_CHALLENGES,
  getMilestoneProgress,
  getTodayUtcKey,
  getXpForNextLevel,
} from '../game/catalog/progression';
import { PlayerProgress } from '../game/types';
import { WEAPON_CATALOG, WEAPON_MAP } from '../game/weapons';

interface TitleScreenProps {
  progress: PlayerProgress;
  isFullscreen: boolean;
  fullscreenSupported: boolean;
  onContinue: () => void;
  onStartStory: () => void;
  onStartTournament: () => void;
  onStartBoss: () => void;
  onStartSurvival: () => void;
  onStartTraining: () => void;
  onOpenMultiplayer: () => void;
  onOpenWeapons: () => void;
  onOpenEquipment: () => void;
  onOpenShop: () => void;
  onOpenArenas: () => void;
  onOpenSettings: () => void;
  onToggleMute: () => void;
  onToggleFullscreen: () => void;
}

const LEAVES = Array.from({ length: 14 }, (_, i) => ({
  left: `${32 + ((i * 19) % 68)}%`,
  width: `${8 + (i % 4) * 3}px`,
  height: `${4 + (i % 2) * 2.5}px`,
  duration: `${9.5 + (i % 5) * 2.4}s`,
  delay: `${-(i * 1.9)}s`,
  crimson: i % 3 !== 2,
}));

const EMBERS = Array.from({ length: 16 }, (_, i) => ({
  left: `${42 + ((i * 17) % 54)}%`,
  size: `${2 + (i % 3) * 1.5}px`,
  duration: `${5.5 + (i % 4) * 1.9}s`,
  delay: `${-(i * 1.3)}s`,
  isBlue: i % 2 === 0,
}));

export function TitleScreen({
  progress,
  isFullscreen,
  fullscreenSupported,
  onContinue,
  onStartStory,
  onStartTournament,
  onStartBoss,
  onStartSurvival,
  onStartTraining,
  onOpenMultiplayer,
  onOpenWeapons,
  onOpenEquipment,
  onOpenShop,
  onOpenArenas,
  onOpenSettings,
  onToggleMute,
  onToggleFullscreen,
}: TitleScreenProps) {
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const warrior = FIGHTERS[progress.selectedFighter] ?? FIGHTERS.kaelen;
  const arena = ARENAS[progress.selectedArena] ?? ARENAS.ancient_temple;
  const weapon = WEAPON_MAP[progress.equippedWeapon] ?? WEAPON_CATALOG[0];

  const claimedMilestones = progress.claimedMilestones ?? [];
  const claimedChallenges = progress.claimedChallenges ?? [];
  const bossesDefeated = progress.bossesDefeated ?? [];
  const unlockedWeapons = progress.unlockedWeapons ?? [];
  const unlockedEquipment = progress.unlockedEquipment ?? [];
  const unlockedArenas = progress.unlockedArenas ?? [];

  const today = getTodayUtcKey();
  const activeDailyStats =
    progress.dailyDate === today
      ? progress.dailyStats
      : { dailyWins: 0, dailyCombos: 0, dailyParries: 0, dailyKills: 0 };
  const activeClaimedDailies = progress.dailyDate === today ? (progress.claimedDailies ?? []) : [];

  const claimableDailies = DAILY_CHALLENGES.filter(
    (d) => !activeClaimedDailies.includes(d.id) && (activeDailyStats?.[d.statKey] ?? 0) >= d.target
  ).length;
  const claimableMilestones = COLLECTION_MILESTONES.filter(
    (m) => !claimedMilestones.includes(m.id) && getMilestoneProgress(m, progress) >= m.target
  ).length;
  const claimableMissions = CHALLENGE_DEFS.filter(
    (c) =>
      !claimedChallenges.includes(c.id) &&
      (progress.challengeStats?.[c.statKey] ?? 0) >= c.target
  ).length;
  const totalClaimable = claimableDailies + claimableMilestones + claimableMissions;

  const xpNeeded = getXpForNextLevel(progress.level || 1);
  const xpPct = Math.min(100, Math.round(((progress.xp || 0) / Math.max(1, xpNeeded)) * 100));

  const navItems = [
    {
      label: 'Multiplayer',
      sub: 'Online / Local',
      icon: Users,
      accent: 'text-[#7ce6ff]',
      onClick: onOpenMultiplayer,
      highlight: true,
    },
    {
      label: 'Story',
      sub: `Ch.${Math.min(5, progress.storyCompleted + 1)}/5`,
      icon: Map,
      accent: 'text-[#f2cf84]',
      onClick: onStartStory,
    },
    {
      label: 'Tournament',
      sub: `Rd ${progress.tournamentRound}/3`,
      icon: Trophy,
      accent: 'text-[#f2cf84]',
      onClick: onStartTournament,
    },
    {
      label: 'Survival',
      sub: `Best ${progress.survivalBestWave}`,
      icon: Shield,
      accent: 'text-[#7ae6cb]',
      onClick: onStartSurvival,
    },
    {
      label: 'Bosses',
      sub: `${bossesDefeated.length}/${BOSS_ENCOUNTERS.length}`,
      icon: Swords,
      accent: 'text-[#ff8370]',
      onClick: onStartBoss,
    },
    {
      label: 'Training',
      sub: 'Dojo',
      icon: Target,
      accent: 'text-[#e3b96c]',
      onClick: onStartTraining,
    },
    {
      label: 'Weapons',
      sub: `${unlockedWeapons.length}/${WEAPON_CATALOG.length}`,
      icon: Sword,
      accent: 'text-[#ffd092]',
      onClick: onOpenWeapons,
    },
    {
      label: 'Equipment',
      sub:
        totalClaimable > 0
          ? `${totalClaimable} Claim`
          : `${unlockedEquipment.length}/${EQUIPMENT_CATALOG.length}`,
      icon: Crown,
      accent: totalClaimable > 0 ? 'text-[#f2cf84]' : 'text-[#89dbff]',
      onClick: onOpenEquipment,
      highlight: totalClaimable > 0,
    },
    {
      label: 'Shop',
      sub: 'Forge',
      icon: ShoppingBag,
      accent: 'text-[#f2cf84]',
      onClick: onOpenShop,
    },
    {
      label: 'Settings',
      sub: progress.graphicsQuality.toUpperCase(),
      icon: Settings,
      accent: 'text-[#e6dfd2]/75',
      onClick: onOpenSettings,
    },
  ];

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const nx = (e.clientX / window.innerWidth - 0.5) * 2;
    const ny = (e.clientY / window.innerHeight - 0.5) * 2;
    setParallax({ x: nx, y: ny });
  };

  return (
    <div
      className="fixed inset-0 z-20 overflow-hidden bg-[#06050a]"
      onMouseMove={handleMouseMove}
    >
      {/* LAYER 1: Full-Bleed Living Key Art Backdrop with Mouse Parallax & Slow Ken Burns */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-[3%] transition-transform duration-300 ease-out"
        style={{
          transform: `translate3d(${-parallax.x * 14}px, ${-parallax.y * 8}px, 0)`,
        }}
      >
        {heroImgFailed ? (
          <div
            className="h-full w-full"
            style={{
              background:
                'radial-gradient(circle at 70% 34%, rgba(164,194,238,0.28) 0%, rgba(44,58,88,0.34) 24%, rgba(18,10,16,0.92) 60%, #06050a 100%)',
            }}
          />
        ) : (
          <img
            src={KEY_ART.mainMenu}
            alt=""
            decoding="async"
            onError={() => setHeroImgFailed(true)}
            className="h-full w-full object-cover object-[66%_42%] animate-ken-burns select-none"
          />
        )}
      </div>

      {/* LAYER 2: Animated Translucent Cloud Ribbons Sweeping Across the Moon */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-[-20%] top-[6%] h-[34%] animate-cloud-sweep opacity-45"
        style={{
          background:
            'radial-gradient(ellipse 46% 38% at 62% 52%, rgba(168,196,238,0.22) 0%, rgba(70,92,132,0.08) 48%, transparent 74%), radial-gradient(ellipse 36% 28% at 38% 36%, rgba(18,24,42,0.55) 0%, transparent 70%)',
        }}
      />

      {/* LAYER 3: Dual-Tone Red & Blue Clash Energy Blooms Around the Dueling Warriors */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
      >
        <div
          className="animate-energy-clash absolute right-[12%] top-[28%] h-[44vh] w-[32vw] rounded-full blur-[64px]"
          style={{
            background:
              'radial-gradient(circle, rgba(72,190,255,0.34) 0%, rgba(30,90,190,0.12) 48%, transparent 74%)',
          }}
        />
        <div
          className="animate-energy-clash absolute right-[28%] top-[36%] h-[36vh] w-[24vw] rounded-full blur-[58px]"
          style={{
            animationDelay: '-1.9s',
            background:
              'radial-gradient(circle, rgba(224,72,58,0.24) 0%, rgba(168,36,42,0.08) 50%, transparent 76%)',
          }}
        />
      </div>

      {/* LAYER 4: Drifting Moonlit Ground Mist */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-[-12%] bottom-0 h-[32%] animate-mist-drift"
        style={{
          background:
            'linear-gradient(0deg, rgba(6,7,14,0.88) 0%, rgba(36,52,82,0.22) 48%, transparent 100%)',
        }}
      />

      {/* LAYER 5: Rising Blue & Crimson Energy Embers + Drifting Maple Leaves */}
      {EMBERS.map((em, i) => (
        <span
          key={`em-${i}`}
          aria-hidden="true"
          className="pointer-events-none absolute rounded-full"
          style={{
            left: em.left,
            bottom: '-3%',
            width: em.size,
            height: em.size,
            background: em.isBlue ? '#7ad8ff' : '#ff8c66',
            boxShadow: em.isBlue
              ? '0 0 10px 2px rgba(72,190,255,0.75)'
              : '0 0 10px 2px rgba(240,94,64,0.75)',
            animation: `emberRise ${em.duration} linear ${em.delay} infinite`,
          }}
        />
      ))}

      {LEAVES.map((lf, i) => (
        <span
          key={`lf-${i}`}
          aria-hidden="true"
          className="pointer-events-none absolute rounded-full opacity-80"
          style={{
            left: lf.left,
            top: '-6%',
            width: lf.width,
            height: lf.height,
            background: lf.crimson
              ? 'linear-gradient(90deg, #8e1c24, #eb6e46)'
              : 'linear-gradient(90deg, #d4a24c, #5c2a1f)',
            animation: `leafFall ${lf.duration} linear ${lf.delay} infinite`,
          }}
        />
      ))}

      {/* LAYER 6: Directional Scrim (keeps left title & vertical nav razor-sharp, right duel crystal clear) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(90deg, rgba(6,5,10,0.92) 0%, rgba(7,6,12,0.72) 28%, rgba(7,6,12,0.22) 54%, rgba(6,5,10,0.1) 80%, rgba(6,5,10,0.42) 100%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 lg:hidden"
        style={{
          background:
            'linear-gradient(180deg, rgba(6,5,10,0.48) 0%, rgba(6,5,10,0.08) 26%, rgba(6,5,10,0.82) 56%, rgba(6,5,10,0.96) 100%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#06050a]/75 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#06050a]/85 to-transparent"
      />

      {/* FOREGROUND GAME MENU LAYER */}
      <div className="relative z-10 flex h-full w-full flex-col justify-between overflow-y-auto px-4 py-3 sm:px-8 sm:py-5 lg:px-12 lg:py-6 pb-[max(0.85rem,env(safe-area-inset-bottom))]">
        {/* Top Utility Strip */}
        <header className="flex items-center justify-between gap-3 shrink-0">
          <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm">
            <span className="inline-flex items-center gap-1.5 font-bold tabular-nums text-[#f2cf84] drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]">
              <Coins className="w-4 h-4" />
              {progress.coins}
            </span>
            <div className="inline-flex items-center gap-2 drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]">
              <span className="text-[11px] font-bold tracking-wider text-[#8ce8ff] tabular-nums">
                Lv.{progress.level || 1}
              </span>
              <span className="h-1.5 w-16 sm:w-20 overflow-hidden rounded-full bg-black/65 border border-white/15">
                <span
                  className="block h-full bg-gradient-to-r from-[#56cfff] to-[#f2cf84] transition-all duration-300"
                  style={{ width: `${xpPct}%` }}
                />
              </span>
            </div>
            <button
              type="button"
              onClick={onOpenArenas}
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm text-[#f3eee3]/90 hover:text-[#f2cf84] transition-colors drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)] whitespace-nowrap"
            >
              <Map className="w-3.5 h-3.5 text-[#d4a24c]" />
              <span>{arena.name}</span>
              <span className="text-white/45 tabular-nums">
                ({unlockedArenas.length}/{ARENA_LIST.length})
              </span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {fullscreenSupported && (
              <button
                type="button"
                onClick={onToggleFullscreen}
                aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                className="hidden sm:flex h-9 w-9 items-center justify-center rounded-sm border border-[#d4a24c]/35 bg-black/55 text-[#f3eee3]/85 hover:border-[#f2cf84] hover:text-[#f2cf84] transition-all backdrop-blur-sm"
              >
                {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
              </button>
            )}
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={progress.muted ? 'Unmute audio' : 'Mute audio'}
              className="flex h-9 w-9 items-center justify-center rounded-sm border border-[#d4a24c]/35 bg-black/55 text-[#f3eee3]/85 hover:border-[#f2cf84] hover:text-[#f2cf84] transition-all backdrop-blur-sm"
            >
              {progress.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {/* Left Game Title + Vertical Tapered Navigation — Duel shines unobstructed on RIGHT */}
        <div className="my-auto flex w-full max-w-[330px] sm:max-w-[375px] flex-col justify-end lg:justify-center pt-16 sm:pt-20 lg:pt-0">
          <div className="animate-slide-in-left" style={{ animationDelay: '30ms' }}>
            <div className="flex items-center gap-2.5 text-[10px] sm:text-[11px] font-semibold tracking-[0.26em] text-[#e6c278] uppercase drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]">
              <span className="h-px w-8 bg-gradient-to-r from-[#f2cf84] to-[#c43b3b]" />
              <span>
                {warrior.name} · {weapon.name}
              </span>
            </div>

            <h1 className="animate-title-glow mt-1.5 font-display text-3xl sm:text-4xl lg:text-[46px] font-extrabold leading-[1.02] tracking-[0.09em] text-[#faf4e8] drop-shadow-[0_4px_24px_rgba(0,0,0,0.96)]">
              Shadow Legends
            </h1>
            <p className="mt-1 font-display text-xs sm:text-sm font-semibold tracking-[0.34em] text-[#f2cf84] uppercase drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)]">
              The Last Warrior
            </p>
            {/* Dramatic ink-slash divider */}
            <div className="animate-slash-line mt-3 h-[2px] w-60 bg-gradient-to-r from-[#f2cf84] via-[#c43b3b] to-transparent" />
            <p className="mt-2.5 max-w-[300px] text-xs leading-relaxed text-[#e8e1d5]/78 drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)] hidden sm:block">
              Walk the shattered shrines beneath the blood moon. Master blade, shadow, and steel to end the Eclipse.
            </p>
          </div>

          <nav aria-label="Main game menu" className="mt-4 flex flex-col gap-0.5">
            {/* Primary Continue / Play Call-To-Action */}
            <button
              type="button"
              onClick={onContinue}
              className="btn-gold-sheen game-nav-item game-nav-item-primary group mb-1.5 py-2.5 text-left"
            >
              <span className="flex items-center gap-3">
                <Play className="w-4 h-4 fill-[#f2cf84] text-[#f2cf84] shrink-0" />
                <span className="font-display text-base sm:text-lg font-extrabold tracking-[0.12em] text-[#fff6e0] uppercase">
                  Play
                </span>
              </span>
              <span className="flex items-center gap-1 text-[11px] font-bold tracking-wider text-[#f2cf84] uppercase tabular-nums">
                Ch.{Math.min(5, progress.storyCompleted + 1)}
                <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
              </span>
            </button>

            {/* Clean Vertical Game Menu List */}
            <div className="grid grid-cols-2 lg:grid-cols-1 gap-x-2 gap-y-0.5">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={item.onClick}
                    className={`game-nav-item group text-left ${
                      item.highlight ? 'border-l-[#f2cf84] bg-[#d4a24c]/14' : ''
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon className={`w-3.5 h-3.5 shrink-0 ${item.accent}`} />
                      <span className="font-display text-xs sm:text-[13px] lg:text-[14px] font-bold tracking-[0.09em] text-[#f5efe2] group-hover:text-[#fff3cc] uppercase truncate drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]">
                        {item.label}
                      </span>
                    </span>
                    <span
                      className={`text-[10px] font-semibold tabular-nums whitespace-nowrap shrink-0 ml-2 drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)] ${
                        item.highlight
                          ? 'text-[#f2cf84]'
                          : 'text-[#e6dfd2]/55 group-hover:text-[#f2cf84]'
                      }`}
                    >
                      {item.sub}
                    </span>
                  </button>
                );
              })}
            </div>
          </nav>
        </div>

        {/* Quiet Bottom Control Hint & Record */}
        <footer className="flex items-center justify-between gap-4 pt-2 text-[10px] sm:text-xs text-[#f3eee3]/70 drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)] shrink-0">
          <span className="hidden md:inline">
            A/D Move · W Jump · S Crouch · J Punch · K Heavy · U Kick · I Hvy Kick · L Special · Space Block
          </span>
          <span className="md:hidden text-[#e6dfd2]/78">
            {warrior.name} · {weapon.name}
          </span>
          <span className="tabular-nums shrink-0 text-[#f2cf84]/90">
            {progress.totalWins}W / {progress.totalMatches}M · Titles {progress.tournamentTitles}
          </span>
        </footer>
      </div>
    </div>
  );
}
