import {
  ArenaConfig,
  FighterRuntime,
  FloatingCallout,
  HeadgearKind,
  Particle,
  PoseSnapshot,
  Projectile,
  WeaponKind,
} from './types';

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function blendPose(from: PoseSnapshot, to: PoseSnapshot, t: number): PoseSnapshot {
  const k = Math.max(0, Math.min(1, t));
  return {
    hipY: lerp(from.hipY, to.hipY, k),
    torsoAngle: lerp(from.torsoAngle, to.torsoAngle, k),
    headAngle: lerp(from.headAngle, to.headAngle, k),
    fThigh: lerp(from.fThigh, to.fThigh, k),
    fShin: lerp(from.fShin, to.fShin, k),
    bThigh: lerp(from.bThigh, to.bThigh, k),
    bShin: lerp(from.bShin, to.bShin, k),
    fUpperArm: lerp(from.fUpperArm, to.fUpperArm, k),
    fForearm: lerp(from.fForearm, to.fForearm, k),
    bUpperArm: lerp(from.bUpperArm, to.bUpperArm, k),
    bForearm: lerp(from.bForearm, to.bForearm, k),
    weaponAngle: lerp(from.weaponAngle, to.weaponAngle, k),
    weaponHand: to.weaponHand,
    leanX: lerp(from.leanX, to.leanX, k),
  };
}

export function updateFighterPose(f: FighterRuntime, time: number, dt: number): void {
  const target = computePose(f, time);
  if (!f.poseState) {
    f.poseState = { ...target };
    return;
  }
  const fastState =
    f.action === 'hitstun' ||
    f.action === 'parry_stun' ||
    f.action === 'blockstun' ||
    f.action === 'light1' ||
    f.action === 'light2' ||
    f.action === 'light3' ||
    f.action === 'heavy' ||
    f.action === 'kick' ||
    f.action === 'heavy_kick' ||
    f.action === 'air_kick' ||
    f.action === 'air_light' ||
    f.action === 'air_heavy' ||
    f.action === 'crouch_light' ||
    f.action === 'crouch_heavy' ||
    f.action === 'special' ||
    f.action === 'land';
  const rate = fastState ? 30 : 15;
  f.poseState = blendPose(f.poseState, target, 1 - Math.exp(-rate * dt));
}

function computePose(f: FighterRuntime, time: number): PoseSnapshot {
  const breathe = Math.sin(time * 3.4 + (f.side === 'player' ? 0 : 1.7));
  const t = f.actionTime;

  const weap = f.config.weapon;
  const base: PoseSnapshot = {
    hipY: -56 + breathe * 1.8,
    torsoAngle:
      weap === 'twin_sai' || weap === 'chakram'
        ? 0.22 + breathe * 0.025
        : weap === 'halberd' || weap === 'eclipse_blade' || weap === 'war_axe'
        ? 0.06 + breathe * 0.015
        : 0.12 + breathe * 0.02,
    headAngle: weap === 'twin_sai' || weap === 'chakram' ? -0.14 : -0.05,
    fThigh: weap === 'twin_sai' || weap === 'chakram' ? 0.52 : weap === 'war_axe' ? 0.46 : 0.42,
    fShin: weap === 'twin_sai' || weap === 'chakram' ? -0.58 : -0.45,
    bThigh: -0.48,
    bShin: -0.25,
    fUpperArm:
      weap === 'bo_staff'
        ? 0.85 + breathe * 0.03
        : weap === 'scythe'
        ? 0.38
        : weap === 'chakram'
        ? 0.78 + breathe * 0.04
        : 0.65 + breathe * 0.04,
    fForearm: weap === 'bo_staff' ? 0.52 : weap === 'halberd' || weap === 'war_axe' ? 1.12 : 0.92,
    bUpperArm: weap === 'twin_sai' || weap === 'chakram' ? 0.36 : weap === 'bo_staff' ? 0.2 : -0.15,
    bForearm: weap === 'twin_sai' || weap === 'chakram' ? 0.95 : 0.55,
    weaponAngle:
      weap === 'katana'
        ? 0.32
        : weap === 'bo_staff'
        ? -0.25
        : weap === 'halberd'
        ? 0.68
        : weap === 'war_axe'
        ? 0.56
        : weap === 'scythe'
        ? 0.92
        : weap === 'chakram'
        ? 0.1 + breathe * 0.08
        : 0.35,
    weaponHand: 'front',
    leanX: weap === 'twin_sai' || weap === 'chakram' ? 3 : 0,
  };

  switch (f.action) {
    case 'walk_fwd': {
      const c = time * 11;
      return {
        ...base,
        hipY: -55 + Math.abs(Math.sin(c)) * -4,
        torsoAngle: 0.22,
        fThigh: Math.sin(c) * 0.55 + 0.1,
        fShin: -Math.max(0.1, Math.cos(c) * 0.6),
        bThigh: -Math.sin(c) * 0.55 - 0.1,
        bShin: -Math.max(0.1, -Math.cos(c) * 0.6),
        fUpperArm: 0.72 + Math.cos(c) * 0.14,
        fForearm: 0.85,
        bUpperArm: -0.2 - Math.cos(c) * 0.18,
        bForearm: 0.6,
        weaponAngle: 0.25,
      };
    }
    case 'walk_back': {
      const c = time * 9.5;
      return {
        ...base,
        hipY: -55 + Math.abs(Math.sin(c)) * -3,
        torsoAngle: 0.02,
        fThigh: -Math.sin(c) * 0.48 + 0.12,
        fShin: -Math.max(0.12, -Math.cos(c) * 0.5),
        bThigh: Math.sin(c) * 0.48 - 0.12,
        bShin: -Math.max(0.12, Math.cos(c) * 0.5),
        fUpperArm: 0.55,
        fForearm: 1.0,
        bUpperArm: -0.25,
        bForearm: 0.45,
        weaponAngle: 0.55,
      };
    }
    case 'run': {
      const c = time * 16.5;
      return {
        ...base,
        hipY: -51 + Math.abs(Math.sin(c)) * -7,
        torsoAngle: 0.46,
        leanX: 8,
        fThigh: Math.sin(c) * 0.85 + 0.18,
        fShin: -Math.max(0.15, Math.cos(c) * 0.85),
        bThigh: -Math.sin(c) * 0.85 - 0.08,
        bShin: -Math.max(0.15, -Math.cos(c) * 0.85),
        fUpperArm: -0.65,
        fForearm: -0.25,
        bUpperArm: 0.25 + Math.cos(c) * 0.3,
        bForearm: 0.75,
        weaponAngle: -0.35,
      };
    }
    case 'jump': {
      return {
        ...base,
        hipY: -58,
        torsoAngle: 0.3,
        fThigh: 1.02,
        fShin: -1.38,
        bThigh: -0.45,
        bShin: -1.05,
        fUpperArm: 1.2,
        fForearm: 0.92,
        bUpperArm: -0.52,
        bForearm: 0.42,
        weaponAngle: 0.08,
      };
    }
    case 'fall': {
      return {
        ...base,
        hipY: -55,
        torsoAngle: 0.05,
        headAngle: 0.08,
        fThigh: 0.52,
        fShin: -0.62,
        bThigh: -0.22,
        bShin: -0.78,
        fUpperArm: 0.72,
        fForearm: 0.85,
        bUpperArm: -0.82,
        bForearm: 0.3,
        weaponAngle: 0.25,
      };
    }
    case 'land': {
      const squash = Math.sin(Math.min(1, t / 0.14) * Math.PI);
      return {
        ...base,
        hipY: lerp(-54, -39, squash),
        torsoAngle: lerp(0.14, 0.34, squash),
        fThigh: lerp(0.45, 1.05, squash),
        fShin: lerp(-0.5, -1.42, squash),
        bThigh: lerp(-0.4, 0.65, squash),
        bShin: lerp(-0.3, -1.35, squash),
        fUpperArm: lerp(0.65, 0.48, squash),
        fForearm: 0.98,
        bUpperArm: -0.25,
        bForearm: 0.68,
        weaponAngle: 0.4,
      };
    }
    case 'crouch':
      return {
        ...base,
        hipY: -34,
        torsoAngle: 0.38,
        headAngle: -0.22,
        fThigh: 1.25,
        fShin: -1.75,
        bThigh: 0.85,
        bShin: -1.8,
        fUpperArm: 0.75,
        fForearm: 1.05,
        bUpperArm: 0.2,
        bForearm: 0.85,
        weaponAngle: 0.2,
      };
    case 'dodge': {
      const p = Math.sin(Math.min(1, t / 0.26) * Math.PI);
      return {
        ...base,
        hipY: lerp(-46, -34, p),
        torsoAngle: lerp(0.32, 0.72, p),
        headAngle: lerp(-0.18, -0.45, p),
        leanX: lerp(6, 18, p),
        fThigh: lerp(0.75, 1.32, p),
        fShin: lerp(-0.8, -1.35, p),
        bThigh: lerp(-0.65, -1.15, p),
        bShin: lerp(-0.2, -0.62, p),
        fUpperArm: lerp(-0.25, -0.92, p),
        fForearm: 0.55,
        bUpperArm: lerp(0.35, 0.9, p),
        bForearm: 0.45,
        weaponAngle: -0.85,
      };
    }
    case 'block':
      return {
        ...base,
        hipY: -50,
        torsoAngle: -0.08,
        leanX: -4,
        fThigh: 0.55,
        fShin: -0.55,
        bThigh: -0.65,
        bShin: -0.35,
        fUpperArm: 1.05,
        fForearm: 1.55,
        bUpperArm: 0.85,
        bForearm: 1.35,
        weaponAngle: 1.15,
      };
    case 'light1': {
      const p = Math.min(1, t / 0.28);
      const swing = p < 0.3 ? lerp(0.2, -0.55, p / 0.3) : p < 0.58 ? lerp(-0.55, 1.55, (p - 0.3) / 0.28) : lerp(1.55, 0.75, (p - 0.58) / 0.42);
      return {
        ...base,
        hipY: -54,
        torsoAngle: p < 0.3 ? -0.1 : 0.38,
        leanX: p < 0.3 ? -5 : 10,
        fThigh: 0.65,
        fShin: -0.6,
        bThigh: -0.7,
        bShin: -0.22,
        fUpperArm: swing,
        fForearm: swing > 0.8 ? 0.12 : 0.8,
        bUpperArm: -0.45,
        bForearm: 0.4,
        weaponAngle: p < 0.3 ? -0.45 : 0.2,
      };
    }
    case 'light2': {
      const p = Math.min(1, t / 0.31);
      const swing = p < 0.28 ? lerp(0.9, 1.85, p / 0.28) : p < 0.58 ? lerp(1.85, 0.15, (p - 0.28) / 0.3) : lerp(0.15, 0.65, (p - 0.58) / 0.42);
      return {
        ...base,
        hipY: -53,
        torsoAngle: 0.44,
        leanX: 12,
        fThigh: 0.75,
        fShin: -0.65,
        bThigh: -0.78,
        bShin: -0.18,
        fUpperArm: swing,
        fForearm: 0.18,
        bUpperArm: -0.7,
        bForearm: 0.3,
        weaponAngle: 0.05,
      };
    }
    case 'light3': {
      const p = Math.min(1, t / 0.42);
      const thrust = p < 0.32 ? lerp(0.4, -0.75, p / 0.32) : p < 0.56 ? lerp(-0.75, 1.62, (p - 0.32) / 0.24) : lerp(1.62, 0.7, (p - 0.56) / 0.44);
      return {
        ...base,
        hipY: -50,
        torsoAngle: p < 0.32 ? -0.22 : 0.56,
        leanX: p < 0.32 ? -9 : 16,
        fThigh: 0.88,
        fShin: -0.78,
        bThigh: -0.92,
        bShin: -0.1,
        fUpperArm: thrust,
        fForearm: 0.06,
        bUpperArm: -0.82,
        bForearm: 0.4,
        weaponAngle: 0.0,
      };
    }
    case 'air_light': {
      const p = Math.min(1, t / 0.28);
      return {
        ...base,
        hipY: -56,
        torsoAngle: 0.38,
        fThigh: 0.9,
        fShin: -1.1,
        bThigh: -0.5,
        bShin: -0.9,
        fUpperArm: lerp(-0.6, 1.55, Math.min(1, p * 2.2)),
        fForearm: 0.15,
        bUpperArm: -0.6,
        bForearm: 0.5,
        weaponAngle: 0.15,
      };
    }
    case 'crouch_light': {
      const p = Math.min(1, t / 0.3);
      return {
        ...base,
        hipY: -34,
        torsoAngle: 0.12,
        fThigh: p < 0.3 ? 0.9 : 1.55,
        fShin: p < 0.3 ? -1.4 : -0.05,
        bThigh: 0.75,
        bShin: -1.75,
        fUpperArm: 0.2,
        fForearm: 0.8,
        bUpperArm: -0.35,
        bForearm: 0.45,
        weaponAngle: 0.6,
      };
    }
    case 'heavy': {
      const p = Math.min(1, t / 0.64);
      const swing =
        p < 0.42
          ? lerp(0.5, -1.65, p / 0.42)
          : p < 0.62
          ? lerp(-1.65, 1.72, (p - 0.42) / 0.2)
          : lerp(1.72, 0.72, (p - 0.62) / 0.38);
      return {
        ...base,
        hipY: p < 0.42 ? -58 : -48,
        torsoAngle: p < 0.42 ? -0.36 : 0.58,
        leanX: p < 0.42 ? -10 : 18,
        fThigh: p < 0.42 ? 0.35 : 0.92,
        fShin: -0.7,
        bThigh: -0.82,
        bShin: -0.15,
        fUpperArm: swing,
        fForearm: 0.14,
        bUpperArm: swing * 0.75,
        bForearm: 0.25,
        weaponAngle: p < 0.42 ? -0.3 : 0.25,
      };
    }
    case 'air_heavy': {
      const p = Math.min(1, t / 0.42);
      return {
        ...base,
        hipY: -54,
        torsoAngle: 0.52,
        fThigh: 0.7,
        fShin: -0.8,
        bThigh: -0.6,
        bShin: -0.75,
        fUpperArm: lerp(-1.4, 2.05, Math.min(1, p * 2)),
        fForearm: 0.1,
        bUpperArm: -0.8,
        bForearm: 0.2,
        weaponAngle: 0.2,
      };
    }
    case 'crouch_heavy': {
      const p = Math.min(1, t / 0.5);
      return {
        ...base,
        hipY: -31,
        torsoAngle: -0.15,
        fThigh: p < 0.35 ? 1.15 : 1.72,
        fShin: p < 0.35 ? -1.6 : 0.05,
        bThigh: 0.9,
        bShin: -1.8,
        fUpperArm: p < 0.35 ? -0.2 : 1.1,
        fForearm: 0.35,
        bUpperArm: -0.5,
        bForearm: 0.3,
        weaponAngle: 0.18,
      };
    }
    case 'kick': {
      const p = Math.min(1, t / 0.34);
      const extend = p < 0.28 ? p / 0.28 : p < 0.62 ? 1 : 1 - (p - 0.62) / 0.38;
      return {
        ...base,
        hipY: -55,
        torsoAngle: lerp(0.05, -0.34, extend),
        leanX: lerp(0, -6, extend),
        fThigh: lerp(0.42, 1.56, extend),
        fShin: lerp(-0.52, -0.05, extend),
        bThigh: lerp(-0.42, -0.22, extend),
        bShin: lerp(-0.22, -0.12, extend),
        fUpperArm: lerp(0.6, -0.55, extend),
        fForearm: 0.65,
        bUpperArm: lerp(-0.35, 0.72, extend),
        bForearm: 0.45,
        weaponAngle: -0.4,
      };
    }
    case 'heavy_kick': {
      const p = Math.min(1, t / 0.5);
      const snap = p < 0.34 ? lerp(0, -0.5, p / 0.34) : p < 0.62 ? lerp(-0.5, 1.0, (p - 0.34) / 0.28) : lerp(1.0, 0, (p - 0.62) / 0.38);
      return {
        ...base,
        hipY: -58 + Math.max(0, snap) * -4,
        torsoAngle: lerp(0.1, -0.62, Math.max(0, snap)),
        leanX: lerp(0, 8, Math.max(0, snap)),
        fThigh: lerp(0.35, 1.98, Math.max(0, snap)),
        fShin: lerp(-0.8, 0.04, Math.max(0, snap)),
        bThigh: lerp(-0.55, -0.28, Math.max(0, snap)),
        bShin: -0.14,
        fUpperArm: lerp(0.55, -0.85, Math.max(0, snap)),
        fForearm: 0.4,
        bUpperArm: lerp(-0.45, 0.95, Math.max(0, snap)),
        bForearm: 0.3,
        weaponAngle: -0.65,
      };
    }
    case 'air_kick': {
      const p = Math.min(1, t / 0.36);
      const ext = Math.min(1, p * 2.4);
      return {
        ...base,
        hipY: -54,
        torsoAngle: lerp(-0.2, -1.18, ext),
        headAngle: 0.35,
        leanX: lerp(0, -8, ext),
        fThigh: lerp(0.65, 1.72, ext),
        fShin: lerp(-1.1, 0.05, ext),
        bThigh: lerp(-0.5, -0.95, ext),
        bShin: -1.15,
        fUpperArm: -0.55,
        fForearm: 0.4,
        bUpperArm: -1.2,
        bForearm: 0.25,
        weaponAngle: -0.5,
      };
    }
    case 'special': {
      const p = Math.min(1, t / 0.72);
      const raised = p < 0.38;
      return {
        ...base,
        hipY: raised ? -60 : -50,
        torsoAngle: raised ? -0.25 : 0.52,
        leanX: raised ? -6 : 16,
        fThigh: raised ? 0.55 : 0.92,
        fShin: -0.65,
        bThigh: raised ? -0.5 : -0.85,
        bShin: -0.2,
        fUpperArm: raised ? -1.8 : 1.55,
        fForearm: 0.12,
        bUpperArm: raised ? -1.4 : -0.65,
        bForearm: 0.22,
        weaponAngle: raised ? -0.25 : 0.05,
      };
    }
    case 'hitstun':
      return {
        ...base,
        hipY: -53,
        torsoAngle: -0.45,
        headAngle: -0.42,
        leanX: -9,
        fThigh: 0.25,
        fShin: -0.4,
        bThigh: -0.65,
        bShin: -0.4,
        fUpperArm: -0.25,
        fForearm: 0.5,
        bUpperArm: -0.8,
        bForearm: 0.3,
        weaponAngle: -0.4,
      };
    case 'blockstun':
      return {
        ...base,
        hipY: -49,
        torsoAngle: -0.22,
        leanX: -7,
        fThigh: 0.65,
        fShin: -0.65,
        bThigh: -0.75,
        bShin: -0.35,
        fUpperArm: 0.95,
        fForearm: 1.5,
        bUpperArm: 0.78,
        bForearm: 1.28,
        weaponAngle: 1.18,
      };
    case 'parry_stun':
      return {
        ...base,
        hipY: -54,
        torsoAngle: -0.62,
        headAngle: -0.48,
        leanX: -12,
        fThigh: 0.15,
        fShin: -0.35,
        bThigh: -0.75,
        bShin: -0.42,
        fUpperArm: -1.1,
        fForearm: 0.2,
        bUpperArm: -1.25,
        bForearm: 0.25,
        weaponAngle: -0.65,
      };
    case 'knockdown': {
      const p = Math.min(1, t / 0.32);
      return {
        ...base,
        hipY: lerp(-46, -12, p),
        torsoAngle: lerp(-0.5, -1.52, p),
        headAngle: -0.2,
        fThigh: lerp(0.5, -1.2, p),
        fShin: lerp(-0.5, -0.3, p),
        bThigh: lerp(-0.3, -1.5, p),
        bShin: -0.15,
        fUpperArm: lerp(-0.6, -1.45, p),
        fForearm: -0.2,
        bUpperArm: -1.7,
        bForearm: -0.3,
        weaponAngle: 0.1,
      };
    }
    case 'getup': {
      const p = Math.min(1, t / 0.34);
      return {
        ...base,
        hipY: lerp(-16, -54, p),
        torsoAngle: lerp(-1.2, 0.14, p),
        fThigh: lerp(-1.0, 0.42, p),
        fShin: lerp(-0.6, -0.45, p),
        bThigh: lerp(-1.2, -0.48, p),
        bShin: lerp(-0.5, -0.25, p),
        fUpperArm: lerp(-0.9, 0.65, p),
        fForearm: 0.85,
        bUpperArm: -0.2,
        bForearm: 0.55,
        weaponAngle: 0.3,
      };
    }
    case 'victory':
      return {
        ...base,
        hipY: -56 + breathe * 1.5,
        torsoAngle: -0.04,
        fThigh: 0.35,
        fShin: -0.25,
        bThigh: -0.35,
        bShin: -0.15,
        fUpperArm: -0.2 + Math.sin(time * 2) * 0.05,
        fForearm: 0.4,
        bUpperArm: -1.45,
        bForearm: -0.25,
        weaponAngle: 0.4,
      };
    case 'defeat':
      return {
        ...base,
        hipY: -12,
        torsoAngle: -1.52,
        fThigh: -1.35,
        fShin: -0.2,
        bThigh: -1.55,
        bShin: -0.1,
        fUpperArm: -1.65,
        fForearm: -0.1,
        bUpperArm: -1.2,
        bForearm: -0.4,
        weaponAngle: 0.6,
      };
    default:
      return base;
  }
}

function drawLimb(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  w1: number,
  w2: number,
  color: string,
  rimColor?: string,
  bulge = 0.22
): void {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const mx = x1 + dx * 0.36;
  const my = y1 + dy * 0.36;
  const midW = Math.max(w1, w2) * (0.5 + bulge * 0.35);

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1 + nx * w1 * 0.5, y1 + ny * w1 * 0.5);
  ctx.quadraticCurveTo(mx + nx * midW, my + ny * midW, x2 + nx * w2 * 0.5, y2 + ny * w2 * 0.5);
  ctx.lineTo(x2 - nx * w2 * 0.5, y2 - ny * w2 * 0.5);
  ctx.quadraticCurveTo(mx - nx * midW, my - ny * midW, x1 - nx * w1 * 0.5, y1 - ny * w1 * 0.5);
  ctx.closePath();
  ctx.fill();

  // Joint roundness
  ctx.beginPath();
  ctx.arc(x1, y1, w1 * 0.49, 0, Math.PI * 2);
  ctx.arc(x2, y2, w2 * 0.49, 0, Math.PI * 2);
  ctx.fill();

  if (rimColor) {
    ctx.strokeStyle = rimColor;
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.moveTo(x1 - nx * w1 * 0.47, y1 - ny * w1 * 0.47);
    ctx.quadraticCurveTo(
      mx - nx * midW * 0.96,
      my - ny * midW * 0.96,
      x2 - nx * w2 * 0.47,
      y2 - ny * w2 * 0.47
    );
    ctx.stroke();
  }
}

function drawHeadgear(
  ctx: CanvasRenderingContext2D,
  kind: HeadgearKind,
  silhouette: string,
  accent: string,
  eyeColor: string,
  helmetTag?: string
): void {
  // Base head silhouette
  ctx.fillStyle = silhouette;
  ctx.beginPath();
  ctx.ellipse(0, -10, 10.5, 11.8, 0, 0, Math.PI * 2);
  ctx.fill();

  const effectiveKind =
    helmetTag === 'oni_crest'
      ? 'horned_cowl'
      : helmetTag === 'frost_crown'
      ? 'eclipse_crown'
      : helmetTag === 'iron_mask'
      ? 'iron_helm'
      : kind;

  switch (effectiveKind) {
    case 'conical_hat':
      ctx.fillStyle = silhouette;
      ctx.beginPath();
      ctx.moveTo(-29, -15);
      ctx.quadraticCurveTo(0, -24, 29, -15);
      ctx.lineTo(0, -32);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-27, -15.5);
      ctx.quadraticCurveTo(0, -22, 27, -15.5);
      ctx.stroke();
      break;
    case 'ninja_mask':
      ctx.fillStyle = silhouette;
      ctx.beginPath();
      ctx.moveTo(-6, -18);
      ctx.quadraticCurveTo(-18, -22, -22, -10);
      ctx.lineTo(-10, -8);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-10, -16);
      ctx.lineTo(10, -15);
      ctx.stroke();
      break;
    case 'iron_helm':
      ctx.fillStyle = silhouette;
      // Layered kabuto neck guard (shikoro)
      ctx.beginPath();
      ctx.moveTo(-16, -6);
      ctx.quadraticCurveTo(-15, -18, 0, -24);
      ctx.quadraticCurveTo(14, -18, 13, -7);
      ctx.lineTo(10, -10);
      ctx.lineTo(-15, -2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = hexToRgba(accent, 0.72);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-14, -6);
      ctx.quadraticCurveTo(-10, -19, 4, -22);
      ctx.stroke();
      // Gleaming samurai crescent maedate crest
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.moveTo(4, -21);
      ctx.quadraticCurveTo(16, -34, 21, -40);
      ctx.quadraticCurveTo(10, -27, 2, -19);
      ctx.quadraticCurveTo(-6, -28, -14, -36);
      ctx.quadraticCurveTo(-3, -24, 4, -21);
      ctx.closePath();
      ctx.fill();
      break;
    case 'monk_hood':
      ctx.fillStyle = silhouette;
      ctx.beginPath();
      ctx.moveTo(-15, -3);
      ctx.quadraticCurveTo(-15, -29, 3, -25);
      ctx.quadraticCurveTo(15, -20, 12, -8);
      ctx.lineTo(6, -12);
      ctx.lineTo(-11, -2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-13, -8);
      ctx.quadraticCurveTo(0, -26, 11.5, -13);
      ctx.stroke();
      break;
    case 'horned_cowl':
      ctx.fillStyle = silhouette;
      ctx.beginPath();
      ctx.moveTo(-8, -18);
      ctx.quadraticCurveTo(-22, -32, -13, -44);
      ctx.quadraticCurveTo(-5, -29, -2, -20);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(4, -19);
      ctx.quadraticCurveTo(19, -35, 19, -46);
      ctx.quadraticCurveTo(9, -29, 9, -18);
      ctx.closePath();
      ctx.fill();
      // Always highlight sweeping horned silhouette ridges in faction accent
      ctx.strokeStyle = hexToRgba(accent, 0.85);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(6, -21);
      ctx.quadraticCurveTo(15, -33, 18, -43);
      ctx.moveTo(-5, -21);
      ctx.quadraticCurveTo(-14, -31, -12, -41);
      ctx.stroke();
      break;
    case 'eclipse_crown':
      ctx.fillStyle = silhouette;
      const spikes = [-12, -6, 0, 6, 12];
      spikes.forEach((sx, idx) => {
        const h = idx === 2 ? 44 : idx % 2 === 1 ? 35 : 28;
        ctx.beginPath();
        ctx.moveTo(sx - 3.6, -18);
        ctx.lineTo(sx, -h);
        ctx.lineTo(sx + 3.6, -18);
        ctx.closePath();
        ctx.fill();
      });
      // Floating eclipse / frost halo behind crown
      ctx.strokeStyle = helmetTag === 'frost_crown' ? '#8ce9ff' : accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, -23, 20, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = hexToRgba('#ffffff', 0.45);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(0, -23, 24, -Math.PI * 0.8, Math.PI * 0.35);
      ctx.stroke();
      break;
  }

  // Piercing expressive glowing eye slits with angular shadow warrior brow
  ctx.fillStyle = eyeColor;
  ctx.shadowColor = eyeColor;
  ctx.shadowBlur = 11;
  ctx.beginPath();
  ctx.moveTo(1.8, -12.8);
  ctx.lineTo(9.2, -10.8);
  ctx.lineTo(5.6, -9.2);
  ctx.lineTo(1.2, -11.0);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(5.8, -11.4, 2.2, 1.0, -0.15, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.shadowBlur = 0;
}

function drawWeapon(
  ctx: CanvasRenderingContext2D,
  kind: WeaponKind,
  silhouette: string,
  accent: string,
  glow: string,
  specialPulse: number
): { tipX: number; tipY: number } {
  const edge = specialPulse > 0 ? glow : accent;
  ctx.save();
  switch (kind) {
    case 'katana': {
      // Hilt
      ctx.fillStyle = silhouette;
      ctx.fillRect(-16, -2.5, 18, 5);
      // Tsuba guard
      ctx.fillStyle = accent;
      ctx.fillRect(1, -7, 3.5, 14);
      // Curved blade
      ctx.fillStyle = silhouette;
      ctx.beginPath();
      ctx.moveTo(4, -3);
      ctx.quadraticCurveTo(44, -6, 78, -10);
      ctx.lineTo(74, -2);
      ctx.quadraticCurveTo(42, 2, 4, 2.5);
      ctx.closePath();
      ctx.fill();
      // Gleaming edge
      ctx.strokeStyle = edge;
      ctx.lineWidth = specialPulse > 0 ? 2.4 : 1.5;
      ctx.beginPath();
      ctx.moveTo(4, 2.3);
      ctx.quadraticCurveTo(42, 2, 74, -2);
      ctx.lineTo(78, -10);
      ctx.stroke();
      ctx.restore();
      return { tipX: 78, tipY: -10 };
    }
    case 'twin_sai': {
      ctx.fillStyle = silhouette;
      ctx.fillRect(-10, -2, 12, 4);
      // Center prong
      ctx.fillRect(2, -1.8, 38, 3.6);
      // Guard prongs
      ctx.beginPath();
      ctx.moveTo(2, -2);
      ctx.quadraticCurveTo(10, -14, 19, -9);
      ctx.moveTo(2, 2);
      ctx.quadraticCurveTo(10, 14, 19, 9);
      ctx.strokeStyle = edge;
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.strokeStyle = edge;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(4, 1.5);
      ctx.lineTo(40, 0);
      ctx.stroke();
      ctx.restore();
      return { tipX: 40, tipY: 0 };
    }
    case 'halberd': {
      ctx.fillStyle = silhouette;
      ctx.fillRect(-26, -2.8, 122, 5.6);
      // Heavy axe blade
      ctx.beginPath();
      ctx.moveTo(64, -2);
      ctx.quadraticCurveTo(72, 24, 92, 20);
      ctx.quadraticCurveTo(86, 4, 88, -2);
      ctx.closePath();
      ctx.fill();
      // Spear tip
      ctx.beginPath();
      ctx.moveTo(90, -5);
      ctx.lineTo(116, 0);
      ctx.lineTo(90, 5);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = edge;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(66, 4);
      ctx.quadraticCurveTo(72, 24, 92, 20);
      ctx.moveTo(90, 5);
      ctx.lineTo(116, 0);
      ctx.stroke();
      ctx.restore();
      return { tipX: 116, tipY: 0 };
    }
    case 'bo_staff': {
      ctx.fillStyle = silhouette;
      ctx.fillRect(-46, -3.5, 134, 7);
      // Glowing wrapped tips
      ctx.fillStyle = edge;
      ctx.fillRect(-46, -4, 14, 8);
      ctx.fillRect(74, -4, 14, 8);
      ctx.strokeStyle = glow;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-40, 0);
      ctx.lineTo(84, 0);
      ctx.stroke();
      ctx.restore();
      return { tipX: 88, tipY: 0 };
    }
    case 'scythe': {
      ctx.fillStyle = silhouette;
      ctx.fillRect(-24, -2.8, 118, 5.6);
      // Sweeping reaping blade
      ctx.beginPath();
      ctx.moveTo(88, -2);
      ctx.quadraticCurveTo(100, 32, 48, 50);
      ctx.quadraticCurveTo(76, 26, 76, 2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = edge;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(88, 0);
      ctx.quadraticCurveTo(100, 32, 48, 50);
      ctx.stroke();
      ctx.restore();
      return { tipX: 90, tipY: 22 };
    }
    case 'eclipse_blade': {
      // Ornate greatsword with glowing fuller
      ctx.fillStyle = silhouette;
      ctx.fillRect(-22, -3.5, 24, 7);
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.moveTo(-2, -13);
      ctx.lineTo(8, 0);
      ctx.lineTo(-2, 13);
      ctx.lineTo(-8, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = silhouette;
      ctx.beginPath();
      ctx.moveTo(4, -8);
      ctx.lineTo(94, -5);
      ctx.lineTo(114, 0);
      ctx.lineTo(94, 6);
      ctx.lineTo(4, 9);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = edge;
      ctx.lineWidth = specialPulse > 0 ? 3 : 2;
      ctx.beginPath();
      ctx.moveTo(6, -6);
      ctx.lineTo(94, -4);
      ctx.lineTo(114, 0);
      ctx.lineTo(94, 5);
      ctx.lineTo(6, 7);
      ctx.stroke();
      ctx.restore();
      return { tipX: 114, tipY: 0 };
    }
    case 'spear': {
      // Long sleek Japanese yari spear with diamond leaf head
      ctx.fillStyle = silhouette;
      ctx.fillRect(-34, -2.5, 134, 5);
      // Tassel accent near collar
      ctx.fillStyle = accent;
      ctx.fillRect(88, -4.5, 6, 9);
      ctx.beginPath();
      ctx.moveTo(96, -5.5);
      ctx.lineTo(132, 0);
      ctx.lineTo(96, 5.5);
      ctx.lineTo(100, 0);
      ctx.closePath();
      ctx.fillStyle = silhouette;
      ctx.fill();
      ctx.strokeStyle = edge;
      ctx.lineWidth = specialPulse > 0 ? 2.8 : 1.8;
      ctx.stroke();
      ctx.restore();
      return { tipX: 132, tipY: 0 };
    }
    case 'naginata': {
      // Graceful curved polearm blade
      ctx.fillStyle = silhouette;
      ctx.fillRect(-30, -2.8, 108, 5.6);
      ctx.fillStyle = accent;
      ctx.fillRect(72, -5.5, 6, 11);
      ctx.fillStyle = silhouette;
      ctx.beginPath();
      ctx.moveTo(76, -3);
      ctx.quadraticCurveTo(102, -5, 128, -17);
      ctx.quadraticCurveTo(118, 4, 80, 6);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = edge;
      ctx.lineWidth = specialPulse > 0 ? 2.8 : 1.9;
      ctx.beginPath();
      ctx.moveTo(78, 5);
      ctx.quadraticCurveTo(116, 4, 128, -17);
      ctx.stroke();
      ctx.restore();
      return { tipX: 128, tipY: -16 };
    }
    case 'short_blade': {
      // Fast shinobi tanto / wakizashi straight blade
      ctx.fillStyle = silhouette;
      ctx.fillRect(-14, -2.4, 16, 4.8);
      ctx.fillStyle = accent;
      ctx.fillRect(1, -6.5, 3, 13);
      ctx.fillStyle = silhouette;
      ctx.beginPath();
      ctx.moveTo(4, -3.5);
      ctx.lineTo(44, -2.5);
      ctx.lineTo(54, 0);
      ctx.lineTo(44, 3);
      ctx.lineTo(4, 3.8);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = edge;
      ctx.lineWidth = specialPulse > 0 ? 2.5 : 1.6;
      ctx.beginPath();
      ctx.moveTo(5, 3.4);
      ctx.lineTo(44, 2.8);
      ctx.lineTo(54, 0);
      ctx.stroke();
      ctx.restore();
      return { tipX: 54, tipY: 0 };
    }
    case 'heavy_sword': {
      // Colossal broad cleaving greatsword
      ctx.fillStyle = silhouette;
      ctx.fillRect(-26, -3.8, 28, 7.6);
      ctx.fillStyle = accent;
      ctx.fillRect(0, -15, 7, 30);
      ctx.fillStyle = silhouette;
      ctx.beginPath();
      ctx.moveTo(6, -10.5);
      ctx.lineTo(96, -8.5);
      ctx.lineTo(118, 0);
      ctx.lineTo(96, 8.5);
      ctx.lineTo(6, 10.5);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = edge;
      ctx.lineWidth = specialPulse > 0 ? 3.2 : 2.1;
      ctx.stroke();
      ctx.strokeStyle = glow;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(12, 0);
      ctx.lineTo(92, 0);
      ctx.stroke();
      ctx.restore();
      return { tipX: 118, tipY: 0 };
    }
    case 'chakram': {
      // Gleaming razor war-ring with blazing outer energy rim
      ctx.strokeStyle = silhouette;
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      ctx.arc(28, 0, 26, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = edge;
      ctx.lineWidth = specialPulse > 0 ? 3.6 : 2.2;
      ctx.beginPath();
      ctx.arc(28, 0, 28, -Math.PI * 0.75, Math.PI * 0.75);
      ctx.stroke();
      ctx.strokeStyle = glow;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(28, 0, 22, 0, Math.PI * 2);
      ctx.stroke();
      // Grip wrap
      ctx.fillStyle = accent;
      ctx.fillRect(-4, -3.5, 10, 7);
      ctx.restore();
      return { tipX: 56, tipY: 0 };
    }
    case 'war_axe': {
      // Massive bearded double-edged siege battle axe
      ctx.fillStyle = silhouette;
      ctx.fillRect(-26, -3.5, 114, 7);
      // Heavy curved axe head
      ctx.beginPath();
      ctx.moveTo(60, -3);
      ctx.quadraticCurveTo(68, -32, 92, -34);
      ctx.quadraticCurveTo(106, 0, 92, 34);
      ctx.quadraticCurveTo(68, 32, 60, 3);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = edge;
      ctx.lineWidth = specialPulse > 0 ? 3.2 : 2.2;
      ctx.beginPath();
      ctx.moveTo(92, -34);
      ctx.quadraticCurveTo(108, 0, 92, 34);
      ctx.stroke();
      // Glowing core rune on head
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.moveTo(76, -8);
      ctx.lineTo(86, 0);
      ctx.lineTo(76, 8);
      ctx.lineTo(70, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      return { tipX: 106, tipY: 0 };
    }
  }
}

export function updateFighterCloth(f: FighterRuntime, dt: number, groundWorldY: number, wind: number): void {
  const anchorX = f.x - f.facing * 6;
  const anchorY = groundWorldY - f.y - 84 * f.config.heightScale;

  if (f.cloth.length === 0) return;

  // Pin node 0 to neck/shoulders
  f.cloth[0].x = anchorX;
  f.cloth[0].y = anchorY;

  for (let i = 1; i < f.cloth.length; i++) {
    const n = f.cloth[i];
    const vx = (n.x - n.oldX) * 0.88;
    const vy = (n.y - n.oldY) * 0.88;
    n.oldX = n.x;
    n.oldY = n.y;
    n.x += vx + (-f.facing * 110 + wind) * dt * dt * 10;
    n.y += vy + 360 * dt * dt;
  }

  const segLen = 8.5;
  for (let iter = 0; iter < 4; iter++) {
    f.cloth[0].x = anchorX;
    f.cloth[0].y = anchorY;
    for (let i = 1; i < f.cloth.length; i++) {
      const prev = f.cloth[i - 1];
      const curr = f.cloth[i];
      const dx = curr.x - prev.x;
      const dy = curr.y - prev.y;
      const dist = Math.hypot(dx, dy) || 0.001;
      const diff = (dist - segLen) / dist;
      curr.x -= dx * diff;
      curr.y -= dy * diff;
    }
  }
}

function drawSkeleton(
  ctx: CanvasRenderingContext2D,
  f: FighterRuntime,
  pose: PoseSnapshot,
  silhouette: string,
  rimColor: string | undefined,
  accent: string,
  eyeColor: string,
  drawExtras: boolean,
  time: number
): { handX: number; handY: number; wWorldAngle: number; tipLocal: { tipX: number; tipY: number }; eyeX: number; eyeY: number } {
  const hs = f.config.heightScale;
  const bs = f.config.bulkScale;
  const thighLen = 30 * hs;
  const shinLen = 30 * hs;
  const torsoLen = 40 * hs;
  const upperArmLen = 24 * hs;
  const forearmLen = 23 * hs;

  const hipX = pose.leanX;
  const hipY = pose.hipY * hs;

  const limbPt = (x: number, y: number, ang: number, len: number) => ({
    x: x + Math.sin(ang) * len,
    y: y + Math.cos(ang) * len,
  });

  // Back leg with sculpted pleated hakama trouser volume
  const bKnee = limbPt(hipX - 2, hipY, pose.bThigh, thighLen);
  const bFoot = limbPt(bKnee.x, bKnee.y, pose.bThigh + pose.bShin, shinLen);
  drawLimb(ctx, hipX - 2, hipY, bKnee.x, bKnee.y, 17 * bs, 13 * bs, silhouette, undefined, 0.34);
  drawLimb(ctx, bKnee.x, bKnee.y, bFoot.x, bFoot.y, 12.5 * bs, 7.5 * bs, silhouette, undefined, 0.25);

  // Sculpted ninja/samurai foot tabis
  ctx.fillStyle = silhouette;
  ctx.beginPath();
  ctx.moveTo(bFoot.x - 4, bFoot.y);
  ctx.lineTo(bFoot.x + 12 * bs, bFoot.y + 3);
  ctx.lineTo(bFoot.x + 9 * bs, bFoot.y - 3);
  ctx.closePath();
  ctx.fill();

  // Shoulder position
  const shoulderX = hipX + Math.sin(pose.torsoAngle) * torsoLen;
  const shoulderY = hipY - Math.cos(pose.torsoAngle) * torsoLen;

  // Back arm (muscular shoulder + tapered forearm)
  const bElbow = limbPt(shoulderX - 2, shoulderY + 3, pose.bUpperArm, upperArmLen);
  const bHand = limbPt(bElbow.x, bElbow.y, pose.bUpperArm + pose.bForearm, forearmLen);
  drawLimb(ctx, shoulderX - 2, shoulderY + 3, bElbow.x, bElbow.y, 11.5 * bs, 8.8 * bs, silhouette, undefined, 0.26);
  drawLimb(ctx, bElbow.x, bElbow.y, bHand.x, bHand.y, 9.2 * bs, 6.2 * bs, silhouette, undefined, 0.22);

  // Flowing pleated waist coat-tail / battle skirt behind legs
  if (drawExtras && f.action !== 'defeat' && f.action !== 'knockdown') {
    const sway = -f.facing * (f.vx * 0.03) + Math.sin(time * 5.2 + (f.side === 'player' ? 0 : 2)) * 4.5;
    ctx.fillStyle = silhouette;
    ctx.beginPath();
    ctx.moveTo(hipX - 11 * bs, hipY - 2);
    ctx.quadraticCurveTo(hipX - 18 * bs + sway, hipY + 20 * hs, hipX - 22 * bs + sway * 1.4, hipY + 36 * hs);
    ctx.lineTo(hipX - 4 * bs + sway * 0.5, hipY + 26 * hs);
    ctx.lineTo(hipX + 10 * bs, hipY + 22 * hs);
    ctx.quadraticCurveTo(hipX + 14 * bs, hipY + 10 * hs, hipX + 9 * bs, hipY - 2);
    ctx.closePath();
    ctx.fill();
    if (rimColor) {
      ctx.strokeStyle = rimColor;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(hipX - 11 * bs, hipY - 2);
      ctx.quadraticCurveTo(hipX - 18 * bs + sway, hipY + 20 * hs, hipX - 22 * bs + sway * 1.4, hipY + 36 * hs);
      ctx.stroke();
    }
  }

  // Torso (broad shoulder martial arts silhouette)
  const armorTag = f.equippedArmorTag;
  const torsoBaseW = armorTag === 'obsidian_cuirass' ? 22 * bs : armorTag === 'eclipse_plate' ? 23 * bs : 19 * bs;
  const torsoTopW = armorTag === 'obsidian_cuirass' ? 30 * bs : armorTag === 'eclipse_plate' ? 32 * bs : 27 * bs;
  drawLimb(ctx, hipX, hipY, shoulderX, shoulderY, torsoBaseW, torsoTopW, silhouette, rimColor, 0.28);

  // Subtle glowing armor seam / energy core vein down chest
  if (drawExtras) {
    ctx.save();
    ctx.strokeStyle = hexToRgba(accent, 0.58);
    ctx.lineWidth = f.isBossFighter ? 2 : 1.3;
    ctx.beginPath();
    ctx.moveTo(lerp(hipX, shoulderX, 0.22), lerp(hipY, shoulderY, 0.22));
    ctx.lineTo(lerp(hipX, shoulderX, 0.85), lerp(hipY, shoulderY, 0.85));
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(lerp(hipX, shoulderX, 0.56) - 8 * bs, lerp(hipY, shoulderY, 0.56) - 2);
    ctx.lineTo(lerp(hipX, shoulderX, 0.56) + 8 * bs, lerp(hipY, shoulderY, 0.56) - 2);
    ctx.stroke();
    ctx.restore();
  }

  // Subtle samurai waist scabbard for katana users
  if (drawExtras && f.config.weapon === 'katana') {
    ctx.save();
    ctx.strokeStyle = '#18141a';
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(hipX - 2, hipY - 2);
    ctx.lineTo(hipX - 42 * hs, hipY + 12 * hs);
    ctx.stroke();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(hipX - 38 * hs, hipY + 11 * hs);
    ctx.lineTo(hipX - 43 * hs, hipY + 13 * hs);
    ctx.stroke();
    ctx.restore();
  }

  // Visible shoulder armor pauldrons / chest chevron (default subtle sode shoulder plates on all fighters)
  if (drawExtras) {
    ctx.save();
    ctx.translate(shoulderX, shoulderY + 3);
    ctx.rotate(pose.torsoAngle * 0.55);
    const isHeavyArmor = armorTag === 'obsidian_cuirass' || armorTag === 'eclipse_plate';
    ctx.fillStyle = silhouette;
    ctx.beginPath();
    ctx.moveTo((isHeavyArmor ? -20 : -15) * bs, -3);
    ctx.quadraticCurveTo((isHeavyArmor ? -25 : -19) * bs, isHeavyArmor ? 11 : 7, (isHeavyArmor ? -12 : -9) * bs, isHeavyArmor ? 14 : 9);
    ctx.lineTo((isHeavyArmor ? 15 : 11) * bs, isHeavyArmor ? 11 : 7);
    ctx.quadraticCurveTo((isHeavyArmor ? 23 : 17) * bs, 2, (isHeavyArmor ? 16 : 12) * bs, -6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = armorTag === 'eclipse_plate' ? '#f2cf84' : isHeavyArmor ? accent : (rimColor ?? accent);
    ctx.lineWidth = armorTag === 'eclipse_plate' ? 2.2 : isHeavyArmor ? 1.6 : 1.1;
    ctx.stroke();
    // Subtle sode armor lacing highlight
    ctx.strokeStyle = hexToRgba(accent, 0.55);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-11 * bs, 2);
    ctx.lineTo(9 * bs, 2);
    ctx.moveTo(-9 * bs, 6);
    ctx.lineTo(7 * bs, 6);
    ctx.stroke();
    ctx.restore();
  }

  // Sculpted samurai kusazuri (hip armor tasset plates) + billowing waist ribbons
  if (drawExtras) {
    const wave = Math.sin(time * 6 + (f.side === 'player' ? 0.5 : 2.1)) * 5.5;
    const wave2 = Math.cos(time * 4.8 + (f.side === 'player' ? 1.1 : 2.7)) * 4;

    ctx.save();
    // Front & rear layered tasset plates
    ctx.fillStyle = silhouette;
    ctx.strokeStyle = hexToRgba(rimColor ?? accent, 0.48);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(hipX - 11 * bs, hipY - 2);
    ctx.lineTo(hipX + 12 * bs, hipY - 2);
    ctx.lineTo(hipX + 16 * bs + wave2 * 0.18, hipY + 20 * hs);
    ctx.lineTo(hipX + 1 * bs + wave2 * 0.12, hipY + 24 * hs);
    ctx.lineTo(hipX - 16 * bs + wave * 0.25, hipY + 19 * hs);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner glowing obi trim plate
    ctx.strokeStyle = hexToRgba(accent, 0.65);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(hipX - 12 * bs + wave * 0.14, hipY + 9 * hs);
    ctx.lineTo(hipX + 13 * bs + wave2 * 0.12, hipY + 10 * hs);
    ctx.stroke();
    ctx.restore();

    // Waist sash belt + twin trailing ribbon tails
    ctx.strokeStyle = accent;
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.moveTo(hipX - 11 * bs, hipY - 3);
    ctx.lineTo(hipX + 11 * bs, hipY - 3);
    ctx.stroke();
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(hipX - 6 * bs, hipY - 2);
    ctx.quadraticCurveTo(hipX - 18 * bs, hipY + 8 + wave * 0.4, hipX - 28 * bs + wave, hipY + 23);
    ctx.stroke();
    ctx.strokeStyle = hexToRgba(f.config.secondaryGlow, 0.72);
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(hipX - 4 * bs, hipY - 1);
    ctx.quadraticCurveTo(hipX - 15 * bs, hipY + 13 + wave2 * 0.5, hipX - 23 * bs + wave2 * 1.2, hipY + 28);
    ctx.stroke();
  }

  // Front leg with sculpted pleated hakama silhouette & crisp moonlight rim
  const fKnee = limbPt(hipX + 2, hipY, pose.fThigh, thighLen);
  const fFoot = limbPt(fKnee.x, fKnee.y, pose.fThigh + pose.fShin, shinLen);
  drawLimb(ctx, hipX + 2, hipY, fKnee.x, fKnee.y, 17.5 * bs, 13.5 * bs, silhouette, rimColor, 0.34);
  drawLimb(ctx, fKnee.x, fKnee.y, fFoot.x, fFoot.y, 13 * bs, 7.8 * bs, silhouette, rimColor, 0.25);

  ctx.fillStyle = silhouette;
  ctx.beginPath();
  ctx.moveTo(fFoot.x - 4, fFoot.y);
  ctx.lineTo(fFoot.x + 13 * bs, fFoot.y + 3);
  ctx.lineTo(fFoot.x + 9 * bs, fFoot.y - 3);
  ctx.closePath();
  ctx.fill();

  // Visible shin greaves / boots armor
  if (drawExtras && (f.equippedBootsTag === 'wind_greaves' || f.equippedBootsTag === 'frost_sabatons')) {
    const bootAccent = f.equippedBootsTag === 'frost_sabatons' ? '#7ce8ff' : accent;
    drawLimb(
      ctx,
      lerp(fKnee.x, fFoot.x, 0.35),
      lerp(fKnee.y, fFoot.y, 0.35),
      fFoot.x,
      fFoot.y,
      11.5 * bs,
      9.2 * bs,
      silhouette,
      bootAccent
    );
    drawLimb(
      ctx,
      lerp(bKnee.x, bFoot.x, 0.35),
      lerp(bKnee.y, bFoot.y, 0.35),
      bFoot.x,
      bFoot.y,
      10.5 * bs,
      8.5 * bs,
      silhouette,
      bootAccent
    );
  }

  // Head + unique headgear (+ equipped helmet override)
  const headRot = pose.torsoAngle * 0.45 + pose.headAngle;
  ctx.save();
  ctx.translate(shoulderX, shoulderY - 3);
  ctx.rotate(headRot);
  drawHeadgear(
    ctx,
    f.config.headgear,
    silhouette,
    accent,
    drawExtras ? eyeColor : silhouette,
    f.equippedHelmetTag
  );
  ctx.restore();

  // Compute eye position in local fighter space for glowing eye trails
  const ec = Math.cos(headRot);
  const es = Math.sin(headRot);
  const eyeX = shoulderX + 5.8 * ec - (-11.5) * es;
  const eyeY = shoulderY - 3 + 5.8 * es + (-11.5) * ec;

  // Front arm
  const fElbow = limbPt(shoulderX + 2, shoulderY + 4, pose.fUpperArm, upperArmLen);
  const fHand = limbPt(fElbow.x, fElbow.y, pose.fUpperArm + pose.fForearm, forearmLen);
  drawLimb(ctx, shoulderX + 2, shoulderY + 4, fElbow.x, fElbow.y, 10.5 * bs, 8 * bs, silhouette, rimColor);
  drawLimb(ctx, fElbow.x, fElbow.y, fHand.x, fHand.y, 8 * bs, 6.2 * bs, silhouette, rimColor);

  // Equipped Shield strapped on back/off-arm silhouette
  if (drawExtras && f.equippedShieldTag) {
    const shColor =
      f.equippedShieldTag === 'eclipse_shield' ? '#b76dff' :
      f.equippedShieldTag === 'frost_shield' ? '#56cfff' :
      f.equippedShieldTag === 'oni_shield' ? '#e04832' :
      f.equippedShieldTag === 'iron_shield' ? '#b5bec9' :
      '#c4a26a';
    ctx.save();
    ctx.translate(bHand.x + 2, bHand.y);
    ctx.rotate(pose.bUpperArm + pose.bForearm * 0.6);
    ctx.fillStyle = silhouette;
    ctx.strokeStyle = shColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-7, -14);
    ctx.lineTo(7, -11);
    ctx.lineTo(9, 0);
    ctx.lineTo(7, 11);
    ctx.lineTo(-7, 14);
    ctx.lineTo(-10, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Visible armored gauntlets / gloves bracers
  if (drawExtras && (f.equippedGlovesTag === 'iron_gauntlets' || f.equippedGlovesTag === 'ember_fists')) {
    const gloveAccent = f.equippedGlovesTag === 'ember_fists' ? '#ff9248' : accent;
    drawLimb(
      ctx,
      lerp(fElbow.x, fHand.x, 0.4),
      lerp(fElbow.y, fHand.y, 0.4),
      fHand.x,
      fHand.y,
      10.2 * bs,
      8.6 * bs,
      silhouette,
      gloveAccent
    );
    drawLimb(
      ctx,
      lerp(bElbow.x, bHand.x, 0.4),
      lerp(bElbow.y, bHand.y, 0.4),
      bHand.x,
      bHand.y,
      9.4 * bs,
      8.0 * bs,
      silhouette,
      gloveAccent
    );
  }

  // Primary Weapon in hand
  const hand = pose.weaponHand === 'front' ? fHand : bHand;
  const wWorldAngle = Math.PI * 0.5 - (pose.fUpperArm + pose.fForearm) + pose.weaponAngle;
  let tipLocal = { tipX: 0, tipY: 0 };
  if (drawExtras) {
    ctx.save();
    ctx.translate(hand.x, hand.y);
    ctx.rotate(wWorldAngle);
    tipLocal = drawWeapon(
      ctx,
      f.config.weapon,
      silhouette,
      accent,
      f.config.secondaryGlow,
      f.action === 'special' ? 1 : 0
    );
    ctx.restore();

    if (f.config.weapon === 'twin_sai') {
      ctx.save();
      ctx.translate(bHand.x, bHand.y);
      ctx.rotate(Math.PI * 0.5 - (pose.bUpperArm + pose.bForearm) - 0.25);
      drawWeapon(ctx, 'twin_sai', silhouette, accent, f.config.secondaryGlow, f.action === 'special' ? 1 : 0);
      ctx.restore();
    }

    // Subtle pulsing block guard arc
    if (f.action === 'block' || f.action === 'blockstun') {
      const pulse = 0.8 + Math.sin(time * 12) * 0.2;
      ctx.strokeStyle = hexToRgba(accent, (f.action === 'blockstun' ? 0.92 : 0.45) * pulse);
      ctx.lineWidth = f.action === 'blockstun' ? 4.2 : 2.6;
      ctx.beginPath();
      ctx.arc(14, -64 * hs, 46 * hs, -1.05, 1.05);
      ctx.stroke();
    }
  }

  return { handX: hand.x, handY: hand.y, wWorldAngle, tipLocal, eyeX, eyeY };
}

function drawSlashArc(
  ctx: CanvasRenderingContext2D,
  f: FighterRuntime,
  hs: number
): void {
  const isKick =
    f.action === 'kick' ||
    f.action === 'heavy_kick' ||
    f.action === 'air_kick';
  const isSlash =
    f.action === 'light1' ||
    f.action === 'light2' ||
    f.action === 'light3' ||
    f.action === 'heavy' ||
    f.action === 'air_light' ||
    f.action === 'air_heavy' ||
    f.action === 'crouch_heavy' ||
    f.action === 'special' ||
    isKick;
  if (!isSlash) return;

  const winStart = f.action === 'heavy' || f.action === 'special' ? 0.18 : f.action === 'heavy_kick' ? 0.14 : 0.07;
  const winEnd = f.action === 'heavy' || f.action === 'special' ? 0.46 : f.action === 'heavy_kick' ? 0.34 : 0.24;
  if (f.actionTime < winStart || f.actionTime > winEnd) return;

  const progress = (f.actionTime - winStart) / (winEnd - winStart);
  const fade = Math.sin(progress * Math.PI);
  const radius =
    (f.action === 'special'
      ? 138
      : f.action === 'heavy'
      ? 118
      : f.action === 'heavy_kick'
      ? 96
      : f.action === 'light3'
      ? 104
      : isKick
      ? 80
      : 88) *
    hs *
    f.config.stats.range;
  const cy = f.action === 'crouch_heavy' ? -24 * hs : isKick ? -56 * hs : -68 * hs;
  const startAng = f.action === 'light2' ? 0.85 : isKick ? -0.9 : -1.3;
  const endAng = f.action === 'light2' ? -1.15 : isKick ? 0.55 : 1.08;

  const arcMin = Math.min(startAng, endAng);
  const arcMax = Math.max(startAng, endAng);
  const outerColor = isKick
    ? '#48beff'
    : f.action === 'special'
    ? f.config.secondaryGlow
    : f.config.accentColor;

  ctx.save();
  ctx.translate(isKick ? 18 : 14, cy);
  ctx.lineCap = 'round';

  // Layer 1: Wide diffused energy aura bloom
  ctx.globalAlpha = fade * (f.action === 'special' ? 0.46 : 0.34);
  ctx.strokeStyle = outerColor;
  ctx.lineWidth = (f.action === 'special' ? 38 : f.action === 'heavy' ? 28 : isKick ? 16 : 20) * fade;
  ctx.beginPath();
  ctx.arc(0, 0, radius + 2, arcMin - 0.08, arcMax + 0.08);
  ctx.stroke();

  // Layer 2: Crisp saturated energy ribbon body
  ctx.globalAlpha = fade * (f.action === 'special' ? 0.94 : 0.86);
  ctx.strokeStyle = isKick
    ? '#a8ecff'
    : f.action === 'special'
    ? f.config.accentColor
    : outerColor;
  ctx.lineWidth = (f.action === 'special' ? 18 : f.action === 'heavy' ? 13 : isKick ? 7.5 : 9.5) * fade;
  ctx.beginPath();
  ctx.arc(0, 0, radius, arcMin, arcMax);
  ctx.stroke();

  // Layer 3: Blazing white-hot steel / wind core arc
  ctx.globalAlpha = Math.min(1, fade * 1.1);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(1.6, (f.action === 'heavy' || f.action === 'special' ? 4.6 : 2.8) * fade);
  ctx.beginPath();
  ctx.arc(2.5, 0, radius - 2, arcMin + 0.14, arcMax - 0.14);
  ctx.stroke();

  ctx.restore();
}

export function drawFighter(
  ctx: CanvasRenderingContext2D,
  f: FighterRuntime,
  groundWorldY: number,
  arena: ArenaConfig,
  time: number
): void {
  // Draw flowing scarf/cape BEHIND warrior
  if (f.cloth.length > 1) {
    ctx.save();
    ctx.strokeStyle = f.hitFlash > 0 ? '#ffffff' : f.config.accentColor;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 0; i < f.cloth.length - 1; i++) {
      const a = f.cloth[i];
      const b = f.cloth[i + 1];
      const ratio = 1 - i / f.cloth.length;
      ctx.lineWidth = Math.max(2, f.config.scarfWidth * ratio + 1.5);
      ctx.globalAlpha = 0.88 * ratio + 0.12;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Contact shadow + subtle moonlight rim reflection on ground
  const shadowScale = Math.max(0.32, 1 - f.y / 320);
  ctx.save();
  ctx.fillStyle = `rgba(0,0,0,${0.62 * shadowScale})`;
  ctx.beginPath();
  ctx.ellipse(f.x, groundWorldY + 3, 44 * shadowScale * f.config.bulkScale, 9 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();
  const footGlow = ctx.createRadialGradient(
    f.x,
    groundWorldY + 2,
    4,
    f.x,
    groundWorldY + 2,
    48 * shadowScale
  );
  footGlow.addColorStop(0, hexToRgba(f.side === 'player' ? f.config.accentColor : arena.rimLightColor, 0.22 * shadowScale));
  footGlow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = footGlow;
  ctx.beginPath();
  ctx.ellipse(f.x, groundWorldY + 2, 48 * shadowScale, 11 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Boss looming shadow aura tendrils
  if (f.isBossFighter) {
    const phase = f.bossPhase ?? 1;
    const bossCy = groundWorldY - f.y - 76 * f.config.heightScale;
    const bossPulse = 0.85 + Math.sin(time * (phase >= 2 ? 4.8 : 2.6)) * 0.15;
    ctx.save();
    const bgAura = ctx.createRadialGradient(
      f.x,
      bossCy,
      14,
      f.x,
      bossCy,
      (phase >= 2 ? 132 : 98) * bossPulse
    );
    bgAura.addColorStop(0, hexToRgba(f.config.accentColor, phase >= 2 ? 0.34 : 0.18));
    bgAura.addColorStop(0.55, 'rgba(12, 4, 8, 0.28)');
    bgAura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = bgAura;
    ctx.beginPath();
    ctx.arc(f.x, bossCy, (phase >= 2 ? 132 : 98) * bossPulse, 0, Math.PI * 2);
    ctx.fill();

    // Sweeping dark flame-like tendrils rising behind the boss silhouette
    const count = phase >= 2 ? 7 : 4;
    ctx.strokeStyle = hexToRgba(phase >= 2 ? f.config.secondaryGlow : f.config.accentColor, phase >= 2 ? 0.42 : 0.2);
    ctx.lineCap = 'round';
    for (let t = 0; t < count; t++) {
      const ang = -Math.PI * 0.88 + (t / Math.max(1, count - 1)) * Math.PI * 0.76;
      const sway = Math.sin(time * 3.4 + t * 1.4) * 14;
      const r1 = 36 * f.config.heightScale;
      const r2 = (phase >= 2 ? 96 : 68) * f.config.heightScale * bossPulse;
      ctx.lineWidth = phase >= 2 ? 3.2 : 2;
      ctx.beginPath();
      ctx.moveTo(f.x + Math.cos(ang) * r1, bossCy + Math.sin(ang) * r1);
      ctx.quadraticCurveTo(
        f.x + Math.cos(ang) * (r1 + 28) + sway,
        bossCy + Math.sin(ang) * (r1 + 28),
        f.x + Math.cos(ang) * r2 + sway * 1.35,
        bossCy + Math.sin(ang) * r2 - 14
      );
      ctx.stroke();
    }
    ctx.restore();
  }

  // Energy ready / special / Awakened Shadow Form aura
  const inShadowForm = f.shadowFormTimer > 0;
  if (inShadowForm || f.energy >= f.maxEnergy || f.auraAlpha > 0.01) {
    const auraCy = groundWorldY - f.y - 62 * f.config.heightScale;
    const baseAura = Math.max(
      inShadowForm ? 0.82 + Math.sin(time * 9.5) * 0.16 : 0,
      f.energy >= f.maxEnergy ? 0.25 + Math.sin(time * 5.2) * 0.12 : 0,
      f.auraAlpha
    );
    const radius = inShadowForm ? 108 + Math.sin(time * 12) * 8 : 78;
    const ag = ctx.createRadialGradient(f.x, auraCy, 8, f.x, auraCy, radius);
    if (inShadowForm) {
      ag.addColorStop(0, hexToRgba('#b86cff', baseAura * 0.56));
      ag.addColorStop(0.52, hexToRgba(f.config.accentColor, baseAura * 0.36));
      ag.addColorStop(1, 'rgba(0,0,0,0)');
    } else {
      ag.addColorStop(0, hexToRgba(f.config.accentColor, baseAura * 0.45));
      ag.addColorStop(1, 'rgba(0,0,0,0)');
    }
    ctx.fillStyle = ag;
    ctx.beginPath();
    ctx.arc(f.x, auraCy, radius, 0, Math.PI * 2);
    ctx.fill();

    if (inShadowForm) {
      ctx.save();
      ctx.strokeStyle = hexToRgba('#e8b8ff', 0.65);
      ctx.lineWidth = 2.2;
      for (let k = 0; k < 2; k++) {
        const ringR = 54 + k * 14 + Math.sin(time * 8 + k * Math.PI) * 5;
        ctx.beginPath();
        ctx.ellipse(f.x, auraCy + 6, ringR * 0.72, ringR * 1.05, time * (k === 0 ? 1.4 : -1.1), 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // Draw sweeping weapon motion trail in world space
  if (f.trailPoints.length > 1) {
    ctx.save();
    for (let i = 1; i < f.trailPoints.length; i++) {
      const prev = f.trailPoints[i - 1];
      const curr = f.trailPoints[i];
      ctx.strokeStyle = curr.color;
      ctx.globalAlpha = curr.alpha * (i / f.trailPoints.length);
      ctx.lineWidth = curr.width * (i / f.trailPoints.length);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(prev.x, prev.y);
      ctx.lineTo(curr.x, curr.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Draw motion afterimages behind warrior (run / jump / special dashes)
  for (const img of f.afterimages) {
    ctx.save();
    ctx.translate(img.x, groundWorldY - img.y);
    ctx.scale(img.facing, 1);
    ctx.globalAlpha = img.alpha * 0.42;
    drawSkeleton(ctx, f, img.pose, img.color, undefined, img.color, img.color, false, time);
    ctx.restore();
  }

  // Subtle glowing eye trail in world space
  if (f.eyeTrail.length > 1) {
    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 1; i < f.eyeTrail.length; i++) {
      const a = f.eyeTrail[i - 1];
      const b = f.eyeTrail[i];
      ctx.strokeStyle = f.config.eyeColor;
      ctx.globalAlpha = b.alpha * 0.65 * (i / f.eyeTrail.length);
      ctx.lineWidth = 2.6 * (i / f.eyeTrail.length);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  const pose = f.poseState ?? computePose(f, time);
  const hs = f.config.heightScale;
  const invulnFlicker = f.invulnTime > 0 && Math.floor(time * 24) % 2 === 0;
  const silhouette =
    f.hitFlash > 0
      ? '#ffdede'
      : f.parryFlash > 0
      ? '#fff0bd'
      : '#09080b';
  const rimColor =
    f.hitFlash > 0
      ? '#ffffff'
      : f.parryFlash > 0
      ? '#fff3c4'
      : invulnFlicker
      ? hexToRgba('#f2cf84', 0.9)
      : f.side === 'player'
      ? f.config.accentColor
      : arena.rimLightColor;

  ctx.save();
  ctx.translate(f.x, groundWorldY - f.y);
  ctx.scale(f.facing, 1);

  // Iconic glowing gold diamond/chevron ground marker beneath player
  if (f.side === 'player') {
    const markerPulse = 0.78 + Math.sin(time * 4.8) * 0.22;
    const mg = ctx.createRadialGradient(0, 3, 2, 0, 3, 30);
    mg.addColorStop(0, hexToRgba('#ffd87a', 0.55 * markerPulse));
    mg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.ellipse(0, 3, 30, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff0bc';
    ctx.beginPath();
    ctx.moveTo(0, -4.5);
    ctx.lineTo(8.5, 3);
    ctx.lineTo(0, 6);
    ctx.lineTo(-8.5, 3);
    ctx.closePath();
    ctx.fill();
  }

  // Draw articulated silhouette + weapon
  const skel = drawSkeleton(ctx, f, pose, silhouette, rimColor, f.config.accentColor, f.config.eyeColor, true, time);

  // Draw dynamic sword slash crescent arc synced to active frames
  drawSlashArc(ctx, f, hs);

  ctx.restore();

  // Subtle glowing eye flare halo at eye coordinates for heroic silhouette readability
  const worldEyeX = f.x + f.facing * skel.eyeX;
  const worldEyeY = groundWorldY - f.y + skel.eyeY;
  ctx.save();
  const eyePulse = 0.52 + Math.sin(time * 5.6 + (f.side === 'player' ? 0 : 2)) * 0.14;
  const eyeGlow = ctx.createRadialGradient(worldEyeX, worldEyeY, 0.5, worldEyeX, worldEyeY, 10);
  eyeGlow.addColorStop(0, hexToRgba('#ffffff', eyePulse * 0.9));
  eyeGlow.addColorStop(0.35, hexToRgba(f.config.eyeColor, eyePulse * 0.72));
  eyeGlow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = eyeGlow;
  ctx.beginPath();
  ctx.arc(worldEyeX, worldEyeY, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Record eye glow trail in world coordinates
  f.eyeTrail.push({ x: worldEyeX, y: worldEyeY, alpha: Math.abs(f.vx) > 220 || f.action === 'special' ? 0.9 : 0.38 });
  if (f.eyeTrail.length > 7) f.eyeTrail.shift();

  // Record weapon tip trail in world coordinates when attacking!
  const isAttacking =
    f.action === 'light1' ||
    f.action === 'light2' ||
    f.action === 'light3' ||
    f.action === 'heavy' ||
    f.action === 'air_light' ||
    f.action === 'air_heavy' ||
    f.action === 'crouch_heavy' ||
    f.action === 'special';
  if (isAttacking) {
    const cos = Math.cos(skel.wWorldAngle);
    const sin = Math.sin(skel.wWorldAngle);
    const rx = skel.handX + skel.tipLocal.tipX * cos - skel.tipLocal.tipY * sin;
    const ry = skel.handY + skel.tipLocal.tipX * sin + skel.tipLocal.tipY * cos;
    const wx = f.x + f.facing * rx;
    const wy = groundWorldY - f.y + ry;
    f.trailPoints.push({
      x: wx,
      y: wy,
      alpha: f.action === 'special' ? 0.95 : f.action === 'heavy' ? 0.85 : 0.65,
      color: f.action === 'special' ? f.config.secondaryGlow : f.config.accentColor,
      width: f.action === 'special' ? 16 : f.action === 'heavy' ? 11 : 7,
    });
    if (f.trailPoints.length > 10) f.trailPoints.shift();
  }
}

export function drawProjectile(ctx: CanvasRenderingContext2D, p: Projectile, groundWorldY: number): void {
  const py = groundWorldY - p.y;
  ctx.save();
  ctx.translate(p.x, py);
  ctx.scale(p.facing, 1);

  const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, p.width * 0.9);
  glow.addColorStop(0, p.color);
  glow.addColorStop(0.55, hexToRgba(p.secondaryColor, 0.5));
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, p.width * 0.9, 0, Math.PI * 2);
  ctx.fill();

  if (p.kind === 'crescent' || p.kind === 'scythe_wave') {
    ctx.strokeStyle = p.color;
    ctx.lineWidth = p.kind === 'scythe_wave' ? 12 : 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(-20, 0, p.height * 0.6, -0.95, 0.95);
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(-16, 0, p.height * 0.56, -0.82, 0.82);
    ctx.stroke();
  } else if (p.kind === 'shockwave') {
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.moveTo(-p.width * 0.5, 22);
    ctx.lineTo(-p.width * 0.15, -p.height * 0.9);
    ctx.lineTo(p.width * 0.18, -p.height * 0.5);
    ctx.lineTo(p.width * 0.5, 22);
    ctx.closePath();
    ctx.fill();
  } else if (p.kind === 'ember_wave') {
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, p.width * 0.55, p.height * 0.48, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3cf';
    ctx.beginPath();
    ctx.ellipse(8, 0, p.width * 0.25, p.height * 0.24, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.kind === 'shadow_beam') {
    ctx.fillStyle = p.secondaryColor;
    ctx.fillRect(-p.width * 0.6, -p.height * 0.45, p.width * 1.2, p.height * 0.9);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-p.width * 0.55, -p.height * 0.16, p.width * 1.1, p.height * 0.32);
  }
  ctx.restore();
}

export function drawParticle(ctx: CanvasRenderingContext2D, pt: Particle, groundWorldY: number): void {
  const py = groundWorldY - pt.y;
  const ratio = Math.max(0, pt.life / pt.maxLife);
  ctx.save();
  ctx.globalAlpha = pt.alpha * ratio;

  if (pt.kind === 'ring') {
    ctx.strokeStyle = pt.color;
    ctx.lineWidth = Math.max(1.5, 6 * ratio);
    ctx.beginPath();
    ctx.arc(pt.x, py, pt.size * (1.8 - ratio * 0.8), 0, Math.PI * 2);
    ctx.stroke();
  } else if (pt.kind === 'pillar') {
    const grad = ctx.createLinearGradient(pt.x - pt.size, py, pt.x + pt.size, py);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(0.5, pt.color);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(pt.x - pt.size, py - 420, pt.size * 2, 430);
  } else if (pt.kind === 'spark') {
    ctx.strokeStyle = pt.color;
    ctx.lineWidth = pt.size;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(pt.x, py);
    ctx.lineTo(pt.x - pt.vx * 0.032, py + pt.vy * 0.032);
    ctx.stroke();
  } else if (pt.kind === 'slash_shard') {
    ctx.translate(pt.x, py);
    ctx.rotate(pt.rotation ?? 0);
    ctx.fillStyle = pt.color;
    ctx.fillRect(-pt.size * 1.6, -pt.size * 0.3, pt.size * 3.2, pt.size * 0.6);
  } else if (pt.kind === 'ink') {
    // Crisp white/tinted ink-splatter impact droplet streaks
    ctx.translate(pt.x, py);
    ctx.rotate(pt.rotation ?? Math.atan2(-pt.vy, pt.vx));
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, pt.size * (1.8 + (1 - ratio) * 0.9), pt.size * 0.34 * ratio, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(pt.size * 0.75, 0, Math.max(0.8, pt.size * 0.3 * ratio), 0, Math.PI * 2);
    ctx.fill();
  } else if (pt.kind === 'lightning_star') {
    // Blazing 4-point energy clash cross-star with glowing core & electric rays
    const span = pt.size * (1.28 - ratio * 0.28);
    ctx.translate(pt.x, py);
    ctx.rotate(pt.rotation ?? 0);

    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, span * 0.62);
    glow.addColorStop(0, '#ffffff');
    glow.addColorStop(0.28, pt.color);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, span * 0.62, 0, Math.PI * 2);
    ctx.fill();

    // Primary cross-flare
    ctx.fillStyle = pt.color;
    for (let i = 0; i < 4; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 2);
      const len = i % 2 === 0 ? span * 1.15 : span * 0.72;
      ctx.beginPath();
      ctx.moveTo(0, -len);
      ctx.lineTo(span * 0.08, 0);
      ctx.lineTo(0, len);
      ctx.lineTo(-span * 0.08, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    // White-hot diagonal inner star
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 2; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 2);
      ctx.beginPath();
      ctx.moveTo(0, -span * 0.56);
      ctx.lineTo(span * 0.045, 0);
      ctx.lineTo(0, span * 0.56);
      ctx.lineTo(-span * 0.045, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  } else {
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, py, pt.size * (pt.kind === 'dust' ? 1.5 - ratio * 0.5 : ratio), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawCallout(ctx: CanvasRenderingContext2D, c: FloatingCallout, groundWorldY: number): void {
  const ratio = Math.max(0, c.life / c.maxLife);
  ctx.save();
  ctx.globalAlpha = Math.min(1, ratio * 1.5);
  ctx.font = `700 ${Math.round(20 * c.scale)}px "Cinzel", serif`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#000000';
  ctx.fillText(c.text, c.x + 1.5, groundWorldY - c.y + 1.5);
  ctx.fillStyle = c.color;
  ctx.fillText(c.text, c.x, groundWorldY - c.y);
  ctx.restore();
}

export function drawAmbientParticles(
  ctx: CanvasRenderingContext2D,
  arena: ArenaConfig,
  width: number,
  height: number,
  time: number
): void {
  ctx.save();

  // Subtle horizontal atmospheric wind streaks
  ctx.lineCap = 'round';
  for (let w = 0; w < 6; w++) {
    const speed = 130 + (w % 3) * 55;
    const span = width + 280;
    const wx = span - (((w * 260 + time * speed) % span) + span) % span - 140;
    const wy = height * (0.18 + (w * 0.12) % 0.62) + Math.sin(time * 0.9 + w) * 14;
    const len = 48 + (w % 3) * 28;
    const wg = ctx.createLinearGradient(wx, wy, wx + len, wy);
    wg.addColorStop(0, 'rgba(255,255,255,0)');
    wg.addColorStop(0.5, hexToRgba(arena.rimLightColor, 0.14));
    wg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.strokeStyle = wg;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(wx, wy);
    ctx.lineTo(wx + len, wy - 4);
    ctx.stroke();
  }

  const count = 34;
  for (let i = 0; i < count; i++) {
    const seed = i * 97.31;
    let x = 0;
    let y = 0;
    switch (arena.particleType) {
      case 'embers':
        x = ((seed * 13 + time * (18 + (i % 4) * 9) + Math.sin(time * 2 + i) * 24) % width + width) % width;
        y = height - (((seed * 9 + time * (42 + (i % 5) * 14)) % height + height) % height);
        ctx.fillStyle = i % 2 === 0 ? '#ff9b42' : '#ffd27a';
        ctx.globalAlpha = 0.35 + (i % 3) * 0.2;
        ctx.beginPath();
        ctx.arc(x, y, 1.5 + (i % 3) * 0.85, 0, Math.PI * 2);
        ctx.fill();
        break;
      case 'fireflies':
        x = ((seed * 11 + Math.sin(time * 0.8 + i) * 65) % width + width) % width;
        y = (height * 0.22) + ((seed * 5 + Math.cos(time * 0.7 + i * 1.3) * 40) % (height * 0.65));
        ctx.fillStyle = '#9ef7de';
        ctx.globalAlpha = 0.24 + Math.abs(Math.sin(time * 1.9 + i)) * 0.5;
        ctx.beginPath();
        ctx.arc(x, y, 2.2, 0, Math.PI * 2);
        ctx.fill();
        break;
      case 'void_sparks':
        x = ((seed * 15 + Math.cos(time * 0.6 + i) * 40) % width + width) % width;
        y = height - (((seed * 7 + time * (26 + (i % 4) * 10)) % height + height) % height);
        ctx.fillStyle = i % 2 === 0 ? '#d8bdff' : '#f2cf84';
        ctx.globalAlpha = 0.34 + Math.abs(Math.sin(time * 2.4 + i)) * 0.45;
        ctx.fillRect(x, y, 2.5, 2.5);
        break;
      case 'petals':
      case 'leaves':
        x = ((seed * 17 - time * (28 + (i % 4) * 14) + Math.sin(time * 1.4 + i) * 28) % width + width) % width;
        y = ((seed * 9 + time * (22 + (i % 3) * 11)) % height + height) % height;
        ctx.fillStyle = arena.particleType === 'petals' ? '#f0d8b0' : i % 3 === 0 ? '#c43b3b' : '#e08b4c';
        ctx.globalAlpha = 0.46;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(time * 1.3 + i);
        ctx.beginPath();
        ctx.ellipse(0, 0, 5.5, 2.4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        break;
      case 'snow':
        x = ((seed * 19 + Math.sin(time * 1.15 + i * 0.7) * 32 - time * (16 + (i % 3) * 12)) % width + width) % width;
        y = ((seed * 11 + time * (48 + (i % 4) * 18)) % height + height) % height;
        ctx.fillStyle = i % 3 === 0 ? '#dff8ff' : '#ffffff';
        ctx.globalAlpha = 0.45 + (i % 3) * 0.18;
        ctx.beginPath();
        ctx.arc(x, y, 1.3 + (i % 3) * 0.9, 0, Math.PI * 2);
        ctx.fill();
        break;
      case 'rain':
        x = ((seed * 23 - time * 210) % width + width) % width;
        y = ((seed * 17 + time * (680 + (i % 4) * 140)) % height + height) % height;
        ctx.strokeStyle = i % 3 === 0 ? '#e6f0ff' : '#b7c9dc';
        ctx.globalAlpha = 0.24 + (i % 3) * 0.08;
        ctx.lineWidth = i % 4 === 0 ? 1.5 : 1;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - 7, y + 26 + (i % 3) * 8);
        ctx.stroke();
        break;
    }
  }
  ctx.restore();
}

export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r},${g},${b},${alpha})`;
}
