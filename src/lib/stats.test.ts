import { describe, expect, it } from 'vitest';
import { describeTrend, isBetter, summarize, trend, type RoundRecord } from './stats';

const rec = (responseMs: number, firstTryCorrect = true): RoundRecord => ({
  mode: 'practice',
  level: 1,
  firstTryCorrect,
  responseMs,
  at: 0,
});

describe('summarize', () => {
  it('handles no rounds', () => {
    expect(summarize([])).toEqual({ count: 0, firstTryCorrect: 0, accuracy: null, avgMs: null, medianMs: null });
  });

  it('computes first-try accuracy and response times', () => {
    const s = summarize([rec(1000), rec(3000, false), rec(2000), rec(6000)]);
    expect(s.accuracy).toBe(0.75);
    expect(s.avgMs).toBe(3000);
    expect(s.medianMs).toBe(2500);
  });
});

describe('trend', () => {
  it('needs at least 6 rounds', () => {
    expect(trend([rec(1), rec(1), rec(1), rec(1), rec(1)])).toBeNull();
  });

  it('compares the last 10 with the 10 before', () => {
    const older = Array.from({ length: 10 }, () => rec(5000, false));
    const recent = Array.from({ length: 10 }, () => rec(2900));
    const t = trend([rec(99999), ...older, ...recent])!;
    expect(t.window).toBe(10);
    expect(t.deltaMs).toBe(-2100);
    expect(t.deltaAccuracy).toBe(1);
    expect(describeTrend(t)).toBe('2.1s faster, accuracy up 100 points (last 10 rounds compared with the 10 before)');
  });

  it('reports steady accuracy for small changes', () => {
    const t = trend([...Array(10).fill(rec(3000)), ...Array(10).fill(rec(3000))])!;
    expect(describeTrend(t)).toMatch(/^Same speed, accuracy steady/);
  });
});

describe('isBetter', () => {
  const r = (score: number, firstTryCorrect: number) => ({
    score,
    bestStreak: 0,
    answered: 10,
    firstTryCorrect,
    accuracy: 1,
    avgMs: 1,
    at: 0,
  });
  it('ranks by score, then first-try correct answers', () => {
    expect(isBetter(r(500, 5), null)).toBe(true);
    expect(isBetter(r(600, 4), r(500, 5))).toBe(true);
    expect(isBetter(r(500, 6), r(500, 5))).toBe(true);
    expect(isBetter(r(500, 5), r(500, 5))).toBe(false);
  });
});
