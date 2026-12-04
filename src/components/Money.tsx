import type { CSSProperties } from 'react';
import { breakdown, formatShort, isNote, type Cents } from '../lib/money';

const INK = '#2d1b4e';

/** [paper, accent] per note, loosely following the real euro colours. */
const NOTE_COLORS: Record<number, [string, string]> = {
  500: ['#d5ddd3', '#8fa093'],
  1000: ['#ffb3b0', '#e8596a'],
  2000: ['#a9d4ff', '#4a8fe6'],
  5000: ['#ffcf94', '#f28c2a'],
  10000: ['#b4ea9f', '#46b25a'],
  20000: ['#ffe98a', '#dba91c'],
};

export function Note({ value }: { value: Cents }) {
  const [paper, accent] = NOTE_COLORS[value] ?? NOTE_COLORS[500];
  const euros = value / 100;
  return (
    <svg className="note" viewBox="0 0 124 68" aria-hidden="true">
      <rect x="2.5" y="2.5" width="119" height="63" rx="9" fill={paper} stroke={INK} strokeWidth="4" />
      <rect x="9" y="9" width="106" height="50" rx="5" fill="none" stroke={accent} strokeWidth="2.5" strokeDasharray="1 6" strokeLinecap="round" />
      <circle cx="33" cy="34" r="16" fill={accent} stroke={INK} strokeWidth="3" />
      <text x="33" y="41" textAnchor="middle" fontSize="20" fontWeight="700" fill="#fff">
        €
      </text>
      <text x="80" y="45" textAnchor="middle" fontSize={euros >= 100 ? 29 : 33} fontWeight="700" fill={INK}>
        {euros}
      </text>
    </svg>
  );
}

type CoinStyle = { rim: string; face: string; core?: string; size: number };

function coinStyle(value: Cents): CoinStyle {
  if (value <= 5) return { rim: '#b5652e', face: '#e79a5c', size: 34 + (value === 5 ? 6 : value === 2 ? 3 : 0) };
  if (value <= 50) return { rim: '#d39a12', face: '#ffd65a', size: 36 + (value === 50 ? 8 : value === 20 ? 4 : 0) };
  if (value === 100) return { rim: '#d39a12', face: '#ffd65a', core: '#e8ecf2', size: 44 };
  return { rim: '#9aa3b2', face: '#e8ecf2', core: '#ffd65a', size: 48 };
}

export function Coin({ value }: { value: Cents }) {
  const { rim, face, core, size } = coinStyle(value);
  const label = value >= 100 ? `€${value / 100}` : String(value);
  return (
    <svg className="coin" viewBox="0 0 60 60" style={{ '--coin': size } as CSSProperties} aria-hidden="true">
      <circle cx="30" cy="30" r="27" fill={face} stroke={INK} strokeWidth="4" />
      <circle cx="30" cy="30" r="21.5" fill={core ?? 'none'} stroke={rim} strokeWidth="2.5" />
      <path d="M13 22 A19 19 0 0 1 30 11" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" opacity="0.7" />
      <text x={value < 100 ? 27 : 30} y="38.5" textAnchor="middle" fontSize={value >= 100 ? 21 : 23} fontWeight="700" fill={INK}>
        {label}
      </text>
      {value < 100 && (
        <text x={value >= 10 ? 45 : 40} y="38.5" textAnchor="middle" fontSize="13" fontWeight="700" fill={INK}>
          c
        </text>
      )}
    </svg>
  );
}

export const Money = ({ value }: { value: Cents }) => (isNote(value) ? <Note value={value} /> : <Coin value={value} />);

/** A small tilt per piece so a pile looks hand-placed (stable for a given position). */
const tilt = (i: number, value: number) => ((i * 37 + value * 13) % 13) - 6;

/** The notes and coins that make up an amount, dealt out one by one. */
export function CashPile({ amount, className = '', delayMs = 0 }: { amount: Cents; className?: string; delayMs?: number }) {
  const pieces = breakdown(amount);
  return (
    <ul className={`cash ${className}`} aria-label={pieces.map(formatShort).join(', ') || 'nothing'}>
      {pieces.map((value, i) => (
        <li
          key={i}
          className={isNote(value) ? 'cash__note' : 'cash__coin'}
          style={{ '--i': i, '--tilt': `${tilt(i, value)}deg`, '--delay': `${delayMs + i * 60}ms` } as CSSProperties}
        >
          <Money value={value} />
        </li>
      ))}
    </ul>
  );
}
