const INK = '#2d1b4e';

export type PennyMood = 'idle' | 'cheer' | 'think' | 'oops';

/** Penny, the coin who hands out tips. */
export function Penny({ mood = 'idle', className = '' }: { mood?: PennyMood; className?: string }) {
  return (
    <svg className={`penny penny--${mood} ${className}`} viewBox="0 0 120 130" aria-hidden="true">
      <ellipse cx="60" cy="122" rx="30" ry="5" fill={INK} opacity="0.18" className="penny__shadow" />
      <g className="penny__body">
        {/* arms */}
        {mood === 'cheer' ? (
          <path d="M18 52 L4 26 M102 52 L116 26" stroke={INK} strokeWidth="6" strokeLinecap="round" />
        ) : (
          <path d="M16 66 L4 80 M104 66 L116 80" stroke={INK} strokeWidth="6" strokeLinecap="round" />
        )}
        {/* legs */}
        <path d="M46 106 V120 M74 106 V120" stroke={INK} strokeWidth="6" strokeLinecap="round" />
        <circle cx="60" cy="62" r="48" fill="#ffd65a" stroke={INK} strokeWidth="5" />
        <circle cx="60" cy="62" r="39" fill="none" stroke="#d39a12" strokeWidth="3" strokeDasharray="2 7" strokeLinecap="round" />
        <path d="M26 44 A38 38 0 0 1 56 24" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity="0.75" />
        {/* face */}
        {mood === 'cheer' ? (
          <g stroke={INK} strokeWidth="4.5" strokeLinecap="round" fill="none">
            <path d="M38 58 Q45 48 52 58" />
            <path d="M68 58 Q75 48 82 58" />
          </g>
        ) : (
          <g className="penny__eyes" fill={INK}>
            <ellipse cx="45" cy="56" rx="5" ry={mood === 'oops' ? 7 : 6.5} />
            <ellipse cx="75" cy="56" rx="5" ry={mood === 'oops' ? 7 : 6.5} />
            <circle cx="46.8" cy="53.5" r="1.8" fill="#fff" />
            <circle cx="76.8" cy="53.5" r="1.8" fill="#fff" />
          </g>
        )}
        <circle cx="34" cy="70" r="6" fill="#ff7a8a" opacity="0.55" />
        <circle cx="86" cy="70" r="6" fill="#ff7a8a" opacity="0.55" />
        {mood === 'cheer' && <path d="M46 70 Q60 92 74 70 Z" fill="#7a1f3d" stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />}
        {mood === 'idle' && <path d="M48 72 Q60 84 72 72" fill="none" stroke={INK} strokeWidth="4.5" strokeLinecap="round" />}
        {mood === 'think' && <path d="M50 76 Q58 72 70 77" fill="none" stroke={INK} strokeWidth="4.5" strokeLinecap="round" />}
        {mood === 'oops' && <ellipse cx="60" cy="78" rx="6" ry="7" fill="#7a1f3d" stroke={INK} strokeWidth="4" />}
      </g>
    </svg>
  );
}
