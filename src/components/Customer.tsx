import { useMemo } from 'react';
import { mulberry32, pick } from '../lib/rng';

export type Mood = 'waiting' | 'happy' | 'confused' | 'meh';

const INK = '#2d1b4e';
const SKIN = ['#ffd9b8', '#f6c59c', '#dda071', '#b0734a', '#7a4a2c'];
const HAIR = ['#2d1b4e', '#6b3f1d', '#c9772b', '#f2c14e', '#e9e6f2', '#ff6fa8', '#2aa39a'];
const SHIRT = ['#ff5d5d', '#ffc93c', '#3ecf8e', '#7a5cff', '#ff8fc7', '#19b5a5', '#ff9a3c', '#4a90ff'];
const HAIR_STYLES = ['short', 'bun', 'long', 'curly', 'cap', 'spiky'] as const;
const SHIRT_STYLES = ['plain', 'stripes', 'collar', 'dots'] as const;

export interface Look {
  skin: string;
  hair: string;
  shirt: string;
  hairStyle: (typeof HAIR_STYLES)[number];
  shirtStyle: (typeof SHIRT_STYLES)[number];
  glasses: boolean;
  freckles: boolean;
}

/** Every customer looks different, but the same seed always gives the same face. */
export function lookFor(seed: number): Look {
  const rng = mulberry32(seed * 7919 + 17);
  return {
    skin: pick(rng, SKIN),
    hair: pick(rng, HAIR),
    shirt: pick(rng, SHIRT),
    hairStyle: pick(rng, HAIR_STYLES),
    shirtStyle: pick(rng, SHIRT_STYLES),
    glasses: rng() < 0.28,
    freckles: rng() < 0.3,
  };
}

function Hair({ look, layer }: { look: Look; layer: 'back' | 'front' }) {
  const fill = look.hairStyle === 'cap' ? look.shirt : look.hair;
  const common = { fill, stroke: INK, strokeWidth: 5, strokeLinejoin: 'round' as const };
  if (layer === 'back') {
    if (look.hairStyle === 'long') return <path d="M46 104 C34 20 186 20 174 104 L180 176 C150 190 70 190 40 176 Z" {...common} />;
    if (look.hairStyle === 'bun') return <circle cx="110" cy="30" r="22" {...common} />;
    return null;
  }
  switch (look.hairStyle) {
    case 'short':
    case 'bun':
      return <path d="M53 96 C44 44 84 30 110 30 C140 30 176 44 167 96 C154 72 132 62 110 64 C86 62 66 74 53 96 Z" {...common} />;
    case 'long':
      return <path d="M52 98 C46 46 86 32 110 32 C138 32 174 46 168 98 C150 62 96 58 86 60 C74 68 62 80 52 98 Z" {...common} />;
    case 'curly':
      return (
        <g {...common}>
          {[
            [58, 78],
            [70, 52],
            [92, 38],
            [118, 34],
            [142, 44],
            [158, 64],
            [164, 86],
          ].map(([cx, cy]) => (
            <circle key={cx} cx={cx} cy={cy} r="19" />
          ))}
          <path d="M60 84 C70 50 150 46 160 84 C140 66 80 66 60 84 Z" stroke="none" />
        </g>
      );
    case 'cap':
      return (
        <g {...common}>
          <path d="M52 82 C50 26 170 26 168 82 Z" />
          <path d="M44 80 H150 a9 9 0 0 1 0 18 H44 a9 9 0 0 1 0 -18 Z" />
          <circle cx="110" cy="38" r="5" fill={INK} stroke="none" />
        </g>
      );
    case 'spiky':
      return <path d="M52 94 L50 58 L68 68 L72 36 L92 54 L106 22 L122 52 L142 32 L148 64 L168 54 L168 94 C150 72 70 72 52 94 Z" {...common} />;
  }
}

function Shirt({ look }: { look: Look }) {
  const body = 'M26 270 C26 206 58 184 110 184 C162 184 194 206 194 270 Z';
  return (
    <g>
      <path d={body} fill={look.shirt} stroke={INK} strokeWidth="5" strokeLinejoin="round" />
      <clipPath id={`shirt-${look.shirt.slice(1)}`}>
        <path d={body} />
      </clipPath>
      <g clipPath={`url(#shirt-${look.shirt.slice(1)})`} opacity="0.35" fill="#fff" stroke="none">
        {look.shirtStyle === 'stripes' && [208, 232, 256].map((y) => <rect key={y} x="20" y={y} width="180" height="10" />)}
        {look.shirtStyle === 'dots' &&
          [
            [56, 222],
            [88, 246],
            [132, 246],
            [164, 222],
            [110, 218],
            [40, 252],
            [180, 252],
          ].map(([cx, cy]) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="6" />)}
      </g>
      {look.shirtStyle === 'collar' ? (
        <path d="M84 186 L110 214 L136 186 L124 182 L110 196 L96 182 Z" fill="#fff" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      ) : (
        <path d="M90 186 Q110 208 130 186" fill={look.skin} stroke={INK} strokeWidth="5" />
      )}
    </g>
  );
}

function Face({ mood }: { mood: Mood }) {
  const stroke = { stroke: INK, strokeWidth: 5, strokeLinecap: 'round' as const, fill: 'none' };
  return (
    <g>
      {/* eyes */}
      {mood === 'happy' ? (
        <g {...stroke}>
          <path d="M78 108 Q88 94 98 108" />
          <path d="M122 108 Q132 94 142 108" />
        </g>
      ) : (
        <g className="customer__eyes" fill={INK}>
          <ellipse cx="88" cy="106" rx="7" ry="8.5" />
          <ellipse cx="132" cy="106" rx="7" ry="8.5" />
          <circle cx="90.5" cy="103" r="2.5" fill="#fff" />
          <circle cx="134.5" cy="103" r="2.5" fill="#fff" />
        </g>
      )}
      {/* eyebrows */}
      {mood === 'confused' && (
        <g {...stroke} strokeWidth="4.5">
          <path d="M76 86 L98 90" />
          <path d="M122 82 Q132 76 144 84" />
        </g>
      )}
      {/* cheeks */}
      <circle cx="70" cy="126" r="10" fill="#ff7a8a" opacity="0.4" />
      <circle cx="150" cy="126" r="10" fill="#ff7a8a" opacity="0.4" />
      {/* mouth */}
      {mood === 'happy' && (
        <g>
          <path d="M88 126 Q110 158 132 126 Z" fill="#7a1f3d" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
          <path d="M98 140 Q110 150 122 140 Q110 134 98 140 Z" fill="#ff7a8a" />
        </g>
      )}
      {mood === 'waiting' && <path d="M94 132 Q110 146 126 132" {...stroke} />}
      {mood === 'meh' && <path d="M96 136 Q110 142 126 134" {...stroke} />}
      {mood === 'confused' && <ellipse cx="112" cy="138" rx="8" ry="9" fill="#7a1f3d" stroke={INK} strokeWidth="4.5" />}
    </g>
  );
}

interface Props {
  seed: number;
  mood?: Mood;
  className?: string;
}

export function Customer({ seed, mood = 'waiting', className = '' }: Props) {
  const look = useMemo(() => lookFor(seed), [seed]);
  return (
    <svg className={`customer customer--${mood} ${className}`} viewBox="0 0 220 270" aria-hidden="true">
      <g className="customer__body">
        <Hair look={look} layer="back" />
        {/* waving arm */}
        {mood === 'happy' && (
          <g className="customer__arm">
            <path d="M176 222 L198 160" stroke={INK} strokeWidth="27" strokeLinecap="round" />
            <path d="M176 222 L198 160" stroke={look.shirt} strokeWidth="18" strokeLinecap="round" />
            <circle cx="200" cy="150" r="15" fill={look.skin} stroke={INK} strokeWidth="5" />
          </g>
        )}
        <Shirt look={look} />
        <g className="customer__head">
          <circle cx="50" cy="110" r="12" fill={look.skin} stroke={INK} strokeWidth="5" />
          <circle cx="170" cy="110" r="12" fill={look.skin} stroke={INK} strokeWidth="5" />
          <ellipse cx="110" cy="102" rx="60" ry="64" fill={look.skin} stroke={INK} strokeWidth="5" />
          <Hair look={look} layer="front" />
          {look.freckles && (
            <g fill={INK} opacity="0.3">
              <circle cx="66" cy="116" r="2" />
              <circle cx="74" cy="120" r="2" />
              <circle cx="146" cy="120" r="2" />
              <circle cx="154" cy="116" r="2" />
            </g>
          )}
          <Face mood={mood} />
          {look.glasses && (
            <g fill="rgba(255,255,255,0.35)" stroke={INK} strokeWidth="4.5">
              <circle cx="88" cy="106" r="17" />
              <circle cx="132" cy="106" r="17" />
              <path d="M105 106 h10" fill="none" />
            </g>
          )}
        </g>
        {mood === 'confused' && (
          <text className="customer__huh" x="178" y="58" fontSize="54" fontWeight="700" fill="#ff5d5d" stroke={INK} strokeWidth="3" paintOrder="stroke">
            ?
          </text>
        )}
      </g>
    </svg>
  );
}
