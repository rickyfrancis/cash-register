import { MAX_LEVEL } from './rounds';

export const CORRECT_TO_ADVANCE = 5;
export const MISSES_TO_DROP = 3;

export interface Progress {
  level: number;
  maxLevel: number;
  /** First-try correct answers at the current level. */
  correctAtLevel: number;
  /** Misses (not correct on the first try) in a row. */
  missStreak: number;
}

export type LevelEvent = 'up' | 'down' | null;

export const initialProgress: Progress = { level: 1, maxLevel: 1, correctAtLevel: 0, missStreak: 0 };

export function nextProgress(p: Progress, firstTryCorrect: boolean): { progress: Progress; event: LevelEvent } {
  if (firstTryCorrect) {
    const correct = p.correctAtLevel + 1;
    if (correct >= CORRECT_TO_ADVANCE && p.level < MAX_LEVEL) {
      const level = p.level + 1;
      return {
        progress: { level, maxLevel: Math.max(p.maxLevel, level), correctAtLevel: 0, missStreak: 0 },
        event: 'up',
      };
    }
    return { progress: { ...p, correctAtLevel: correct, missStreak: 0 }, event: null };
  }

  const misses = p.missStreak + 1;
  if (misses >= MISSES_TO_DROP && p.level > 1) {
    return { progress: { ...p, level: p.level - 1, correctAtLevel: 0, missStreak: 0 }, event: 'down' };
  }
  return { progress: { ...p, missStreak: misses }, event: null };
}

/** Player picks a level from the picker: only unlocked levels are allowed. */
export function chooseLevel(p: Progress, level: number): Progress {
  if (level < 1 || level > p.maxLevel || level === p.level) return p;
  return { ...p, level, correctAtLevel: 0, missStreak: 0 };
}
