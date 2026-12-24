import { useEffect } from 'react';
import { RollCanvas } from './RollCanvas';

interface TitleScreenProps {
  onStart: () => void;
}

export function TitleScreen({ onStart }: TitleScreenProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onStart();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onStart]);

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#080B10]">
      {/* Live Animated Relic Sanctum with Painted Key Art */}
      <div className="absolute inset-0">
        <RollCanvas
          mode="title"
          stage="title"
          accentColor="#E8B84B"
          secondaryColor="#38BDF8"
          backdropSrc="/src/assets/images/title_sanctum_bg_1798084866540.jpg"
        />
      </div>

      {/* Subtle iron/film grain for painterly cohesion */}
      <div className="forge-grain pointer-events-none absolute inset-0" />

      {/* Asymmetric left-third composition keeping the glowing relic blade unobstructed on the right */}
      <div className="relative z-10 flex min-h-screen flex-col justify-between px-8 py-10 md:px-16 md:py-14">
        <div className="h-4" />

        <div className="max-w-xl space-y-6">
          {/* Custom Chiseled SVG Crest Lockup */}
          <svg
            viewBox="0 0 470 128"
            className="w-full max-w-[450px] drop-shadow-[0_10px_28px_rgba(0,0,0,0.85)]"
            role="img"
            aria-label="Relic Forge"
          >
            <defs>
              <linearGradient id="titleGoldGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#FFF2BF" />
                <stop offset="52%" stopColor="#E8B84B" />
                <stop offset="100%" stopColor="#9B6E18" />
              </linearGradient>
              <linearGradient id="titleSteelGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="65%" stopColor="#EDE6D5" />
                <stop offset="100%" stopColor="#B8AF9A" />
              </linearGradient>
            </defs>
            <g transform="translate(0, 12)">
              <polygon
                points="30,2 56,22 48,66 30,84 12,66 4,22"
                fill="#141A24"
                stroke="url(#titleGoldGrad)"
                strokeWidth="3.2"
              />
              <polygon points="30,15 39,45 30,66 21,45" fill="url(#titleGoldGrad)" />
              <line x1="16" y1="44" x2="44" y2="44" stroke="#FFF6D6" strokeWidth="2.6" />
              <circle cx="30" cy="44" r="3.6" fill="#2DD4BF" stroke="#080B10" strokeWidth="1.4" />
            </g>
            <text
              x="76"
              y="64"
              fontFamily="Cinzel, Georgia, serif"
              fontWeight="800"
              fontSize="54"
              letterSpacing="4"
              fill="url(#titleSteelGrad)"
              stroke="#07090D"
              strokeWidth="6"
              paintOrder="stroke fill"
            >
              RELIC
            </text>
            <text
              x="76"
              y="112"
              fontFamily="Cinzel, Georgia, serif"
              fontWeight="800"
              fontSize="44"
              letterSpacing="11"
              fill="url(#titleGoldGrad)"
              stroke="#07090D"
              strokeWidth="6"
              paintOrder="stroke fill"
            >
              FORGE
            </text>
          </svg>

          <div className="forge-stage-divider max-w-md" />

          <p className="max-w-md text-base leading-relaxed text-[#CFC8B9] drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)] md:text-lg">
            50 weapons · 30 materials · 200 auras. Temper rare relics, claim Evo Shards, and climb 8 clash arenas.
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <button
              type="button"
              data-start="true"
              onClick={onStart}
              className="forge-btn-gold cursor-pointer rounded-md px-10 py-3.5 text-sm font-extrabold tracking-[0.1em] uppercase whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E8B84B]"
            >
              Play Game
            </button>
          </div>
        </div>

        <div className="text-xs tracking-wide text-[#9A9587] drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">
          Enter or Space to start · Click Roll to forge · Spam Attack in Arena
        </div>
      </div>
    </div>
  );
}
