import { FighterAction } from '../types';
import {
  AnimationClip,
  AnimationEvent,
  AttackFrameEvent,
  SpriteSheetDefinition,
} from './interfaces';

export type AnimationEventListener = (event: AnimationEvent) => void;

/**
 * Safe sprite-sheet image cache for optional raster sprite sheets.
 * Fighters seamlessly render via the articulated skeletal silhouette renderer
 * whenever a clip has no loaded raster sprite sheet.
 */
export class SpriteSheetRegistry {
  private defs = new Map<string, SpriteSheetDefinition>();
  private images = new Map<string, HTMLImageElement>();
  private status = new Map<string, 'loading' | 'ready' | 'error'>();

  public register(def: SpriteSheetDefinition): void {
    this.defs.set(def.id, def);
    if (typeof Image === 'undefined') return;
    if (this.images.has(def.id)) return;
    const img = new Image();
    this.status.set(def.id, 'loading');
    img.onload = () => {
      this.status.set(def.id, 'ready');
    };
    img.onerror = () => {
      this.status.set(def.id, 'error');
    };
    img.src = def.src;
    this.images.set(def.id, img);
  }

  public getReadySheet(id: string): { def: SpriteSheetDefinition; image: HTMLImageElement } | null {
    const def = this.defs.get(id);
    const img = this.images.get(id);
    if (!def || !img || this.status.get(id) !== 'ready') return null;
    return { def, image: img };
  }

  public has(id: string): boolean {
    return this.defs.has(id);
  }
}

function makeClip(
  id: FighterAction,
  frameCount: number,
  fps: number,
  loop: boolean,
  transitionDuration: number,
  events: AttackFrameEvent[] = [],
  nextOnComplete?: FighterAction
): AnimationClip {
  return {
    id,
    frames: Array.from({ length: frameCount }, (_, i) => i),
    fps,
    loop,
    transitionDuration,
    events,
    nextOnComplete,
  };
}

/**
 * Distinct animation clips for every fighting action (never reusing a generic clip).
 * Attack frame events mirror real startup/active/recovery timing.
 */
export const DEFAULT_FIGHTER_CLIPS: Record<FighterAction, AnimationClip> = {
  idle: makeClip('idle', 6, 8, true, 0.12),
  walk_fwd: makeClip('walk_fwd', 6, 10, true, 0.1),
  walk_back: makeClip('walk_back', 6, 9, true, 0.1),
  run: makeClip('run', 6, 14, true, 0.08),
  jump: makeClip('jump', 3, 12, false, 0.07),
  fall: makeClip('fall', 3, 10, true, 0.08),
  land: makeClip('land', 2, 16, false, 0.06, [], 'idle'),
  crouch: makeClip('crouch', 2, 8, true, 0.08),
  block: makeClip('block', 2, 8, true, 0.06),
  dodge: makeClip('dodge', 4, 18, false, 0.03, [], 'idle'),
  light1: makeClip('light1', 4, 18, false, 0.04, [
    { id: 'l1_active', time: 0.08, phase: 'active_start' },
    { id: 'l1_end', time: 0.18, phase: 'active_end' },
    { id: 'l1_rec', time: 0.19, phase: 'recovery' },
  ], 'idle'),
  light2: makeClip('light2', 4, 18, false, 0.04, [
    { id: 'l2_active', time: 0.09, phase: 'active_start' },
    { id: 'l2_end', time: 0.19, phase: 'active_end' },
    { id: 'l2_rec', time: 0.2, phase: 'recovery' },
  ], 'idle'),
  light3: makeClip('light3', 5, 16, false, 0.04, [
    { id: 'l3_active', time: 0.12, phase: 'active_start' },
    { id: 'l3_end', time: 0.24, phase: 'active_end' },
    { id: 'l3_rec', time: 0.25, phase: 'recovery' },
  ], 'idle'),
  kick: makeClip('kick', 4, 18, false, 0.04, [
    { id: 'k_active', time: 0.09, phase: 'active_start' },
    { id: 'k_end', time: 0.21, phase: 'active_end' },
    { id: 'k_rec', time: 0.22, phase: 'recovery' },
  ], 'idle'),
  heavy_kick: makeClip('heavy_kick', 5, 16, false, 0.05, [
    { id: 'hk_active', time: 0.17, phase: 'active_start' },
    { id: 'hk_end', time: 0.31, phase: 'active_end' },
    { id: 'hk_rec', time: 0.32, phase: 'recovery' },
  ], 'idle'),
  air_kick: makeClip('air_kick', 4, 16, false, 0.05, [
    { id: 'ak_active', time: 0.08, phase: 'active_start' },
    { id: 'ak_end', time: 0.26, phase: 'active_end' },
  ], 'fall'),
  air_light: makeClip('air_light', 3, 18, false, 0.04, [
    { id: 'al_active', time: 0.07, phase: 'active_start' },
    { id: 'al_end', time: 0.21, phase: 'active_end' },
  ], 'fall'),
  crouch_light: makeClip('crouch_light', 3, 18, false, 0.04, [
    { id: 'cl_active', time: 0.08, phase: 'active_start' },
    { id: 'cl_end', time: 0.19, phase: 'active_end' },
  ], 'crouch'),
  heavy: makeClip('heavy', 6, 15, false, 0.05, [
    { id: 'h_active', time: 0.22, phase: 'active_start' },
    { id: 'h_end', time: 0.35, phase: 'active_end' },
    { id: 'h_rec', time: 0.36, phase: 'recovery' },
  ], 'idle'),
  air_heavy: makeClip('air_heavy', 4, 16, false, 0.05, [
    { id: 'ah_active', time: 0.13, phase: 'active_start' },
    { id: 'ah_end', time: 0.31, phase: 'active_end' },
  ], 'fall'),
  crouch_heavy: makeClip('crouch_heavy', 5, 15, false, 0.05, [
    { id: 'ch_active', time: 0.18, phase: 'active_start' },
    { id: 'ch_end', time: 0.32, phase: 'active_end' },
  ], 'crouch'),
  special: makeClip('special', 7, 16, false, 0.06, [
    { id: 'sp_trig', time: 0.24, phase: 'special_trigger' },
    { id: 'sp_active', time: 0.24, phase: 'active_start' },
    { id: 'sp_end', time: 0.44, phase: 'active_end' },
    { id: 'sp_rec', time: 0.45, phase: 'recovery' },
  ], 'idle'),
  hitstun: makeClip('hitstun', 3, 14, false, 0.03),
  blockstun: makeClip('blockstun', 2, 16, false, 0.03),
  parry_stun: makeClip('parry_stun', 3, 12, false, 0.03),
  knockdown: makeClip('knockdown', 4, 10, false, 0.06),
  getup: makeClip('getup', 3, 12, false, 0.08, [], 'idle'),
  victory: makeClip('victory', 5, 8, true, 0.16),
  defeat: makeClip('defeat', 5, 8, false, 0.16),
};

/**
 * Reusable AnimationController managing frame timing, loops vs one-shots,
 * smooth transitions, lifecycle callbacks, and attack frame events.
 */
export class AnimationController {
  private clips: Record<FighterAction, AnimationClip>;
  private currentClipId: FighterAction = 'idle';
  private previousClipId: FighterAction = 'idle';
  private elapsed = 0;
  private transitionElapsed = 1;
  private currentFrameIndex = 0;
  private firedEventIds = new Set<string>();
  private completed = false;
  private listeners = new Set<AnimationEventListener>();

  constructor(clips: Record<FighterAction, AnimationClip> = DEFAULT_FIGHTER_CLIPS) {
    this.clips = clips;
  }

  public subscribe(listener: AnimationEventListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private emit(event: AnimationEvent): void {
    if (this.listeners.size === 0) return;
    this.listeners.forEach((fn) => fn(event));
  }

  public play(clipId: FighterAction, forceRestart = false): void {
    if (this.currentClipId === clipId && !forceRestart) return;
    const prevClip = this.currentClipId;
    this.emit({
      type: 'exit',
      clipId: prevClip,
      frameIndex: this.currentFrameIndex,
      time: this.elapsed,
    });

    this.previousClipId = prevClip;
    this.currentClipId = clipId;
    this.elapsed = 0;
    this.transitionElapsed = 0;
    this.currentFrameIndex = 0;
    this.firedEventIds.clear();
    this.completed = false;

    this.emit({
      type: 'enter',
      clipId,
      frameIndex: 0,
      time: 0,
    });
  }

  public syncExternalTime(clipId: FighterAction, externalTime: number): void {
    if (this.currentClipId !== clipId) {
      this.play(clipId, true);
    }
    this.updateToTime(externalTime);
  }

  public update(dt: number): void {
    const clip = this.clips[this.currentClipId];
    this.transitionElapsed = Math.min(clip.transitionDuration, this.transitionElapsed + dt);
    this.updateToTime(this.elapsed + dt);
  }

  private updateToTime(targetTime: number): void {
    const clip = this.clips[this.currentClipId];
    const safeFps = Math.max(1, clip.fps);
    const frameCount = Math.max(1, clip.frames.length);
    const duration = frameCount / safeFps;

    const prevTime = this.elapsed;
    this.elapsed = targetTime;

    // Trigger attack frame events crossed during this step
    for (let i = 0; i < clip.events.length; i++) {
      const ev = clip.events[i];
      if (!this.firedEventIds.has(ev.id) && ev.time <= targetTime && ev.time >= Math.min(prevTime, ev.time)) {
        this.firedEventIds.add(ev.id);
        this.emit({
          type: 'attack_event',
          clipId: this.currentClipId,
          frameIndex: this.currentFrameIndex,
          time: targetTime,
          attackEvent: ev,
        });
      }
    }

    const rawFrame = Math.floor(targetTime * safeFps);
    const nextFrame = clip.loop ? rawFrame % frameCount : Math.min(frameCount - 1, rawFrame);

    if (nextFrame !== this.currentFrameIndex) {
      this.currentFrameIndex = nextFrame;
      this.emit({
        type: 'frame',
        clipId: this.currentClipId,
        frameIndex: nextFrame,
        time: targetTime,
      });
    }

    if (!clip.loop && targetTime >= duration && !this.completed) {
      this.completed = true;
      this.emit({
        type: 'complete',
        clipId: this.currentClipId,
        frameIndex: frameCount - 1,
        time: duration,
      });
    }
  }

  public getCurrentClip(): AnimationClip {
    return this.clips[this.currentClipId];
  }

  public getPreviousClipId(): FighterAction {
    return this.previousClipId;
  }

  public getCurrentFrame(): number {
    const clip = this.clips[this.currentClipId];
    return clip.frames[this.currentFrameIndex] ?? 0;
  }

  public getTransitionAlpha(): number {
    const clip = this.clips[this.currentClipId];
    if (clip.transitionDuration <= 0) return 1;
    return Math.min(1, this.transitionElapsed / clip.transitionDuration);
  }

  public isComplete(): boolean {
    return this.completed;
  }

  public getElapsed(): number {
    return this.elapsed;
  }
}
