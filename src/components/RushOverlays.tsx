import { useEffect, useRef, useState } from 'react';
import { sound } from '../audio/sound';
import type { Game } from '../game/useGame';
import { starsFor } from '../lib/scoring';
import { formatPercent, formatSeconds } from '../lib/stats';
import { Confetti } from './Confetti';
import { formatScore } from './Hud';
import { StarIcon } from './Icons';
import { Penny } from './Penny';

/** 3… 2… 1… then `onDone`. A step of 0 ms skips straight to the start. */
export function Countdown({ stepMs, onDone }: { stepMs: number; onDone: () => void }) {
  const [n, setN] = useState(3);
  const done = useRef(onDone);
  done.current = onDone;

  useEffect(() => {
    if (stepMs <= 0) {
      done.current();
      return;
    }
    if (n === 0) {
      sound.countdown(0);
      done.current();
      return;
    }
    sound.countdown(n);
    const t = setTimeout(() => setN(n - 1), stepMs);
    return () => clearTimeout(t);
  }, [n, stepMs]);

  if (stepMs <= 0) return null;
  return (
    <div className="overlay overlay--clear" role="status" aria-live="assertive">
      <p className="countdown__label">Rush hour starts in</p>
      <p className="countdown" key={n}>
        {n > 0 ? n : 'GO!'}
      </p>
    </div>
  );
}

function useCountUp(target: number, ms = 900): number {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (typeof requestAnimationFrame !== 'function' || target === 0) {
      setValue(target);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const frame = (t: number) => {
      const p = Math.min(1, (t - start) / ms);
      setValue(Math.round(target * (1 - (1 - p) ** 3)));
      if (p < 1) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return value;
}

export function RushResults({ game }: { game: Game }) {
  const { timed } = game.state;
  const result = timed.result!;
  const stars = starsFor(result.score);
  const shown = useCountUp(result.score);
  const prev = timed.previousBest;

  useEffect(() => {
    const timers = Array.from({ length: stars }, (_, i) => setTimeout(() => sound.star(i), 500 + i * 320));
    return () => timers.forEach(clearTimeout);
  }, [stars]);

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-labelledby="results-title">
      {timed.newBest && <Confetti variant="rain" count={80} />}
      <div className="results">
        <Penny mood={result.answered > 0 ? 'cheer' : 'idle'} className="results__penny" />
        <h2 id="results-title">{timed.newBest ? 'New high score!' : 'Time’s up!'}</h2>

        <p className="stars" role="img" aria-label={`${stars} out of 3 stars`}>
          {[0, 1, 2].map((i) => (
            <StarIcon key={i} className={i < stars ? 'on' : ''} style={{ animationDelay: `${0.5 + i * 0.32}s` }} />
          ))}
        </p>

        <p className="results__score" aria-label={`Score ${result.score}`}>
          {formatScore(shown)}
        </p>

        <dl className="results__stats" aria-label="This run">
          <div>
            <dt>Customers</dt>
            <dd>{result.answered}</dd>
          </div>
          <div>
            <dt>First try</dt>
            <dd>
              {result.firstTryCorrect}/{result.answered}
            </dd>
          </div>
          <div>
            <dt>Avg response</dt>
            <dd>{formatSeconds(result.avgMs)}</dd>
          </div>
          <div>
            <dt>Best streak</dt>
            <dd>{result.bestStreak}</dd>
          </div>
        </dl>

        {prev && (
          <p className="results__best">
            {timed.newBest ? 'Previous best' : 'High score'}: <strong>{formatScore(prev.score)}</strong> ({prev.firstTryCorrect} right
            first try, {formatPercent(prev.accuracy)} accuracy, {formatSeconds(prev.avgMs)} average)
          </p>
        )}

        <div className="results__actions">
          <button type="button" className="btn btn--big btn--hot" onClick={game.openTimed} autoFocus>
            Play again
          </button>
          <button type="button" className="btn" onClick={game.practice}>
            Practice shift
          </button>
          <button type="button" className="btn" onClick={game.home}>
            Home
          </button>
        </div>
      </div>
    </div>
  );
}
