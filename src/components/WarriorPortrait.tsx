import { useState } from 'react';
import { FighterId } from '../game/types';
import { FIGHTERS } from '../game/data';

interface WarriorPortraitProps {
  fighterId: FighterId;
  size?: number;
  className?: string;
  accentOverride?: string;
  shape?: 'rounded' | 'circle';
  showFactionRing?: boolean;
}

export function WarriorPortrait({
  fighterId,
  size = 84,
  className = '',
  accentOverride,
  shape = 'rounded',
  showFactionRing = false,
}: WarriorPortraitProps) {
  const f = FIGHTERS[fighterId] ?? FIGHTERS.kaelen;
  const accent = accentOverride ?? f.accentColor;
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const imgFailed = Boolean(f.portraitUrl && failedUrl === f.portraitUrl);

  const shapeClass = shape === 'circle' ? 'rounded-full' : 'rounded-lg';

  return (
    <div
      className={`relative shrink-0 overflow-hidden border ${shapeClass} ${className}`}
      style={{
        width: size,
        height: size,
        borderColor: showFactionRing ? `${accent}bb` : 'rgba(255,255,255,0.14)',
        boxShadow: showFactionRing ? `0 0 18px ${accent}44, inset 0 0 12px rgba(0,0,0,0.8)` : undefined,
        background: `radial-gradient(circle at 50% 30%, ${accent}55, #121016 74%)`,
      }}
    >
      {!imgFailed && f.portraitUrl ? (
        <>
          <img
            src={f.portraitUrl}
            alt={f.name}
            referrerPolicy="no-referrer"
            onError={() => setFailedUrl(f.portraitUrl)}
            className="h-full w-full object-cover"
            style={{ objectPosition: f.portraitPosition ?? '50% 20%' }}
          />
          {/* Subtle dramatic bottom/rim vignette matching shadow fighting aesthetic */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background: `linear-gradient(180deg, transparent 52%, rgba(7,6,10,0.68) 100%), radial-gradient(circle at 50% 35%, transparent 48%, rgba(7,6,10,0.48) 100%)`,
            }}
          />
        </>
      ) : (
        /* Resilient fallback SVG silhouette if an image fails to load */
        <svg viewBox="0 0 100 100" className="w-full h-full" aria-hidden="true">
          <path d="M42 58 Q22 64 12 80 L22 86 Q34 72 48 64 Z" fill={accent} opacity="0.85" />
          <path
            d="M24 100 L30 68 Q50 56 70 68 L76 100 Z"
            fill="#070609"
            stroke={accent}
            strokeWidth="1.2"
            strokeOpacity="0.45"
          />
          <ellipse cx="50" cy="44" rx="14" ry="16" fill="#070609" />
          <ellipse cx="45" cy="43" rx="3.4" ry="1.4" fill={f.eyeColor} />
          <ellipse cx="56" cy="43" rx="3.4" ry="1.4" fill={f.eyeColor} />
        </svg>
      )}
    </div>
  );
}
