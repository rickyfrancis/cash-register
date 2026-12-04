import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import type { Cents } from '../lib/money';
import { generateRound } from '../lib/rounds';
import type { Rng } from '../lib/rng';
import { loadState, saveState } from '../lib/storage';
import { gameReducer, initGame, TIMED_DURATION_MS } from './gameReducer';

export interface GameOptions {
  rng?: Rng;
  now?: () => number;
  timedDurationMs?: number;
  /** Length of each 3-2-1 countdown step before rush hour. 0 skips the countdown. */
  countdownStepMs?: number;
  /** After a first-try correct answer in practice, the next customer steps up by themselves. 0 turns this off. */
  practiceAutoNextMs?: number;
  /** The same in rush hour, where it is much quicker. */
  rushAutoNextMs?: number;
}

/** In rush hour the rounds get harder every few correct answers, up to the highest level unlocked. */
export const RUSH_CORRECT_PER_LEVEL = 3;

export function useGame({
  rng = Math.random,
  now = () => performance.now(),
  timedDurationMs = TIMED_DURATION_MS,
  countdownStepMs = 650,
  practiceAutoNextMs = 3600,
  rushAutoNextMs = 850,
}: GameOptions = {}) {
  const rngRef = useRef(rng);
  const nowRef = useRef(now);

  const [state, dispatch] = useReducer(gameReducer, undefined, () => initGame(loadState(), Date.now()));

  // Persist whatever should survive a reload.
  const { records, progress, bestTimed, settings } = state;
  useEffect(() => {
    saveState({ records, progress, bestTimed, settings });
  }, [records, progress, bestTimed, settings]);

  // Rush-hour clock.
  const [remainingMs, setRemainingMs] = useState(timedDurationMs);
  const running = state.mode === 'timed' && state.timed.status === 'running';
  const endsAt = state.timed.endsAt;
  useEffect(() => {
    if (!running) return;
    const tick = () => {
      const left = Math.max(0, endsAt - nowRef.current());
      setRemainingMs(left);
      if (left <= 0) dispatch({ type: 'timeUp', at: Date.now() });
    };
    tick();
    const id = setInterval(tick, 100);
    return () => clearInterval(id);
  }, [running, endsAt]);

  const makeRound = useCallback((level: number) => generateRound(level, rngRef.current), []);

  const rushLevel = () => {
    const correct = state.records.filter(
      (r) => r.mode === 'timed' && r.at >= state.timed.startedAt && r.firstTryCorrect,
    ).length;
    return Math.min(state.progress.maxLevel, 1 + Math.floor(correct / RUSH_CORRECT_PER_LEVEL));
  };

  return {
    state,
    remainingMs,
    timedDurationMs,
    countdownStepMs,
    practiceAutoNextMs,
    rushAutoNextMs,
    submit: (cents: Cents) => dispatch({ type: 'submit', cents, now: nowRef.current(), at: Date.now() }),
    next: () =>
      dispatch({
        type: 'next',
        round: makeRound(state.mode === 'timed' ? rushLevel() : state.progress.level),
        now: nowRef.current(),
      }),
    showTip: () => dispatch({ type: 'showTip' }),
    chooseLevel: (level: number) => dispatch({ type: 'chooseLevel', level }),
    practice: () => dispatch({ type: 'practice', round: makeRound(state.progress.level), now: nowRef.current() }),
    /** Opens rush hour on its 3-2-1 countdown. */
    openTimed: () => {
      setRemainingMs(timedDurationMs);
      dispatch({ type: 'openTimed' });
    },
    /** Starts the clock once the countdown is over. */
    startTimed: () =>
      dispatch({
        type: 'startTimed',
        round: makeRound(1),
        now: nowRef.current(),
        at: Date.now(),
        durationMs: timedDurationMs,
      }),
    home: () => dispatch({ type: 'home' }),
    toggleMusic: () => dispatch({ type: 'toggleMusic' }),
    toggleSfx: () => dispatch({ type: 'toggleSfx' }),
    resetStats: () => dispatch({ type: 'resetStats' }),
  };
}

export type Game = ReturnType<typeof useGame>;
