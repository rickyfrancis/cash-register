import { useEffect, useRef, useState } from 'react';
import type { RoundState } from '../game/gameReducer';
import { formatEuro } from '../lib/money';
import { Customer, type Mood } from './Customer';
import { CashPile } from './Money';
import { Shop } from './Shop';

const HELLO = ['Here you go!', 'Hello there!', 'Lovely day, isn’t it?', 'Just this, please!', 'Morning!', 'Hi! Cash okay?'];
const HURRY = ['Quick, please!', 'I’m in a hurry!', 'Fast as you can!', 'My bus is coming!', 'Here, here!'];
const THANKS = ['Thanks!', 'Perfect, thank you!', 'Cheers!', 'Spot on!', 'You’re a star!', 'Lovely, ta!'];

export function speechFor(rs: RoundState, rush: boolean): string {
  const { round, phase, attempts } = rs;
  const from = (lines: string[]) => lines[round.id % lines.length];
  if (phase === 'answering') return from(rush ? HURRY : HELLO);
  if (phase === 'retry') {
    return attempts[0] > round.change ? 'That’s more than I’m owed!' : 'I think I’m owed a bit more…';
  }
  if (rs.solved) return from(THANKS);
  return round.change === 0 ? 'No change needed. I paid exactly!' : `No worries! It was ${formatEuro(round.change)}.`;
}

const moodFor = (rs: RoundState): Mood =>
  rs.phase === 'retry' ? 'confused' : rs.phase === 'revealed' ? (rs.solved ? 'happy' : 'meh') : 'waiting';

interface Props {
  rs: RoundState | null;
  rush: boolean;
}

/** The shop floor: a customer walks up, hands over cash, and reacts to the change they get. */
export function Scene({ rs, rush }: Props) {
  // Keep the previous customer on screen for a moment so they can walk off.
  const [leaving, setLeaving] = useState<{ id: number; happy: boolean } | null>(null);
  const prev = useRef<RoundState | null>(null);
  useEffect(() => {
    const before = prev.current;
    prev.current = rs;
    if (before && before.round.id !== rs?.round.id) setLeaving({ id: before.round.id, happy: before.solved });
  }, [rs]);
  useEffect(() => {
    if (!leaving) return;
    const t = setTimeout(() => setLeaving(null), 500);
    return () => clearTimeout(t);
  }, [leaving]);

  const revealed = rs?.phase === 'revealed';

  return (
    <div className={`scene ${rush ? 'scene--rush' : ''}`}>
      <Shop rush={rush} />

      {rush && rs && (
        <div className="scene__queue" aria-hidden="true">
          {[1, 2, 3].map((n) => (
            <Customer key={rs.round.id + n} seed={rs.round.id + n} className={`queue-${n}`} />
          ))}
        </div>
      )}

      {leaving && (
        <div className="scene__customer scene__customer--leaving" key={`leaving-${leaving.id}`}>
          <Customer seed={leaving.id} mood={leaving.happy ? 'happy' : 'meh'} />
        </div>
      )}

      {rs && (
        <div className="scene__customer scene__customer--entering" key={rs.round.id}>
          <Customer seed={rs.round.id} mood={moodFor(rs)} />
          <p className={`speech speech--${rs.phase}`} key={rs.phase} aria-hidden="true">
            {speechFor(rs, rush)}
          </p>
        </div>
      )}

      <div className="scene__counter" />

      {rs && (
        <div className="scene__items" key={`items-${rs.round.id}`}>
          <div className="ticket">
            <span className="ticket__label">Bill total</span>
            <strong className="ticket__amount" data-testid="bill">
              {formatEuro(rs.round.bill)}
            </strong>
            <span className="ticket__thanks">thank you!</span>
          </div>

          <div className={`change ${revealed ? 'change--shown' : ''}`} aria-hidden={!revealed}>
            {revealed && (
              <>
                <span className="change__label">Change</span>
                {rs.round.change === 0 ? (
                  <span className="change__none">None!</span>
                ) : (
                  <CashPile amount={rs.round.change} className="cash--change" delayMs={180} />
                )}
              </>
            )}
          </div>

          <div className="tray">
            <span className="tray__label">Cash received</span>
            <strong className="tray__amount" data-testid="paid">
              {formatEuro(rs.round.paid)}
            </strong>
            <CashPile amount={rs.round.paid} delayMs={160} />
          </div>
        </div>
      )}
    </div>
  );
}
