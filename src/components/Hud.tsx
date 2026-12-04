import { useEffect, useRef, useState } from 'react';
import type { Game } from '../game/useGame';
import { CORRECT_TO_ADVANCE } from '../lib/progression';
import { LEVELS, MAX_LEVEL } from '../lib/rounds';
import { multiplierFor, nextMultiplierAt } from '../lib/scoring';
import { formatPercent, formatSeconds, summarize } from '../lib/stats';
import { ChartIcon, ClockIcon, FlameIcon, HomeIcon, MenuIcon, MusicIcon, SoundIcon, StarIcon, TargetIcon } from './Icons';

export const formatScore = (n: number) => n.toLocaleString('en-US');

export function SoundToggles({ game }: { game: Game }) {
  const { music, sfx } = game.state.settings;
  return (
    <>
      <button type="button" className="iconbtn" aria-pressed={music} aria-label="Music" title={music ? 'Music on' : 'Music off'} onClick={game.toggleMusic}>
        <MusicIcon off={!music} />
      </button>
      <button type="button" className="iconbtn" aria-pressed={sfx} aria-label="Sound effects" title={sfx ? 'Sound effects on' : 'Sound effects off'} onClick={game.toggleSfx}>
        <SoundIcon off={!sfx} />
      </button>
    </>
  );
}

export function Hud({ game, onStats }: { game: Game; onStats: () => void }) {
  const { state } = game;
  const { progress, streak, score, mode } = state;
  const rush = mode === 'timed';
  const session = summarize(state.records.filter((r) => r.at >= state.sessionStartedAt));
  const level = rush ? (state.current?.round.level ?? 1) : progress.level;
  const mult = multiplierFor(streak);
  const nextAt = nextMultiplierAt(streak);
  // On phones the stats and sound buttons fold away behind a menu button.
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!menuOpen) return;
    // A tap anywhere else puts the menu away.
    const close = (e: PointerEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [menuOpen]);

  return (
    <header className="hud">
      <button type="button" className="iconbtn" aria-label="Home" title="Back to the title screen" onClick={game.home}>
        <HomeIcon />
      </button>

      <div className="hud__level" title={LEVELS[level - 1].description}>
        <span className="hud__levelnum">{level}</span>
        <div>
          <span className="hud__levelname">
            <span className="visually-hidden">Level {level}: </span>
            {LEVELS[level - 1].name}
          </span>
          {!rush && progress.level < MAX_LEVEL && (
            <span className="pips" role="img" aria-label={`${progress.correctAtLevel} of ${CORRECT_TO_ADVANCE} right on the first try to move up`}>
              {Array.from({ length: CORRECT_TO_ADVANCE }, (_, i) => (
                <i key={i} className={i < progress.correctAtLevel ? 'on' : ''} />
              ))}
            </span>
          )}
          {!rush && progress.level === MAX_LEVEL && <span className="hud__sub">Top level!</span>}
          {rush && <span className="hud__sub">Rush hour</span>}
        </div>
      </div>

      <div
        className={`chip chip--streak ${streak >= 3 ? 'chip--hot' : ''}`}
        key={`streak-${streak}`}
        title={nextAt ? `${nextAt - streak} more in a row for a bigger bonus` : 'Maximum streak bonus!'}
      >
        <FlameIcon />
        <span aria-label={`Streak ${streak}`}>{streak}</span>
        {mult > 1 && <em>×{mult}</em>}
      </div>

      <div className="chip chip--score" key={`score-${score}`}>
        <StarIcon />
        <span aria-label={`Score ${score}`}>{formatScore(score)}</span>
      </div>

      <div className="hud__stats">
        <div className="chip chip--plain" title="Right on the first try, this session">
          <TargetIcon />
          <span aria-label={`First-try accuracy ${formatPercent(session.accuracy)}`}>{formatPercent(session.accuracy)}</span>
        </div>
        <div className="chip chip--plain" title="Average response time, this session">
          <ClockIcon />
          <span aria-label={`Average response ${formatSeconds(session.avgMs)}`}>{formatSeconds(session.avgMs)}</span>
        </div>
      </div>

      <div className={`hud__buttons ${menuOpen ? 'hud__buttons--open' : ''}`} ref={menuRef}>
        <button
          type="button"
          className="iconbtn hud__more"
          aria-label="Menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <MenuIcon />
        </button>
        <div className="hud__menu">
          <button
            type="button"
            className="iconbtn"
            aria-label="Stats"
            title="Your stats"
            onClick={() => {
              setMenuOpen(false);
              onStats();
            }}
          >
            <ChartIcon />
          </button>
          <SoundToggles game={game} />
        </div>
      </div>
    </header>
  );
}
