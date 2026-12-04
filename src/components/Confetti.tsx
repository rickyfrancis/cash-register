import { useMemo, type CSSProperties } from 'react';

const COLORS = ['#ff5d5d', '#ffc93c', '#3ecf8e', '#7a5cff', '#ff8fc7', '#19b5a5', '#4a90ff'];
const COIN_COLORS = ['#ffd65a', '#ffd65a', '#e8ecf2', '#e79a5c'];

interface Props {
  /** Number of pieces. */
  count?: number;
  /** 'burst' explodes from the centre; 'rain' falls from the top of the screen; 'coins' is a fountain of coins. */
  variant?: 'burst' | 'rain' | 'coins';
  className?: string;
}

/** A one-shot celebration. Mount it (or change its key) to fire. */
export function Confetti({ count = 40, variant = 'burst', className = '' }: Props) {
  const pieces = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        // Coins shoot upwards in a fan; confetti goes everywhere.
        const angle = variant === 'coins' ? -Math.PI / 2 + (Math.random() - 0.5) * 1.7 : Math.random() * Math.PI * 2;
        const dist = (variant === 'coins' ? 110 : 90) + Math.random() * 190;
        return {
          '--dx': `${Math.cos(angle) * dist}px`,
          '--dy': `${Math.sin(angle) * dist - (variant === 'coins' ? 0 : 70)}px`,
          '--x': `${Math.random() * 100}%`,
          '--rot': `${Math.random() * 900 - 450}deg`,
          '--delay': `${Math.random() * (variant === 'rain' ? 900 : 120)}ms`,
          '--dur': `${(variant === 'rain' ? 1900 : 900) + Math.random() * 700}ms`,
          '--c': variant === 'coins' ? COIN_COLORS[i % COIN_COLORS.length] : COLORS[i % COLORS.length],
          '--w': `${variant === 'coins' ? 16 + Math.random() * 10 : 7 + Math.random() * 7}px`,
        } as CSSProperties;
      }),
    [count, variant],
  );
  return (
    <div className={`confetti confetti--${variant === 'rain' ? 'rain' : 'burst'} ${variant === 'coins' ? 'confetti--coins' : ''} ${className}`} aria-hidden="true">
      {pieces.map((style, i) => (
        <i key={i} style={style} className={variant === 'coins' || i % 3 === 0 ? 'round' : ''} />
      ))}
    </div>
  );
}
