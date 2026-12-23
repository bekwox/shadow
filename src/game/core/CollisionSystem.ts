import { AttackSpec, FighterRuntime, Projectile } from '../types';
import { CollisionRect, HitCheckResult } from './interfaces';

/**
 * Resolution-independent collision & spatial resolution system.
 * Operates strictly in logical world units (ground y=0, stage [-halfWidth, +halfWidth]).
 */
export class CollisionSystem {
  public readonly stageHalfWidth: number;
  public readonly pushboxMinDist: number;

  constructor(stageHalfWidth = 560, pushboxMinDist = 64) {
    this.stageHalfWidth = stageHalfWidth;
    this.pushboxMinDist = pushboxMinDist;
  }

  public clampToArena(f: FighterRuntime): void {
    f.x = Math.max(-this.stageHalfWidth, Math.min(this.stageHalfWidth, f.x));
    if (f.y < 0) {
      f.y = 0;
      f.vy = 0;
    }
  }

  public resolvePushboxes(a: FighterRuntime, b: FighterRuntime): void {
    // Allow cross-ups while airborne with large vertical separation
    if (Math.abs(a.y - b.y) > 75) return;
    const dx = b.x - a.x;
    const abs = Math.abs(dx);
    if (abs < this.pushboxMinDist) {
      const push = (this.pushboxMinDist - abs) * 0.5;
      const sign = dx === 0 ? (a.side === 'player' ? 1 : -1) : Math.sign(dx);
      const rawAx = a.x - sign * push;
      const rawBx = b.x + sign * push;
      a.x = Math.max(-this.stageHalfWidth, Math.min(this.stageHalfWidth, rawAx));
      b.x = Math.max(-this.stageHalfWidth, Math.min(this.stageHalfWidth, rawBx));

      // Push the unpinned fighter out cleanly if the other hits a corner wall
      const aOverflow = rawAx - a.x;
      const bOverflow = rawBx - b.x;
      if (aOverflow !== 0) {
        b.x = Math.max(-this.stageHalfWidth, Math.min(this.stageHalfWidth, b.x - aOverflow));
      } else if (bOverflow !== 0) {
        a.x = Math.max(-this.stageHalfWidth, Math.min(this.stageHalfWidth, a.x - bOverflow));
      }
    }
  }

  public getHurtbox(f: FighterRuntime): CollisionRect {
    const hs = f.config.heightScale;
    const bs = f.config.bulkScale;
    const halfW = 30 * bs;
    const crouching =
      f.action === 'crouch' || f.action === 'crouch_light' || f.action === 'crouch_heavy';
    const height = (crouching ? 78 : 122) * hs;
    return {
      left: f.x - halfW,
      right: f.x + halfW,
      bottom: f.y,
      top: f.y + height,
    };
  }

  public checkMeleeHit(
    attacker: FighterRuntime,
    defender: FighterRuntime,
    spec: AttackSpec
  ): HitCheckResult {
    const reach = spec.reach * attacker.config.stats.range * attacker.rangeMultiplier;
    const dist = (defender.x - attacker.x) * attacker.facing;
    const horizontalHit = dist >= spec.rangeMin && dist <= reach;

    const dy = Math.abs(attacker.y - defender.y);
    const verticalHit = dy <= 118;

    // Crouching ducks cleanly beneath standing high attacks
    const defenderCrouching =
      defender.action === 'crouch' ||
      defender.action === 'crouch_light' ||
      defender.action === 'crouch_heavy';
    const duckedHigh = defenderCrouching && spec.height === 'high';

    const dir = defender.x >= attacker.x ? 1 : -1;
    return {
      connected: horizontalHit && verticalHit && !duckedHigh,
      distance: dist,
      contactX: (attacker.x + defender.x) * 0.5 + dir * 16,
      contactY: 66 + defender.y * 0.5,
    };
  }

  public checkProjectileHit(proj: Projectile, defender: FighterRuntime): boolean {
    if (proj.hit || proj.ownerSide === defender.side) return false;
    const dx = Math.abs(proj.x - defender.x);
    if (dx > proj.width * 0.55 + 26) return false;

    const dy = Math.abs(proj.y - (defender.y + 56));
    return dy < proj.height * 0.55 + 54;
  }
}
