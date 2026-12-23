import { drawArena, drawForegroundFog } from '../arenas';
import {
  drawAmbientParticles,
  drawCallout,
  drawFighter,
  drawParticle,
  drawProjectile,
} from '../renderer';
import {
  ArenaConfig,
  FighterRuntime,
  FloatingCallout,
  GraphicsQuality,
  Particle,
  Projectile,
} from '../types';
import { AnimationController, SpriteSheetRegistry } from './AnimationController';
import { CameraState, ViewportMetrics } from './interfaces';

/**
 * Resolution-independent HTML5 Canvas 2D GameRenderer.
 * Manages DPR-aware viewport scaling, smooth midpoint camera tracking,
 * screen shake, layered parallax backdrops, optional sprite-sheet drawing
 * (falling back cleanly to our articulated silhouette renderer), and particles.
 */
export class GameRenderer {
  public readonly sprites = new SpriteSheetRegistry();
  public viewport: ViewportMetrics = {
    cssWidth: 1280,
    cssHeight: 720,
    dpr: 1,
    scale: 1,
    groundY: 590,
    quality: 'high',
  };
  public camera: CameraState = {
    x: 0,
    y: 0,
    zoom: 1,
    targetX: 0,
    targetZoom: 1,
    shakeX: 0,
    shakeY: 0,
    shakeTime: 0,
    shakeIntensity: 0,
  };

  public resize(canvas: HTMLCanvasElement, quality: GraphicsQuality): ViewportMetrics {
    const rect = canvas.getBoundingClientRect();
    const cssWidth = Math.max(320, rect.width || window.innerWidth);
    const cssHeight = Math.max(240, rect.height || window.innerHeight);
    const qualityCap = quality === 'low' ? 1 : quality === 'medium' ? 1.25 : 2;
    const dpr = Math.min(qualityCap, window.devicePixelRatio || 1);

    canvas.width = Math.floor(cssWidth * dpr);
    canvas.height = Math.floor(cssHeight * dpr);

    // Keep gameplay coordinates independent of screen resolution
    const scale = Math.min(cssWidth / 1280, cssHeight / 720);
    const groundY = cssHeight * 0.81;

    this.viewport = { cssWidth, cssHeight, dpr, scale, groundY, quality };
    return this.viewport;
  }

  public updateCamera(playerX: number, enemyX: number, dt: number): void {
    const mid = (playerX + enemyX) * 0.5;
    const dist = Math.abs(playerX - enemyX);
    this.camera.targetX = Math.max(-220, Math.min(220, mid * 0.6));
    this.camera.targetZoom = Math.max(0.88, Math.min(1.06, 1.12 - dist / 2800));

    const blend = Math.min(1, dt * 8);
    this.camera.x += (this.camera.targetX - this.camera.x) * blend;
    this.camera.zoom += (this.camera.targetZoom - this.camera.zoom) * blend;

    if (this.camera.shakeTime > 0) {
      this.camera.shakeTime = Math.max(0, this.camera.shakeTime - dt);
      this.camera.shakeX = (Math.random() - 0.5) * this.camera.shakeIntensity * 2;
      this.camera.shakeY = (Math.random() - 0.5) * this.camera.shakeIntensity * 2;
    } else {
      this.camera.shakeX = 0;
      this.camera.shakeY = 0;
    }
  }

  public triggerShake(duration: number, intensity: number): void {
    this.camera.shakeTime = Math.max(this.camera.shakeTime, duration);
    this.camera.shakeIntensity = Math.max(this.camera.shakeIntensity, intensity);
  }

  /**
   * Draws a fighter using its registered raster sprite sheet if ready;
   * otherwise renders via the articulated shadow-silhouette skeletal renderer.
   */
  public drawFighterEntity(
    ctx: CanvasRenderingContext2D,
    f: FighterRuntime,
    animator: AnimationController,
    groundWorldY: number,
    arena: ArenaConfig,
    time: number
  ): void {
    const clip = animator.getCurrentClip();
    if (clip.spriteSheetId) {
      const sheet = this.sprites.getReadySheet(clip.spriteSheetId);
      if (sheet) {
        const frame = animator.getCurrentFrame();
        const row = clip.row ?? 0;
        const sx = (frame % sheet.def.columns) * sheet.def.cellWidth;
        const sy = row * sheet.def.cellHeight;
        const drawW = sheet.def.cellWidth * f.config.heightScale;
        const drawH = sheet.def.cellHeight * f.config.heightScale;

        ctx.save();
        ctx.translate(f.x, groundWorldY - f.y);
        ctx.scale(f.facing, 1);
        ctx.drawImage(
          sheet.image,
          sx,
          sy,
          sheet.def.cellWidth,
          sheet.def.cellHeight,
          -drawW * sheet.def.pivotX,
          -drawH * sheet.def.pivotY,
          drawW,
          drawH
        );
        ctx.restore();
        return;
      }
    }

    drawFighter(ctx, f, groundWorldY, arena, time);
  }

  public drawFrame(
    ctx: CanvasRenderingContext2D,
    params: {
      arena: ArenaConfig;
      time: number;
      player: FighterRuntime;
      enemy: FighterRuntime;
      playerAnimator: AnimationController;
      enemyAnimator: AnimationController;
      projectiles: Projectile[];
      particles: Particle[];
      callouts: FloatingCallout[];
      flashAlpha: number;
      flashColor: string;
    }
  ): void {
    const { cssWidth, cssHeight, dpr, scale, quality } = this.viewport;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Clear frame
    ctx.clearRect(0, 0, cssWidth, cssHeight);

    const groundScreenY = cssHeight * 0.81;

    // Parallax arena backdrop (low quality skips extra fog/ambient later)
    drawArena(ctx, params.arena.id, cssWidth, cssHeight, groundScreenY, this.camera.x, params.time);

    // World space transform (resolution-independent coordinates)
    ctx.save();
    ctx.translate(
      cssWidth * 0.5 + this.camera.shakeX,
      groundScreenY + this.camera.shakeY
    );
    ctx.scale(scale * this.camera.zoom, scale * this.camera.zoom);
    ctx.translate(-this.camera.x, 0);

    if (quality !== 'low') {
      drawAmbientParticles(ctx, params.arena, 1280, 720, params.time);
    }

    this.drawFighterEntity(ctx, params.enemy, params.enemyAnimator, 0, params.arena, params.time);
    this.drawFighterEntity(ctx, params.player, params.playerAnimator, 0, params.arena, params.time);

    for (let i = 0; i < params.projectiles.length; i++) {
      drawProjectile(ctx, params.projectiles[i], 0);
    }
    for (let i = 0; i < params.particles.length; i++) {
      drawParticle(ctx, params.particles[i], 0);
    }
    for (let i = 0; i < params.callouts.length; i++) {
      drawCallout(ctx, params.callouts[i], 0);
    }

    ctx.restore();

    if (quality !== 'low') {
      drawForegroundFog(ctx, params.arena.id, cssWidth, cssHeight, groundScreenY, this.camera.x, params.time);
    }

    if (params.flashAlpha > 0.01) {
      ctx.save();
      ctx.fillStyle = params.flashColor;
      ctx.globalAlpha = params.flashAlpha;
      ctx.fillRect(0, 0, cssWidth, cssHeight);
      ctx.restore();
    }
  }
}
