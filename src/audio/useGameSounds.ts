import { useEffect, useRef } from 'react';
import type { GameState } from '../game/gameReducer';
import { breakdown } from '../lib/money';
import { haptics, setHaptics } from '../pwa/haptics';
import { sound, type Mood } from './sound';

/** Turns game state changes into music and sound effects. */
export function useGameSounds(state: GameState, remainingMs: number): void {
  const { settings, screen, mode, timed, current, levelEvent } = state;

  // Browsers only allow audio after a user gesture, so unlock on the first click or key press.
  useEffect(() => {
    const unlock = () => sound.unlock();
    // iOS only counts the end of a touch as a gesture, so listen for that as well.
    const events = ['pointerdown', 'touchend', 'click', 'keydown'] as const;
    events.forEach((e) => window.addEventListener(e, unlock));
    // An installed game should go quiet when it is put in the background.
    const onVisibility = () => sound.setBackgrounded(document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      events.forEach((e) => window.removeEventListener(e, unlock));
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  useEffect(() => {
    sound.configure(settings);
    setHaptics(settings.sfx);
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
      haptics.wrong();
    } else if (attempts === 1) {
      haptics.correct();
      sound.kaching();
      sound.coins(breakdown(current.round.change).length);
      if ([3, 6, 10].includes(current.streakAfter)) sound.streak([3, 6, 10].indexOf(current.streakAfter) + 1);
    } else {
      sound.okay();
      sound.coins(breakdown(current.round.change).length);
    }
  }, [current, roundId, attempts]);

  useEffect(() => {
    if (levelEvent !== 'up') return;
    sound.levelUp();
    haptics.levelUp();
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
