import React from 'react';

interface ArtVisualProps {
  motif?: string;
  palette?: string[];
  badge?: string;
  originCity?: string;
  imageUrl?: string | null;
  className?: string;
}

export const ArtVisual: React.FC<ArtVisualProps> = ({
  motif = 'carafe',
  palette = ['#C84B31', '#E7D8C9', '#141413'],
  badge,
  originCity,
  imageUrl,
  className = '',
}) => {
  const [primary = '#C84B31', secondary = '#EAE4D8', dark = '#141413'] = palette;

  const renderMotif = () => {
    switch (motif) {
      case 'carafe':
      case 'terracotta-arch':
        return (
          <svg viewBox="0 0 240 240" className="w-full h-full">
            <defs>
              <radialGradient id="g-carafe" cx="35%" cy="30%" r="70%">
                <stop offset="0%" stopColor={secondary} stopOpacity="0.95" />
                <stop offset="100%" stopColor={primary} stopOpacity="0.22" />
              </radialGradient>
            </defs>
            <rect width="240" height="240" fill={secondary} />
            <circle cx="170" cy="64" r="46" fill={primary} opacity="0.16" />
            <path d="M40 210 Q120 198 200 210" stroke={dark} strokeWidth="1.5" fill="none" opacity="0.25" />
            {/* Pour-over dripper + carafe */}
            <path d="M84 54 L156 54 L134 106 L106 106 Z" fill={primary} stroke={dark} strokeWidth="2" />
            <line x1="94" y1="68" x2="146" y2="68" stroke={secondary} strokeWidth="1.5" opacity="0.6" />
            <path d="M96 106 L144 106 L160 184 C162 194 152 200 120 200 C88 200 78 194 80 184 Z" fill="url(#g-carafe)" stroke={dark} strokeWidth="2" />
            <rect x="94" y="128" width="52" height="22" rx="4" fill={primary} opacity="0.85" />
            <circle cx="110" cy="170" r="3" fill={dark} opacity="0.35" />
            <circle cx="132" cy="162" r="2" fill={dark} opacity="0.35" />
            <circle cx="122" cy="182" r="2.5" fill={dark} opacity="0.35" />
          </svg>
        );
      case 'monolith':
        return (
          <svg viewBox="0 0 240 240" className="w-full h-full">
            <rect width="240" height="240" fill={secondary} />
            <circle cx="120" cy="86" r="54" fill={primary} opacity="0.18" />
            <rect x="64" y="156" width="112" height="32" rx="3" fill={dark} />
            <rect x="76" y="142" width="88" height="16" rx="2" fill={primary} />
            <line x1="88" y1="156" x2="88" y2="188" stroke={secondary} strokeWidth="1.5" opacity="0.35" />
            <line x1="108" y1="156" x2="108" y2="188" stroke={secondary} strokeWidth="1.5" opacity="0.35" />
            <line x1="132" y1="156" x2="132" y2="188" stroke={secondary} strokeWidth="1.5" opacity="0.35" />
            <line x1="152" y1="156" x2="152" y2="188" stroke={secondary} strokeWidth="1.5" opacity="0.35" />
            <path d="M124 142 L154 62" stroke={primary} strokeWidth="3" strokeLinecap="round" />
            <path d="M154 58 Q144 40 158 26 Q172 14 156 4" stroke={dark} strokeWidth="1.5" fill="none" opacity="0.4" />
          </svg>
        );
      case 'overshirt':
      case 'indigo-weave':
      case 'coat':
      case 'khadi-silhouette':
        return (
          <svg viewBox="0 0 240 240" className="w-full h-full">
            <rect width="240" height="240" fill={secondary} />
            <pattern id="weave" width="12" height="12" patternUnits="userSpaceOnUse">
              <path d="M0 6 H12 M6 0 V12" stroke={primary} strokeWidth="0.6" opacity="0.2" />
            </pattern>
            <rect width="240" height="240" fill="url(#weave)" />
            {/* Architectural jacket silhouette */}
            <path
              d="M78 46 L102 42 L120 56 L138 42 L162 46 L192 86 L172 104 L160 88 L160 194 L80 194 L80 88 L68 104 L48 86 Z"
              fill={primary}
              stroke={dark}
              strokeWidth="2"
            />
            <line x1="120" y1="56" x2="120" y2="194" stroke={dark} strokeWidth="1.8" />
            <rect x="88" y="100" width="24" height="28" fill="none" stroke={secondary} strokeWidth="1.4" opacity="0.7" />
            <rect x="128" y="100" width="24" height="28" fill="none" stroke={secondary} strokeWidth="1.4" opacity="0.7" />
            <circle cx="120" cy="80" r="2.8" fill={secondary} />
            <circle cx="120" cy="115" r="2.8" fill={secondary} />
            <circle cx="120" cy="150" r="2.8" fill={secondary} />
          </svg>
        );
      case 'stole':
        return (
          <svg viewBox="0 0 240 240" className="w-full h-full">
            <rect width="240" height="240" fill={secondary} />
            <path d="M72 32 C110 32 104 208 142 208 L174 208 C136 208 142 32 104 32 Z" fill={primary} opacity="0.9" />
            <path d="M58 52 C96 52 90 196 128 196 L154 196 C116 196 122 52 84 52 Z" fill={dark} opacity="0.22" />
            <line x1="142" y1="208" x2="142" y2="222" stroke={primary} strokeWidth="2" />
            <line x1="152" y1="208" x2="152" y2="222" stroke={primary} strokeWidth="2" />
            <line x1="162" y1="208" x2="162" y2="222" stroke={primary} strokeWidth="2" />
            <line x1="172" y1="208" x2="172" y2="222" stroke={primary} strokeWidth="2" />
          </svg>
        );
      case 'serum':
      case 'botanical-drop':
        return (
          <svg viewBox="0 0 240 240" className="w-full h-full">
            <rect width="240" height="240" fill={secondary} />
            <circle cx="120" cy="118" r="74" fill={primary} opacity="0.14" />
            {/* Apothecary amber dropper */}
            <rect x="110" y="34" width="20" height="26" rx="10" fill={dark} />
            <rect x="104" y="56" width="32" height="14" rx="2" fill="#C9973B" stroke={dark} strokeWidth="1.5" />
            <rect x="86" y="74" width="68" height="120" rx="12" fill={primary} stroke={dark} strokeWidth="2" />
            <rect x="92" y="96" width="56" height="72" rx="4" fill={secondary} />
            <line x1="102" y1="114" x2="138" y2="114" stroke={dark} strokeWidth="2" />
            <line x1="102" y1="126" x2="130" y2="126" stroke={dark} strokeWidth="1.2" opacity="0.6" />
            <circle cx="120" cy="148" r="8" fill={primary} opacity="0.8" />
          </svg>
        );
      case 'tin':
        return (
          <svg viewBox="0 0 240 240" className="w-full h-full">
            <rect width="240" height="240" fill={secondary} />
            <circle cx="120" cy="120" r="64" fill={primary} stroke={dark} strokeWidth="2" />
            <circle cx="120" cy="120" r="50" fill="none" stroke={secondary} strokeWidth="1.5" strokeDasharray="4 4" />
            <circle cx="120" cy="120" r="32" fill={secondary} />
            <path d="M106 120 Q120 100 134 120 Q120 140 106 120 Z" fill={primary} />
          </svg>
        );
      case 'dial':
      case 'brass-instrument':
        return (
          <svg viewBox="0 0 240 240" className="w-full h-full">
            <rect width="240" height="240" fill={secondary} />
            <rect x="44" y="44" width="152" height="152" rx="22" fill={dark} />
            <circle cx="120" cy="120" r="56" fill="#27272A" stroke={primary} strokeWidth="8" />
            <circle cx="120" cy="120" r="38" fill="#F4F4F5" />
            <text x="120" y="126" textAnchor="middle" fill={dark} fontSize="22" fontFamily="monospace" fontWeight="bold">
              25:00
            </text>
            <circle cx="120" cy="64" r="4" fill={primary} />
          </svg>
        );
      case 'macropad':
        return (
          <svg viewBox="0 0 240 240" className="w-full h-full">
            <rect width="240" height="240" fill={secondary} />
            <rect x="42" y="64" width="156" height="112" rx="14" fill={dark} />
            {[0, 1, 2].map((col) =>
              [0, 1].map((row) => (
                <rect
                  key={`${col}-${row}`}
                  x={58 + col * 44}
                  y={80 + row * 44}
                  width="36"
                  height="36"
                  rx="6"
                  fill={col === 1 && row === 0 ? primary : '#F4F4F5'}
                />
              ))
            )}
          </svg>
        );
      case 'honey':
      case 'saffron-jar':
      default:
        return (
          <svg viewBox="0 0 240 240" className="w-full h-full">
            <rect width="240" height="240" fill={secondary} />
            <circle cx="120" cy="125" r="72" fill={primary} opacity="0.15" />
            <rect x="86" y="48" width="68" height="20" rx="4" fill={dark} />
            <rect x="74" y="68" width="92" height="124" rx="16" fill={primary} stroke={dark} strokeWidth="2" />
            <rect x="84" y="96" width="72" height="66" rx="4" fill={secondary} />
            <circle cx="120" cy="128" r="14" fill={primary} opacity="0.9" />
            <path d="M120 108 L120 148 M104 128 L136 128" stroke={secondary} strokeWidth="2" />
          </svg>
        );
    }
  };

  return (
    <div className={`relative overflow-hidden select-none ${className}`}>
      {imageUrl ? (
        <img src={imageUrl} alt={badge || 'Studio object'} className="w-full h-full object-cover" />
      ) : (
        renderMotif()
      )}
      {badge && (
        <span className="absolute top-3 left-3 font-mono-tech text-[10px] tracking-[0.14em] uppercase px-2.5 py-1 rounded-full bg-[#141413]/90 text-[#F7F4EE] backdrop-blur-sm">
          {badge}
        </span>
      )}
      {originCity && (
        <span className="absolute bottom-3 right-3 font-mono-tech text-[10px] tracking-[0.12em] uppercase px-2.5 py-1 rounded-full bg-[#F7F4EE]/90 text-[#141413] border border-[#141413]/15 backdrop-blur-sm">
          {originCity}
        </span>
      )}
    </div>
  );
};
