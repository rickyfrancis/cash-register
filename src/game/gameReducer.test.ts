import { describe, expect, it } from 'vitest';
import { MENU } from '../lib/menu';
import type { Round } from '../lib/rounds';
import { emptySavedState } from '../lib/storage';
import { gameReducer, initGame, type GameState } from './gameReducer';

const round = (bill: number, paid: number, level = 1): Round => ({
  id: bill,
  level,
  kind: 'next-euro',
  order: [{ item: MENU[0], qty: 1, total: bill }],
  totalHidden: false,
  bill,
  paid,
  change: paid - bill,
});

const title = () => initGame(emptySavedState(), 0);
const start = () => gameReducer(title(), { type: 'practice', round: round(2543, 2600), now: 1000 });

describe('screens', () => {
  it('starts on the title screen and goes home again', () => {
    expect(title()).toMatchObject({ screen: 'title', current: null });
    const s = start();
    expect(s).toMatchObject({ screen: 'game', mode: 'practice' });
    expect(gameReducer(s, { type: 'home' })).toMatchObject({ screen: 'title', current: null });
  });

  it('lets the player pick an unlocked level on the title screen', () => {
    const s = { ...title(), progress: { level: 3, maxLevel: 3, correctAtLevel: 2, missStreak: 0 } };
    expect(gameReducer(s, { type: 'chooseLevel', level: 2 }).progress.level).toBe(2);
    expect(gameReducer(s, { type: 'chooseLevel', level: 4 })).toBe(s);
  });

  it('toggles sound settings', () => {
    const s = gameReducer(title(), { type: 'toggleMusic' });
    expect(s.settings).toEqual({ music: false, sfx: true });
    expect(gameReducer(s, { type: 'toggleSfx' }).settings).toEqual({ music: false, sfx: false });
  });
});

describe('round flow', () => {
  it('a correct first answer reveals the round and records a first-try success', () => {
    const s = gameReducer(start(), { type: 'submit', cents: 57, now: 3500, at: 10 });
    expect(s.current!.phase).toBe('revealed');
    expect(s.current!.solved).toBe(true);
    expect(s.current!.firstTryCorrect).toBe(true);
    expect(s.records).toEqual([{ mode: 'practice', level: 1, firstTryCorrect: true, responseMs: 2500, at: 10 }]);
    expect(s.progress.correctAtLevel).toBe(1);
  });

  it('wrong → retry → revealed, timing only the first answer', () => {
    let s = gameReducer(start(), { type: 'submit', cents: 67, now: 2000, at: 10 });
    expect(s.current!.phase).toBe('retry');
    expect(s.current!.firstTryCorrect).toBe(false);

    s = gameReducer(s, { type: 'submit', cents: 57, now: 9000, at: 20 });
    expect(s.current!.phase).toBe('revealed');
    expect(s.current!.solved).toBe(true);
    expect(s.current!.attempts).toEqual([67, 57]);
    expect(s.records).toHaveLength(1);
    expect(s.records[0]).toMatchObject({ firstTryCorrect: false, responseMs: 1000 });
  });

  it('reveals the answer after a wrong retry', () => {
    let s = gameReducer(start(), { type: 'submit', cents: 67, now: 2000, at: 10 });
    s = gameReducer(s, { type: 'submit', cents: 47, now: 3000, at: 20 });
    expect(s.current!.phase).toBe('revealed');
    expect(s.current!.solved).toBe(false);
  });

  it('ignores answers once revealed', () => {
    const s = gameReducer(start(), { type: 'submit', cents: 57, now: 2000, at: 10 });
    expect(gameReducer(s, { type: 'submit', cents: 1, now: 3000, at: 20 })).toBe(s);
  });

  it('next starts a fresh round', () => {
    let s = gameReducer(start(), { type: 'submit', cents: 57, now: 2000, at: 10 });
    s = gameReducer(s, { type: 'next', round: round(995, 2000), now: 5000 });
    expect(s.current).toMatchObject({ phase: 'answering', attempts: [], shownAt: 5000 });
    expect(s.current!.round.bill).toBe(995);
  });

  it('levels up after 5 first-try correct answers', () => {
    let s: GameState = start();
    for (let i = 0; i < 5; i++) {
      s = gameReducer(s, { type: 'submit', cents: 57, now: 2000, at: i });
      if (i < 4) s = gameReducer(s, { type: 'next', round: round(2543, 2600), now: 2000 });
    }
    expect(s.progress.level).toBe(2);
    expect(s.levelEvent).toBe('up');
  });
});

describe('score and streak', () => {
  const answer = (s: GameState, cents: number, ms: number) =>
    gameReducer(s, { type: 'submit', cents, now: s.current!.shownAt + ms, at: 1 });
  const next = (s: GameState) => gameReducer(s, { type: 'next', round: round(2543, 2600), now: 0 });

  it('awards speed-scaled points and builds a streak multiplier', () => {
    let s = answer(start(), 57, 4000);
    expect(s.score).toBe(150);
    expect(s.streak).toBe(1);
    expect(s.current!.award).toMatchObject({ points: 150, multiplier: 1 });

    s = answer(next(s), 57, 4000);
    s = answer(next(s), 57, 4000);
    expect(s.streak).toBe(3);
    expect(s.current!.award).toMatchObject({ points: 225, multiplier: 1.5 });
    expect(s.score).toBe(150 + 150 + 225);
  });

  it('a miss resets the streak; a correct retry earns consolation points', () => {
    let s = answer(start(), 57, 4000);
    s = answer(next(s), 99, 4000);
    expect(s.streak).toBe(0);
    expect(s.bestStreak).toBe(1);
    expect(s.score).toBe(150);
    s = answer(s, 57, 9000);
    expect(s.score).toBe(175);
    expect(s.current!.points).toBe(25);
  });

  it('starting a new shift resets the score', () => {
    let s = answer(start(), 57, 4000);
    s = gameReducer(s, { type: 'practice', round: round(2543, 2600), now: 0 });
    expect(s).toMatchObject({ score: 0, streak: 0 });
  });
});

describe('rush hour', () => {
  it('counts down, records timed rounds and computes the result when time is up', () => {
    let s = gameReducer(start(), { type: 'openTimed' });
    expect(s.current).toBeNull();
    expect(s.timed.status).toBe('countdown');
    s = gameReducer(s, { type: 'startTimed', round: round(2543, 2600), now: 0, at: 100, durationMs: 60_000 });
    expect(s.timed.status).toBe('running');
    s = gameReducer(s, { type: 'submit', cents: 57, now: 2000, at: 102 });
    s = gameReducer(s, { type: 'next', round: round(995, 2000, 2), now: 2000 });
    s = gameReducer(s, { type: 'submit', cents: 1000, now: 6000, at: 106 });
    s = gameReducer(s, { type: 'timeUp', at: 160 });

    expect(s.timed.status).toBe('finished');
    expect(s.timed.result).toMatchObject({ answered: 2, firstTryCorrect: 1, accuracy: 0.5, avgMs: 3000, bestStreak: 1 });
    expect(s.timed.result!.score).toBe(s.score);
    expect(s.score).toBeGreaterThan(100);
    expect(s.timed.newBest).toBe(true);
    expect(s.bestTimed).toEqual(s.timed.result);
    expect(s.progress.level).toBe(1); // rush rounds don't change the practice level
    expect(gameReducer(s, { type: 'submit', cents: 1005, now: 7000, at: 170 })).toBe(s);
  });

  it('only starts the clock from the countdown', () => {
    const s = start();
    expect(gameReducer(s, { type: 'startTimed', round: round(1, 100), now: 0, at: 0, durationMs: 1 })).toBe(s);
  });
});

describe('resetStats', () => {
  it('clears records and personal best but keeps the level', () => {
    let s = gameReducer(start(), { type: 'submit', cents: 57, now: 2000, at: 10 });
    s = { ...s, progress: { ...s.progress, level: 3, maxLevel: 3 } };
    s = gameReducer(s, { type: 'resetStats' });
    expect(s.records).toEqual([]);
    expect(s.bestTimed).toBeNull();
    expect(s.progress.level).toBe(3);
  });
});
