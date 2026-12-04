import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { RoundState } from '../game/gameReducer';
import { formatEuro } from '../lib/money';
import { Customer, type Mood } from './Customer';
import { Food } from './Food';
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

/** A price as a receipt prints it: 21.00 */
const plain = (cents: number) => (cents / 100).toFixed(2);

/** The order as the till prints it. At the higher levels it has no total until the round is over. */
function Receipt({ rs }: { rs: RoundState }) {
  const { round } = rs;
  const showTotal = !round.totalHidden || rs.phase === 'revealed';
  return (
    <div className={`ticket ${round.totalHidden ? 'ticket--addup' : ''}`}>
      <span className="ticket__label">Order</span>
      <ul className="ticket__lines" aria-label="Order">
        {round.order.map((line) => (
          <li key={line.item.id} title={line.item.includes}>
            <Food item={line.item} />
            <span className="ticket__qty">{line.qty}×</span>
            <span className="ticket__name">
              {line.item.name}
              {line.qty > 1 && <small> à {plain(line.item.price)}</small>}
            </span>
            <span className="ticket__price" data-testid="line-total">
              {plain(line.total)}
            </span>
          </li>
        ))}
      </ul>
      <p className="ticket__total">
        <span className="ticket__label">Total</span>
        {showTotal ? (
          <strong className={`ticket__amount ${round.totalHidden ? 'ticket__amount--revealed' : ''}`} data-testid="bill">
            {formatEuro(round.bill)}
          </strong>
        ) : (
          <strong className="ticket__amount ticket__amount--hidden" aria-label="Not shown: add up the order">
            € ?
          </strong>
        )}
      </p>
    </div>
  );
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
        <div className={`scene__items ${revealed ? 'scene__items--revealed' : ''}`} key={`items-${rs.round.id}`}>
          <Receipt rs={rs} />

          {/* The food waits on the counter until the customer has their change. */}
          {!revealed && (
            <ul className="counter-food" aria-hidden="true">
              {rs.round.order.map((line, i) => (
                <li key={line.item.id} style={{ '--i': i } as CSSProperties}>
                  <Food item={line.item} />
                  {line.qty > 1 && <b>×{line.qty}</b>}
                </li>
              ))}
            </ul>
          )}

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
