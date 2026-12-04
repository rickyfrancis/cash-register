import { useCallback, useState } from 'react';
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
