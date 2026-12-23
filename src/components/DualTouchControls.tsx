import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Shield, Sparkles, Sword, Zap } from 'lucide-react';
import { InputState } from '../game/types';

interface DualTouchControlsProps {
  p1Accent: string;
  p2Accent: string;
  p1SpecialReady: boolean;
  p2SpecialReady: boolean;
  onP1Control: (control: keyof InputState, pressed: boolean) => void;
  onP2Control: (control: keyof InputState, pressed: boolean) => void;
}

function PadButton({
  control,
  onControl,
  label,
  className = '',
  style,
  children,
}: {
  control: keyof InputState;
  onControl: (control: keyof InputState, pressed: boolean) => void;
  label: string;
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      className={`touch-control select-none flex items-center justify-center rounded-full border active:scale-92 transition-transform backdrop-blur-sm ${className}`}
      style={style}
      onPointerDown={(e) => {
        e.preventDefault();
        (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
        onControl(control, true);
      }}
      onPointerUp={(e) => {
        e.preventDefault();
        onControl(control, false);
      }}
      onPointerCancel={(e) => {
        e.preventDefault();
        onControl(control, false);
      }}
      onPointerLeave={(e) => {
        e.preventDefault();
        onControl(control, false);
      }}
    >
      {children}
    </button>
  );
}

function MiniPlayerPad({
  playerLabel,
  accentColor,
  specialReady,
  onControl,
  align,
}: {
  playerLabel: string;
  accentColor: string;
  specialReady: boolean;
  onControl: (control: keyof InputState, pressed: boolean) => void;
  align: 'left' | 'right';
}) {
  return (
    <div
      className={`pointer-events-auto touch-none select-none flex flex-col gap-1.5 rounded-xl border border-[#d4a24c]/30 bg-[#08070b]/62 p-2 backdrop-blur-sm shadow-[0_8px_24px_rgba(0,0,0,0.72)] ${
        align === 'left' ? 'items-start' : 'items-end'
      }`}
    >
      <span
        className="text-[9px] font-extrabold uppercase tracking-[0.2em] px-1"
        style={{ color: accentColor }}
      >
        {playerLabel}
      </span>

      <div className={`flex items-center gap-2 ${align === 'right' ? 'flex-row-reverse' : ''}`}>
        {/* Directional D-Pad */}
        <div className="grid grid-cols-3 grid-rows-3 gap-1 w-[96px] h-[96px] sm:w-[112px] sm:h-[112px]">
          <div />
          <PadButton
            control="up"
            onControl={onControl}
            label={`${playerLabel} Jump`}
            className="bg-black/70 border-[#d4a24c]/45 text-[#f3eee3]"
          >
            <ArrowUp className="w-3.5 h-3.5" />
          </PadButton>
          <div />
          <PadButton
            control="left"
            onControl={onControl}
            label={`${playerLabel} Move Left`}
            className="bg-black/70 border-[#d4a24c]/45 text-[#f3eee3]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
          </PadButton>
          <div />
          <PadButton
            control="right"
            onControl={onControl}
            label={`${playerLabel} Move Right`}
            className="bg-black/70 border-[#d4a24c]/45 text-[#f3eee3]"
          >
            <ArrowRight className="w-3.5 h-3.5" />
          </PadButton>
          <div />
          <PadButton
            control="down"
            onControl={onControl}
            label={`${playerLabel} Crouch`}
            className="bg-black/70 border-[#d4a24c]/45 text-[#f3eee3]"
          >
            <ArrowDown className="w-3.5 h-3.5" />
          </PadButton>
          <div />
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-2 gap-1.5">
          <PadButton
            control="light"
            onControl={onControl}
            label={`${playerLabel} Light Attack`}
            className="h-10 w-10 sm:h-11 sm:w-11 bg-[#3a2a14]/88 border-[#f2cf84] text-[#ffe9b5]"
          >
            <Sword className="w-4 h-4" />
          </PadButton>
          <PadButton
            control="heavy"
            onControl={onControl}
            label={`${playerLabel} Heavy Attack`}
            className="h-10 w-10 sm:h-11 sm:w-11 bg-[#361614]/88 border-[#f06e46] text-[#ffe0cc]"
          >
            <Zap className="w-4 h-4" />
          </PadButton>
          <PadButton
            control="block"
            onControl={onControl}
            label={`${playerLabel} Block`}
            className="h-10 w-10 sm:h-11 sm:w-11 bg-[#0c0d14]/84 border-[#b7c4d8]/65 text-[#eef3fb]"
          >
            <Shield className="w-4 h-4" />
          </PadButton>
          <PadButton
            control="special"
            onControl={onControl}
            label={`${playerLabel} Special`}
            className={`h-10 w-10 sm:h-11 sm:w-11 ${
              specialReady
                ? 'border-[#fff2c2] text-[#0a090c] animate-ready-shimmer'
                : 'bg-[#0a080c]/75 border-[#d4a24c]/30 text-white/40'
            }`}
            style={specialReady ? { backgroundColor: accentColor } : undefined}
          >
            <Sparkles className="w-4 h-4" />
          </PadButton>
        </div>
      </div>
    </div>
  );
}

/**
 * Dual independent touch controls for Local 2-Player mode on tablets/mobile.
 */
export function DualTouchControls({
  p1Accent,
  p2Accent,
  p1SpecialReady,
  p2SpecialReady,
  onP1Control,
  onP2Control,
}: DualTouchControlsProps) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex items-end justify-between gap-2 pl-[max(0.5rem,env(safe-area-inset-left))] pr-[max(0.5rem,env(safe-area-inset-right))] pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:px-4 sm:pb-3">
      <MiniPlayerPad
        playerLabel="P1"
        accentColor={p1Accent}
        specialReady={p1SpecialReady}
        onControl={onP1Control}
        align="left"
      />
      <MiniPlayerPad
        playerLabel="P2"
        accentColor={p2Accent}
        specialReady={p2SpecialReady}
        onControl={onP2Control}
        align="right"
      />
    </div>
  );
}
