import { useEffect, useRef } from 'react';
import {
  drawFighter,
  hexToRgba,
  updateFighterCloth,
  updateFighterPose,
} from '../game/renderer';
import { ARENAS } from '../game/data';
import {
  ArenaConfig,
  FighterAction,
  FighterConfig,
  FighterRuntime,
} from '../game/types';

export type PreviewAnimId =
  | 'idle'
  | 'walk_fwd'
  | 'light1'
  | 'heavy'
  | 'kick'
  | 'dodge'
  | 'special'
  | 'shadow_form'
  | 'victory';

interface WarriorPreviewCanvasProps {
  fighter: FighterConfig;
  animation: PreviewAnimId;
  height?: number;
  className?: string;
}

const PREVIEW_ARENA: ArenaConfig = {
  ...ARENAS.ancient_temple,
  rimLightColor: '#d4a24c',
};

function makeCloth(x: number, y: number, len: number) {
  return Array.from({ length: Math.max(4, len) }, (_, i) => ({
    x: x - i * 8,
    y: y + i * 2,
    oldX: x - i * 8,
    oldY: y + i * 2,
  }));
}

function buildRuntime(cfg: FighterConfig): FighterRuntime {
  const groundY = 0;
  return {
    side: 'player',
    config: cfg,
    x: 0,
    y: groundY,
    vx: 0,
    vy: 0,
    facing: 1,
    hp: cfg.stats.maxHp,
    maxHp: cfg.stats.maxHp,
    displayHp: cfg.stats.maxHp,
    energy: 100,
    maxEnergy: 100,
    action: 'idle',
    actionTime: 0,
    hitConfirmed: false,
    comboBuffer: false,
    hitFlash: 0,
    parryFlash: 0,
    invulnTime: 0,
    blockStartTime: 0,
    wasBlocking: false,
    lastTapDir: 0,
    lastTapTime: 0,
    sprinting: false,
    powerMultiplier: 1,
    defenseMultiplier: 1,
    energyMultiplier: 1,
    speedMultiplier: 1,
    attackSpeedMultiplier: 1,
    rangeMultiplier: 1,
    specialMultiplier: 1,
    comboCount: 0,
    comboTimer: 0,
    cloth: makeCloth(0, -84 * cfg.heightScale, cfg.scarfLength),
    trailPoints: [],
    eyeTrail: [],
    afterimages: [],
    afterimageTimer: 0,
    poseState: null,
    specialTriggered: false,
    aiTimer: 0,
    aiIntent: 'idle',
    aiDifficulty: 'normal',
    aiAggression: 0.5,
    aiReactionTimer: 0,
    aiRecoverTimer: 0,
    aiLastAttack: 'none',
    aiRepeatCount: 0,
    aiComboTarget: 0,
    aiPendingReaction: 'none',
    aiWallEscapeCooldown: 0,
    bossPhase: 1,
    isBossFighter: Boolean(cfg.isBossOnly),
    maxCombo: 0,
    parries: 0,
    damageDealt: 0,
    dodgeCount: 0,
    shadowFormActivations: 0,
    dodgeCooldown: 0,
    dodgeDir: 1,
    perfectDodgeAwarded: false,
    shadowFormTimer: 0,
    shadowFormDuration: 8,
    auraAlpha: 0.25,
  };
}

function getAnimDuration(anim: PreviewAnimId): number {
  switch (anim) {
    case 'light1':
      return 0.48;
    case 'heavy':
      return 0.88;
    case 'kick':
      return 0.55;
    case 'dodge':
      return 0.46;
    case 'special':
      return 0.96;
    default:
      return 1.6;
  }
}

export function WarriorPreviewCanvas({
  fighter,
  animation,
  height = 250,
  className = '',
}: WarriorPreviewCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fighterRef = useRef<FighterRuntime>(buildRuntime(fighter));
  const animRef = useRef<PreviewAnimId>(animation);

  useEffect(() => {
    fighterRef.current = buildRuntime(fighter);
  }, [fighter]);

  useEffect(() => {
    animRef.current = animation;
    const rt = fighterRef.current;
    rt.actionTime = 0;
    rt.trailPoints = [];
    rt.eyeTrail = [];
    rt.afterimages = [];
    rt.shadowFormTimer = animation === 'shadow_form' ? 8 : 0;
    rt.auraAlpha = animation === 'shadow_form' ? 0.9 : 0.25;
  }, [animation]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let last = performance.now();
    let elapsed = 0;

    const frame = (now: number) => {
      const dt = Math.min(0.04, (now - last) / 1000);
      last = now;
      elapsed += dt;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(220, Math.round(rect.width));
      const h = Math.max(180, Math.round(rect.height));
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      // Dramatic dark moonlit dojo backdrop so shadow silhouette pops crisply
      const accent = fighterRef.current.config.accentColor;
      const bg = ctx.createRadialGradient(w * 0.5, h * 0.44, 16, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
      bg.addColorStop(0, hexToRgba(accent, 0.28));
      bg.addColorStop(0.45, '#191422');
      bg.addColorStop(1, '#07060a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Soft luminous moon disc directly behind silhouette
      const moonY = h * 0.42;
      const moonR = Math.min(w, h) * 0.34;
      const moon = ctx.createRadialGradient(w * 0.5, moonY, moonR * 0.2, w * 0.5, moonY, moonR);
      moon.addColorStop(0, hexToRgba(fighterRef.current.config.secondaryGlow, 0.42));
      moon.addColorStop(0.65, hexToRgba(accent, 0.12));
      moon.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = moon;
      ctx.beginPath();
      ctx.arc(w * 0.5, moonY, moonR, 0, Math.PI * 2);
      ctx.fill();

      // Ground horizon line
      const groundY = h * 0.86;
      const floor = ctx.createLinearGradient(0, groundY, 0, h);
      floor.addColorStop(0, hexToRgba(accent, 0.2));
      floor.addColorStop(0.18, '#0b0910');
      floor.addColorStop(1, '#040306');
      ctx.fillStyle = floor;
      ctx.fillRect(0, groundY, w, h - groundY);
      ctx.fillStyle = hexToRgba(accent, 0.48);
      ctx.fillRect(w * 0.12, groundY, w * 0.76, 1.5);

      // Advance warrior animation state
      const rt = fighterRef.current;
      const activeAnim = animRef.current;
      const mappedAction: FighterAction = activeAnim === 'shadow_form' ? 'special' : activeAnim;
      const dur = getAnimDuration(activeAnim);
      rt.action = mappedAction;
      rt.actionTime += dt;
      if (activeAnim !== 'idle' && activeAnim !== 'walk_fwd' && activeAnim !== 'victory' && activeAnim !== 'shadow_form') {
        if (rt.actionTime > dur) {
          rt.actionTime = 0;
          rt.trailPoints = [];
        }
      }
      if (activeAnim === 'shadow_form') {
        rt.action = 'idle';
        rt.shadowFormTimer = 8;
        rt.auraAlpha = 0.88;
      } else {
        rt.shadowFormTimer = 0;
        rt.auraAlpha = activeAnim === 'special' ? 0.55 : 0.18;
      }

      // Fade trails smoothly
      rt.trailPoints = rt.trailPoints
        .map((tp) => ({ ...tp, alpha: tp.alpha - dt * 3.8 }))
        .filter((tp) => tp.alpha > 0.04);

      const scale = Math.min(1.24, Math.max(0.88, h / 215));
      rt.x = 0;
      rt.y = 0;
      updateFighterPose(rt, elapsed, dt);
      updateFighterCloth(rt, dt, 0, Math.sin(elapsed * 2.4) * 35 - 55);

      ctx.save();
      ctx.translate(w * 0.5, groundY);
      ctx.scale(scale, scale);
      drawFighter(ctx, rt, 0, { ...PREVIEW_ARENA, rimLightColor: accent }, elapsed);
      ctx.restore();

      ctx.restore();
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{ height }}
      className={`block w-full rounded-lg border border-white/10 ${className}`}
      aria-label={`Live animated preview of ${fighter.name}`}
    />
  );
}
