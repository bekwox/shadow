import { InputState } from '../types';
import {
  BindableInputAction,
  BufferedActionKey,
  BufferedInputEntry,
  InputBindingMap,
} from './interfaces';

export const DEFAULT_INPUT_BINDINGS: InputBindingMap = {
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  up: ['KeyW', 'ArrowUp'],
  down: ['KeyS', 'ArrowDown'],
  light: ['KeyJ'],
  heavy: ['KeyK'],
  kick: ['KeyU'],
  heavyKick: ['KeyI'],
  special: ['KeyL'],
  block: ['Space'],
  pause: ['Escape', 'KeyP'],
};

const BUFFER_WINDOW_SEC = 0.14;
const DOUBLE_TAP_WINDOW_SEC = 0.26;

export function createEmptyInputState(): InputState {
  return {
    left: false,
    right: false,
    up: false,
    down: false,
    light: false,
    heavy: false,
    kick: false,
    heavyKick: false,
    special: false,
    block: false,
    lightPressed: false,
    heavyPressed: false,
    kickPressed: false,
    heavyKickPressed: false,
    specialPressed: false,
    jumpPressed: false,
    runDir: 0,
  };
}

/**
 * Unified keyboard + touch InputManager with:
 * - Configurable key bindings
 * - Input buffering (140ms window for crisp combos and jump cancels)
 * - Simultaneous directional + attack input merging
 * - Double-tap run detection
 * - Automatic blur/hidden reset preventing stuck keys
 */
export class InputManager {
  private bindings: InputBindingMap;
  private keyState: InputState = createEmptyInputState();
  private touchState: InputState = createEmptyInputState();
  private buffer: BufferedInputEntry[] = [];
  private lastTapDir: -1 | 0 | 1 = 0;
  private lastTapTime = -10;
  private pausedToggleCallback?: () => void;

  constructor(customBindings?: Partial<InputBindingMap>) {
    this.bindings = {
      ...DEFAULT_INPUT_BINDINGS,
      ...customBindings,
    };
  }

  public setPauseCallback(cb: () => void): void {
    this.pausedToggleCallback = cb;
  }

  public getBindings(): InputBindingMap {
    return this.bindings;
  }

  public rebind(action: BindableInputAction, codes: string[]): void {
    if (codes.length === 0) return;
    this.bindings[action] = [...codes];
  }

  private matches(code: string, action: BindableInputAction): boolean {
    return this.bindings[action].includes(code);
  }

  public shouldPreventDefault(code: string): boolean {
    return (
      code === 'Space' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight'
    );
  }

  public handleKeyDown(code: string, repeat: boolean, currentTime: number): boolean {
    if (repeat) return false;

    if (this.matches(code, 'pause')) {
      this.pausedToggleCallback?.();
      return true;
    }

    if (this.matches(code, 'left')) {
      if (this.lastTapDir === -1 && currentTime - this.lastTapTime < DOUBLE_TAP_WINDOW_SEC) {
        this.keyState.runDir = -1;
      }
      this.lastTapDir = -1;
      this.lastTapTime = currentTime;
      this.keyState.left = true;
    }
    if (this.matches(code, 'right')) {
      if (this.lastTapDir === 1 && currentTime - this.lastTapTime < DOUBLE_TAP_WINDOW_SEC) {
        this.keyState.runDir = 1;
      }
      this.lastTapDir = 1;
      this.lastTapTime = currentTime;
      this.keyState.right = true;
    }
    if (this.matches(code, 'up')) {
      this.keyState.up = true;
      this.keyState.jumpPressed = true;
      this.pushBuffer('jump', currentTime);
    }
    if (this.matches(code, 'down')) {
      this.keyState.down = true;
    }
    if (this.matches(code, 'light')) {
      this.keyState.light = true;
      this.keyState.lightPressed = true;
      this.pushBuffer('light', currentTime);
    }
    if (this.matches(code, 'heavy')) {
      this.keyState.heavy = true;
      this.keyState.heavyPressed = true;
      this.pushBuffer('heavy', currentTime);
    }
    if (this.matches(code, 'kick')) {
      this.keyState.kick = true;
      this.keyState.kickPressed = true;
      this.pushBuffer('kick', currentTime);
    }
    if (this.matches(code, 'heavyKick')) {
      this.keyState.heavyKick = true;
      this.keyState.heavyKickPressed = true;
      this.pushBuffer('heavyKick', currentTime);
    }
    if (this.matches(code, 'special')) {
      this.keyState.special = true;
      this.keyState.specialPressed = true;
      this.pushBuffer('special', currentTime);
    }
    if (this.matches(code, 'block')) {
      this.keyState.block = true;
    }
    return false;
  }

  public handleKeyUp(code: string): void {
    if (this.matches(code, 'left')) {
      this.keyState.left = false;
      if (this.keyState.runDir === -1) this.keyState.runDir = 0;
    }
    if (this.matches(code, 'right')) {
      this.keyState.right = false;
      if (this.keyState.runDir === 1) this.keyState.runDir = 0;
    }
    if (this.matches(code, 'up')) this.keyState.up = false;
    if (this.matches(code, 'down')) this.keyState.down = false;
    if (this.matches(code, 'light')) this.keyState.light = false;
    if (this.matches(code, 'heavy')) this.keyState.heavy = false;
    if (this.matches(code, 'kick')) this.keyState.kick = false;
    if (this.matches(code, 'heavyKick')) this.keyState.heavyKick = false;
    if (this.matches(code, 'special')) this.keyState.special = false;
    if (this.matches(code, 'block')) this.keyState.block = false;
  }

  public setTouchControl(control: keyof InputState, pressed: boolean, currentTime = 0): void {
    if (control === 'light') {
      if (pressed && !this.touchState.light) {
        this.touchState.lightPressed = true;
        this.pushBuffer('light', currentTime);
      }
      this.touchState.light = pressed;
    } else if (control === 'heavy') {
      if (pressed && !this.touchState.heavy) {
        this.touchState.heavyPressed = true;
        this.pushBuffer('heavy', currentTime);
      }
      this.touchState.heavy = pressed;
    } else if (control === 'kick') {
      if (pressed && !this.touchState.kick) {
        this.touchState.kickPressed = true;
        this.pushBuffer('kick', currentTime);
      }
      this.touchState.kick = pressed;
    } else if (control === 'heavyKick') {
      if (pressed && !this.touchState.heavyKick) {
        this.touchState.heavyKickPressed = true;
        this.pushBuffer('heavyKick', currentTime);
      }
      this.touchState.heavyKick = pressed;
    } else if (control === 'special') {
      if (pressed && !this.touchState.special) {
        this.touchState.specialPressed = true;
        this.pushBuffer('special', currentTime);
      }
      this.touchState.special = pressed;
    } else if (control === 'up') {
      if (pressed && !this.touchState.up) {
        this.touchState.jumpPressed = true;
        this.pushBuffer('jump', currentTime);
      }
      this.touchState.up = pressed;
    } else if (control === 'left' || control === 'right' || control === 'down' || control === 'block') {
      this.touchState[control] = pressed;
    }
  }

  private pushBuffer(action: BufferedActionKey, currentTime: number): void {
    this.pruneBuffer(currentTime);
    this.buffer.push({ action, timestamp: currentTime });
    if (this.buffer.length > 8) this.buffer.shift();
  }

  private pruneBuffer(currentTime: number): void {
    while (this.buffer.length > 0 && currentTime - this.buffer[0].timestamp > BUFFER_WINDOW_SEC) {
      this.buffer.shift();
    }
  }

  public hasBuffered(action: BufferedActionKey, currentTime: number): boolean {
    this.pruneBuffer(currentTime);
    return this.buffer.some((entry) => entry.action === action);
  }

  public consumeBuffered(action: BufferedActionKey, currentTime: number): boolean {
    this.pruneBuffer(currentTime);
    const idx = this.buffer.findIndex((entry) => entry.action === action);
    if (idx === -1) return false;
    this.buffer.splice(idx, 1);
    return true;
  }

  public getCombinedInput(currentTime: number): InputState {
    this.pruneBuffer(currentTime);
    const merged: InputState = {
      left: this.keyState.left || this.touchState.left,
      right: this.keyState.right || this.touchState.right,
      up: this.keyState.up || this.touchState.up,
      down: this.keyState.down || this.touchState.down,
      light: this.keyState.light || this.touchState.light,
      heavy: this.keyState.heavy || this.touchState.heavy,
      kick: this.keyState.kick || this.touchState.kick,
      heavyKick: this.keyState.heavyKick || this.touchState.heavyKick,
      special: this.keyState.special || this.touchState.special,
      block: this.keyState.block || this.touchState.block,
      lightPressed: this.hasBuffered('light', currentTime),
      heavyPressed: this.hasBuffered('heavy', currentTime),
      kickPressed: this.hasBuffered('kick', currentTime),
      heavyKickPressed: this.hasBuffered('heavyKick', currentTime),
      specialPressed: this.hasBuffered('special', currentTime),
      jumpPressed: this.hasBuffered('jump', currentTime),
      runDir: this.keyState.runDir,
    };

    // Clear one-shot edges immediately after sampling
    this.keyState.lightPressed = false;
    this.keyState.heavyPressed = false;
    this.keyState.kickPressed = false;
    this.keyState.heavyKickPressed = false;
    this.keyState.specialPressed = false;
    this.keyState.jumpPressed = false;
    this.touchState.lightPressed = false;
    this.touchState.heavyPressed = false;
    this.touchState.kickPressed = false;
    this.touchState.heavyKickPressed = false;
    this.touchState.specialPressed = false;
    this.touchState.jumpPressed = false;
    this.buffer.length = 0;

    return merged;
  }

  public clearAll(): void {
    this.keyState = createEmptyInputState();
    this.touchState = createEmptyInputState();
    this.buffer.length = 0;
  }
}
