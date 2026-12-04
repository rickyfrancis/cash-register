import { useEffect, useRef } from 'react';
import type { Game } from '../game/useGame';
import { LEVELS } from '../lib/rounds';
import { paceMs } from '../game/gameReducer';
import { praiseFor } from '../lib/scoring';
import { useCompact } from '../game/useCompact';
import { Coach, ResultPanel } from './Coach';
import { Confetti } from './Confetti';
import { Hud } from './Hud';
import { Register } from './Register';
import { Countdown, RushResults } from './RushOverlays';
import { Scene } from './Scene';

const STREAK_MILESTONES = [3, 6, 10];

export function GameScreen({ game, onStats }: { game: Game; onStats: () => void }) {
  const { state, remainingMs, timedDurationMs } = game;
  const rs = state.current;
  const rush = state.mode === 'timed';
  const running = rush && state.timed.status === 'running';
  const secondsLeft = Math.ceil(remainingMs / 1000);
  const panic = running && secondsLeft <= 10;

  // Keep the queue moving: after a first-try correct answer the next customer steps up by themselves.
  // (After a miss the game waits, so there is time to read the calculation.)
  const celebrate = rs?.phase === 'revealed' && rs.firstTryCorrect === true;
  const autoMs = !celebrate
    ? 0
    : rush
      ? game.rushAutoNextMs
      : game.practiceAutoNextMs > 0 && state.levelEvent
        ? game.practiceAutoNextMs + 1000
        : game.practiceAutoNextMs;
  const next = useRef(game.next);
  next.current = game.next;
  const roundId = rs?.round.id;
  useEffect(() => {
    if (autoMs <= 0) return;
    const t = setTimeout(() => next.current(), autoMs);
    return () => clearTimeout(t);
  }, [autoMs, roundId]);

  const milestone = celebrate && STREAK_MILESTONES.includes(rs.streakAfter);

  // Roomy screens show the result under Penny's words. Phones slide it up over the keypad, and skip it
  // altogether when rush hour is about to move on anyway.
  const compact = useCompact();
  const rushAuto = rush && autoMs > 0;
  const panel =
    rs?.phase === 'revealed' && !(compact && rushAuto) ? (
      <ResultPanel
        rs={rs}
        levelEvent={state.levelEvent}
        level={state.progress.level}
        tips={!celebrate ? 'all' : rush ? 'none' : autoMs > 0 ? 'one' : 'all'}
        autoMs={rush ? 0 : autoMs}
        showNext={!rushAuto}
        onNext={game.next}
      />
    ) : null;
  const leveledUp = state.levelEvent === 'up' && rs?.phase === 'revealed';

  return (
    <div className={`game ${rush ? 'game--rush' : ''} ${panic ? 'game--panic' : ''}`}>
      <Hud game={game} onStats={onStats} />

      {rush && (
        <div className={`rushbar ${panic ? 'rushbar--low' : ''}`}>
          <div
            className="rushbar__track"
            role="progressbar"
            aria-label="Time left"
            aria-valuemin={0}
            aria-valuemax={Math.round(timedDurationMs / 1000)}
            aria-valuenow={running ? secondsLeft : Math.round(timedDurationMs / 1000)}
          >
            <span style={{ width: `${running ? Math.max(0, Math.min(100, (remainingMs / timedDurationMs) * 100)) : 100}%` }} />
          </div>
          <strong className="rushbar__time" key={panic ? secondsLeft : 'calm'}>
            {running ? secondsLeft : Math.round(timedDurationMs / 1000)}s
          </strong>
        </div>
      )}

      <main className="stage">
        <div className="scene-wrap">
          <Scene rs={rs} rush={rush} />
          {celebrate && <Confetti key={`burst-${roundId}`} count={milestone ? 60 : 16} className="confetti--scene" />}
          {celebrate && (
            <p className={`banner ${milestone ? 'banner--streak' : 'banner--praise'}`} key={`praise-${roundId}`} aria-hidden="true">
              {milestone ? `${rs.streakAfter} in a row!` : praiseFor(paceMs(rs), rs.streakAfter)}
            </p>
          )}
        </div>
        <div className="desk">
          <Coach rs={rs} onTip={game.showTip} panel={compact ? null : panel} />
          <Register key={roundId ?? 'closed'} rs={rs} onSubmit={game.submit} sheet={compact ? panel : null} />
        </div>
      </main>

      {leveledUp && (
        <div className="levelup" key={`level-${state.progress.level}`} aria-hidden="true">
          <Confetti variant="rain" count={70} />
          <p className="banner banner--level">
            <small>Level up!</small>
            {LEVELS[state.progress.level - 1].name}
          </p>
        </div>
      )}

      {running && (
        <p className="go" key={state.timed.startedAt} aria-hidden="true">
          GO!
        </p>
      )}
      {rush && state.timed.status === 'countdown' && <Countdown stepMs={game.countdownStepMs} onDone={game.startTimed} />}
      {rush && state.timed.status === 'finished' && state.timed.result && <RushResults game={game} />}
    </div>
  );
}
