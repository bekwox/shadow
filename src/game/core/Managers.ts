import { AI_PERSONALITIES, computeIntelligentAiInput, evaluateBossPhase } from '../ai';
import { soundEngine } from '../audio';
import { ARENAS, BOSS_ENCOUNTERS, getUpgradeCost, STORY_CHAPTERS, UPGRADE_DEFS } from '../data';
import {
  CHALLENGE_DEFS,
  EQUIPMENT_CATALOG,
  EQUIPMENT_MAP,
  getEquipmentEffectiveStats,
  getEquipmentUpgradeCost,
  TOURNAMENT_BRACKET,
} from '../equipment';
import {
  AbilityId,
  AppScreen,
  ArenaConfig,
  ArenaId,
  BossEncounter,
  ChallengeDef,
  EquipmentId,
  EquipmentItem,
  EquipmentSlot,
  FighterId,
  FighterRuntime,
  HudSnapshot,
  InputState,
  PlayerProgress,
  Projectile,
  StoryChapter,
  TrainingBehavior,
  UpgradeLevels,
  WeaponCatalogItem,
  WeaponCategory,
  WeaponItemId,
} from '../types';
import { ABILITY_CATALOG, getWeaponEffectiveStats, getWeaponUpgradeCost, WEAPON_CATALOG, WEAPON_MAP } from '../weapons';

/**
 * 7. EnemyAI — Intelligent opponent & multi-phase boss decision system.
 */
export class EnemyAI {
  public getPersonality(fighterId: FighterId) {
    return AI_PERSONALITIES[fighterId];
  }

  public evaluatePhase(boss: FighterRuntime): boolean {
    return evaluateBossPhase(boss);
  }

  public computeInput(
    ai: FighterRuntime,
    target: FighterRuntime,
    options: {
      dt: number;
      projectiles: Projectile[];
      isTraining?: boolean;
      trainingBehavior?: TrainingBehavior;
    }
  ): InputState {
    return computeIntelligentAiInput(ai, target, options);
  }
}

/**
 * 8. WeaponSystem — Catalog, category filtering, effective stats & upgrade costs.
 */
export class WeaponSystem {
  public getAll(): WeaponCatalogItem[] {
    return WEAPON_CATALOG;
  }

  public getById(id: WeaponItemId): WeaponCatalogItem {
    return WEAPON_MAP[id];
  }

  public getByCategory(category: WeaponCategory): WeaponCatalogItem[] {
    return WEAPON_CATALOG.filter((w) => w.category === category);
  }

  public getEffectiveStats(id: WeaponItemId, level: number) {
    return getWeaponEffectiveStats(WEAPON_MAP[id], level);
  }

  public getUpgradeCost(id: WeaponItemId, currentLevel: number): number {
    return getWeaponUpgradeCost(WEAPON_MAP[id], currentLevel);
  }
}

/**
 * 9. EquipmentSystem — Armor/helmet/gloves/boots catalog and total stat aggregation.
 */
export class EquipmentSystem {
  public getAll(): EquipmentItem[] {
    return EQUIPMENT_CATALOG;
  }

  public getById(id: EquipmentId): EquipmentItem {
    return EQUIPMENT_MAP[id];
  }

  public getBySlot(slot: EquipmentSlot): EquipmentItem[] {
    return EQUIPMENT_CATALOG.filter((e) => e.slot === slot);
  }

  public getUpgradeCost(id: EquipmentId, currentLevel: number): number {
    return getEquipmentUpgradeCost(EQUIPMENT_MAP[id], currentLevel);
  }

  public getTotalBonuses(
    equippedGear: Record<EquipmentSlot, EquipmentId>,
    equipmentLevels: Record<EquipmentId, number>
  ) {
    return (['helmet', 'armor', 'gloves', 'boots'] as EquipmentSlot[]).reduce(
      (acc, slot) => {
        const id = equippedGear[slot];
        const item = EQUIPMENT_MAP[id];
        if (!item) return acc;
        const eff = getEquipmentEffectiveStats(item, equipmentLevels[id] ?? 1);
        return {
          hpBonus: acc.hpBonus + eff.hpBonus,
          defenseBonus: acc.defenseBonus + eff.defenseBonus,
          damageBonus: acc.damageBonus + eff.damageBonus,
          energyGainBonus: acc.energyGainBonus + eff.energyGainBonus,
          speedBonus: acc.speedBonus + eff.speedBonus,
        };
      },
      { hpBonus: 0, defenseBonus: 0, damageBonus: 0, energyGainBonus: 0, speedBonus: 0 }
    );
  }
}

/**
 * 10. ArenaManager — Stage metadata, unlock rules, and active arena lookup.
 */
export class ArenaManager {
  public getAll(): ArenaConfig[] {
    return Object.values(ARENAS);
  }

  public getById(id: ArenaId): ArenaConfig {
    return ARENAS[id] ?? ARENAS.ancient_temple;
  }

  public isUnlocked(progress: PlayerProgress, id: ArenaId): boolean {
    return progress.unlockedArenas.includes(id);
  }
}

/**
 * 11. CampaignManager — 5-chapter Story campaign, Boss roster & Tournament bracket.
 */
export class CampaignManager {
  public getChapters(): StoryChapter[] {
    return STORY_CHAPTERS;
  }

  public getChapter(chapterNumber: number): StoryChapter | undefined {
    return STORY_CHAPTERS.find((c) => c.chapter === chapterNumber);
  }

  public isChapterUnlocked(progress: PlayerProgress, chapterNumber: number): boolean {
    return chapterNumber <= progress.storyCompleted + 1;
  }

  public getNextStoryChapter(progress: PlayerProgress): StoryChapter {
    const nextNum = Math.min(STORY_CHAPTERS.length, progress.storyCompleted + 1);
    return this.getChapter(nextNum) ?? STORY_CHAPTERS[0];
  }

  public getBossEncounters(): BossEncounter[] {
    return BOSS_ENCOUNTERS;
  }

  public getTournamentBracket() {
    return TOURNAMENT_BRACKET;
  }
}

/**
 * 12. ProgressionSystem — Player upgrades, abilities & challenge missions.
 */
export class ProgressionSystem {
  public getUpgradeDefs() {
    return UPGRADE_DEFS;
  }

  public getUpgradeCost(key: keyof UpgradeLevels, level: number): number {
    const def = UPGRADE_DEFS.find((d) => d.key === key);
    if (!def) return 0;
    return getUpgradeCost(def, level);
  }

  public getAbilities() {
    return ABILITY_CATALOG;
  }

  public hasAbility(progress: PlayerProgress, id: AbilityId): boolean {
    return progress.unlockedAbilities.includes(id);
  }

  public getChallenges(): ChallengeDef[] {
    return CHALLENGE_DEFS;
  }

  public getClaimableChallenges(progress: PlayerProgress): ChallengeDef[] {
    return CHALLENGE_DEFS.filter(
      (c) =>
        !progress.claimedChallenges.includes(c.id) &&
        (progress.challengeStats?.[c.statKey] ?? 0) >= c.target
    );
  }
}

/**
 * 13. AudioManager — Live music & SFX gain buses, mute, and pause ducking.
 */
export class AudioManager {
  public unlock(): void {
    soundEngine.unlock();
  }

  public setMuted(muted: boolean): void {
    soundEngine.setMuted(muted);
  }

  public setPaused(paused: boolean): void {
    soundEngine.setPaused(paused);
  }

  public setMusicVolume(v: number): void {
    soundEngine.setMusicVolume(v);
  }

  public setSfxVolume(v: number): void {
    soundEngine.setSfxVolume(v);
  }

  public setMusicMode(mode: import('../audio').MusicMode): void {
    soundEngine.setMusicMode(mode);
  }

  public playBossIntro(): void {
    soundEngine.playBossIntro();
  }

  public playSwordClash(): void {
    soundEngine.playSwordClash();
  }

  public stopMusic(): void {
    soundEngine.stopMusic();
  }

  public playUiClick(): void {
    soundEngine.playUiClick();
  }

  public playSwing(heavy = false): void {
    soundEngine.playSwing(heavy);
  }

  public playHit(heavy = false): void {
    soundEngine.playHit(heavy);
  }

  public playBlock(perfect = false): void {
    soundEngine.playBlock(perfect);
  }

  public playJump(): void {
    soundEngine.playJump();
  }

  public playLand(): void {
    soundEngine.playLand();
  }

  public playSpecial(): void {
    soundEngine.playSpecial();
  }

  public playGong(): void {
    soundEngine.playGong();
  }

  public playVictory(): void {
    soundEngine.playVictory();
  }

  public playDefeat(): void {
    soundEngine.playDefeat();
  }
}

/**
 * 16. UIManager — Screen navigation state and HUD subscriber dispatcher.
 */
export class UIManager {
  private activeScreen: AppScreen = 'title';
  private hudListeners = new Set<(snap: HudSnapshot) => void>();
  private screenListeners = new Set<(screen: AppScreen) => void>();

  public getScreen(): AppScreen {
    return this.activeScreen;
  }

  public setScreen(screen: AppScreen): void {
    if (this.activeScreen === screen) return;
    this.activeScreen = screen;
    this.screenListeners.forEach((fn) => fn(screen));
  }

  public subscribeHud(listener: (snap: HudSnapshot) => void): () => void {
    this.hudListeners.add(listener);
    return () => this.hudListeners.delete(listener);
  }

  public subscribeScreen(listener: (screen: AppScreen) => void): () => void {
    this.screenListeners.add(listener);
    return () => this.screenListeners.delete(listener);
  }

  public publishHud(snap: HudSnapshot): void {
    if (this.hudListeners.size === 0) return;
    this.hudListeners.forEach((fn) => fn(snap));
  }
}
