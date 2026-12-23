import { ArrowRight, Play, SkipForward, Swords } from 'lucide-react';
import { useEffect, useState } from 'react';
import { StorySlide } from '../game/types';
import { WarriorPortrait } from './WarriorPortrait';

interface StoryCinematicModalProps {
  label: string;
  title: string;
  subtitle: string;
  artworkUrl: string;
  skillFocus?: string;
  slides: StorySlide[];
  onStartFight: () => void;
  onCancel: () => void;
}

export function StoryCinematicModal({
  label,
  title,
  subtitle,
  artworkUrl,
  skillFocus,
  slides,
  onStartFight,
  onCancel,
}: StoryCinematicModalProps) {
  const [index, setIndex] = useState(0);

  const safeSlides = slides.length > 0 ? slides : [{ speaker: label, text: subtitle }];
  const current = safeSlides[Math.min(index, safeSlides.length - 1)];
  const isLast = index >= safeSlides.length - 1;

  useEffect(() => {
    setIndex(0);
  }, [title]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCancel();
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (isLast) onStartFight();
        else setIndex((i) => Math.min(safeSlides.length - 1, i + 1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isLast, onCancel, onStartFight, safeSlides.length]);

  return (
    <div className="fixed inset-0 z-40 flex flex-col justify-between overflow-hidden bg-[#060508]">
      {/* Full-bleed atmospheric artwork with subtle Ken Burns zoom */}
      <img
        src={artworkUrl}
        alt={title}
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-80 animate-ken-burns"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050407] via-[#050407]/45 to-[#050407]/75" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#050407]/80 via-transparent to-[#050407]/60" />

      {/* Top cinematic bar */}
      <div className="relative z-10 flex items-center justify-between px-5 pt-5 sm:px-8 sm:pt-7">
        <div className="animate-fade-in">
          <p className="text-xs font-semibold tracking-[0.28em] text-[#d4a24c] uppercase">
            {label}
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-wide text-[#f7f2e8] drop-shadow-[0_4px_22px_rgba(0,0,0,0.9)]">
            {title}
          </h1>
          <p className="mt-0.5 text-xs sm:text-sm text-[#e6dfd2]/75 tracking-wide">
            {subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={onStartFight}
          className="inline-flex items-center gap-1.5 rounded border border-white/25 bg-black/55 px-4 py-2 text-xs font-semibold text-[#f3eee3]/85 hover:border-[#d4a24c] hover:text-[#f2cf84] transition-colors backdrop-blur-sm whitespace-nowrap"
        >
          <SkipForward className="w-3.5 h-3.5" />
          Skip Intro
        </button>
      </div>

      {/* Bottom dialogue / narration stage */}
      <div className="relative z-10 mx-auto w-full max-w-4xl px-5 pb-7 sm:px-8 sm:pb-10">
        {skillFocus && isLast && (
          <div className="mb-3 flex items-center gap-2 text-xs sm:text-sm text-[#f2cf84] drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)] animate-fade-in">
            <Swords className="w-4 h-4 shrink-0" />
            <span>
              <strong className="font-semibold">Trial Focus:</strong> {skillFocus}
            </span>
          </div>
        )}

        <div className="rounded-lg border border-[#d4a24c]/35 bg-[#0a080e]/85 p-5 sm:p-6 backdrop-blur-md shadow-2xl">
          <div key={index} className="flex items-start gap-4 animate-cinematic-slide">
            {current.speakerId && (
              <div className="hidden sm:block shrink-0">
                <WarriorPortrait fighterId={current.speakerId} size={68} />
              </div>
            )}

            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold tracking-[0.2em] text-[#d4a24c] uppercase">
                {current.speaker}
              </div>
              <p className="mt-2 font-display text-base sm:text-xl leading-relaxed text-[#f7f2e8]">
                {current.text}
              </p>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
            {/* Step indicator dots */}
            <div className="flex items-center gap-2">
              {safeSlides.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setIndex(i)}
                  aria-label={`View slide ${i + 1}`}
                  className={`h-2 rounded-full transition-all ${
                    i === index ? 'w-7 bg-[#d4a24c]' : 'w-2 bg-white/25 hover:bg-white/50'
                  }`}
                />
              ))}
              <button
                type="button"
                onClick={onCancel}
                className="ml-3 text-xs text-[#f3eee3]/55 hover:text-[#f3eee3] transition-colors"
              >
                Back
              </button>
            </div>

            <div className="flex items-center gap-3">
              {!isLast ? (
                <button
                  type="button"
                  onClick={() => setIndex((i) => i + 1)}
                  className="inline-flex items-center gap-2 rounded bg-[#d4a24c] px-5 py-2.5 text-sm font-bold text-[#0a090c] hover:bg-[#f2cf84] transition-colors whitespace-nowrap"
                >
                  Continue
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onStartFight}
                  className="inline-flex items-center gap-2 rounded bg-[#d4a24c] px-6 py-2.5 text-sm font-bold text-[#0a090c] hover:bg-[#f2cf84] transition-colors shadow-[0_6px_24px_rgba(212,162,76,0.35)] whitespace-nowrap"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Enter Battle
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
