import { useEffect, useRef } from 'react';
import type { GameState } from '../game/gameReducer';
import { CloseIcon } from './Icons';
import { StatsPanel } from './StatsPanel';

interface Props {
  state: GameState;
  onReset: () => void;
  onClose: () => void;
}

export function StatsDialog({ state, onReset, onClose }: Props) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="statsdialog" role="dialog" aria-modal="true" aria-label="Your stats">
        <button type="button" className="iconbtn statsdialog__close" aria-label="Close stats" ref={closeRef} onClick={onClose}>
          <CloseIcon />
        </button>
        <StatsPanel
          records={state.records}
          sessionStartedAt={state.sessionStartedAt}
          bestTimed={state.bestTimed}
          onReset={onReset}
        />
      </div>
    </div>
  );
}
