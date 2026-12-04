import { useEffect, useRef } from 'react';
import type { GameState } from '../game/gameReducer';
import { breakdown } from '../lib/money';
import { sound, type Mood } from './sound';

/** Turns game state changes into music and sound effects. */
export function useGameSounds(state: GameState, remainingMs: number): void {
  const { settings, screen, mode, timed, current, levelEvent } = state;

  // Browsers only allow audio after a user gesture, so unlock on the first click or key press.
  useEffect(() => {
    const unlock = () => sound.unlock();
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  useEffect(() => {
    sound.configure(settings);
  }, [settings]);

  // Music mood.
  const rushing = screen === 'game' && mode === 'timed' && timed.status === 'running';
  const secondsLeft = Math.ceil(remainingMs / 1000);
  const panic = rushing && secondsLeft <= 10;
  const mood: Mood = screen === 'title' ? 'title' : panic ? 'panic' : rushing ? 'rush' : mode === 'timed' ? 'title' : 'practice';
  useEffect(() => {
    sound.setMood(mood);
  }, [mood]);

  // Tick down the last ten seconds.
  useEffect(() => {
    if (panic && secondsLeft > 0) sound.tick();
  }, [panic, secondsLeft]);

  // New customer.
  const roundId = current?.round.id;
  useEffect(() => {
    if (roundId === undefined) return;
    sound.whoosh();
    sound.doorbell();
  }, [roundId]);

  // Answers.
  const attempts = current?.attempts.length ?? 0;
  const seen = useRef({ roundId, attempts });
  useEffect(() => {
    const prev = seen.current;
    seen.current = { roundId, attempts };
    if (!current || attempts === 0 || (prev.roundId === roundId && prev.attempts === attempts)) return;
    const correct = current.attempts[attempts - 1] === current.round.change;
    if (!correct) {
      sound.wrong();
    } else if (attempts === 1) {
      sound.kaching();
      sound.coins(breakdown(current.round.change).length);
      if ([3, 6, 10].includes(current.streakAfter)) sound.streak([3, 6, 10].indexOf(current.streakAfter) + 1);
    } else {
      sound.okay();
      sound.coins(breakdown(current.round.change).length);
    }
  }, [current, roundId, attempts]);

  useEffect(() => {
    if (levelEvent === 'up') sound.levelUp();
  }, [levelEvent]);

  // End of rush hour.
  const finished = timed.status === 'finished';
  const newBest = timed.newBest;
  useEffect(() => {
    if (!finished) return;
    sound.timeUp();
    if (newBest) sound.fanfare();
  }, [finished, newBest]);
}
