import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { paceMs, type RoundState } from '../game/gameReducer';
import { formatEuro } from '../lib/money';
import type { LevelEvent } from '../lib/progression';
import { LEVELS } from '../lib/rounds';
import { praiseFor } from '../lib/scoring';
import { formatSeconds } from '../lib/stats';
import { hintFor, sumText, workedTips } from '../lib/tips';
import { ArrowIcon } from './Icons';
import { Penny, type PennyMood } from './Penny';

interface CoachProps {
  rs: RoundState | null;
  onTip: () => void;
  /** The worked result, shown under Penny's words on roomy screens. On phones it covers the keypad instead. */
  panel?: ReactNode;
}

/** Penny the coin: asks the question, gives hints and reacts to the answer. */
export function Coach({ rs, onTip, panel }: CoachProps) {
  const revealed = rs?.phase === 'revealed';
  const mood: PennyMood = !rs
    ? 'idle'
    : rs.phase === 'retry'
      ? 'oops'
      : revealed
        ? rs.solved
          ? 'cheer'
          : 'think'
        : rs.tipShown
          ? 'think'
          : 'idle';

  return (
    <section className={`coach coach--${rs?.phase ?? 'idle'}`} aria-label="Penny's notes">
      <Penny mood={mood} />
      <div className="coach__bubble">
        <div className="coach__say" role="status" aria-live="polite">
          {!rs && <p className="coach__lead">Get ready…</p>}
          {rs && <CoachText rs={rs} />}
        </div>

        {rs?.phase === 'answering' && !rs.tipShown && (
          <button type="button" className="btn btn--small" onClick={onTip}>
            Show a tip
          </button>
        )}

        {panel}
      </div>
    </section>
  );
}

/** The order's line totals, when the receipt had no total and the player added them up. */
const hiddenLines = (rs: RoundState) => (rs.round.totalHidden ? rs.round.order.map((line) => line.total) : undefined);

function CoachText({ rs }: { rs: RoundState }) {
  const { round, phase, attempts } = rs;
  const hint = hintFor(round.bill, round.paid, hiddenLines(rs));

  if (phase === 'answering') {
    return rs.tipShown ? (
      <p className="coach__hint">
        <span className="tag">Tip</span> {hint}
      </p>
    ) : (
      <p className="coach__lead">{round.totalHidden ? 'Add it up! What’s the change?' : 'How much change do they get?'}</p>
    );
  }

  if (phase === 'retry') {
    return (
      <>
        <p className="coach__lead">
          <strong>Not quite.</strong> {formatEuro(attempts[0])} is too {attempts[0] > round.change ? 'high' : 'low'}.
        </p>
        <p className="coach__hint">
          <span className="tag">Hint</span> {hint}
        </p>
      </>
    );
  }

  return (
    <p className="coach__lead">
      {rs.firstTryCorrect ? (
        <>
          <strong className="praise">{praiseFor(paceMs(rs), rs.streakAfter)}</strong> {formatEuro(round.change)} in{' '}
          {formatSeconds(rs.responseMs)}
          {rs.award && rs.award.multiplier > 1 && <span className="mult"> ×{rs.award.multiplier} streak bonus</span>}
        </>
      ) : rs.solved ? (
        <>
          <strong>Got it on the retry.</strong> The change is {formatEuro(round.change)}.
        </>
      ) : (
        <>
          <strong>The change is {formatEuro(round.change)}.</strong> You answered {formatEuro(attempts[attempts.length - 1])}.
        </>
      )}
    </p>
  );
}

interface ResultProps {
  rs: RoundState;
  levelEvent: LevelEvent;
  level: number;
  /** How much of the worked maths to show. */
  tips: 'all' | 'one' | 'none';
  /** When set, the next customer arrives by themselves after this long and the Next button shows the countdown. */
  autoMs: number;
  /** Rush hour moves on so quickly after a correct answer that there is no Next button. */
  showNext: boolean;
  onNext: () => void;
}

/** What is shown once a round is over: the calculation, the mental-math tips and the way on. */
export function ResultPanel({ rs, levelEvent, level, tips, autoMs, showNext, onNext }: ResultProps) {
  const { round } = rs;
  const nextRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (showNext) nextRef.current?.focus({ preventScroll: true });
  }, [showNext]);

  return (
    <div className="result" role="group" aria-label="Result" aria-live="polite">
      {round.totalHidden && (
        <p className="calc calc--sum" aria-label="Order total">
          {sumText(round.order.map((line) => line.total))} = <strong>{formatEuro(round.bill)}</strong>
        </p>
      )}
      <p className="calc" aria-label="Calculation">
        {formatEuro(round.paid)} − {formatEuro(round.bill)} = <strong>{formatEuro(round.change)}</strong>
      </p>
      {levelEvent && (
        <p className={`coach__level coach__level--${levelEvent}`}>
          {levelEvent === 'up'
            ? `Level up! Next: level ${level}, ${LEVELS[level - 1].name}.`
            : `Let’s ease off: back to level ${level}, ${LEVELS[level - 1].name}.`}
        </p>
      )}
      {tips !== 'none' && (
        <ul className="tips" aria-label="Mental math tips">
          {workedTips(round.bill, round.paid, hiddenLines(rs))
            .slice(0, tips === 'one' ? 1 : undefined)
            .map((t) => (
              <li key={t.id}>
                <h3>{t.title}</h3>
                <p>{t.text}</p>
              </li>
            ))}
        </ul>
      )}
      {showNext && (
        <button
          type="button"
          className={`btn btn--next ${autoMs > 0 ? 'btn--auto' : ''}`}
          style={autoMs > 0 ? ({ '--auto': `${autoMs}ms` } as CSSProperties) : undefined}
          ref={nextRef}
          onClick={onNext}
        >
          Next customer <ArrowIcon />
        </button>
      )}
    </div>
  );
}
