import { useCallback, useEffect, useRef, useState } from 'react';
import { useGameSounds } from './audio/useGameSounds';
import { GameScreen } from './components/GameScreen';
import { StatsDialog } from './components/StatsDialog';
import { TitleScreen } from './components/TitleScreen';
import { useGame, type GameOptions } from './game/useGame';

export default function App(options: GameOptions) {
  const game = useGame(options);
  useGameSounds(game.state, game.remainingMs);
  const [statsOpen, setStatsOpen] = useState(false);
  const openStats = useCallback(() => setStatsOpen(true), []);
  const closeStats = useCallback(() => setStatsOpen(false), []);

  // Home-screen shortcuts ("Practice shift", "Rush hour") open the game straight in that mode.
  const launched = useRef(false);
  useEffect(() => {
    if (launched.current) return;
    launched.current = true;
    const mode = new URLSearchParams(window.location.search).get('mode');
    if (mode === 'practice') game.practice();
    else if (mode === 'rush') game.openTimed();
    if (mode) window.history.replaceState(null, '', window.location.pathname);
    // Only on launch.
  }, []);

  // The phone's status bar follows the sky: blue by day, sunset in rush hour.
  const rush = game.state.screen === 'game' && game.state.mode === 'timed';
  useEffect(() => {
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', rush ? '#ff9d6c' : '#7fd3f5');
  }, [rush]);

  return (
    <div className="app">
      <div className="backdrop" aria-hidden="true">
        <i className="cloud cloud--a" />
        <i className="cloud cloud--b" />
        <i className="cloud cloud--c" />
        <i className="cloud cloud--d" />
      </div>
      {game.state.screen === 'title' ? (
        <TitleScreen game={game} onStats={openStats} />
      ) : (
        <GameScreen game={game} onStats={openStats} />
      )}
      {statsOpen && <StatsDialog state={game.state} onReset={game.resetStats} onClose={closeStats} />}
    </div>
  );
}
