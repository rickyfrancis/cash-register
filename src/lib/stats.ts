export type Mode = 'practice' | 'timed';

export interface RoundRecord {
  mode: Mode;
  level: number;
  firstTryCorrect: boolean;
  /** Time from the round appearing to the first answer, in milliseconds. */
  responseMs: number;
  /** Wall-clock time of the answer (Date.now()). */
  at: number;
}

export interface Summary {
  count: number;
  firstTryCorrect: number;
  /** 0–1, or null when there are no rounds. */
  accuracy: number | null;
  avgMs: number | null;
  medianMs: number | null;
}

export function summarize(records: RoundRecord[]): Summary {
  const count = records.length;
  if (count === 0) return { count, firstTryCorrect: 0, accuracy: null, avgMs: null, medianMs: null };
  const firstTryCorrect = records.filter((r) => r.firstTryCorrect).length;
  const times = records.map((r) => r.responseMs).sort((a, b) => a - b);
  const mid = Math.floor(count / 2);
  return {
    count,
    firstTryCorrect,
    accuracy: firstTryCorrect / count,
    avgMs: times.reduce((s, t) => s + t, 0) / count,
    medianMs: count % 2 ? times[mid] : (times[mid - 1] + times[mid]) / 2,
  };
}

export interface Trend {
  window: number;
  /** Negative means faster recently. */
  deltaMs: number;
  /** Change in accuracy, as a fraction (0.1 = 10 percentage points). */
  deltaAccuracy: number;
}

/** Compares the most recent rounds with the ones just before them (up to 10 each). */
export function trend(records: RoundRecord[], maxWindow = 10): Trend | null {
  const window = Math.min(maxWindow, Math.floor(records.length / 2));
  if (window < 3) return null;
  const recent = summarize(records.slice(-window));
  const previous = summarize(records.slice(-2 * window, -window));
  return {
    window,
    deltaMs: recent.avgMs! - previous.avgMs!,
    deltaAccuracy: recent.accuracy! - previous.accuracy!,
  };
}

export function describeTrend(t: Trend): string {
  const secs = Math.abs(t.deltaMs) / 1000;
  const speed = secs < 0.1 ? 'Same speed' : `${secs.toFixed(1)}s ${t.deltaMs < 0 ? 'faster' : 'slower'}`;
  const pts = Math.round(t.deltaAccuracy * 100);
  const acc =
    Math.abs(pts) < 5 ? 'accuracy steady' : `accuracy ${pts > 0 ? 'up' : 'down'} ${Math.abs(pts)} points`;
  return `${speed}, ${acc} (last ${t.window} rounds compared with the ${t.window} before)`;
}

export const formatSeconds = (ms: number | null) => (ms === null ? '–' : `${(ms / 1000).toFixed(1)}s`);
export const formatPercent = (x: number | null) => (x === null ? '–' : `${Math.round(x * 100)}%`);

export interface TimedResult {
  score: number;
  bestStreak: number;
  answered: number;
  firstTryCorrect: number;
  accuracy: number | null;
  avgMs: number | null;
  at: number;
}

export function timedResult(records: RoundRecord[], at: number, score = 0, bestStreak = 0): TimedResult {
  const s = summarize(records);
  return {
    score,
    bestStreak,
    answered: s.count,
    firstTryCorrect: s.firstTryCorrect,
    accuracy: s.accuracy,
    avgMs: s.avgMs,
    at,
  };
}

/** The best rush-hour run has the highest score; ties go to more first-try correct answers. */
export function isBetter(a: TimedResult, b: TimedResult | null): boolean {
  if (!b) return a.answered > 0;
  if (a.score !== b.score) return a.score > b.score;
  return a.firstTryCorrect > b.firstTryCorrect;
}
