import type { Cents } from '../lib/money';
import { chooseLevel, nextProgress, type LevelEvent, type Progress } from '../lib/progression';
import { addUpAllowanceMs, type Round } from '../lib/rounds';
import { pointsFor, RETRY_POINTS, type Award } from '../lib/scoring';
import { isBetter, timedResult, type Mode, type RoundRecord, type TimedResult } from '../lib/stats';
import { MAX_RECORDS, type SavedState, type Settings } from '../lib/storage';

export type Screen = 'title' | 'game';
export type Phase = 'answering' | 'retry' | 'revealed';

export interface RoundState {
  round: Round;
  phase: Phase;
  /** Valid answers submitted so far, in cents. */
  attempts: Cents[];
  /** performance.now() when the round appeared. */
  shownAt: number;
  responseMs: number | null;
  firstTryCorrect: boolean | null;
  /** True when the final answer was right (on the first try or the retry). */
  solved: boolean;
  tipShown: boolean;
  /** Points earned this round. */
  points: number;
  award: Award | null;
  /** Streak after the first answer (0 when it was wrong). */
  streakAfter: number;
}

export interface TimedState {
  /** 'countdown' is the 3-2-1 before the clock starts. */
  status: 'countdown' | 'running' | 'finished';
  /** Date.now() when the run started, used to select its records. */
  startedAt: number;
  /** performance.now() deadline. */
  endsAt: number;
  result: TimedResult | null;
  newBest: boolean;
  previousBest: TimedResult | null;
}

export interface GameState {
  screen: Screen;
  mode: Mode;
  progress: Progress;
  levelEvent: LevelEvent;
  records: RoundRecord[];
  bestTimed: TimedResult | null;
  current: RoundState | null;
  timed: TimedState;
  sessionStartedAt: number;
  /** Score for the current practice shift or rush-hour run. */
  score: number;
  /** First-try correct answers in a row. */
  streak: number;
  bestStreak: number;
  settings: Settings;
}

export type GameAction =
  | { type: 'submit'; cents: Cents; now: number; at: number }
  | { type: 'next'; round: Round; now: number }
  | { type: 'showTip' }
  | { type: 'chooseLevel'; level: number }
  | { type: 'practice'; round: Round; now: number }
  | { type: 'openTimed' }
  | { type: 'startTimed'; round: Round; now: number; at: number; durationMs: number }
  | { type: 'timeUp'; at: number }
  | { type: 'home' }
  | { type: 'toggleMusic' }
  | { type: 'toggleSfx' }
  | { type: 'resetStats' };

export const TIMED_DURATION_MS = 60_000;

const freshTimed: TimedState = {
  status: 'countdown',
  startedAt: 0,
  endsAt: 0,
  result: null,
  newBest: false,
  previousBest: null,
};

export const newRoundState = (round: Round, now: number): RoundState => ({
  round,
  phase: 'answering',
  attempts: [],
  shownAt: now,
  responseMs: null,
  firstTryCorrect: null,
  solved: false,
  tipShown: false,
  points: 0,
  award: null,
  streakAfter: 0,
});

export function initGame(saved: SavedState, sessionStartedAt: number): GameState {
  return {
    screen: 'title',
    mode: 'practice',
    progress: saved.progress,
    levelEvent: null,
    records: saved.records,
    bestTimed: saved.bestTimed,
    current: null,
    timed: freshTimed,
    sessionStartedAt,
    score: 0,
    streak: 0,
    bestStreak: 0,
    settings: saved.settings,
  };
}

function submit(state: GameState, cents: Cents, now: number, at: number): GameState {
  const cur = state.current;
  if (!cur || cur.phase === 'revealed') return state;
  if (state.mode === 'timed' && state.timed.status !== 'running') return state;

  const correct = cents === cur.round.change;
  const attempts = [...cur.attempts, cents];

  if (cur.phase === 'retry') {
    const points = correct ? RETRY_POINTS : 0;
    return {
      ...state,
      score: state.score + points,
      current: { ...cur, attempts, phase: 'revealed', solved: correct, points },
    };
  }

  // First answer: this is what the stats, streak and score measure.
  const responseMs = Math.max(0, now - cur.shownAt);
  const record: RoundRecord = {
    mode: state.mode,
    level: cur.round.level,
    firstTryCorrect: correct,
    responseMs,
    at,
  };
  const { progress, event } =
    state.mode === 'practice' ? nextProgress(state.progress, correct) : { progress: state.progress, event: null };

  const streak = correct ? state.streak + 1 : 0;
  const award = correct ? pointsFor(cur.round.level, responseMs, streak, addUpAllowanceMs(cur.round)) : null;

  return {
    ...state,
    progress,
    levelEvent: event,
    records: [...state.records, record].slice(-MAX_RECORDS),
    score: state.score + (award?.points ?? 0),
    streak,
    bestStreak: Math.max(state.bestStreak, streak),
    current: {
      ...cur,
      attempts,
      responseMs,
      firstTryCorrect: correct,
      phase: correct ? 'revealed' : 'retry',
      solved: correct,
      points: award?.points ?? 0,
      award,
      streakAfter: streak,
    },
  };
}

export function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'submit':
      return submit(state, action.cents, action.now, action.at);

    case 'next':
      if (state.screen !== 'game') return state;
      if (state.mode === 'timed' && state.timed.status !== 'running') return state;
      return { ...state, levelEvent: null, current: newRoundState(action.round, action.now) };

    case 'showTip':
      return state.current ? { ...state, current: { ...state.current, tipShown: true } } : state;

    case 'chooseLevel': {
      const progress = chooseLevel(state.progress, action.level);
      return progress === state.progress ? state : { ...state, progress, levelEvent: null };
    }

    case 'practice':
      return {
        ...state,
        screen: 'game',
        mode: 'practice',
        levelEvent: null,
        timed: freshTimed,
        score: 0,
        streak: 0,
        bestStreak: 0,
        current: newRoundState(action.round, action.now),
      };

    case 'openTimed':
      return {
        ...state,
        screen: 'game',
        mode: 'timed',
        levelEvent: null,
        timed: freshTimed,
        score: 0,
        streak: 0,
        bestStreak: 0,
        current: null,
      };

    case 'startTimed':
      if (state.screen !== 'game' || state.mode !== 'timed' || state.timed.status !== 'countdown') return state;
      return {
        ...state,
        timed: { ...freshTimed, status: 'running', startedAt: action.at, endsAt: action.now + action.durationMs },
        current: newRoundState(action.round, action.now),
      };

    case 'timeUp': {
      if (state.mode !== 'timed' || state.timed.status !== 'running') return state;
      const runRecords = state.records.filter((r) => r.mode === 'timed' && r.at >= state.timed.startedAt);
      const result = timedResult(runRecords, action.at, state.score, state.bestStreak);
      const newBest = isBetter(result, state.bestTimed);
      return {
        ...state,
        current: null,
        bestTimed: newBest ? result : state.bestTimed,
        timed: { ...state.timed, status: 'finished', result, newBest, previousBest: state.bestTimed },
      };
    }

    case 'home':
      return { ...state, screen: 'title', mode: 'practice', current: null, levelEvent: null, timed: freshTimed };

    case 'toggleMusic':
      return { ...state, settings: { ...state.settings, music: !state.settings.music } };

    case 'toggleSfx':
      return { ...state, settings: { ...state.settings, sfx: !state.settings.sfx } };

    case 'resetStats':
      return { ...state, records: [], bestTimed: null, sessionStartedAt: Date.now() };
  }
}

/** How quick an answer felt: the response time, less the time adding up the order deserves. */
export const paceMs = (rs: RoundState): number => Math.max(0, (rs.responseMs ?? 0) - addUpAllowanceMs(rs.round));
