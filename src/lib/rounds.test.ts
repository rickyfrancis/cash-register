import { describe, expect, it } from 'vitest';
import { generateRound, MAX_LEVEL } from './rounds';
import { mulberry32 } from './rng';

const sample = (level: number, n = 500) => {
  const rng = mulberry32(level * 1000 + 7);
  return Array.from({ length: n }, () => generateRound(level, rng));
};

describe('generateRound', () => {
  it('is deterministic for a given seed', () => {
    const a = generateRound(3, mulberry32(42));
    const b = generateRound(3, mulberry32(42));
    expect({ ...a, id: 0 }).toEqual({ ...b, id: 0 });
  });

  it('always has paid ≥ bill and change = paid − bill', () => {
    for (let level = 1; level <= MAX_LEVEL; level++) {
      for (const r of sample(level)) {
        expect(r.paid).toBeGreaterThanOrEqual(r.bill);
        expect(r.change).toBe(r.paid - r.bill);
        expect(Number.isInteger(r.bill) && Number.isInteger(r.paid)).toBe(true);
      }
    }
  });

  it('level 1: paid with the next whole euro, change under €1', () => {
    for (const r of sample(1)) {
      expect(r.paid % 100).toBe(0);
      expect(r.change).toBeGreaterThan(0);
      expect(r.change).toBeLessThan(100);
    }
  });

  it('level 2: paid with round notes, change at most €20', () => {
    for (const r of sample(2)) {
      expect(r.paid % 500).toBe(0);
      expect(r.change).toBeLessThanOrEqual(2000);
    }
  });

  it('level 3: larger bills paid with notes', () => {
    const rounds = sample(3);
    for (const r of rounds) expect(r.paid % 1000).toBe(0);
    expect(Math.max(...rounds.map((r) => r.bill))).toBeGreaterThan(10000);
  });

  it('level 4: payments include coins, with some exact payments', () => {
    const rounds = sample(4);
    for (const r of rounds) {
      if (r.kind === 'exact') expect(r.change).toBe(0);
      else expect(r.paid % 100).not.toBe(0);
    }
    expect(rounds.some((r) => r.kind === 'exact')).toBe(true);
  });

  it('level 5 mixes every kind', () => {
    const kinds = new Set(sample(5).map((r) => r.kind));
    expect(kinds).toEqual(new Set(['next-euro', 'round-note', 'large-note', 'with-coins', 'exact']));
  });

  it('never produces exact payments below level 4', () => {
    for (let level = 1; level < 4; level++) {
      expect(sample(level).every((r) => r.change > 0)).toBe(true);
    }
  });
});
