import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Keyboard,
  Maximize,
  Minimize,
  Monitor,
  Music,
  RotateCcw,
  Smartphone,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { DEFAULT_INPUT_BINDINGS } from '../game/core/InputManager';
import { BindableInputAction } from '../game/core/interfaces';
import { GraphicsQuality, PlayerProgress } from '../game/types';

interface SettingsModalProps {
  progress: PlayerProgress;
  isFullscreen: boolean;
  fullscreenSupported: boolean;
  onBack: () => void;
  onToggleMute: () => void;
  onChangeMusicVolume: (v: number) => void;
  onChangeSfxVolume: (v: number) => void;
  onChangeGraphicsQuality: (q: GraphicsQuality) => void;
  onChangeTouchControls: (m: 'auto' | 'on' | 'off') => void;
  onChangeDifficulty: (d: 'easy' | 'normal' | 'hard') => void;
  onRebindKey?: (action: BindableInputAction, code: string) => void;
  onResetKeyBindings?: () => void;
  onToggleFullscreen: () => void;
  onResetProgress: () => void;
}

const BINDABLE_LABELS: Array<{ action: BindableInputAction; label: string }> = [
  { action: 'left', label: 'Move Left' },
  { action: 'right', label: 'Move Right' },
  { action: 'up', label: 'Jump' },
  { action: 'down', label: 'Crouch' },
  { action: 'light', label: 'Light Punch' },
  { action: 'heavy', label: 'Heavy Strike' },
  { action: 'kick', label: 'Snap Kick' },
  { action: 'heavyKick', label: 'Heavy Kick' },
  { action: 'special', label: 'Special' },
  { action: 'dodge', label: 'Shadow Dodge' },
  { action: 'transform', label: 'Shadow Form' },
  { action: 'block', label: 'Block / Parry' },
];

function formatKeyCode(code: string): string {
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code === 'ArrowLeft') return '←';
  if (code === 'ArrowRight') return '→';
  if (code === 'ArrowUp') return '↑';
  if (code === 'ArrowDown') return '↓';
  if (code === 'ShiftLeft') return 'L-Shift';
  if (code === 'ShiftRight') return 'R-Shift';
  if (code === 'Space') return 'Space';
  return code;
}

const QUALITY_INFO: Record<GraphicsQuality, { label: string; desc: string }> = {
  low: {
    label: 'Low',
    desc: 'Best battery & FPS on mobile. Disables fog, ambient particles, and motion trails.',
  },
  medium: {
    label: 'Medium',
    desc: 'Balanced sharpness with reduced particles and lighter afterimage trails.',
  },
  high: {
    label: 'High',
    desc: 'Full cinematic quality with sharp scaling, drifting fog, embers, and trails.',
  },
};

export function SettingsModal({
  progress,
  isFullscreen,
  fullscreenSupported,
  onBack,
  onToggleMute,
  onChangeMusicVolume,
  onChangeSfxVolume,
  onChangeGraphicsQuality,
  onChangeTouchControls,
  onChangeDifficulty,
  onRebindKey,
  onResetKeyBindings,
  onToggleFullscreen,
  onResetProgress,
}: SettingsModalProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const [listeningAction, setListeningAction] = useState<BindableInputAction | null>(null);

  useEffect(() => {
    if (!listeningAction || !onRebindKey) return;
    const onKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.code === 'Escape') {
        setListeningAction(null);
        return;
      }
      onRebindKey(listeningAction, e.code);
      setListeningAction(null);
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [listeningAction, onRebindKey]);

  const musicPct = Math.round(progress.musicVolume * 100);
  const sfxPct = Math.round(progress.sfxVolume * 100);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#070609]/88 backdrop-blur-md p-3 sm:p-6">
      <div className="game-panel flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-sm animate-fade-in">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-white/10 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="flex h-9 w-9 items-center justify-center rounded border border-white/15 text-[#f3eee3]/85 hover:border-[#d4a24c]/70 hover:text-[#f2cf84] transition-colors"
              aria-label="Back"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <h2 className="font-display text-xl sm:text-2xl font-bold tracking-wide text-[#f7f2e8]">
              Settings
            </h2>
          </div>

          <button
            type="button"
            onClick={onToggleMute}
            className={`inline-flex items-center gap-2 rounded border px-3 py-1.5 text-xs font-semibold transition-colors ${
              progress.muted
                ? 'border-[#c43b3b]/60 bg-[#c43b3b]/15 text-[#ffb4a8]'
                : 'border-white/15 bg-black/45 text-[#f3eee3]/85 hover:border-[#d4a24c]/60'
            }`}
          >
            {progress.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            {progress.muted ? 'Muted' : 'Audio On'}
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="shadow-scroll overflow-y-auto p-5 sm:p-6 space-y-5">
          {/* Audio */}
          <section className="rounded-lg border border-white/10 bg-[#0d0b10] p-4 sm:p-5 space-y-4">
            <h3 className="text-xs font-semibold tracking-[0.2em] text-[#d4a24c] uppercase">
              Audio Mix
            </h3>

            <label className="block space-y-1.5">
              <div className="flex items-center justify-between text-xs sm:text-sm">
                <span className="inline-flex items-center gap-2 text-[#f3eee3]">
                  <Music className="w-4 h-4 text-[#d4a24c]" />
                  Background Music
                </span>
                <span className="font-semibold tabular-nums text-[#f2cf84]">
                  {progress.muted ? 'Muted' : `${musicPct}%`}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={musicPct}
                onChange={(e) => onChangeMusicVolume(Number(e.target.value) / 100)}
                className="shadow-slider w-full"
                aria-label="Background music volume"
              />
            </label>

            <label className="block space-y-1.5">
              <div className="flex items-center justify-between text-xs sm:text-sm">
                <span className="inline-flex items-center gap-2 text-[#f3eee3]">
                  <Volume2 className="w-4 h-4 text-[#5ec9a8]" />
                  Sound Effects
                </span>
                <span className="font-semibold tabular-nums text-[#5ec9a8]">
                  {progress.muted ? 'Muted' : `${sfxPct}%`}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={sfxPct}
                onChange={(e) => onChangeSfxVolume(Number(e.target.value) / 100)}
                className="shadow-slider w-full"
                aria-label="Sound effects volume"
              />
            </label>
          </section>

          {/* Graphics & Display */}
          <section className="rounded-lg border border-white/10 bg-[#0d0b10] p-4 sm:p-5 space-y-4">
            <h3 className="text-xs font-semibold tracking-[0.2em] text-[#d4a24c] uppercase">
              Graphics &amp; Display
            </h3>

            <div>
              <div className="mb-2 flex items-center justify-between text-xs sm:text-sm text-[#f3eee3]">
                <span className="inline-flex items-center gap-2">
                  <Monitor className="w-4 h-4 text-[#d4a24c]" />
                  Graphics Quality
                </span>
                <span className="text-xs font-semibold text-[#f2cf84]">
                  {QUALITY_INFO[progress.graphicsQuality].label}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(['low', 'medium', 'high'] as GraphicsQuality[]).map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => onChangeGraphicsQuality(q)}
                    className={`rounded border px-3 py-2 text-xs font-bold capitalize transition-all min-h-[40px] ${
                      progress.graphicsQuality === q
                        ? 'border-[#d4a24c] bg-[#d4a24c] text-[#0a090c]'
                        : 'border-white/15 bg-black/45 text-[#f3eee3]/80 hover:border-white/35'
                    }`}
                  >
                    {QUALITY_INFO[q].label}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs text-[#e6dfd2]/60">
                {QUALITY_INFO[progress.graphicsQuality].desc}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
              <div>
                <div className="text-sm font-medium text-[#f3eee3]">Fullscreen Mode</div>
                <p className="text-xs text-[#e6dfd2]/55">
                  {fullscreenSupported
                    ? 'Expand the arena to fill your entire display.'
                    : 'Fullscreen is not available in this browser view.'}
                </p>
              </div>
              <button
                type="button"
                onClick={onToggleFullscreen}
                disabled={!fullscreenSupported}
                className={`inline-flex items-center gap-2 rounded border px-4 py-2 text-xs font-bold transition-colors min-h-[40px] whitespace-nowrap ${
                  fullscreenSupported
                    ? 'border-[#d4a24c]/55 bg-[#d4a24c]/12 text-[#f2cf84] hover:bg-[#d4a24c] hover:text-[#0a090c]'
                    : 'border-white/10 bg-white/5 text-[#f3eee3]/35 cursor-not-allowed'
                }`}
              >
                {isFullscreen ? (
                  <>
                    <Minimize className="w-4 h-4" />
                    Exit Fullscreen
                  </>
                ) : (
                  <>
                    <Maximize className="w-4 h-4" />
                    Enter Fullscreen
                  </>
                )}
              </button>
            </div>
          </section>

          {/* Controls & Gameplay Preferences */}
          <section className="rounded-lg border border-white/10 bg-[#0d0b10] p-4 sm:p-5 space-y-4">
            <h3 className="text-xs font-semibold tracking-[0.2em] text-[#d4a24c] uppercase">
              Controls &amp; Gameplay
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-[#f3eee3]/90">
                  <Smartphone className="w-3.5 h-3.5 text-[#5ec9a8]" />
                  Mobile Touch Buttons
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['auto', 'on', 'off'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => onChangeTouchControls(m)}
                      className={`rounded border py-2 text-xs font-semibold capitalize transition-colors ${
                        progress.showTouchControls === m
                          ? 'border-[#5ec9a8] bg-[#5ec9a8] text-[#0a090c]'
                          : 'border-white/15 bg-black/45 text-[#f3eee3]/75 hover:border-white/35'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-2 text-xs font-medium text-[#f3eee3]/90">
                  Default AI Difficulty
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['easy', 'normal', 'hard'] as const).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => onChangeDifficulty(d)}
                      className={`rounded border py-2 text-xs font-semibold capitalize transition-colors ${
                        progress.aiDifficulty === d
                          ? 'border-[#d4a24c] bg-[#d4a24c] text-[#0a090c]'
                          : 'border-white/15 bg-black/45 text-[#f3eee3]/75 hover:border-white/35'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="rounded border border-white/10 bg-black/35 p-3.5 space-y-2.5">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#f2cf84]">
                <Keyboard className="w-4 h-4" />
                Desktop Controls
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 text-xs text-[#e6dfd2]/75">
                <span><strong className="text-[#f7f2e8]">A / D</strong> or Arrows — Move (double-tap run)</span>
                <span><strong className="text-[#f7f2e8]">W</strong> or Up — Jump</span>
                <span><strong className="text-[#f7f2e8]">S</strong> or Down — Crouch / evade highs</span>
                <span><strong className="text-[#f7f2e8]">Space</strong> — Block / timed Parry</span>
                <span><strong className="text-[#f7f2e8]">J</strong> — Light punch (3-hit chain)</span>
                <span><strong className="text-[#f7f2e8]">K</strong> — Heavy strike / low sweep</span>
                <span><strong className="text-[#f7f2e8]">U</strong> — Snap kick / Air kick</span>
                <span><strong className="text-[#f7f2e8]">I</strong> — Heavy spinning kick</span>
                <span><strong className="text-[#f7f2e8]">L</strong> — Special attack (full energy)</span>
                <span><strong className="text-[#f7f2e8]">Esc / P</strong> — Pause &amp; Resume</span>
              </div>
              <p className="pt-1 border-t border-white/10 text-[11px] text-[#e6dfd2]/60">
                <strong className="text-[#f3eee3]">Combos:</strong> Chain <strong className="text-[#f2cf84]">J→J→J</strong>,{' '}
                <strong className="text-[#f2cf84]">J→U</strong>, <strong className="text-[#f2cf84]">U→I</strong>, or{' '}
                <strong className="text-[#f2cf84]">J→K</strong> for fluid strikes, counters, and critical hits.{' '}
                <strong className="text-[#f3eee3]">Touch:</strong> Drag the left golden joystick to move, jump, or crouch.
                Tap the right diamond buttons for Punch (ATK), Kick (KCK), Heavy (HVY), Heavy Kick (HVK), Block (BLK), and Special (SP).
              </p>

              {onRebindKey && (
                <div className="pt-2.5 border-t border-white/10 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold tracking-wider uppercase text-[#f2cf84]">
                      Custom Key Bindings
                    </span>
                    {onResetKeyBindings && (
                      <button
                        type="button"
                        onClick={() => {
                          setListeningAction(null);
                          onResetKeyBindings();
                        }}
                        className="text-[11px] font-semibold text-[#e6dfd2]/65 hover:text-[#f2cf84] transition-colors"
                      >
                        Reset Defaults
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                    {BINDABLE_LABELS.map(({ action, label }) => {
                      const activeCodes = progress.keyBindings?.[action] ?? DEFAULT_INPUT_BINDINGS[action];
                      const isListening = listeningAction === action;
                      return (
                        <button
                          key={action}
                          type="button"
                          onClick={() => setListeningAction(isListening ? null : action)}
                          className={`rounded border px-2 py-1.5 text-center transition-colors ${
                            isListening
                              ? 'border-[#f2cf84] bg-[#d4a24c]/20 text-[#fff0c4]'
                              : 'border-white/12 bg-black/50 text-[#e6dfd2]/80 hover:border-[#d4a24c]/55'
                          }`}
                        >
                          <span className="block text-[9px] text-[#e6dfd2]/50 truncate">{label}</span>
                          <span className="block text-[11px] font-bold">
                            {isListening ? 'Press key…' : activeCodes.map(formatKeyCode).join(' / ')}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Local Save Data */}
          <section className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-white/10 bg-[#0d0b10] px-4 py-3.5">
            <div>
              <div className="text-xs font-semibold text-[#f3eee3]">Local Save Data</div>
              <p className="text-[11px] text-[#e6dfd2]/55">
                Coins, weapons, abilities, story progress, and Arena records are saved automatically on this device.
              </p>
            </div>
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 rounded border border-[#c43b3b]/45 px-3 py-1.5 text-xs font-semibold text-[#ff9f94] hover:bg-[#c43b3b]/15 transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Progress
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="rounded border border-white/20 px-3 py-1.5 text-xs text-[#e6dfd2]/80 hover:bg-white/5"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmReset(false);
                    onResetProgress();
                  }}
                  className="rounded bg-[#c43b3b] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#dc4c4c]"
                >
                  Confirm Reset
                </button>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
