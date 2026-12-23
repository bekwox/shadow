import { FighterId } from '../game/types';
import { FIGHTERS } from '../game/data';

interface WarriorPortraitProps {
  fighterId: FighterId;
  size?: number;
  className?: string;
}

export function WarriorPortrait({ fighterId, size = 84, className = '' }: WarriorPortraitProps) {
  const f = FIGHTERS[fighterId];

  return (
    <div
      className={`relative shrink-0 overflow-hidden rounded-lg border border-white/10 ${className}`}
      style={{
        width: size,
        height: size,
        background: `radial-gradient(circle at 55% 32%, ${f.accentColor}44, #121016 70%)`,
      }}
    >
      <svg viewBox="0 0 100 100" className="w-full h-full" aria-hidden="true">
        {/* Subtle halo ring for boss/accent */}
        {f.id === 'malakor' && (
          <circle cx="50" cy="40" r="26" fill="none" stroke={f.accentColor} strokeWidth="2.5" opacity="0.7" />
        )}

        {/* Flowing sash behind neck */}
        <path
          d="M42 58 Q22 64 12 80 L22 86 Q34 72 48 64 Z"
          fill={f.accentColor}
          opacity="0.85"
        />

        {/* Shoulders & Torso */}
        <path
          d="M24 100 L30 68 Q50 56 70 68 L76 100 Z"
          fill="#070609"
          stroke={f.accentColor}
          strokeWidth="1.2"
          strokeOpacity="0.45"
        />

        {/* Weapon diagonal silhouette behind shoulder */}
        {f.weapon === 'katana' && (
          <path d="M22 92 L82 14" stroke={f.accentColor} strokeWidth="2.5" strokeLinecap="round" />
        )}
        {f.weapon === 'twin_sai' && (
          <>
            <path d="M18 90 L38 56" stroke={f.accentColor} strokeWidth="2.4" strokeLinecap="round" />
            <path d="M84 90 L66 56" stroke={f.accentColor} strokeWidth="2.4" strokeLinecap="round" />
          </>
        )}
        {f.weapon === 'halberd' && (
          <g>
            <path d="M74 98 L74 10" stroke="#070609" strokeWidth="4" />
            <path d="M74 22 Q94 34 86 48 L74 38 Z" fill={f.accentColor} />
          </g>
        )}
        {f.weapon === 'bo_staff' && (
          <path d="M18 94 L82 18" stroke={f.accentColor} strokeWidth="4" strokeLinecap="round" />
        )}
        {f.weapon === 'scythe' && (
          <g>
            <path d="M74 98 L70 18" stroke="#070609" strokeWidth="4" />
            <path d="M70 18 Q26 14 24 44 Q42 28 70 28 Z" fill="#070609" stroke={f.accentColor} strokeWidth="1.6" />
          </g>
        )}
        {f.weapon === 'eclipse_blade' && (
          <path d="M20 94 L84 12" stroke={f.accentColor} strokeWidth="5.5" strokeLinecap="round" />
        )}

        {/* Head silhouette */}
        <ellipse cx="50" cy="44" rx="14" ry="16" fill="#070609" />

        {/* Headgear */}
        {f.headgear === 'conical_hat' && (
          <g>
            <path d="M12 38 Q50 28 88 38 L50 15 Z" fill="#070609" />
            <path d="M16 37 Q50 29 84 37" fill="none" stroke={f.accentColor} strokeWidth="1.8" />
          </g>
        )}
        {f.headgear === 'ninja_mask' && (
          <g>
            <path d="M36 33 Q50 28 64 33 L64 40 Q50 36 36 40 Z" fill={f.accentColor} />
            <path d="M36 36 Q20 32 14 46 L26 46 Q32 39 38 39 Z" fill={f.accentColor} opacity="0.85" />
          </g>
        )}
        {f.headgear === 'iron_helm' && (
          <g>
            <path d="M33 44 Q33 24 50 22 Q67 24 67 44 Z" fill="#070609" stroke={f.accentColor} strokeWidth="1.4" />
            <path d="M48 22 Q56 8 72 18 Q58 18 52 24 Z" fill={f.accentColor} />
          </g>
        )}
        {f.headgear === 'monk_hood' && (
          <path d="M32 54 Q30 20 52 22 Q70 24 68 50 L62 46 Q62 28 50 28 Q38 28 38 50 Z" fill="#070609" stroke={f.accentColor} strokeWidth="1.5" />
        )}
        {f.headgear === 'horned_cowl' && (
          <g>
            <path d="M40 32 Q24 14 34 6 Q36 22 45 30 Z" fill="#070609" stroke={f.accentColor} strokeWidth="1.2" />
            <path d="M60 32 Q76 14 66 6 Q64 22 55 30 Z" fill="#070609" stroke={f.accentColor} strokeWidth="1.2" />
          </g>
        )}
        {f.headgear === 'eclipse_crown' && (
          <path
            d="M36 34 L38 18 L44 28 L50 10 L56 28 L62 18 L64 34 Z"
            fill="#070609"
            stroke={f.accentColor}
            strokeWidth="1.6"
          />
        )}

        {/* Glowing Eye Slits */}
        <ellipse cx="45" cy="43" rx="3.4" ry="1.4" fill={f.eyeColor} />
        <ellipse cx="56" cy="43" rx="3.4" ry="1.4" fill={f.eyeColor} />
      </svg>
    </div>
  );
}
