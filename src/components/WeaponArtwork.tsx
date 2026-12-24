import { AuraDef, MaterialDef, WeaponArchetype } from '../game/types';

interface WeaponArtworkProps {
  archetype: WeaponArchetype;
  material: MaterialDef;
  aura?: AuraDef;
  size?: number;
  className?: string;
  showAuraRing?: boolean;
  isEvolved?: boolean;
}

/**
 * Handcrafted inline SVG weapon artwork for all 20 archetypes (covering all 50 weapons).
 * Layered with beveled metallic gradients, cross-hatched grips, pommel gems, and evolved relic crests.
 */
export function WeaponArtwork({
  archetype,
  material,
  aura,
  size = 120,
  className = '',
  showAuraRing = true,
  isEvolved = false,
}: WeaponArtworkProps) {
  const safeKey = `${material.id}_${archetype}_${aura?.id ?? 'none'}`.replace(/[^a-zA-Z0-9_]/g, '');
  const gradId = `mat_${safeKey}`;
  const shadeId = `shd_${safeKey}`;
  const auraColor = aura?.color ?? material.highlight;
  const secondaryColor = aura?.secondaryColor ?? material.color;
  const gemColor = isEvolved ? '#2DD4BF' : aura?.color ?? '#38BDF8';
  const showGem = isEvolved || (aura && aura.rarity >= 15);

  const renderShape = () => {
    const blade = `url(#${gradId})`;
    const bladeDark = `url(#${shadeId})`;
    const stroke = '#080B10';
    const grip = '#3D291C';
    const gripLight = '#5E412D';
    const trim = isEvolved ? '#F5D276' : '#DDA944';
    const trimDark = '#8E661C';

    switch (archetype) {
      case 'greatsword':
        return (
          <g transform="rotate(-35 60 60)">
            <polygon points="51,14 60,1 69,14 67,72 53,72" fill={blade} stroke={stroke} strokeWidth="2.4" strokeLinejoin="round" />
            <polygon points="60,2 68,14 66,71 60,71" fill={bladeDark} opacity="0.48" />
            <line x1="60" y1="12" x2="60" y2="66" stroke={material.highlight} strokeWidth="2.2" opacity="0.82" />
            <line x1="57" y1="18" x2="57" y2="62" stroke="#FFFFFF" strokeWidth="1" opacity="0.4" />
            <path d="M36 70 L84 70 L78 79 L42 79 Z" fill={trim} stroke={stroke} strokeWidth="2.2" strokeLinejoin="round" />
            <rect x="46" y="72.5" width="28" height="2" fill={trimDark} opacity="0.5" />
            {showGem && <polygon points="60,68 65,74.5 60,81 55,74.5" fill={gemColor} stroke={stroke} strokeWidth="1.6" />}
            <rect x="55.5" y="79" width="9" height="23" rx="2" fill={grip} stroke={stroke} strokeWidth="2" />
            <path d="M56 83 L64 87 M56 89 L64 93 M56 95 L64 99" stroke={gripLight} strokeWidth="1.5" />
            <circle cx="60" cy="105" r="5.5" fill={trim} stroke={stroke} strokeWidth="2" />
            {showGem && <circle cx="60" cy="105" r="2.2" fill={gemColor} />}
          </g>
        );
      case 'katana':
        return (
          <g transform="rotate(-32 60 60)">
            <path d="M58 6 Q70 38 63 72 L54 72 Q60 38 53 9 Z" fill={blade} stroke={stroke} strokeWidth="2.3" strokeLinejoin="round" />
            <path d="M58 8 Q68 38 62 71 L58.5 71 Q63.5 38 56 9 Z" fill="#FFFFFF" opacity="0.34" />
            <ellipse cx="59" cy="74" rx="12.5" ry="4" fill={trim} stroke={stroke} strokeWidth="2" />
            <rect x="55" y="77" width="8" height="28" rx="2" fill={grip} stroke={stroke} strokeWidth="2" />
            <path d="M55 81 L63 85 L55 89 L63 93 L55 97 L63 101" fill="none" stroke={isEvolved ? '#2DD4BF' : '#C99B3B'} strokeWidth="1.4" opacity="0.85" />
            <rect x="54.5" y="103" width="9" height="4" rx="1.5" fill={trim} stroke={stroke} strokeWidth="1.6" />
          </g>
        );
      case 'bow':
        return (
          <g transform="rotate(-15 60 60)">
            <path d="M75 14 C30 30 30 90 75 106" fill="none" stroke={stroke} strokeWidth="11" strokeLinecap="round" />
            <path d="M75 14 C30 30 30 90 75 106" fill="none" stroke={blade} strokeWidth="6.8" strokeLinecap="round" />
            <path d="M74 16 C35 32 35 88 74 104" fill="none" stroke={material.highlight} strokeWidth="2" strokeLinecap="round" opacity="0.72" />
            <circle cx="75" cy="14" r="3.5" fill={trim} stroke={stroke} strokeWidth="1.5" />
            <circle cx="75" cy="106" r="3.5" fill={trim} stroke={stroke} strokeWidth="1.5" />
            <line x1="75" y1="14" x2="75" y2="106" stroke="#E5E7EB" strokeWidth="1.8" opacity="0.88" />
            <line x1="28" y1="60" x2="90" y2="60" stroke={trim} strokeWidth="3.2" />
            <polygon points="88,53 102,60 88,67 91,60" fill={gemColor} stroke={stroke} strokeWidth="1.8" />
            <polygon points="28,60 36,55 38,60 36,65" fill={auraColor} opacity="0.9" />
          </g>
        );
      case 'crossbow':
        return (
          <g transform="rotate(-25 60 60)">
            <path d="M20 44 Q60 19 100 44" fill="none" stroke={stroke} strokeWidth="11" strokeLinecap="round" />
            <path d="M20 44 Q60 19 100 44" fill="none" stroke={blade} strokeWidth="6.8" strokeLinecap="round" />
            <line x1="22" y1="44" x2="98" y2="44" stroke="#E5E7EB" strokeWidth="1.8" />
            <rect x="54.5" y="18" width="11" height="75" rx="3" fill={grip} stroke={stroke} strokeWidth="2.2" />
            <rect x="57" y="24" width="6" height="44" fill={trimDark} opacity="0.45" />
            <polygon points="60,5 67,22 60,19 53,22" fill={gemColor} stroke={stroke} strokeWidth="2" />
            <rect x="46" y="64" width="28" height="8" rx="2" fill={trim} stroke={stroke} strokeWidth="1.8" />
          </g>
        );
      case 'spear':
        return (
          <g transform="rotate(-38 60 60)">
            <rect x="57" y="34" width="6" height="76" rx="2" fill={grip} stroke={stroke} strokeWidth="2" />
            <path d="M57 52 L63 54 M57 68 L63 70 M57 84 L63 86" stroke={gripLight} strokeWidth="1.6" />
            <polygon points="60,4 71,34 60,41 49,34" fill={blade} stroke={stroke} strokeWidth="2.2" strokeLinejoin="round" />
            <polygon points="60,5 70,34 60,40" fill={bladeDark} opacity="0.44" />
            <rect x="52" y="36" width="16" height="6" rx="2" fill={trim} stroke={stroke} strokeWidth="1.8" />
            {showGem && <circle cx="60" cy="30" r="2.8" fill={gemColor} />}
          </g>
        );
      case 'trident':
        return (
          <g transform="rotate(-35 60 60)">
            <rect x="57" y="42" width="6" height="68" rx="2" fill={grip} stroke={stroke} strokeWidth="2" />
            <path d="M35 42 L85 42 M37 42 L37 19 L44 26 L37 12 L30 26 M83 42 L83 19 L90 26 L83 12 L76 26 M60 42 L60 10" stroke={stroke} strokeWidth="9.5" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M35 42 L85 42 M37 42 L37 19 L44 26 L37 12 L30 26 M83 42 L83 19 L90 26 L83 12 L76 26 M60 42 L60 10" stroke={blade} strokeWidth="5.4" strokeLinecap="round" strokeLinejoin="round" />
            <polygon points="60,2 67,20 60,17 53,20" fill={material.highlight} stroke={stroke} strokeWidth="1.8" />
            <rect x="46" y="40" width="28" height="7" rx="2" fill={trim} stroke={stroke} strokeWidth="1.8" />
            {showGem && <circle cx="60" cy="43.5" r="3" fill={gemColor} stroke={stroke} strokeWidth="1.2" />}
          </g>
        );
      case 'scythe':
        return (
          <g transform="rotate(-22 60 60)">
            <rect x="56" y="18" width="7" height="90" rx="2" fill={grip} stroke={stroke} strokeWidth="2" />
            <path d="M62 19 C22 8 9 36 20 58 C29 38 46 31 62 34 Z" fill={blade} stroke={stroke} strokeWidth="2.4" strokeLinejoin="round" />
            <path d="M60 22 C28 14 18 33 22 48 C30 33 45 27 60 29 Z" fill="#FFFFFF" opacity="0.28" />
            <circle cx="60" cy="24" r="7" fill={trim} stroke={stroke} strokeWidth="2" />
            {showGem && <circle cx="60" cy="24" r="3" fill={gemColor} />}
          </g>
        );
      case 'hammer':
        return (
          <g transform="rotate(-35 60 60)">
            <rect x="56" y="34" width="8" height="74" rx="2" fill={grip} stroke={stroke} strokeWidth="2" />
            <path d="M56 54 L64 58 M56 68 L64 72 M56 82 L64 86" stroke={gripLight} strokeWidth="1.8" />
            <rect x="26" y="13" width="68" height="30" rx="5" fill={blade} stroke={stroke} strokeWidth="2.5" />
            <rect x="26" y="29" width="68" height="14" rx="3" fill={bladeDark} opacity="0.4" />
            <rect x="33" y="13" width="6.5" height="30" fill={trim} stroke={stroke} strokeWidth="1.5" />
            <rect x="80.5" y="13" width="6.5" height="30" fill={trim} stroke={stroke} strokeWidth="1.5" />
            {showGem && <polygon points="60,18 67,28 60,38 53,28" fill={gemColor} stroke={stroke} strokeWidth="1.6" />}
          </g>
        );
      case 'axe':
        return (
          <g transform="rotate(-35 60 60)">
            <rect x="56" y="18" width="8" height="88" rx="2" fill={grip} stroke={stroke} strokeWidth="2" />
            <path d="M64 19 Q100 13 98 54 Q78 49 64 57 Z" fill={blade} stroke={stroke} strokeWidth="2.5" strokeLinejoin="round" />
            <path d="M92 22 Q98 37 94 50" fill="none" stroke={material.highlight} strokeWidth="2.4" strokeLinecap="round" opacity="0.72" />
            <path d="M56 24 Q32 25 34 48 Q48 45 56 49 Z" fill={bladeDark} stroke={stroke} strokeWidth="2.2" />
            <circle cx="60" cy="36" r="6" fill={trim} stroke={stroke} strokeWidth="1.9" />
            {showGem && <circle cx="60" cy="36" r="2.6" fill={gemColor} />}
          </g>
        );
      case 'dagger':
        return (
          <g transform="rotate(-35 60 60)">
            <polygon points="60,20 71,66 60,64 49,66" fill={blade} stroke={stroke} strokeWidth="2.4" strokeLinejoin="round" />
            <polygon points="60,21 70,66 60,64" fill={bladeDark} opacity="0.44" />
            <rect x="43" y="66" width="34" height="7.5" rx="3" fill={trim} stroke={stroke} strokeWidth="2" />
            <rect x="55" y="73.5" width="10" height="22" rx="2" fill={grip} stroke={stroke} strokeWidth="2" />
            <path d="M55 78 L65 82 M55 85 L65 89" stroke={gripLight} strokeWidth="1.6" />
            <circle cx="60" cy="98" r="4.5" fill={trim} stroke={stroke} strokeWidth="1.8" />
          </g>
        );
      case 'staff':
        return (
          <g transform="rotate(-32 60 60)">
            <rect x="56" y="34" width="8" height="74" rx="3" fill={grip} stroke={stroke} strokeWidth="2" />
            <path d="M56 54 L64 56 M56 76 L64 78" stroke={trim} strokeWidth="2" />
            <circle cx="60" cy="24" r="17" fill="none" stroke={stroke} strokeWidth="7.5" />
            <circle cx="60" cy="24" r="17" fill="none" stroke={trim} strokeWidth="4.2" />
            <circle cx="60" cy="24" r="10" fill={auraColor} stroke={stroke} strokeWidth="2" />
            <circle cx="56.5" cy="20.5" r="3.2" fill="#FFFFFF" opacity="0.9" />
            <circle cx="60" cy="24" r="13.5" fill="none" stroke={secondaryColor} strokeWidth="1.2" opacity="0.65" />
          </g>
        );
      case 'halberd':
        return (
          <g transform="rotate(-34 60 60)">
            <rect x="57" y="28" width="6" height="80" rx="2" fill={grip} stroke={stroke} strokeWidth="2" />
            <polygon points="60,4 66.5,30 53.5,30" fill={blade} stroke={stroke} strokeWidth="2.2" />
            <path d="M62 28 Q96 25 91 56 Q72 48 62 55 Z" fill={blade} stroke={stroke} strokeWidth="2.3" />
            <polygon points="57,36 40,42 57,47" fill={bladeDark} stroke={stroke} strokeWidth="1.9" />
            <circle cx="60" cy="36" r="4.5" fill={trim} stroke={stroke} strokeWidth="1.6" />
          </g>
        );
      case 'gauntlet':
        return (
          <g transform="rotate(-12 60 60)">
            <rect x="35" y="38" width="50" height="40" rx="12" fill={blade} stroke={stroke} strokeWidth="2.5" />
            <rect x="37" y="60" width="46" height="17" rx="8" fill={bladeDark} opacity="0.38" />
            <rect x="42" y="76" width="36" height="24" rx="6" fill={material.color} stroke={stroke} strokeWidth="2.5" />
            <circle cx="44" cy="38" r="7" fill={trim} stroke={stroke} strokeWidth="2" />
            <circle cx="60" cy="34" r="7.5" fill={trim} stroke={stroke} strokeWidth="2" />
            <circle cx="76" cy="38" r="7" fill={trim} stroke={stroke} strokeWidth="2" />
            {showGem && <circle cx="60" cy="56" r="6" fill={gemColor} stroke={stroke} strokeWidth="1.6" />}
          </g>
        );
      case 'glaive':
        return (
          <g transform="rotate(-36 60 60)">
            <rect x="57" y="42" width="6" height="66" rx="2" fill={grip} stroke={stroke} strokeWidth="2" />
            <path d="M55 44 Q62 6 78 10 Q69 38 66 44 Z" fill={blade} stroke={stroke} strokeWidth="2.4" strokeLinejoin="round" />
            <path d="M62 15 Q69 12 73 14 Q67 34 64 41" fill="none" stroke="#FFFFFF" strokeWidth="1.6" opacity="0.55" />
            <rect x="50" y="41" width="20" height="6.5" rx="2" fill={trim} stroke={stroke} strokeWidth="1.8" />
          </g>
        );
      case 'rapier':
        return (
          <g transform="rotate(-35 60 60)">
            <polygon points="60,5 63.5,72 56.5,72" fill={blade} stroke={stroke} strokeWidth="2" />
            <line x1="59" y1="10" x2="59" y2="68" stroke="#FFFFFF" strokeWidth="1.1" opacity="0.65" />
            <path d="M43 74 Q60 60 77 74 Q60 90 43 74 Z" fill={trim} stroke={stroke} strokeWidth="2.2" />
            {showGem && <circle cx="60" cy="74" r="3.4" fill={gemColor} stroke={stroke} strokeWidth="1.2" />}
            <rect x="57" y="79" width="6" height="22" rx="2" fill={grip} stroke={stroke} strokeWidth="2" />
            <circle cx="60" cy="103" r="4.8" fill={trim} stroke={stroke} strokeWidth="1.8" />
          </g>
        );
      case 'chakram':
        return (
          <g>
            <circle cx="60" cy="60" r="34" fill="none" stroke={stroke} strokeWidth="15.5" />
            <circle cx="60" cy="60" r="34" fill="none" stroke={blade} strokeWidth="10.2" />
            <circle cx="60" cy="60" r="26" fill="none" stroke={trim} strokeWidth="2.6" strokeDasharray="8 6" />
            <circle cx="60" cy="60" r="9" fill={auraColor} opacity="0.62" />
            {showGem && <circle cx="60" cy="26" r="3.5" fill={gemColor} stroke={stroke} strokeWidth="1.2" />}
          </g>
        );
      case 'flail':
        return (
          <g transform="rotate(-20 60 60)">
            <rect x="28" y="66" width="8" height="36" rx="2" fill={grip} stroke={stroke} strokeWidth="2" />
            <path d="M32 66 Q44 38 72 36" fill="none" stroke="#CBD5E1" strokeWidth="4.2" strokeDasharray="5 4" />
            <circle cx="78" cy="36" r="18" fill={blade} stroke={stroke} strokeWidth="2.5" />
            <circle cx="72" cy="30" r="5" fill="#FFFFFF" opacity="0.28" />
            <polygon points="78,9 83,22 73,22" fill={trim} stroke={stroke} strokeWidth="1.6" />
            <polygon points="105,36 92,41 92,31" fill={trim} stroke={stroke} strokeWidth="1.6" />
            <polygon points="78,63 83,50 73,50" fill={trim} stroke={stroke} strokeWidth="1.6" />
          </g>
        );
      case 'whip':
        return (
          <g>
            <rect x="22" y="76" width="10" height="28" rx="3" fill={grip} stroke={stroke} strokeWidth="2" transform="rotate(-25 27 90)" />
            <path d="M32 82 C16 40 72 18 92 40 C106 54 68 78 52 54 C42 40 66 24 88 20" fill="none" stroke={stroke} strokeWidth="9.5" strokeLinecap="round" />
            <path d="M32 82 C16 40 72 18 92 40 C106 54 68 78 52 54 C42 40 66 24 88 20" fill="none" stroke={blade} strokeWidth="5.2" strokeLinecap="round" />
            <circle cx="88" cy="20" r="4" fill={gemColor} stroke={stroke} strokeWidth="1.5" />
          </g>
        );
      case 'blaster':
        return (
          <g transform="rotate(-12 60 60)">
            <rect x="25" y="41" width="67" height="25" rx="5" fill={blade} stroke={stroke} strokeWidth="2.5" />
            <rect x="27" y="54" width="63" height="10" rx="2" fill={bladeDark} opacity="0.4" />
            <rect x="88" y="45" width="12" height="17" rx="2" fill={auraColor} stroke={stroke} strokeWidth="2" />
            <rect x="33" y="66" width="17" height="26" rx="3" fill={grip} stroke={stroke} strokeWidth="2.2" />
            <rect x="39" y="47" width="36" height="8" rx="2" fill={secondaryColor} stroke={stroke} strokeWidth="1.5" />
            <line x1="43" y1="51" x2="71" y2="51" stroke="#FFFFFF" strokeWidth="1.4" opacity="0.7" />
          </g>
        );
      default: // sword
        return (
          <g transform="rotate(-35 60 60)">
            <polygon points="60,6 69.5,24 67,70 53,70 50.5,24" fill={blade} stroke={stroke} strokeWidth="2.5" strokeLinejoin="round" />
            <polygon points="60,8 68.5,24 66,69 60,69" fill={bladeDark} opacity="0.46" />
            <line x1="60" y1="15" x2="60" y2="66" stroke={material.highlight} strokeWidth="2.2" opacity="0.82" />
            <path d="M40 70 L80 70 L76 78 L44 78 Z" fill={trim} stroke={stroke} strokeWidth="2.2" strokeLinejoin="round" />
            {showGem && <circle cx="60" cy="74" r="3" fill={gemColor} stroke={stroke} strokeWidth="1.2" />}
            <rect x="55.5" y="78" width="9" height="22" rx="2" fill={grip} stroke={stroke} strokeWidth="2" />
            <path d="M56 82 L64 86 M56 88 L64 92 M56 94 L64 98" stroke={gripLight} strokeWidth="1.5" />
            <circle cx="60" cy="103" r="5" fill={trim} stroke={stroke} strokeWidth="2" />
          </g>
        );
    }
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={material.highlight} />
          <stop offset="50%" stopColor={material.color} />
          <stop offset="100%" stopColor={material.color} stopOpacity="0.88" />
        </linearGradient>
        <linearGradient id={shadeId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#080B10" stopOpacity="0.1" />
          <stop offset="100%" stopColor="#080B10" stopOpacity="0.72" />
        </linearGradient>
        {showAuraRing && aura && (
          <radialGradient id={`glow_${safeKey}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={auraColor} stopOpacity={isEvolved ? '0.46' : '0.36'} />
            <stop offset="62%" stopColor={secondaryColor} stopOpacity="0.14" />
            <stop offset="100%" stopColor={auraColor} stopOpacity="0" />
          </radialGradient>
        )}
      </defs>
      {showAuraRing && aura && (
        <>
          <circle cx="60" cy="60" r="56" fill={`url(#glow_${safeKey})`} />
          <circle
            cx="60"
            cy="60"
            r="46"
            fill="none"
            stroke={isEvolved ? '#2DD4BF' : auraColor}
            strokeWidth={isEvolved ? '2.6' : '1.6'}
            strokeDasharray={isEvolved ? 'none' : aura.style === 'glitch' ? '4 5 12 4' : aura.style === 'rings' ? 'none' : '10 7'}
            opacity={isEvolved ? '0.92' : '0.62'}
          />
          {isEvolved && (
            <>
              <circle
                cx="60"
                cy="60"
                r="51.5"
                fill="none"
                stroke="#F5D276"
                strokeWidth="1.6"
                strokeDasharray="6 6"
                opacity="0.9"
              />
              <polygon points="60,5 64,12 56,12" fill="#F5D276" opacity="0.95" />
              <polygon points="60,115 64,108 56,108" fill="#F5D276" opacity="0.95" />
            </>
          )}
        </>
      )}
      <g transform="translate(0 3)" opacity="0.28">
        {/* Soft grounded shadow silhouette under weapon */}
        <ellipse cx="60" cy="96" rx="22" ry="5" fill="#000000" />
      </g>
      {renderShape()}
    </svg>
  );
}
