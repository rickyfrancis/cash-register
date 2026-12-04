import { describe, expect, it } from 'vitest';
import { emptySavedState, loadState, MAX_RECORDS, saveState, STORAGE_KEY } from './storage';
import type { RoundRecord } from './stats';

const rec: RoundRecord = { mode: 'practice', level: 1, firstTryCorrect: true, responseMs: 1500, at: 1 };

describe('storage', () => {
  it('round-trips saved state', () => {
    const state = {
      records: [rec],
      progress: { level: 2, maxLevel: 3, correctAtLevel: 1, missStreak: 0 },
      bestTimed: { score: 1200, bestStreak: 4, answered: 8, firstTryCorrect: 7, accuracy: 0.875, avgMs: 4000, at: 2 },
      settings: { music: false, sfx: true },
    };
    saveState(state);
    expect(loadState()).toEqual(state);
  });

  it('falls back to a fresh state for missing or corrupt data', () => {
    expect(loadState().records).toEqual([]);
    localStorage.setItem(STORAGE_KEY, '{not json');
    expect(loadState().progress.level).toBe(1);
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ records: [rec, { junk: true }], progress: { level: 9 } }));
    const s = loadState();
    expect(s.records).toEqual([rec]);
    expect(s.progress.level).toBe(1);
    expect(s.settings).toEqual({ music: true, sfx: true });
  });

  it('keeps only the most recent rounds', () => {
    const records = Array.from({ length: MAX_RECORDS + 20 }, (_, i) => ({ ...rec, at: i }));
    saveState({ ...emptySavedState(), records });
    const loaded = loadState().records;
    expect(loaded).toHaveLength(MAX_RECORDS);
    expect(loaded[0].at).toBe(20);
  });
});
