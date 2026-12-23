import { ShadowCombatEngine } from '../engine';
import { saveManager } from '../storage';
import { HudSnapshot, MatchSummary, PlayerProgress } from '../types';
import { GameRenderer } from './GameRenderer';
import { InputManager } from './InputManager';
import {
  ArenaManager,
  AudioManager,
  CampaignManager,
  EnemyAI,
  EquipmentSystem,
  ProgressionSystem,
  UIManager,
  WeaponSystem,
} from './Managers';
import { CombatSystem } from './CombatSystem';
import { CollisionSystem } from './CollisionSystem';

/**
 * 1. GameEngine — Unified facade exposing all 16 cleanly separated
 * architecture systems while delegating live match execution to the
 * single-loop ShadowCombatEngine (preventing duplicate rAF loops).
 */
export class GameEngine {
  public readonly combatEngine: ShadowCombatEngine;
  public readonly gameRenderer: GameRenderer;
  public readonly combatSystem: CombatSystem;
  public readonly collisionSystem: CollisionSystem;
  public readonly enemyAI: EnemyAI;
  public readonly weaponSystem: WeaponSystem;
  public readonly equipmentSystem: EquipmentSystem;
  public readonly arenaManager: ArenaManager;
  public readonly campaignManager: CampaignManager;
  public readonly progressionSystem: ProgressionSystem;
  public readonly audioManager: AudioManager;
  public readonly inputManager: InputManager;
  public readonly saveManager = saveManager;
  public readonly uiManager: UIManager;

  constructor(options: {
    canvas: HTMLCanvasElement;
    progress: PlayerProgress;
    onHudUpdate: (snapshot: HudSnapshot) => void;
    onMatchComplete: (summary: MatchSummary) => void;
  }) {
    this.gameRenderer = new GameRenderer();
    this.combatSystem = new CombatSystem();
    this.collisionSystem = new CollisionSystem();
    this.enemyAI = new EnemyAI();
    this.weaponSystem = new WeaponSystem();
    this.equipmentSystem = new EquipmentSystem();
    this.arenaManager = new ArenaManager();
    this.campaignManager = new CampaignManager();
    this.progressionSystem = new ProgressionSystem();
    this.audioManager = new AudioManager();
    this.inputManager = new InputManager();
    this.uiManager = new UIManager();

    this.uiManager.subscribeHud(options.onHudUpdate);

    this.combatEngine = new ShadowCombatEngine(
      options.canvas,
      options.progress,
      (snap) => this.uiManager.publishHud(snap),
      options.onMatchComplete
    );
  }

  public destroy(): void {
    this.combatEngine.destroy();
  }
}
