import { describe, expect, it } from 'vitest';
import { multiplierFor, nextMultiplierAt, pointsFor, praiseFor, starsFor } from './scoring';

describe('scoring', () => {
  it('raises the multiplier at streaks of 3, 6 and 10', () => {
    expect([1, 2, 3, 5, 6, 9, 10, 25].map(multiplierFor)).toEqual([1, 1, 1.5, 1.5, 2, 2, 3, 3]);
    expect([0, 3, 6, 10].map(nextMultiplierAt)).toEqual([3, 6, 10, null]);
  });

  it('pays more for faster answers and harder levels', () => {
    expect(pointsFor(1, 0, 1).points).toBe(200);
    expect(pointsFor(1, 4000, 1)).toMatchObject({ base: 100, speedBonus: 50, points: 150 });
    expect(pointsFor(1, 60_000, 1).points).toBe(100);
    // Adding up an order earns extra thinking time before the speed bonus drops.
    expect(pointsFor(1, 4000, 1, 8000)).toMatchObject({ speedBonus: 75, points: 175 });
    expect(pointsFor(3, 60_000, 1).points).toBe(150);
    expect(pointsFor(1, 4000, 6).points).toBe(300);
  });

  it('awards stars by score', () => {
    expect([0, 399, 400, 1500, 2999, 3000].map(starsFor)).toEqual([0, 0, 1, 2, 2, 3]);
  });

  it('praises streak milestones and speed', () => {
    expect(praiseFor(8000, 3)).toBe('Hat-trick!');
    expect(praiseFor(1000, 1)).toBe('Lightning!');
    expect(praiseFor(20_000, 2)).toBe('Correct!');
  });
});
