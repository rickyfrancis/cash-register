/** Points, streak multipliers and praise: the "gratification" maths. */

export const RETRY_POINTS = 25;

/** Streak = answers in a row that were right on the first try (including this one). */
export function multiplierFor(streak: number): number {
  if (streak >= 10) return 3;
  if (streak >= 6) return 2;
  if (streak >= 3) return 1.5;
  return 1;
}

/** Next streak length at which the multiplier goes up, or null at the top. */
export function nextMultiplierAt(streak: number): number | null {
  return [3, 6, 10].find((n) => n > streak) ?? null;
}

export interface Award {
  points: number;
  base: number;
  speedBonus: number;
  multiplier: number;
}

/**
 * Points for an answer that was right on the first try. Harder levels and faster answers pay more.
 * `extraMs` is thinking time the round allows on top (for adding up an order).
 */
export function pointsFor(level: number, responseMs: number, streak: number, extraMs = 0): Award {
  const base = 100 + 25 * (level - 1);
  const targetMs = 6000 + 2000 * level + extraMs;
  const speedBonus = Math.round(100 * Math.min(1, Math.max(0, 1 - responseMs / targetMs)));
  const multiplier = multiplierFor(streak);
  return { base, speedBonus, multiplier, points: Math.round((base + speedBonus) * multiplier) };
}

export const STAR_THRESHOLDS = [400, 1500, 3000] as const;

/** 0–3 stars for a rush-hour score. */
export function starsFor(score: number): number {
  return STAR_THRESHOLDS.filter((t) => score >= t).length;
}

export function praiseFor(responseMs: number, streak: number): string {
  if (streak === 10) return 'Unstoppable!';
  if (streak === 6) return 'On fire!';
  if (streak === 3) return 'Hat-trick!';
  if (responseMs < 2500) return 'Lightning!';
  if (responseMs < 5000) return 'Ka-ching!';
  if (responseMs < 9000) return 'Spot on!';
  return 'Correct!';
}
