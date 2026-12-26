export type FighterId =
  | 'kaelen'
  | 'sora'
  | 'bram'
  | 'veyra'
  | 'draven'
  | 'malakor'
  | 'kuro'
  | 'renji'
  | 'akane'
  | 'valerius'
  | 'takeshi'
  | 'kenzo'
  | 'vaelor'
  | 'yuki'
  | 'boris'
  | 'ignis'
  | 'volcan'
  | 'aether';

export type WarriorFactionId =
  | 'shadow_clan'
  | 'crimson_order'
  | 'ancient_samurai'
  | 'frozen_kingdom'
  | 'inferno_legion'
  | 'eclipse_empire';

export interface WarriorSkinDef {
  id: string;
  name: string;
  accentColor: string;
  secondaryGlow: string;
  eyeColor: string;
  unlockCost: number;
  requiredLevel?: number;
}

export type ArenaId =
  | 'ancient_temple'
  | 'dark_forest'
  | 'burning_fortress'
  | 'mountain_dojo'
  | 'frozen_mountains'
  | 'forgotten_village'
  | 'underground_arena'
  | 'moonlit_battlefield'
  | 'dragon_sanctuary'
  | 'final_shadow';

export type GameMode = 'story' | 'training' | 'survival' | 'boss' | 'tournament' | 'local_mp' | 'online_mp';

export type GraphicsQuality = 'low' | 'medium' | 'high';

export type AppScreen =
  | 'title'
  | 'multiplayer'
  | 'story_select'
  | 'boss_select'
  | 'arena_hub'
  | 'tournament'
  | 'story_intro'
  | 'roster'
  | 'equipment'
  | 'arenas'
  | 'settings'
  | 'playing';

export type MatchPhase =
  | 'intro'
  | 'fight'
  | 'round_end'
  | 'match_end'
  | 'paused';

export type TrainingBehavior = 'passive' | 'guard' | 'spar' | 'aggressive';

export type DifficultyLevel = 'easy' | 'normal' | 'hard' | 'boss';

export type AiArchetype = 'duelist' | 'rushdown' | 'juggernaut' | 'counter' | 'zoner' | 'sovereign';

export interface AiPersonalityProfile {
  archetype: AiArchetype;
  label: string;
  description: string;
  preferredRangeMin: number;
  preferredRangeMax: number;
  aggression: number;      // 0..1 base willingness to initiate
  blockSkill: number;      // 0..1 base guard discipline
  lightWeight: number;
  heavyWeight: number;
  lowSweepWeight: number;
  jumpInWeight: number;
  retreatAfterAttack: number; // 0..1 chance to backstep after attacking
  comboDrive: number;      // 0..1 chance to continue 2-hit / 3-hit chains
  specialIdealMaxDist: number;
}

export type RarityTier = 'common' | 'rare' | 'epic' | 'legendary';

export type MusicTheme =
  | 'menu'
  | 'fight'
  | 'boss'
  | 'boss_zen'
  | 'boss_fire'
  | 'boss_frost'
  | 'boss_war'
  | 'boss_void';

export type WeaponKind =
  | 'katana'
  | 'twin_sai'
  | 'halberd'
  | 'bo_staff'
  | 'scythe'
  | 'eclipse_blade'
  | 'spear'
  | 'naginata'
  | 'short_blade'
  | 'heavy_sword'
  | 'chakram'
  | 'war_axe';

export type WeaponCategory =
  | 'katana'
  | 'dual_blades'
  | 'heavy_sword'
  | 'short_blade'
  | 'spear'
  | 'combat_staff'
  | 'naginata'
  | 'energy_blade';

export type WeaponItemId = string;

export type AbilityId = 'iron_will' | 'second_wind' | 'shadow_surge';

export interface WeaponCatalogItem {
  id: WeaponItemId;
  name: string;
  category: WeaponCategory;
  visualKind: WeaponKind;
  rarity: RarityTier;
  artworkUrl: string;
  description: string;
  specialName: string;
  specialDesc: string;
  specialKind: 'crescent' | 'dash' | 'shockwave' | 'ember_wave' | 'shadow_beam' | 'scythe_wave';
  unlockCost: number;
  unlockRequirement?: string;
  minLevel?: number;
  requiredBossId?: string;
  maxLevel: number;
  baseUpgradeCost: number;
  upgradeCostStep: number;
  accentColor: string;
  secondaryGlow: string;
  attackSpeedMult: number;
  rangeMult: number;
  damageMult: number;
  energyGainMult: number;
  specialMult: number;
}

export interface AbilityDef {
  id: AbilityId;
  name: string;
  cost: number;
  description: string;
  effectTag: string;
}

export type EquipmentSlot =
  | 'helmet'
  | 'armor'
  | 'shoulders'
  | 'gloves'
  | 'legs'
  | 'boots'
  | 'shield';

export type EquipmentId = string;

export type ArmorSetId = 'ronin_wind' | 'crimson_oni' | 'glacier_sovereign' | 'eclipse_lord';

export interface ArmorSetDef {
  id: ArmorSetId;
  name: string;
  accentColor: string;
  description: string;
  bonus2pc: { label: string; hpBonus: number; defenseBonus: number; damageBonus: number; speedBonus: number };
  bonus4pc: { label: string; hpBonus: number; defenseBonus: number; damageBonus: number; speedBonus: number; energyGainBonus: number };
}

export interface EquipmentItem {
  id: EquipmentId;
  name: string;
  slot: EquipmentSlot;
  rarity: RarityTier;
  setId?: ArmorSetId;
  visualTag: string;
  description: string;
  unlockCost: number;
  unlockRequirement?: string;
  minLevel?: number;
  requiredBossId?: string;
  maxLevel: number;
  baseUpgradeCost: number;
  upgradeCostStep: number;
  accentColor: string;
  hpBonus: number;       // flat HP added at Lv1
  defenseBonus: number;  // fractional defense reduction bonus (0.04 = +4%)
  damageBonus: number;   // fractional damage bonus
  energyGainBonus: number;
  speedBonus: number;
}

export type EnemyFactionId =
  | 'shadow_clan'
  | 'ancient_samurai'
  | 'dark_temple'
  | 'frozen_kingdom'
  | 'burning_empire'
  | 'cursed_warriors';

export type EnemyPersonality =
  | 'aggressive'
  | 'defensive'
  | 'fast'
  | 'heavy'
  | 'tactical'
  | 'balanced';

export interface EnemyTemplate {
  id: string;
  name: string;
  className: string;
  title: string;
  faction: EnemyFactionId;
  aiPersonality: EnemyPersonality;
  isElite?: boolean;
  baseArchetype: FighterId;
  arenaId: ArenaId;
  weaponKind: WeaponKind;
  headgear: HeadgearKind;
  accentColor: string;
  secondaryGlow: string;
  eyeColor: string;
  heightScale: number;
  bulkScale: number;
  hpScale: number;
  powerScale: number;
  speedScale: number;
  defenseScale: number;
  difficulty: 'easy' | 'normal' | 'hard';
  aiAggression: number;
  blockSkill: number;
  comboDrive: number;
  rewardCoins: number;
  xpReward: number;
  lore: string;
  attackStyle: string;
}

export interface DailyChallengeDef {
  id: string;
  title: string;
  description: string;
  target: number;
  rewardCoins: number;
  rewardXp: number;
  statKey: 'dailyWins' | 'dailyCombos' | 'dailyParries' | 'dailyKills';
}

export interface MilestoneDef {
  id: string;
  category: 'weapons' | 'armor' | 'bestiary' | 'bosses' | 'level';
  title: string;
  description: string;
  target: number;
  rewardCoins: number;
  rewardXp: number;
}

export type ChallengeId =
  | 'first_blood'
  | 'combo_master'
  | 'iron_deflector'
  | 'arena_survivor'
  | 'boss_slayer'
  | 'tournament_champ';

export interface ChallengeStats {
  matchesWon: number;
  combosHit: number;
  parriesLanded: number;
  wavesClearedMax: number;
  bossesSlain: number;
  tournamentsWon: number;
}

export interface ChallengeDef {
  id: ChallengeId;
  title: string;
  description: string;
  target: number;
  rewardCoins: number;
  statKey: keyof ChallengeStats;
}

export type HeadgearKind = 'conical_hat' | 'ninja_mask' | 'iron_helm' | 'monk_hood' | 'horned_cowl' | 'eclipse_crown';

export type AttackHeight = 'high' | 'mid' | 'low';

export type FighterAction =
  | 'idle'
  | 'walk_fwd'
  | 'walk_back'
  | 'run'
  | 'jump'
  | 'fall'
  | 'land'
  | 'crouch'
  | 'block'
  | 'dodge'
  | 'light1'
  | 'light2'
  | 'light3'
  | 'kick'
  | 'heavy_kick'
  | 'air_kick'
  | 'air_light'
  | 'crouch_light'
  | 'heavy'
  | 'air_heavy'
  | 'crouch_heavy'
  | 'special'
  | 'hitstun'
  | 'blockstun'
  | 'parry_stun'
  | 'knockdown'
  | 'getup'
  | 'victory'
  | 'defeat';

export interface AttackSpec {
  id: FighterAction;
  startup: number;
  active: number;
  recovery: number;
  damage: number;
  chipDamage: number;
  reach: number;
  rangeMin: number;
  height: AttackHeight;
  knockbackX: number;
  knockbackY: number;
  hitstun: number;
  blockstun: number;
  energyGain: number;
  causesKnockdown?: boolean;
  lungeX?: number;
  slashColor?: string;
  isSpecial?: boolean;
}

export interface FighterConfig {
  id: FighterId;
  name: string;
  title: string;
  faction: WarriorFactionId;
  rarity: RarityTier;
  style: string;
  weapon: WeaponKind;
  weaponName: string;
  headgear: HeadgearKind;
  specialName: string;
  specialDesc: string;
  specialKind?: 'crescent' | 'dash' | 'shockwave' | 'ember_wave' | 'shadow_beam' | 'scythe_wave';
  lore: string;
  bio?: string;
  masteryAchievement?: string;
  portraitUrl: string;
  portraitPosition?: string;
  skins: WarriorSkinDef[];
  accentColor: string;
  secondaryGlow: string;
  eyeColor: string;
  unlockCost: number;
  unlockHint: string;
  isBossOnly?: boolean;
  heightScale: number;
  bulkScale: number;
  stats: {
    maxHp: number;
    speed: number;
    power: number;
    range: number;
    defense: number;
    energyGain: number;
  };
  scarfLength: number;
  scarfWidth: number;
}

export interface ArenaConfig {
  id: ArenaId;
  name: string;
  subtitle: string;
  lore: string;
  unlockCost: number;
  unlockHint: string;
  ambientColor: string;
  rimLightColor: string;
  groundColor: string;
  fogColor: string;
  particleType: 'petals' | 'fireflies' | 'embers' | 'leaves' | 'snow' | 'void_sparks' | 'rain';
}

export interface StorySlide {
  speaker: string;
  speakerId?: FighterId;
  text: string;
}

export interface StoryChapter {
  chapter: number;
  title: string;
  realm: string;
  arenaId: ArenaId;
  enemyId: FighterId;
  enemyNameOverride?: string;
  difficulty: DifficultyLevel;
  rewardCoins: number;
  enemyPowerScale: number;
  enemyHpScale: number;
  synopsis: string;
  artworkUrl: string;
  skillFocus: string;
  introSlides: StorySlide[];
  epilogueText: string;
  unlocksFighter?: FighterId;
  unlocksArena?: ArenaId;
}

export interface BossEncounter {
  id: string;
  bossId: FighterId;
  name: string;
  title: string;
  arenaId: ArenaId;
  artworkUrl: string;
  rewardCoins: number;
  xpReward?: number;
  hpScale: number;
  powerScale: number;
  musicTheme?: MusicTheme;
  weaponOverride?: WeaponKind;
  headgearOverride?: HeadgearKind;
  accentOverride?: string;
  secondaryOverride?: string;
  eyeOverride?: string;
  heightOverride?: number;
  bulkOverride?: number;
  factionLabel?: string;
  customPortraitUrl?: string;
  description: string;
  phaseNote: string;
  introSlides: StorySlide[];
  unlocksFighter?: FighterId;
}

export interface UpgradeLevels {
  blade: number;     // +attack damage
  armor: number;     // +max HP & defense
  energy: number;    // +max energy pool & energy gain
  spirit: number;    // +special ability damage & energy gain
  technique: number; // +speed & attack tempo
}

export interface PlayerProgress {
  coins: number;
  xp: number;
  level: number;
  unlockedFighters: FighterId[];
  unlockedArenas: ArenaId[];
  unlockedWeapons: WeaponItemId[];
  equippedWeapon: WeaponItemId;
  weaponLevels: Record<WeaponItemId, number>;
  unlockedEquipment: EquipmentId[];
  equippedGear: Partial<Record<EquipmentSlot, EquipmentId>>;
  equipmentLevels: Record<EquipmentId, number>;
  unlockedAbilities: AbilityId[];
  selectedFighter: FighterId;
  selectedArena: ArenaId;
  upgrades: UpgradeLevels;
  storyCompleted: number; // highest completed chapter (0-5)
  bossesDefeated: string[];
  enemiesDefeated: Record<string, number>;
  dailyDate: string;
  dailyStats: {
    dailyWins: number;
    dailyCombos: number;
    dailyParries: number;
    dailyKills: number;
  };
  claimedDailies: string[];
  claimedMilestones: string[];
  tournamentTitles: number;
  tournamentRound: number; // 0 = ready R1, 1 = SF, 2 = Final
  survivalBestWave: number;
  arenaBestScore: number;
  arenaTotalRuns: number;
  arenaTotalKills: number;
  arenaBestCombo: number;
  arenaTotalParries: number;
  challengeStats: ChallengeStats;
  claimedChallenges: ChallengeId[];
  totalWins: number;
  totalMatches: number;
  muted: boolean;
  musicVolume: number; // 0..1
  sfxVolume: number;   // 0..1
  graphicsQuality: GraphicsQuality;
  showTouchControls: 'auto' | 'on' | 'off';
  aiDifficulty: 'easy' | 'normal' | 'hard';
  keyBindings?: Partial<Record<string, string[]>>;
  fighterSkins?: Partial<Record<FighterId, string>>;
  unlockedSkins?: Partial<Record<FighterId, string[]>>;
  fighterXp?: Partial<Record<FighterId, number>>;
  fighterWins?: Partial<Record<FighterId, number>>;
}

export interface InputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  light: boolean;
  heavy: boolean;
  kick: boolean;
  heavyKick: boolean;
  special: boolean;
  block: boolean;
  dodge: boolean;
  transform: boolean;
  // edge-triggered buffers
  lightPressed: boolean;
  heavyPressed: boolean;
  kickPressed: boolean;
  heavyKickPressed: boolean;
  specialPressed: boolean;
  dodgePressed: boolean;
  transformPressed: boolean;
  jumpPressed: boolean;
  runDir: -1 | 0 | 1;
}

export interface ClothNode {
  x: number;
  y: number;
  oldX: number;
  oldY: number;
}

export interface PoseSnapshot {
  hipY: number;
  torsoAngle: number;
  headAngle: number;
  fThigh: number;
  fShin: number;
  bThigh: number;
  bShin: number;
  fUpperArm: number;
  fForearm: number;
  bUpperArm: number;
  bForearm: number;
  weaponAngle: number;
  weaponHand: 'front' | 'back';
  leanX: number;
}

export interface Afterimage {
  x: number;
  y: number;
  facing: 1 | -1;
  alpha: number;
  color: string;
  pose: PoseSnapshot;
}

export interface FighterRuntime {
  side: 'player' | 'enemy';
  config: FighterConfig;
  x: number;
  y: number; // 0 is ground, positive is up
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  displayHp: number; // trailing ghost bar
  energy: number;
  maxEnergy: number;
  action: FighterAction;
  actionTime: number;
  hitConfirmed: boolean;
  comboBuffer: boolean;
  hitFlash: number;
  parryFlash: number;
  invulnTime: number;
  blockStartTime: number;
  wasBlocking: boolean;
  lastTapDir: -1 | 0 | 1;
  lastTapTime: number;
  sprinting: boolean;
  powerMultiplier: number;
  defenseMultiplier: number;
  energyMultiplier: number;
  speedMultiplier: number;
  attackSpeedMultiplier: number;
  rangeMultiplier: number;
  specialMultiplier: number;
  equippedWeaponId?: WeaponItemId;
  equippedSpecialKind?: WeaponCatalogItem['specialKind'];
  equippedSpecialName?: string;
  equippedHelmetTag?: string;
  equippedArmorTag?: string;
  equippedShouldersTag?: string;
  equippedGlovesTag?: string;
  equippedLegsTag?: string;
  equippedBootsTag?: string;
  equippedShieldTag?: string;
  hasIronWill?: boolean;
  hasSecondWind?: boolean;
  comboCount: number;
  comboTimer: number;
  pendingComboAction?: FighterAction;
  cloth: ClothNode[];
  trailPoints: { x: number; y: number; alpha: number; color: string; width: number }[];
  eyeTrail: { x: number; y: number; alpha: number }[];
  afterimages: Afterimage[];
  afterimageTimer: number;
  poseState: PoseSnapshot | null;
  specialTriggered: boolean;
  // AI memory & tactical state
  aiTimer: number;
  aiIntent:
    | 'approach'
    | 'retreat'
    | 'strafe_hold'
    | 'idle'
    | 'block'
    | 'crouch_block'
    | 'attack_light'
    | 'attack_heavy'
    | 'attack_low'
    | 'jump_in'
    | 'escape_corner'
    | 'recover';
  aiDifficulty: DifficultyLevel;
  aiAggression: number;
  aiPersonalityOverride?: EnemyPersonality;
  aiBlockSkillOverride?: number;
  aiComboDriveOverride?: number;
  aiReactionTimer: number;
  aiRecoverTimer: number;
  aiLastAttack: 'none' | 'light' | 'heavy' | 'low' | 'jump' | 'special';
  aiRepeatCount: number;
  aiComboTarget: number;
  aiPendingReaction: 'none' | 'block' | 'crouch' | 'jump' | 'punish';
  aiWallEscapeCooldown: number;
  bossPhase: 1 | 2 | 3;
  isBossFighter: boolean;
  // Stats per match
  maxCombo: number;
  parries: number;
  damageDealt: number;
  dodgeCount: number;
  shadowFormActivations: number;
  // Combat System 2.0: Shadow Dodge & Shadow Transformation
  dodgeCooldown: number;
  dodgeDir: 1 | -1;
  perfectDodgeAwarded: boolean;
  shadowFormTimer: number;
  shadowFormDuration: number;
  // Extra visual pulse for boss/special
  auraAlpha: number;
}

export interface Projectile {
  id: number;
  ownerSide: 'player' | 'enemy';
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  damage: number;
  color: string;
  secondaryColor: string;
  kind: 'crescent' | 'ember_wave' | 'shadow_beam' | 'shockwave' | 'scythe_wave';
  life: number;
  maxLife: number;
  hit: boolean;
  facing: 1 | -1;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  gravity: number;
  kind: 'spark' | 'dust' | 'ember' | 'ring' | 'ink' | 'slash_shard' | 'pillar' | 'lightning_star';
  rotation?: number;
  vRot?: number;
}

export interface FloatingCallout {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

export interface MatchSummary {
  won: boolean;
  mode: GameMode;
  coinsEarned: number;
  bonusCoins: number;
  xpEarned?: number;
  leveledUp?: boolean;
  newLevel?: number;
  roundsWon: number;
  roundsLost: number;
  maxCombo: number;
  parries: number;
  dodges?: number;
  shadowForms?: number;
  waveReached?: number;
  wavesCleared?: number;
  arenaScore?: number;
  damageDealt: number;
  isNewRecord?: boolean;
  chapterCompleted?: number;
  bossDefeatedId?: string;
  enemyTemplateId?: string;
  tournamentRoundWon?: number;
  tournamentChampion?: boolean;
  newlyUnlockedFighters: FighterId[];
  newlyUnlockedArenas: ArenaId[];
  enemyName: string;
  playerName?: string;
  winnerSide?: 'player' | 'enemy';
  isMultiplayer?: boolean;
  friendlyMatch?: boolean;
  arenaId: ArenaId;
  hasNextLevel: boolean;
  nextChapter?: number;
  nextBossId?: string;
}

export interface HudSnapshot {
  phase: MatchPhase;
  mode: GameMode;
  arenaId: ArenaId;
  round: number;
  maxRounds: number;
  timer: number;
  playerName: string;
  playerTitle: string;
  playerId: FighterId;
  playerAccent: string;
  playerHp: number;
  playerMaxHp: number;
  playerDisplayHp: number;
  playerEnergy: number;
  playerMaxEnergy: number;
  playerRounds: number;
  playerCombo: number;
  playerShadowFormTimer: number;
  playerShadowFormMax: number;
  playerDodgeReady: boolean;
  enemyName: string;
  enemyTitle: string;
  enemyId: FighterId;
  enemyAccent: string;
  enemyHp: number;
  enemyMaxHp: number;
  enemyDisplayHp: number;
  enemyEnergy: number;
  enemyMaxEnergy: number;
  enemyRounds: number;
  enemyCombo: number;
  enemyShadowFormTimer: number;
  enemyShadowFormMax: number;
  bannerText: string;
  bannerSubtext: string;
  survivalWave: number;
  survivalScore: number;
  trainingBehavior: TrainingBehavior;
  trainingInfiniteHp: boolean;
  trainingInfiniteEnergy: boolean;
  trainingDifficulty: 'easy' | 'normal' | 'hard';
  enemyArchetypeLabel: string;
  aiDifficultyLabel: DifficultyLevel;
  bossPhase: 1 | 2 | 3;
  isBossFight: boolean;
  chapterNumber?: number;
  tournamentRound?: number;
  isLocalMp?: boolean;
  isOnlineMp?: boolean;
  onlineRole?: MultiplayerRole;
  onlineConnectionPhase?: ConnectionPhase;
  onlinePingMs?: number | null;
  onlineRoomId?: string;
  friendlyMatch?: boolean;
  summary: MatchSummary | null;
}

export type MultiplayerRole = 'host' | 'guest';

export type OnlineMatchType = 'online_1v1' | 'friendly';

export type ConnectionPhase =
  | 'idle'
  | 'unconfigured'
  | 'creating'
  | 'joining'
  | 'waiting_peer'
  | 'signaling'
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'disconnected'
  | 'closed'
  | 'error';

export interface RoomPlayerInfo {
  id: string;
  name: string;
  fighterId: FighterId;
  ready: boolean;
  connected: boolean;
  lastSeen: number;
}

export interface RoomState {
  roomId: string;
  status: 'lobby' | 'playing' | 'closed';
  matchType: OnlineMatchType;
  arenaId: ArenaId;
  matchSeq?: number;
  createdAt: number;
  updatedAt: number;
  host: RoomPlayerInfo;
  guest: RoomPlayerInfo | null;
  rematchHost: boolean;
  rematchGuest: boolean;
}

export interface NetInputPacket {
  type: 'input';
  seq: number;
  t: number;
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  light: boolean;
  heavy: boolean;
  kick: boolean;
  heavyKick: boolean;
  special: boolean;
  block: boolean;
  dodge?: boolean;
  transform?: boolean;
  lightPressed: boolean;
  heavyPressed: boolean;
  kickPressed: boolean;
  heavyKickPressed: boolean;
  specialPressed: boolean;
  dodgePressed?: boolean;
  transformPressed?: boolean;
  jumpPressed: boolean;
  runDir: -1 | 0 | 1;
}

export interface NetFighterSnapshot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  energy: number;
  maxEnergy: number;
  action: FighterAction;
  actionTime: number;
  hitFlash: number;
  parryFlash: number;
  invulnTime: number;
  comboCount: number;
  maxCombo: number;
  parries: number;
  damageDealt: number;
  sprinting: boolean;
  auraAlpha: number;
  shadowFormTimer?: number;
}

export interface NetProjectileSnapshot {
  id: number;
  ownerSide: 'player' | 'enemy';
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  damage: number;
  color: string;
  secondaryColor: string;
  kind: Projectile['kind'];
  life: number;
  maxLife: number;
  hit: boolean;
  facing: 1 | -1;
}

export interface NetMatchSnapshot {
  type: 'snapshot';
  seq: number;
  t: number;
  phase: MatchPhase;
  round: number;
  timer: number;
  playerRounds: number;
  enemyRounds: number;
  bannerText: string;
  bannerSubtext: string;
  player: NetFighterSnapshot;
  enemy: NetFighterSnapshot;
  projectiles: NetProjectileSnapshot[];
  summary: MatchSummary | null;
}

export type NetChannelMessage =
  | NetInputPacket
  | NetMatchSnapshot
  | { type: 'ping'; ts: number }
  | { type: 'pong'; ts: number }
  | { type: 'rematch_request'; from: MultiplayerRole }
  | { type: 'rematch_start'; arenaId: ArenaId; hostFighter: FighterId; guestFighter: FighterId }
  | { type: 'return_lobby' }
  | { type: 'leave_match'; from: MultiplayerRole };

