import type { CSSProperties } from 'react';
import type { Game } from '../game/useGame';
import { LEVELS } from '../lib/rounds';
import { starsFor } from '../lib/scoring';
import { Customer } from './Customer';
import { formatScore, SoundToggles } from './Hud';
import { ArrowIcon, ChartIcon, LockIcon, StarIcon } from './Icons';
import { InstallBar } from './InstallBar';
import { Coin } from './Money';
import { Penny } from './Penny';

const FALLING = [200, 50, 100, 20, 200, 10, 100, 50, 5, 200, 100, 20, 50, 2];
const LOGO = ['Cash', 'Register'];

export function TitleScreen({ game, onStats }: { game: Game; onStats: () => void }) {
  const { progress, bestTimed } = game.state;
  const current = LEVELS[progress.level - 1];
  let letter = 0;

  return (
    <div className="title">
      <div className="title__coins" aria-hidden="true">
        {FALLING.map((v, i) => (
          <span key={i} style={{ '--x': `${(i * 53 + 7) % 100}%`, '--d': `${5.5 + ((i * 3) % 5) * 0.9}s`, '--delay': `${-i * 1.1}s` } as CSSProperties}>
            <Coin value={v} />
          </span>
        ))}
      </div>

      <div className="title__top">
        <button type="button" className="iconbtn" aria-label="Stats" title="Your stats" onClick={onStats}>
          <ChartIcon />
        </button>
        <SoundToggles game={game} />
      </div>

      <header className="title__head">
        <Penny mood="cheer" className="title__penny" />
        <h1 className="logo" aria-label="Cash Register">
          {LOGO.map((word) => (
            <span className="logo__word" key={word} aria-hidden="true">
              {[...word].map((ch) => (
                <span key={letter} style={{ '--n': letter++ } as CSSProperties}>
                  {ch}
                </span>
              ))}
            </span>
          ))}
        </h1>
        <p className="title__tagline">Make change in your head. Fast, and right to the cent!</p>
      </header>

      <main className="title__cards">
        <section className="card card--practice" aria-labelledby="practice-title">
          <div className="card__art" aria-hidden="true">
            <Customer seed={3} mood="happy" />
          </div>
          <h2 id="practice-title">Practice shift</h2>
          <p>No clock. Take your time, get hints from Penny and climb through five levels.</p>

          <ol className="levelpick" aria-label="Start at level">
            {LEVELS.map((l) => {
              const locked = l.level > progress.maxLevel;
              return (
                <li key={l.level}>
                  <button
                    type="button"
                    aria-current={l.level === progress.level ? 'step' : undefined}
                    aria-label={`Level ${l.level}: ${l.name}${locked ? ' (locked)' : ''}`}
                    title={locked ? `Locked: ${l.name}` : `${l.name}: ${l.description}`}
                    disabled={locked}
                    onClick={() => game.chooseLevel(l.level)}
                  >
                    {locked ? <LockIcon /> : l.level}
                  </button>
                </li>
              );
            })}
          </ol>
          <p className="card__level">
            <strong>
              Level {current.level}: {current.name}.
            </strong>{' '}
            {current.description}.
          </p>

          <button type="button" className="btn btn--big" onClick={game.practice}>
            Open the shop <ArrowIcon />
          </button>
        </section>

        <section className="card card--rush" aria-labelledby="rush-title">
          <div className="card__art card__art--queue" aria-hidden="true">
            <Customer seed={11} />
            <Customer seed={5} mood="confused" />
            <Customer seed={8} />
          </div>
          <h2 id="rush-title">Rush hour</h2>
          <p>60 seconds and a queue out the door. Answer fast and build a streak for big points!</p>

          <p className="card__best">
            {bestTimed ? (
              <>
                High score <strong>{formatScore(bestTimed.score)}</strong>
                <span className="stars stars--small" role="img" aria-label={`${starsFor(bestTimed.score)} out of 3 stars`}>
                  {[0, 1, 2].map((i) => (
                    <StarIcon key={i} className={i < starsFor(bestTimed.score) ? 'on' : ''} />
                  ))}
                </span>
              </>
            ) : (
              'No high score yet. Set one!'
            )}
          </p>

          <button type="button" className="btn btn--big btn--hot" onClick={game.openTimed}>
            Start the rush <ArrowIcon />
          </button>
        </section>
      </main>

      <InstallBar />
    </div>
  );
}
