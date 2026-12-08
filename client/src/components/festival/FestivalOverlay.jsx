import { useMemo } from 'react';
import { useActiveFestival, useSettings } from '../../context/SettingsContext';

const SPEED_MULTIPLIER = {
  slow: 1.5,
  normal: 1,
  fast: 0.6,
};

function FestivalCornerArt({ effect }) {
  if (effect === 'diwali' || effect === 'fireworks') {
    return (
      <div className="pointer-events-none fixed bottom-4 left-4 z-[2] hidden sm:flex items-end gap-2 opacity-80">
        <svg width="56" height="56" viewBox="0 0 64 64" fill="none" aria-hidden="true">
          <ellipse cx="32" cy="48" rx="22" ry="8" fill="#B45309" />
          <path d="M10 46C10 55 54 55 54 46C46 50 18 50 10 46Z" fill="#78350F" />
          <path
            d="M32 14C37 22 40 28 32 38C24 28 27 22 32 14Z"
            fill="#FBBF24"
            className="festival-twinkle"
          />
          <path d="M32 22C35 27 36 31 32 36C28 31 29 27 32 22Z" fill="#FEF3C7" />
        </svg>
      </div>
    );
  }

  if (effect === 'christmas') {
    return (
      <div className="pointer-events-none fixed bottom-4 left-4 z-[2] hidden sm:block opacity-85">
        <svg width="64" height="72" viewBox="0 0 64 72" fill="none" aria-hidden="true">
          <polygon points="32,6 12,32 52,32" fill="#15803D" />
          <polygon points="32,20 8,48 56,48" fill="#166534" />
          <polygon points="32,36 6,60 58,60" fill="#14532D" />
          <rect x="27" y="60" width="10" height="8" rx="1.5" fill="#78350F" />
          <circle cx="32" cy="7" r="3.5" fill="#FBBF24" className="festival-twinkle" />
          <circle cx="24" cy="28" r="2.2" fill="#EF4444" />
          <circle cx="38" cy="42" r="2.2" fill="#FDE047" />
          <circle cx="22" cy="52" r="2.4" fill="#38BDF8" />
        </svg>
      </div>
    );
  }

  if (effect === 'pongal') {
    return (
      <div className="pointer-events-none fixed bottom-4 left-4 z-[2] hidden sm:block opacity-85">
        <svg width="66" height="66" viewBox="0 0 64 64" fill="none" aria-hidden="true">
          <circle cx="32" cy="18" r="8" fill="#F59E0B" className="festival-twinkle" />
          <path d="M18 34C16 46 21 56 32 56C43 56 48 46 46 34H18Z" fill="#B45309" />
          <ellipse cx="32" cy="34" rx="14" ry="4" fill="#92400E" />
          <path d="M24 34C24 28 30 27 32 30C35 27 40 28 40 34H24Z" fill="#FEF3C7" />
          <line x1="12" y1="58" x2="18" y2="14" stroke="#16A34A" strokeWidth="3" strokeLinecap="round" />
          <line x1="52" y1="58" x2="46" y2="14" stroke="#15803D" strokeWidth="3" strokeLinecap="round" />
        </svg>
      </div>
    );
  }

  if (effect === 'tricolour') {
    return (
      <div className="pointer-events-none fixed bottom-4 left-4 z-[2] hidden sm:block opacity-85">
        <svg width="56" height="56" viewBox="0 0 64 64" fill="none" aria-hidden="true">
          <circle cx="32" cy="32" r="22" stroke="#000080" strokeWidth="2.5" opacity="0.7" />
          <circle cx="32" cy="32" r="4" fill="#000080" opacity="0.8" />
          {Array.from({ length: 12 }).map((_, idx) => {
            const deg = idx * 30;
            return (
              <line
                key={idx}
                x1="32"
                y1="12"
                x2="32"
                y2="52"
                stroke="#000080"
                strokeWidth="1.2"
                opacity="0.55"
                transform={`rotate(${deg} 32 32)`}
              />
            );
          })}
        </svg>
      </div>
    );
  }

  if (effect === 'crescent') {
    return (
      <div className="pointer-events-none fixed bottom-5 left-5 z-[2] hidden sm:block opacity-85">
        <svg width="52" height="52" viewBox="0 0 64 64" fill="none" aria-hidden="true">
          <path
            d="M39 14C29 14 21 22 21 32C21 42 29 50 39 50C32 47 28 40 28 32C28 24 32 17 39 14Z"
            fill="#F3D06B"
            className="festival-twinkle"
          />
          <circle cx="44" cy="24" r="3" fill="#FDE68A" className="festival-twinkle" />
        </svg>
      </div>
    );
  }

  return null;
}

export default function FestivalOverlay() {
  const activeFestival = useActiveFestival();
  const festivalSettings = useSettings('festivals');

  const particles = useMemo(() => {
    if (!activeFestival) return [];
    const glyphsByEffect = {
      diwali: ['🪔', '✨', '🎆', '⭐'],
      fireworks: ['🎆', '✨', '🥂', '⭐'],
      christmas: ['❄️', '❅', '🎄', '✨', '🎁'],
      pongal: ['🌾', '✨', '🌞', '🌺'],
      tricolour: ['🟠', '⚪', '🟢', '✨'],
      holi: ['🟣', '🩷', '🟡', '🔵', '✨'],
      crescent: ['🌙', '✨', '🏮', '⭐'],
      floral: ['🌼', '🌸', '✨', '🪷'],
      hearts: ['❤️', '💖', '✨', '💕'],
    };
    const glyphs = glyphsByEffect[activeFestival.effect] || [activeFestival.emoji || '✨', '✨'];
    return Array.from({ length: 14 }).map((_, i) => ({
      id: i,
      glyph: glyphs[i % glyphs.length],
      left: `${((i * 19) % 94) + 3}%`,
      delay: `${(i % 7) * 0.9}s`,
      dur: 8 + (i % 5) * 2.1,
      size: 13 + (i % 4) * 3,
      rise: activeFestival.effect === 'diwali' || activeFestival.effect === 'hearts' || activeFestival.effect === 'fireworks',
    }));
  }, [activeFestival]);

  if (!activeFestival) return null;

  const animationsEnabled = festivalSettings?.enableAnimations !== false;
  const mult = SPEED_MULTIPLIER[festivalSettings?.animationSpeed || 'normal'] || 1;

  return (
    <>
      {/* Optional custom admin background tint/image overlay */}
      {activeFestival.backgroundImageUrl && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[1] bg-cover bg-center opacity-10"
          style={{ backgroundImage: `url(${activeFestival.backgroundImageUrl})` }}
        />
      )}

      {/* Subtle top ribbon for patriotic or festive polish */}
      {activeFestival.effect === 'tricolour' && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-x-0 top-0 z-40 h-1 bg-gradient-to-r from-[#FF9933] via-white to-[#138808]"
        />
      )}

      {/* Non-blocking particle field */}
      {animationsEnabled && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[3] overflow-hidden select-none"
        >
          {particles.map((p) => (
            <span
              key={p.id}
              className={p.rise ? 'festival-particle-rise absolute -bottom-8' : 'festival-particle-fall absolute -top-8'}
              style={{
                left: p.left,
                animationDelay: p.delay,
                fontSize: `${p.size}px`,
                '--fest-dur': `${(p.dur * mult).toFixed(1)}s`,
                opacity: 0.72,
              }}
            >
              {p.glyph}
            </span>
          ))}
        </div>
      )}

      <FestivalCornerArt effect={activeFestival.effect} />
    </>
  );
}
