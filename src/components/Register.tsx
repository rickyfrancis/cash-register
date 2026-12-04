import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { sound } from '../audio/sound';
import type { RoundState } from '../game/gameReducer';
import { formatEuro, parseAmount, type Cents } from '../lib/money';
import { haptics } from '../pwa/haptics';
import { Confetti } from './Confetti';
import { BackspaceIcon, CheckIcon } from './Icons';

const KEYS = ['7', '8', '9', '4', '5', '6', '1', '2', '3', '0', '.', 'back'] as const;
const MAX_LENGTH = 8;

const coarsePointer = () =>
  typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;

interface Props {
  rs: RoundState | null;
  onSubmit: (cents: Cents) => void;
  /** On phones the result card slides up over the keypad, which is idle once the round is over. */
  sheet?: ReactNode;
}

/** The till: an LCD you can type into, a chunky keypad, and a drawer that pops open when you get it right. */
export function Register({ rs, onSubmit, sheet }: Props) {
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const keypadRef = useRef<HTMLDivElement>(null);

  /** Bounce the LCD and press the matching on-screen key, so typing on a keyboard feels like using the till. */
  const feedback = (key: string) => {
    inputRef.current?.animate?.([{ transform: 'scale(1.1)' }, { transform: 'scale(1)' }], { duration: 130, easing: 'ease-out' });
    keypadRef.current
      ?.querySelector(`[data-key="${key === ',' ? '.' : key}"]`)
      ?.animate?.(
        [
          { transform: 'translateY(4px) scale(0.92)', boxShadow: '0 0 0 #2d1b4e', filter: 'brightness(1.15)' },
          { transform: 'translateY(0) scale(1)', boxShadow: '0 4px 0 #2d1b4e', filter: 'none' },
        ],
        { duration: 160, easing: 'ease-out' },
      );
  };

  const phase = rs?.phase ?? 'revealed';
  const revealed = phase === 'revealed';
  const disabled = !rs || revealed;
  const parsed = parseAmount(value);

  // Keep the keyboard pointed at the till.
  useEffect(() => {
    if (!disabled) inputRef.current?.focus({ preventScroll: true });
  }, [disabled, phase]);
  useEffect(() => {
    if (disabled) return;
    const onKey = (e: KeyboardEvent) => {
      const active = document.activeElement;
      const typing = /^[0-9.,]$/.test(e.key) || e.key === 'Backspace';
      if (typing && (active === document.body || active === null)) inputRef.current?.focus({ preventScroll: true });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [disabled]);

  const update = (next: string) => {
    if (next.length > MAX_LENGTH) return;
    if (next.length > value.length) {
      sound.key(Number(next.at(-1)) || 0);
      feedback(next.at(-1)!);
    } else if (next.length < value.length) {
      sound.back();
      feedback('back');
    }
    setValue(next);
    setError(null);
  };

  const press = (key: (typeof KEYS)[number]) => {
    if (disabled) return;
    haptics.key();
    if (key === 'back') update(value.slice(0, -1));
    else if (key === '.') update(/[.,]/.test(value) ? value : `${value || '0'}.`);
    else update(value + key);
  };

  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    if (disabled) return;
    if (parsed === null) {
      setError('Type an amount in euros, like 0.57');
      sound.back();
      return;
    }
    setError(null);
    setValue('');
    onSubmit(parsed);
  };

  const shown = revealed && rs ? (rs.round.change / 100).toFixed(2) : value;
  const sub = error
    ? error
    : revealed
      ? rs
        ? rs.solved
          ? 'Drawer open!'
          : 'Correct change'
        : 'Closed'
      : value.trim() && parsed !== null
        ? `= ${formatEuro(parsed)}`
        : phase === 'retry'
          ? 'One more try!'
          : coarsePointer()
            ? 'Tap the change, then Check'
            : 'Type the change, then press Enter';

  const wrongCount = rs ? rs.attempts.filter((a) => a !== rs.round.change).length : 0;

  return (
    <section
      // A different class per wrong answer restarts the shake animation.
      className={`register ${revealed && rs?.solved ? 'register--open' : ''} ${wrongCount ? `register--shake-${wrongCount}` : ''}`}
      aria-label="Cash register"
    >
      {revealed && rs && rs.points > 0 && (
        <span className="register__points" aria-hidden="true">
          +{rs.points}
        </span>
      )}
      {revealed && rs?.solved && <Confetti variant="coins" count={rs.firstTryCorrect ? 10 : 5} />}

      <form className={`lcd ${revealed && rs ? (rs.solved ? 'lcd--right' : 'lcd--answer') : ''} ${error ? 'lcd--error' : ''}`} onSubmit={submit} noValidate>
        <label htmlFor="change">{phase === 'retry' ? 'Try again: change due' : 'Change due'}</label>
        <div className="lcd__row">
          <span className="lcd__euro" aria-hidden="true">
            €
          </span>
          <input
            id="change"
            ref={inputRef}
            inputMode={coarsePointer() ? 'none' : 'decimal'}
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            placeholder="0.00"
            value={shown}
            disabled={disabled}
            aria-invalid={error !== null}
            aria-describedby="change-help"
            onChange={(e) => update(e.target.value)}
          />
        </div>
        <p id="change-help" className="lcd__sub">
          {sub}
        </p>
      </form>

      <div className="register__pad">
        <div className="keypad" ref={keypadRef}>
          {KEYS.map((k) => (
            <button
              key={k}
              type="button"
              className={`key ${k === 'back' ? 'key--back' : ''}`}
              data-key={k}
              disabled={disabled}
              aria-label={k === 'back' ? 'Delete' : k === '.' ? 'Decimal point' : k}
              // Keep focus in the LCD so the keyboard keeps working.
              onPointerDown={(e) => e.preventDefault()}
              onClick={() => press(k)}
            >
              {k === 'back' ? <BackspaceIcon /> : k}
            </button>
          ))}
          <button
            type="button"
            className="key key--ok"
            disabled={disabled}
            onPointerDown={(e) => e.preventDefault()}
            onClick={() => submit()}
          >
            <CheckIcon /> Check
          </button>
        </div>
        {sheet && <div className="register__sheet">{sheet}</div>}
      </div>

      <div className="drawer" aria-hidden="true">
        <div className="drawer__tray">
          <i className="slot slot--note-a" />
          <i className="slot slot--note-b" />
          <i className="slot slot--note-c" />
          <i className="slot slot--coin-a" />
          <i className="slot slot--coin-b" />
          <i className="slot slot--coin-c" />
        </div>
      </div>
    </section>
  );
}
