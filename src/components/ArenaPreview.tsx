import { useEffect, useRef } from 'react';
import { drawArena } from '../game/arenas';
import { ArenaId } from '../game/types';

interface ArenaPreviewProps {
  arenaId: ArenaId;
  className?: string;
}

export function ArenaPreview({ arenaId, className = '' }: ArenaPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = 420;
    const h = 210;
    canvas.width = w;
    canvas.height = h;
    drawArena(ctx, arenaId, w, h, h * 0.8, 0, 1.2, true);
  }, [arenaId]);

  return (
    <canvas
      ref={canvasRef}
      className={`block w-full h-full object-cover ${className}`}
      aria-hidden="true"
    />
  );
}
