import { FighterAction } from '../types';
import { CombatCalculationInput, CombatCalculationOutput } from './interfaces';

const ATTACK_SET: ReadonlySet<FighterAction> = new Set([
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
 * Combat math and state-rule engine:
 * - Counter hit detection & multipliers
 * - Critical hit probability & damage scaling
 * - Combo damage proration
 * - Guard-break (low attacks vs standing block)
 * - Perfect parry timing window check
 */
export class CombatSystem {
  public readonly counterMultiplier = 1.22;
  public readonly critMultiplier = 1.45;
  public readonly baseParryWindow = 0.24;
  public readonly ironWillParryWindow = 0.32;

  public isAttackingAction(action: FighterAction): boolean {
    return ATTACK_SET.has(action);
  }

  public isPerfectParry(
    isBlocked: boolean,
    globalTime: number,
    blockStartTime: number,
    hasIronWill: boolean
  ): boolean {
    if (!isBlocked) return false;
    const windowSec = hasIronWill ? this.ironWillParryWindow : this.baseParryWindow;
    return globalTime - blockStartTime <= windowSec;
  }

  public calculateCritChance(
    isHeavy: boolean,
    isCounterHit: boolean,
    attackSpeedMultiplier: number
  ): number {
    const raw =
      (isHeavy ? 0.16 : 0.08) +
      (isCounterHit ? 0.14 : 0) +
      Math.max(0, attackSpeedMultiplier - 1) * 0.12;
    return Math.min(0.4, Math.max(0.05, raw));
  }

  public calculateDamage(input: CombatCalculationInput): CombatCalculationOutput {
    const isGuardBreak = input.isBlocked && input.attackHeight === 'low';
    const effectiveBlocked = input.isBlocked && !isGuardBreak;

    if (effectiveBlocked) {
      return {
        finalDamage: Math.max(0.5, input.chipDamage * input.attackerPower),
        isGuardBreak: false,
        critMultiplier: 1,
        counterMultiplier: 1,
        comboScale: 1,
      };
    }

    // Gentle combo proration keeps long strings rewarding without unfair one-touch KOs
    const comboScale = Math.max(0.55, 1 - Math.max(0, input.defenderComboCount - 1) * 0.08);
    const counterMult = input.isCounterHit ? this.counterMultiplier : 1;
    const critMult = input.isCriticalHit ? this.critMultiplier : 1;
    const defenseFactor = Math.max(0.32, 1 - Math.min(0.62, input.defenderDefense));

    const finalDamage =
      Math.max(
        1,
        input.baseDamage *
          input.attackerPower *
          comboScale *
          counterMult *
          critMult *
          defenseFactor
      );

    return {
      finalDamage,
      isGuardBreak,
      critMultiplier: critMult,
      counterMultiplier: counterMult,
      comboScale,
    };
  }
}
