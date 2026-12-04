import type { ReactNode } from 'react';
import type { FoodIcon, MenuItem } from '../lib/menu';

const INK = '#2d1b4e';
const TOMATO = '#e0483e';
const GOLD = '#ffd65a';
const FRIED = '#e8a04a';

const Star = ({ cx, cy }: { cx: number; cy: number }) => (
  <path
    transform={`translate(${cx - 24} ${cy - 29})`}
    d="M24 23.6l1.7 3.5 3.9.5-2.9 2.7.8 3.9-3.5-2-3.5 2 .8-3.9-2.9-2.7 3.9-.5z"
    fill="#fff"
    stroke="none"
  />
);

/** One drawing per kind of food, on a 48×48 grid. `tint` colours the part that tells variants apart. */
const SHAPES: Record<FoodIcon, (tint?: string) => ReactNode> = {
  pizza: (tint = TOMATO) => (
    <>
      <circle cx="24" cy="24" r="20" fill="#eeb15a" />
      <circle cx="24" cy="24" r="15" fill={GOLD} stroke={TOMATO} strokeWidth="2.2" />
      <g fill={tint} stroke="none">
        <circle cx="18" cy="18" r="3.3" />
        <circle cx="30" cy="19" r="3.3" />
        <circle cx="18.5" cy="30" r="3.3" />
        <circle cx="30" cy="30" r="3.3" />
        <circle cx="24" cy="24.5" r="2.5" />
      </g>
    </>
  ),

  roll: (tint) => (
    <>
      <ellipse cx="24" cy="26" rx="19.5" ry="14" fill="#e8a95b" />
      {tint ? (
        <>
          <path d="M5 27q4.75 5 9.5 0t9.5 0 9.5 0 9.5 0" fill="none" stroke={tint} strokeWidth="5" />
          <path d="M9 31h30" fill="none" stroke={GOLD} strokeWidth="3" />
        </>
      ) : (
        <path d="M13 23q11-11 22 0" fill="none" stroke="#fbe3b5" strokeWidth="3.2" />
      )}
    </>
  ),

  pasta: (tint = TOMATO) => (
    <>
      <path d="M5 24h38a19 18 0 0 1-38 0z" fill="#fff" />
      <ellipse cx="24" cy="23" rx="17.5" ry="8" fill={GOLD} />
      <path d="M11 24q3.5-5 7 0t7 0 7 0 5-2" fill="none" stroke="#d39a12" strokeWidth="1.8" />
      <ellipse cx="24" cy="19.5" rx="8" ry="3.8" fill={tint} />
    </>
  ),

  cup: (tint = TOMATO) => (
    <>
      <path d="M27 13l4.5-10" fill="none" strokeWidth="6" />
      <path d="M27 13l4.5-10" fill="none" stroke="#fff" strokeWidth="2.4" />
      <path d="M13 16h22l-3 28H16z" fill={tint} />
      <path d="M15.6 27h16.8l-1 9H16.6z" fill="#fff" stroke="none" opacity="0.9" />
      <rect x="10.5" y="11" width="27" height="6.5" rx="2.5" fill="#fff" />
    </>
  ),

  bottle: (tint = '#8fd9f2') => (
    <>
      <path d="M20 8h8v6q6 3 6 10v16a4 4 0 0 1-4 4H18a4 4 0 0 1-4-4V24q0-7 6-10z" fill={tint} />
      <rect x="19.5" y="3" width="9" height="5.5" rx="1.6" fill="#2f6fde" />
      <rect x="14" y="26" width="20" height="9" fill="#fff" strokeWidth="2" />
    </>
  ),

  fries: (tint) => (
    <>
      <g fill={GOLD}>
        <rect x="12" y="9" width="5.5" height="22" rx="2" transform="rotate(-12 15 20)" />
        <rect x="18.5" y="5" width="5.5" height="24" rx="2" transform="rotate(-3 21 17)" />
        <rect x="25" y="6" width="5.5" height="24" rx="2" transform="rotate(5 28 18)" />
        <rect x="31" y="10" width="5.5" height="22" rx="2" transform="rotate(13 34 21)" />
      </g>
      <path d="M11 23q13 6 26 0l-3 21H14z" fill={TOMATO} />
      {tint && (
        <>
          <circle cx="19" cy="13" r="4.4" fill={tint} />
          <circle cx="28.5" cy="12" r="4.4" fill="#fff" />
        </>
      )}
    </>
  ),

  wings: () => (
    <>
      <path d="M20 30l-9 9" fill="none" strokeWidth="8" />
      <circle cx="8.5" cy="38" r="3.6" fill="#fff" />
      <circle cx="12" cy="41.5" r="3.6" fill="#fff" />
      <path d="M20 30l-9 9" fill="none" stroke="#fff" strokeWidth="3.4" />
      <ellipse cx="28" cy="20" rx="14.5" ry="11.5" transform="rotate(-40 28 20)" fill="#d98236" />
      <path d="M24 13q6-3 10 1" fill="none" stroke="#f3b672" strokeWidth="2.6" />
    </>
  ),

  icecream: (tint = '#ff9fb4') => (
    <>
      <path d="M15 25l9 20 9-20z" fill="#e8a95b" />
      <path d="M19 31l8 4M22 38l4 2" fill="none" stroke="#b9772f" strokeWidth="1.6" />
      <circle cx="24" cy="17" r="11.5" fill={tint} />
      <circle cx="24" cy="5" r="3" fill={TOMATO} strokeWidth="2" />
    </>
  ),

  churros: () => (
    <>
      <g transform="rotate(-35 24 24)">
        <g fill="#dba04a">
          <rect x="4" y="11" width="40" height="7.5" rx="3.75" />
          <rect x="4" y="20.5" width="40" height="7.5" rx="3.75" />
          <rect x="4" y="30" width="40" height="7.5" rx="3.75" />
        </g>
        <path d="M10 14.75h28M10 24.25h28M10 33.75h28" fill="none" stroke="#b9772f" strokeWidth="1.6" strokeDasharray="3 3.5" />
      </g>
      <circle cx="38" cy="38" r="7" fill="#6b3f2a" />
    </>
  ),

  popcorn: () => (
    <>
      <g fill={FRIED}>
        <circle cx="15" cy="18" r="6" />
        <circle cx="33" cy="18" r="6" />
        <circle cx="24" cy="13" r="7" />
        <circle cx="19.5" cy="21" r="5" />
        <circle cx="28.5" cy="21" r="5" />
      </g>
      <path d="M10 22h28l-3.5 22h-21z" fill="#fff" />
      <path d="M17.5 23.5l1.3 19M24 23.5v19M30.5 23.5l-1.3 19" fill="none" stroke={TOMATO} strokeWidth="3.2" />
    </>
  ),

  salad: (tint = '#4caf6a') => (
    <>
      <g fill="#6cc070">
        <circle cx="14" cy="20" r="7" />
        <circle cx="34" cy="20" r="7" />
        <circle cx="24" cy="16" r="8.5" />
      </g>
      <g fill={tint} strokeWidth="1.8">
        <circle cx="18.5" cy="20" r="3.2" />
        <circle cx="29.5" cy="19" r="3.2" />
      </g>
      <path d="M5 24h38a19 18 0 0 1-38 0z" fill="#8fd9f2" />
    </>
  ),

  strips: () => (
    <>
      <g fill={FRIED}>
        <rect x="6" y="8" width="34" height="10.5" rx="5.25" transform="rotate(-14 23 13)" />
        <rect x="8" y="19.5" width="34" height="10.5" rx="5.25" transform="rotate(8 25 25)" />
        <rect x="5" y="31" width="34" height="10.5" rx="5.25" transform="rotate(-6 22 36)" />
      </g>
      <g fill="#c47a2c" stroke="none">
        <circle cx="15" cy="15" r="1.3" />
        <circle cx="27" cy="12" r="1.3" />
        <circle cx="18" cy="24" r="1.3" />
        <circle cx="32" cy="26" r="1.3" />
        <circle cx="14" cy="37" r="1.3" />
        <circle cx="28" cy="35.5" r="1.3" />
      </g>
    </>
  ),

  bag: (tint = GOLD) => (
    <>
      <path d="M17 14q0-9 7-9t7 9" fill="none" />
      <path d="M9 14h30l-2 30H11z" fill="#f2c98a" />
      <circle cx="24" cy="29" r="8.5" fill={tint} />
      <Star cx={24} cy={29} />
    </>
  ),

  box: (tint = TOMATO) => (
    <>
      <path d="M6 21l5-12h26l5 12z" fill="#ffe2ae" />
      <rect x="5" y="21" width="38" height="23" rx="3" fill="#f2c98a" />
      <circle cx="24" cy="32.5" r="8" fill={tint} />
      <Star cx={24} cy={32.5} />
    </>
  ),
};

/** A cartoon drawing of a menu item, in the shop's inked style. */
export function Food({ item, className = '' }: { item: Pick<MenuItem, 'icon' | 'tint'>; className?: string }) {
  return (
    <svg className={`food ${className}`} viewBox="0 0 48 48" aria-hidden="true">
      <g stroke={INK} strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round">
        {SHAPES[item.icon](item.tint)}
      </g>
    </svg>
  );
}
