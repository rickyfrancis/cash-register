import { initialProgress, type Progress } from './progression';
import { MAX_LEVEL } from './rounds';
import type { RoundRecord, TimedResult } from './stats';

export const STORAGE_KEY = 'cash-register:v1';
export const MAX_RECORDS = 500;

export interface Settings {
  music: boolean;
  sfx: boolean;
}

export const defaultSettings: Settings = { music: true, sfx: true };

export interface SavedState {
  records: RoundRecord[];
  progress: Progress;
  bestTimed: TimedResult | null;
  settings: Settings;
}

export const emptySavedState = (): SavedState => ({
  records: [],
  progress: initialProgress,
  bestTimed: null,
  settings: defaultSettings,
});

const isRecord = (r: unknown): r is RoundRecord =>
  typeof r === 'object' &&
  r !== null &&
  typeof (r as RoundRecord).responseMs === 'number' &&
  typeof (r as RoundRecord).firstTryCorrect === 'boolean' &&
  typeof (r as RoundRecord).level === 'number';

function validProgress(p: unknown): Progress {
  if (typeof p !== 'object' || p === null) return initialProgress;
  const { level, maxLevel, correctAtLevel, missStreak } = p as Progress;
  const ok = (n: unknown, lo: number, hi: number) => Number.isInteger(n) && (n as number) >= lo && (n as number) <= hi;
  if (!ok(maxLevel, 1, MAX_LEVEL) || !ok(level, 1, maxLevel)) return initialProgress;
  return {
    level,
    maxLevel,
    correctAtLevel: ok(correctAtLevel, 0, 100) ? correctAtLevel : 0,
    missStreak: ok(missStreak, 0, 100) ? missStreak : 0,
  };
}

/** Never throws: corrupt or missing data falls back to a fresh state. */
export function loadState(storage: Storage = localStorage): SavedState {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return emptySavedState();
    const data = JSON.parse(raw) as Partial<SavedState>;
    return {
      records: Array.isArray(data.records) ? data.records.filter(isRecord).slice(-MAX_RECORDS) : [],
      progress: validProgress(data.progress),
      bestTimed:
        data.bestTimed && typeof data.bestTimed.firstTryCorrect === 'number' && typeof data.bestTimed.score === 'number'
          ? data.bestTimed
          : null,
      settings: {
        music: data.settings?.music !== false,
        sfx: data.settings?.sfx !== false,
      },
    };
  } catch {
    return emptySavedState();
  }
}

export function saveState(state: SavedState, storage: Storage = localStorage): void {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify({ ...state, records: state.records.slice(-MAX_RECORDS) }));
  } catch {
    // Storage full or unavailable (private mode): the game still works for this session.
  }
}
