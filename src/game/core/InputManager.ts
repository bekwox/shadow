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
  dodge: ['ShiftLeft', 'KeyE'],
  transform: ['KeyQ', 'KeyF'],
  block: ['Space'],
  pause: ['Escape', 'KeyP'],
};

export const P1_LOCAL_MP_BINDINGS: InputBindingMap = {
  left: ['KeyA'],
  right: ['KeyD'],
  up: ['KeyW'],
  down: ['KeyS'],
  light: ['KeyJ'],
  heavy: ['KeyK'],
  kick: ['KeyU'],
  heavyKick: ['KeyI'],
  special: ['KeyL'],
  dodge: ['ShiftLeft', 'KeyE'],
  transform: ['KeyQ', 'KeyF'],
  block: ['Space'],
  pause: ['Escape', 'KeyP'],
};

export const P2_LOCAL_MP_BINDINGS: InputBindingMap = {
  left: ['ArrowLeft'],
  right: ['ArrowRight'],
  up: ['ArrowUp'],
  down: ['ArrowDown'],
  light: ['Numpad1'],
  heavy: ['Numpad2'],
  kick: [],
  heavyKick: [],
  special: ['Numpad3'],
  dodge: ['ShiftRight', 'NumpadDecimal'],
  transform: ['Numpad4'],
  block: ['Numpad0'],
  pause: [],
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
    dodge: false,
    transform: false,
    lightPressed: false,
    heavyPressed: false,
    kickPressed: false,
    heavyKickPressed: false,
    specialPressed: false,
    dodgePressed: false,
    transformPressed: false,
    jumpPressed: false,
    runDir: 0,
  };
}

/**
 * Unified keyboard + touch InputManager with:
 * - Configurable key bindings
 * - Strict P1 / P2 isolation in Local 2-Player mode (zero keyboard conflicts)
 * - Input buffering (140ms window for crisp combos and jump cancels)
 * - Simultaneous directional + attack input merging
 * - Double-tap run detection for both players
 * - Automatic blur/hidden reset preventing stuck keys
 */
export class InputManager {
  private bindings: InputBindingMap;
  private localMpEnabled = false;
  private keyState: InputState = createEmptyInputState();
  private touchState: InputState = createEmptyInputState();
  private buffer: BufferedInputEntry[] = [];
  private lastTapDir: -1 | 0 | 1 = 0;
  private lastTapTime = -10;

  private p2KeyState: InputState = createEmptyInputState();
  private p2TouchState: InputState = createEmptyInputState();
  private p2Buffer: BufferedInputEntry[] = [];
  private p2LastTapDir: -1 | 0 | 1 = 0;
  private p2LastTapTime = -10;

  private pausedToggleCallback?: () => void;

  constructor(customBindings?: Partial<InputBindingMap>) {
    this.bindings = {
      ...DEFAULT_INPUT_BINDINGS,
      ...customBindings,
    };
  }

  public setLocalMultiplayer(enabled: boolean): void {
    this.localMpEnabled = enabled;
    this.clearAll();
  }

  public isLocalMultiplayer(): boolean {
    return this.localMpEnabled;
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

  private getActiveP1Bindings(): InputBindingMap {
    return this.localMpEnabled ? P1_LOCAL_MP_BINDINGS : this.bindings;
  }

  private matches(code: string, action: BindableInputAction): boolean {
    return this.getActiveP1Bindings()[action].includes(code);
  }

  private matchesP2(code: string, action: BindableInputAction): boolean {
    return P2_LOCAL_MP_BINDINGS[action].includes(code);
  }

  public shouldPreventDefault(code: string): boolean {
    return (
      code === 'Space' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      (this.localMpEnabled &&
        (code === 'Numpad0' ||
          code === 'Numpad1' ||
          code === 'Numpad2' ||
          code === 'Numpad3' ||
          code === 'Numpad4' ||
          code === 'NumpadDecimal'))
    );
  }

  public handleKeyDown(code: string, repeat: boolean, currentTime: number): boolean {
    if (repeat) return false;

    if (this.matches(code, 'pause')) {
      this.pausedToggleCallback?.();
      return true;
    }

    // Player 1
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
      this.pushBuffer(this.buffer, 'jump', currentTime);
    }
    if (this.matches(code, 'down')) {
      this.keyState.down = true;
    }
    if (this.matches(code, 'light')) {
      this.keyState.light = true;
      this.keyState.lightPressed = true;
      this.pushBuffer(this.buffer, 'light', currentTime);
    }
    if (this.matches(code, 'heavy')) {
      this.keyState.heavy = true;
      this.keyState.heavyPressed = true;
      this.pushBuffer(this.buffer, 'heavy', currentTime);
    }
    if (this.matches(code, 'kick')) {
      this.keyState.kick = true;
      this.keyState.kickPressed = true;
      this.pushBuffer(this.buffer, 'kick', currentTime);
    }
    if (this.matches(code, 'heavyKick')) {
      this.keyState.heavyKick = true;
      this.keyState.heavyKickPressed = true;
      this.pushBuffer(this.buffer, 'heavyKick', currentTime);
    }
    if (this.matches(code, 'special')) {
      this.keyState.special = true;
      this.keyState.specialPressed = true;
      this.pushBuffer(this.buffer, 'special', currentTime);
    }
    if (this.matches(code, 'dodge')) {
      this.keyState.dodge = true;
      this.keyState.dodgePressed = true;
      this.pushBuffer(this.buffer, 'dodge', currentTime);
    }
    if (this.matches(code, 'transform')) {
      this.keyState.transform = true;
      this.keyState.transformPressed = true;
      this.pushBuffer(this.buffer, 'transform', currentTime);
    }
    if (this.matches(code, 'block')) {
      this.keyState.block = true;
    }

    // Player 2 (only in Local 2-Player mode)
    if (this.localMpEnabled) {
      if (this.matchesP2(code, 'left')) {
        if (this.p2LastTapDir === -1 && currentTime - this.p2LastTapTime < DOUBLE_TAP_WINDOW_SEC) {
          this.p2KeyState.runDir = -1;
        }
        this.p2LastTapDir = -1;
        this.p2LastTapTime = currentTime;
        this.p2KeyState.left = true;
      }
      if (this.matchesP2(code, 'right')) {
        if (this.p2LastTapDir === 1 && currentTime - this.p2LastTapTime < DOUBLE_TAP_WINDOW_SEC) {
          this.p2KeyState.runDir = 1;
        }
        this.p2LastTapDir = 1;
        this.p2LastTapTime = currentTime;
        this.p2KeyState.right = true;
      }
      if (this.matchesP2(code, 'up')) {
        this.p2KeyState.up = true;
        this.p2KeyState.jumpPressed = true;
        this.pushBuffer(this.p2Buffer, 'jump', currentTime);
      }
      if (this.matchesP2(code, 'down')) {
        this.p2KeyState.down = true;
      }
      if (this.matchesP2(code, 'light')) {
        this.p2KeyState.light = true;
        this.p2KeyState.lightPressed = true;
        this.pushBuffer(this.p2Buffer, 'light', currentTime);
      }
      if (this.matchesP2(code, 'heavy')) {
        this.p2KeyState.heavy = true;
        this.p2KeyState.heavyPressed = true;
        this.pushBuffer(this.p2Buffer, 'heavy', currentTime);
      }
      if (this.matchesP2(code, 'special')) {
        this.p2KeyState.special = true;
        this.p2KeyState.specialPressed = true;
        this.pushBuffer(this.p2Buffer, 'special', currentTime);
      }
      if (this.matchesP2(code, 'dodge')) {
        this.p2KeyState.dodge = true;
        this.p2KeyState.dodgePressed = true;
        this.pushBuffer(this.p2Buffer, 'dodge', currentTime);
      }
      if (this.matchesP2(code, 'transform')) {
        this.p2KeyState.transform = true;
        this.p2KeyState.transformPressed = true;
        this.pushBuffer(this.p2Buffer, 'transform', currentTime);
      }
      if (this.matchesP2(code, 'block')) {
        this.p2KeyState.block = true;
      }
    }

    return false;
  }

  public handleKeyUp(code: string): void {
    // Player 1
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
    if (this.matches(code, 'dodge')) this.keyState.dodge = false;
    if (this.matches(code, 'transform')) this.keyState.transform = false;
    if (this.matches(code, 'block')) this.keyState.block = false;

    // Player 2
    if (this.localMpEnabled) {
      if (this.matchesP2(code, 'left')) {
        this.p2KeyState.left = false;
        if (this.p2KeyState.runDir === -1) this.p2KeyState.runDir = 0;
      }
      if (this.matchesP2(code, 'right')) {
        this.p2KeyState.right = false;
        if (this.p2KeyState.runDir === 1) this.p2KeyState.runDir = 0;
      }
      if (this.matchesP2(code, 'up')) this.p2KeyState.up = false;
      if (this.matchesP2(code, 'down')) this.p2KeyState.down = false;
      if (this.matchesP2(code, 'light')) this.p2KeyState.light = false;
      if (this.matchesP2(code, 'heavy')) this.p2KeyState.heavy = false;
      if (this.matchesP2(code, 'special')) this.p2KeyState.special = false;
      if (this.matchesP2(code, 'dodge')) this.p2KeyState.dodge = false;
      if (this.matchesP2(code, 'transform')) this.p2KeyState.transform = false;
      if (this.matchesP2(code, 'block')) this.p2KeyState.block = false;
    }
  }

  private applyTouchToState(
    target: InputState,
    buffer: BufferedInputEntry[],
    control: keyof InputState,
    pressed: boolean,
    currentTime: number
  ): void {
    if (control === 'light') {
      if (pressed && !target.light) {
        target.lightPressed = true;
        this.pushBuffer(buffer, 'light', currentTime);
      }
      target.light = pressed;
    } else if (control === 'heavy') {
      if (pressed && !target.heavy) {
        target.heavyPressed = true;
        this.pushBuffer(buffer, 'heavy', currentTime);
      }
      target.heavy = pressed;
    } else if (control === 'kick') {
      if (pressed && !target.kick) {
        target.kickPressed = true;
        this.pushBuffer(buffer, 'kick', currentTime);
      }
      target.kick = pressed;
    } else if (control === 'heavyKick') {
      if (pressed && !target.heavyKick) {
        target.heavyKickPressed = true;
        this.pushBuffer(buffer, 'heavyKick', currentTime);
      }
      target.heavyKick = pressed;
    } else if (control === 'special') {
      if (pressed && !target.special) {
        target.specialPressed = true;
        this.pushBuffer(buffer, 'special', currentTime);
      }
      target.special = pressed;
    } else if (control === 'dodge') {
      if (pressed && !target.dodge) {
        target.dodgePressed = true;
        this.pushBuffer(buffer, 'dodge', currentTime);
      }
      target.dodge = pressed;
    } else if (control === 'transform') {
      if (pressed && !target.transform) {
        target.transformPressed = true;
        this.pushBuffer(buffer, 'transform', currentTime);
      }
      target.transform = pressed;
    } else if (control === 'up') {
      if (pressed && !target.up) {
        target.jumpPressed = true;
        this.pushBuffer(buffer, 'jump', currentTime);
      }
      target.up = pressed;
    } else if (control === 'left' || control === 'right' || control === 'down' || control === 'block') {
      target[control] = pressed;
    }
  }

  public setTouchControl(control: keyof InputState, pressed: boolean, currentTime = 0): void {
    this.applyTouchToState(this.touchState, this.buffer, control, pressed, currentTime);
  }

  public setP2TouchControl(control: keyof InputState, pressed: boolean, currentTime = 0): void {
    this.applyTouchToState(this.p2TouchState, this.p2Buffer, control, pressed, currentTime);
  }

  private pushBuffer(buffer: BufferedInputEntry[], action: BufferedActionKey, currentTime: number): void {
    this.pruneBuffer(buffer, currentTime);
    buffer.push({ action, timestamp: currentTime });
    if (buffer.length > 8) buffer.shift();
  }

  private pruneBuffer(buffer: BufferedInputEntry[], currentTime: number): void {
    while (buffer.length > 0 && currentTime - buffer[0].timestamp > BUFFER_WINDOW_SEC) {
      buffer.shift();
    }
  }

  public hasBuffered(action: BufferedActionKey, currentTime: number): boolean {
    this.pruneBuffer(this.buffer, currentTime);
    return this.buffer.some((entry) => entry.action === action);
  }

  public consumeBuffered(action: BufferedActionKey, currentTime: number): boolean {
    this.pruneBuffer(this.buffer, currentTime);
    const idx = this.buffer.findIndex((entry) => entry.action === action);
    if (idx === -1) return false;
    this.buffer.splice(idx, 1);
    return true;
  }

  private sampleAndConsume(
    keyState: InputState,
    touchState: InputState,
    buffer: BufferedInputEntry[],
    currentTime: number
  ): InputState {
    this.pruneBuffer(buffer, currentTime);
    const has = (action: BufferedActionKey) => buffer.some((entry) => entry.action === action);
    const merged: InputState = {
      left: keyState.left || touchState.left,
      right: keyState.right || touchState.right,
      up: keyState.up || touchState.up,
      down: keyState.down || touchState.down,
      light: keyState.light || touchState.light,
      heavy: keyState.heavy || touchState.heavy,
      kick: keyState.kick || touchState.kick,
      heavyKick: keyState.heavyKick || touchState.heavyKick,
      special: keyState.special || touchState.special,
      block: keyState.block || touchState.block,
      dodge: keyState.dodge || touchState.dodge,
      transform: keyState.transform || touchState.transform,
      lightPressed: has('light'),
      heavyPressed: has('heavy'),
      kickPressed: has('kick'),
      heavyKickPressed: has('heavyKick'),
      specialPressed: has('special'),
      dodgePressed: has('dodge'),
      transformPressed: has('transform'),
      jumpPressed: has('jump'),
      runDir: keyState.runDir,
    };

    keyState.lightPressed = false;
    keyState.heavyPressed = false;
    keyState.kickPressed = false;
    keyState.heavyKickPressed = false;
    keyState.specialPressed = false;
    keyState.dodgePressed = false;
    keyState.transformPressed = false;
    keyState.jumpPressed = false;
    touchState.lightPressed = false;
    touchState.heavyPressed = false;
    touchState.kickPressed = false;
    touchState.heavyKickPressed = false;
    touchState.specialPressed = false;
    touchState.dodgePressed = false;
    touchState.transformPressed = false;
    touchState.jumpPressed = false;
    buffer.length = 0;

    return merged;
  }

  public getCombinedInput(currentTime: number): InputState {
    return this.sampleAndConsume(this.keyState, this.touchState, this.buffer, currentTime);
  }

  public getCombinedP2Input(currentTime: number): InputState {
    return this.sampleAndConsume(this.p2KeyState, this.p2TouchState, this.p2Buffer, currentTime);
  }

  public clearAll(): void {
    this.keyState = createEmptyInputState();
    this.touchState = createEmptyInputState();
    this.buffer.length = 0;
    this.p2KeyState = createEmptyInputState();
    this.p2TouchState = createEmptyInputState();
    this.p2Buffer.length = 0;
  }
}
