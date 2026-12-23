import { EquipmentId, EquipmentSlot, FighterAction, FighterRuntime } from '../types';
import { AnimationController } from './AnimationController';
import { CharacterEntity, CharacterRole, CombatState, MovementState } from './interfaces';

const ATTACK_ACTIONS: ReadonlySet<FighterAction> = new Set([
  'light1',
  'light2',
  'light3',
  'kick',
  'heavy_kick',
  'air_kick',
  'air_light',
  'crouch_light',
  'heavy',
  'air_heavy',
  'crouch_heavy',
  'special',
]);

/**
 * Reusable character controller wrapping any player, AI opponent, or boss fighter.
 * Exposes unified movement/combat states, animation controller sync, and physics bounds.
 */
export class CharacterController {
  public readonly runtime: FighterRuntime;
  public readonly animator: AnimationController;
  private roleOverride?: CharacterRole;

  constructor(runtime: FighterRuntime, role?: CharacterRole) {
    this.runtime = runtime;
    this.roleOverride = role;
    this.animator = new AnimationController();
    this.animator.syncExternalTime(runtime.action, runtime.actionTime);
  }

  public getRole(): CharacterRole {
    if (this.roleOverride) return this.roleOverride;
    if (this.runtime.isBossFighter) return 'boss';
    return this.runtime.side === 'player' ? 'player' : 'ai';
  }

  public setRole(role: CharacterRole): void {
    this.roleOverride = role;
  }

  public getMovementState(): MovementState {
    const f = this.runtime;
    if (f.action === 'knockdown' || f.action === 'defeat') return 'knocked_down';
    if (f.y > 0) return f.vy >= 0 ? 'airborne_rising' : 'airborne_falling';
    if (f.action === 'land') return 'landing';
    if (f.action === 'crouch' || f.action === 'crouch_light' || f.action === 'crouch_heavy') {
      return 'crouching';
    }
    if (f.action === 'run') return 'running';
    if (f.action === 'walk_fwd' || f.action === 'walk_back') return 'walking';
    return 'grounded_idle';
  }

  public getCombatState(): CombatState {
    const f = this.runtime;
    if (f.action === 'victory') return 'victory';
    if (f.action === 'defeat') return 'defeat';
    if (f.action === 'hitstun' || f.action === 'knockdown') return 'hitstun';
    if (f.action === 'blockstun') return 'blockstun';
    if (f.action === 'parry_stun') return 'parry_stun';
    if (f.action === 'block') return 'blocking';
    if (ATTACK_ACTIONS.has(f.action)) {
      if (f.actionTime < 0.08) return 'startup';
      if (f.actionTime < 0.28) return 'active';
      return 'recovery';
    }
    return 'neutral';
  }

  public isGrounded(): boolean {
    return this.runtime.y <= 0;
  }

  public isAttacking(): boolean {
    return ATTACK_ACTIONS.has(this.runtime.action);
  }

  public syncAnimation(): void {
    this.animator.syncExternalTime(this.runtime.action, this.runtime.actionTime);
  }

  public applyArenaBounds(stageHalfWidth: number): void {
    if (this.runtime.x < -stageHalfWidth) {
      this.runtime.x = -stageHalfWidth;
      if (this.runtime.vx < 0) this.runtime.vx = 0;
    } else if (this.runtime.x > stageHalfWidth) {
      this.runtime.x = stageHalfWidth;
      if (this.runtime.vx > 0) this.runtime.vx = 0;
    }
    if (this.runtime.y < 0) {
      this.runtime.y = 0;
      this.runtime.vy = 0;
    }
  }

  public toEntitySnapshot(): CharacterEntity {
    const f = this.runtime;
    const equippedGear: Partial<Record<EquipmentSlot, EquipmentId>> = {};
    if (f.equippedHelmetTag) equippedGear.helmet = f.equippedHelmetTag as EquipmentId;
    if (f.equippedArmorTag) equippedGear.armor = f.equippedArmorTag as EquipmentId;
    if (f.equippedGlovesTag) equippedGear.gloves = f.equippedGlovesTag as EquipmentId;
    if (f.equippedBootsTag) equippedGear.boots = f.equippedBootsTag as EquipmentId;

    return {
      id: `${f.side}_${f.config.id}`,
      role: this.getRole(),
      fighterId: f.config.id,
      x: f.x,
      y: f.y,
      vx: f.vx,
      vy: f.vy,
      facing: f.facing,
      hp: f.hp,
      maxHp: f.maxHp,
      energy: f.energy,
      maxEnergy: f.maxEnergy,
      movementState: this.getMovementState(),
      combatState: this.getCombatState(),
      currentAnimation: f.action,
      equippedWeaponId: f.equippedWeaponId,
      equippedGear,
    };
  }
}
