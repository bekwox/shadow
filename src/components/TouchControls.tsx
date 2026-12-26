import { useRef, useState } from 'react';
import { Flame, Footprints, Shield, Sparkles, Sword, Wind, Zap } from 'lucide-react';
import { InputState } from '../game/types';

interface TouchControlsProps {
  onControl: (control: keyof InputState, pressed: boolean) => void;
  specialReady: boolean;
  shadowFormActive?: boolean;
  dodgeReady?: boolean;
  accentColor: string;
}

function TouchBtn({
  control,
  onControl,
  children,
  className = '',
  style,
  label,
}: {
  control: keyof InputState;
  onControl: (control: keyof InputState, pressed: boolean) => void;
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  label: string;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      className={`touch-control select-none flex flex-col items-center justify-center gap-0.5 rounded-full border-2 active:scale-92 transition-transform ${className}`}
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

export function TouchControls({
  onControl,
  specialReady,
  shadowFormActive = false,
  dodgeReady = true,
  accentColor,
}: TouchControlsProps) {
  const padRef = useRef<HTMLDivElement>(null);
  const activeDirs = useRef<{ left: boolean; right: boolean; up: boolean; down: boolean }>({
    left: false,
    right: false,
    up: false,
    down: false,
  });
  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const applyDirections = (next: { left: boolean; right: boolean; up: boolean; down: boolean }) => {
    (['left', 'right', 'up', 'down'] as const).forEach((dir) => {
      if (activeDirs.current[dir] !== next[dir]) {
        activeDirs.current[dir] = next[dir];
        onControl(dir, next[dir]);
      }
    });
  };

  const handleStickMove = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.34;

    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setKnobOffset({ x: dx, y: dy });

    const dead = maxR * 0.28;
    applyDirections({
      left: dx < -dead,
      right: dx > dead,
      up: dy < -dead * 1.15,
      down: dy > dead * 1.15,
    });
  };

  const resetStick = () => {
    setKnobOffset({ x: 0, y: 0 });
    applyDirections({ left: false, right: false, up: false, down: false });
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex items-end justify-between pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] pb-[max(0.85rem,env(safe-area-inset-bottom))] sm:px-7 sm:pb-5">
      {/* Left: Engraved Obsidian & Gold Analog Virtual Joystick */}
      <div
        ref={padRef}
        role="group"
        aria-label="Movement Joystick"
        onPointerDown={(e) => {
          e.preventDefault();
          e.currentTarget.setPointerCapture?.(e.pointerId);
          handleStickMove(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (e.buttons === 0 && e.pointerType === 'mouse') return;
          if (!e.currentTarget.hasPointerCapture?.(e.pointerId)) return;
          e.preventDefault();
          handleStickMove(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          e.preventDefault();
          resetStick();
        }}
        onPointerCancel={(e) => {
          e.preventDefault();
          resetStick();
        }}
        className="pointer-events-auto touch-none select-none relative flex h-[126px] w-[126px] min-[410px]:h-[144px] min-[410px]:w-[144px] sm:h-[156px] sm:w-[156px] items-center justify-center rounded-full border-2 border-[#d4a24c]/55 bg-[#08070b]/68 backdrop-blur-sm shadow-[0_8px_28px_rgba(0,0,0,0.72),inset_0_0_24px_rgba(0,0,0,0.78)]"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-2.5 rounded-full border border-[#f2cf84]/18"
        />
        <span className="pointer-events-none absolute top-2.5 text-[9px] font-bold text-[#e6dfd2]/55">W</span>
        <span className="pointer-events-none absolute bottom-2.5 text-[9px] font-bold text-[#e6dfd2]/55">S</span>
        <span className="pointer-events-none absolute left-3 text-[9px] font-bold text-[#e6dfd2]/55">A</span>
        <span className="pointer-events-none absolute right-3 text-[9px] font-bold text-[#e6dfd2]/55">D</span>

        <div
          className="pointer-events-none flex h-12 w-12 min-[410px]:h-14 min-[410px]:w-14 items-center justify-center rounded-full border-2 border-[#f2cf84]/90 bg-gradient-to-br from-[#e09c3f] via-[#a35a24] to-[#4f2614] shadow-[0_4px_16px_rgba(0,0,0,0.82),inset_0_2px_6px_rgba(255,240,195,0.5)] transition-transform duration-75"
          style={{
            transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
          }}
        >
          <span className="h-4 w-4 rounded-full bg-white/18" />
        </div>
      </div>

      {/* Right: Engraved Circular Martial-Arts Action Cluster */}
      <div className="pointer-events-auto relative h-[168px] w-[202px] min-[410px]:h-[186px] min-[410px]:w-[228px] sm:h-[196px] sm:w-[244px]">
        {/* Shadow Transformation (Awaken Form) */}
        <TouchBtn
          control="transform"
          onControl={onControl}
          label="Shadow Form"
          className={`absolute top-1 left-2 min-[410px]:left-3 h-[44px] w-[44px] min-[410px]:h-[48px] min-[410px]:w-[48px] backdrop-blur-sm shadow-[0_6px_18px_rgba(0,0,0,0.65)] ${
            shadowFormActive
              ? 'border-[#f5d0fe] bg-[#9333ea] text-white animate-pulse shadow-[0_0_24px_rgba(168,85,247,0.95)]'
              : specialReady
              ? 'border-[#e8b8ff] bg-[#581c87]/90 text-[#f5d0fe] animate-ready-shimmer shadow-[0_0_22px_rgba(168,85,247,0.85)]'
              : 'bg-[#0a080c]/68 border-[#a855f7]/30 text-white/40'
          }`}
        >
          <Flame className="w-4 h-4" />
          <span className="text-[6.5px] font-bold tracking-wider">FORM</span>
        </TouchBtn>

        {/* Special (top glowing seal) */}
        <TouchBtn
          control="special"
          onControl={onControl}
          label="Special Attack"
          className={`absolute top-0 left-[62px] min-[410px]:left-[72px] sm:left-[82px] h-[48px] w-[48px] min-[410px]:h-[52px] min-[410px]:w-[52px] backdrop-blur-sm shadow-[0_6px_18px_rgba(0,0,0,0.65)] ${
            specialReady
              ? 'border-[#fff2c2] text-[#0a090c] animate-ready-shimmer shadow-[0_0_26px_rgba(242,207,132,0.92)]'
              : 'bg-[#0a080c]/68 border-[#d4a24c]/30 text-white/45'
          }`}
          style={specialReady ? { backgroundColor: accentColor } : undefined}
        >
          <Sparkles className="w-4 h-4" />
          <span className="text-[7px] font-bold tracking-wider">SP</span>
        </TouchBtn>

        {/* Shadow Dodge */}
        <TouchBtn
          control="dodge"
          onControl={onControl}
          label="Shadow Dodge"
          className={`absolute bottom-[60px] left-0 min-[410px]:bottom-[66px] h-[44px] w-[44px] min-[410px]:h-[48px] min-[410px]:w-[48px] backdrop-blur-sm shadow-[0_6px_18px_rgba(0,0,0,0.65)] ${
            dodgeReady
              ? 'bg-[#0e1f2c]/84 border-[#7ce6ff]/78 text-[#d4f5ff] active:bg-[#1a3a52]'
              : 'bg-[#0a080c]/58 border-[#7ce6ff]/25 text-white/35'
          }`}
        >
          <Wind className="w-4 h-4" />
          <span className="text-[6.5px] font-bold tracking-wider">DODGE</span>
        </TouchBtn>

        {/* Block */}
        <TouchBtn
          control="block"
          onControl={onControl}
          label="Block"
          className="absolute bottom-[60px] left-[50px] min-[410px]:bottom-[66px] min-[410px]:left-[56px] h-[46px] w-[46px] min-[410px]:h-[50px] min-[410px]:w-[50px] bg-[#0c0d14]/76 border-[#b7c4d8]/55 text-[#eef3fb] active:bg-white/25 backdrop-blur-sm shadow-[0_6px_18px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.2)]"
        >
          <Shield className="w-4 h-4" />
          <span className="text-[7px] font-bold tracking-wider">BLK</span>
        </TouchBtn>

        {/* Heavy Kick */}
        <TouchBtn
          control="heavyKick"
          onControl={onControl}
          label="Heavy Kick"
          className="absolute top-6 right-12 min-[410px]:top-7 min-[410px]:right-14 h-[44px] w-[44px] min-[410px]:h-[48px] min-[410px]:w-[48px] bg-[#102430]/82 border-[#64d4ff]/78 text-[#d4f5ff] active:bg-[#1e3f52] backdrop-blur-sm shadow-[0_6px_18px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(160,235,255,0.25)]"
        >
          <Footprints className="w-4 h-4" />
          <span className="text-[7px] font-bold tracking-wider">HVK</span>
        </TouchBtn>

        {/* Heavy Strike */}
        <TouchBtn
          control="heavy"
          onControl={onControl}
          label="Heavy Attack"
          className="absolute bottom-[58px] right-1 min-[410px]:bottom-[64px] h-[48px] w-[48px] min-[410px]:h-[52px] min-[410px]:w-[52px] bg-[#361614]/86 border-[#f06e46]/82 text-[#ffe0cc] active:bg-[#5c2520] backdrop-blur-sm shadow-[0_6px_18px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,190,150,0.25)]"
        >
          <Zap className="w-4 h-4" />
          <span className="text-[7px] font-bold tracking-wider">HVY</span>
        </TouchBtn>

        {/* Kick */}
        <TouchBtn
          control="kick"
          onControl={onControl}
          label="Kick"
          className="absolute bottom-2.5 left-12 min-[410px]:bottom-3 min-[410px]:left-[58px] h-[48px] w-[48px] min-[410px]:h-[52px] min-[410px]:w-[52px] bg-[#13222d]/86 border-[#58aed6]/82 text-[#c8efff] active:bg-[#243d4f] backdrop-blur-sm shadow-[0_6px_18px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(150,220,255,0.22)]"
        >
          <Footprints className="w-4 h-4" />
          <span className="text-[7px] font-bold tracking-wider">KCK</span>
        </TouchBtn>

        {/* Primary Punch / Light Strike */}
        <TouchBtn
          control="light"
          onControl={onControl}
          label="Punch"
          className="absolute bottom-2.5 right-6 min-[410px]:bottom-3 min-[410px]:right-7 h-[56px] w-[56px] min-[410px]:h-[60px] min-[410px]:w-[60px] bg-gradient-to-br from-[#473318]/92 to-[#1f150c]/94 border-[#f2cf84] text-[#ffe9b5] active:bg-[#614520] backdrop-blur-sm shadow-[0_0_24px_rgba(212,162,76,0.38),inset_0_1px_0_rgba(255,235,175,0.4)]"
        >
          <Sword className="w-5 h-5" />
          <span className="text-[7px] font-bold tracking-wider">ATK</span>
        </TouchBtn>
      </div>
    </div>
  );
}
