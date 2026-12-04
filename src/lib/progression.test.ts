import { describe, expect, it } from 'vitest';
import { chooseLevel, initialProgress, nextProgress, type Progress } from './progression';

const run = (start: Progress, answers: boolean[]) =>
  answers.reduce<{ progress: Progress; events: string[] }>(
    (acc, a) => {
      const { progress, event } = nextProgress(acc.progress, a);
      return { progress, events: event ? [...acc.events, event] : acc.events };
    },
    { progress: start, events: [] },
  );

describe('nextProgress', () => {
  it('advances after 5 first-try correct answers at a level', () => {
    const { progress, events } = run(initialProgress, [true, true, false, true, true, true]);
    expect(progress.level).toBe(2);
    expect(progress.maxLevel).toBe(2);
    expect(progress.correctAtLevel).toBe(0);
    expect(events).toEqual(['up']);
  });

  it('drops back a level after 3 misses in a row, keeping the highest level unlocked', () => {
    const start: Progress = { level: 3, maxLevel: 3, correctAtLevel: 2, missStreak: 0 };
    const { progress, events } = run(start, [false, false, false]);
    expect(progress.level).toBe(2);
    expect(progress.maxLevel).toBe(3);
    expect(events).toEqual(['down']);
  });

  it('never drops below level 1 or goes above the top level', () => {
    expect(run(initialProgress, [false, false, false, false]).progress.level).toBe(1);
    const top: Progress = { level: 5, maxLevel: 5, correctAtLevel: 0, missStreak: 0 };
    expect(run(top, Array(10).fill(true)).progress.level).toBe(5);
  });

  it('a correct answer resets the miss streak', () => {
    const start: Progress = { level: 2, maxLevel: 2, correctAtLevel: 0, missStreak: 0 };
    expect(run(start, [false, false, true, false, false]).progress.level).toBe(2);
  });
});

describe('chooseLevel', () => {
  it('only allows unlocked levels', () => {
    const p: Progress = { level: 2, maxLevel: 3, correctAtLevel: 4, missStreak: 1 };
    expect(chooseLevel(p, 4)).toBe(p);
    expect(chooseLevel(p, 1)).toEqual({ level: 1, maxLevel: 3, correctAtLevel: 0, missStreak: 0 });
  });
});
