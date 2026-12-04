import { type Cents, formatEuro, formatShort } from './money';

export interface Step {
  add: Cents;
  reach: Cents;
}

export interface Tip {
  id: 'count-up' | 'round-adjust' | 'coins-first' | 'exact';
  title: string;
  text: string;
}

/** Boundaries to count up through, smallest first: 10¢, €1, €5, €10, €50, €100, €200. */
const BOUNDARIES: Cents[] = [10, 100, 500, 1000, 5000, 10000, 20000];

/**
 * Counting up from the bill to the amount paid in "nice" jumps:
 * €25.43 → €25.50 → €26.00. No jump passes the amount paid.
 */
export function countUpSteps(bill: Cents, paid: Cents): Step[] {
  const steps: Step[] = [];
  let pos = bill;
  for (const b of BOUNDARIES) {
    const target = Math.ceil(pos / b) * b;
    if (target > pos && target <= paid) {
      steps.push({ add: target - pos, reach: target });
      pos = target;
    }
  }
  if (pos < paid) steps.push({ add: paid - pos, reach: paid });
  return steps;
}

function describeSteps(steps: Step[]): string {
  return steps
    .map((s, i) => `${i === 0 ? 'add' : 'then'} ${formatShort(s.add)} to reach ${formatEuro(s.reach)}`)
    .join(', ');
}

export function countUpTip(bill: Cents, paid: Cents): Tip {
  const steps = countUpSteps(bill, paid);
  return {
    id: 'count-up',
    title: 'Count up to the amount paid',
    text: `From ${formatEuro(bill)}, ${describeSteps(steps)}. The change is ${formatShort(paid - bill)}.`,
  };
}

/** Rounding the bill up to the next euro, then adding the difference back. Null when it doesn't help. */
export function roundAndAdjustTip(bill: Cents, paid: Cents): Tip | null {
  const cents = bill % 100;
  if (cents < 50) return null;
  const rounded = bill - cents + 100;
  if (rounded >= paid) return null;
  const addBack = rounded - bill;
  return {
    id: 'round-adjust',
    title: 'Round and adjust',
    text:
      `Round ${formatEuro(bill)} up to ${formatShort(rounded)}. ` +
      `From ${formatEuro(paid)}, subtract ${formatShort(rounded)}, ` +
      `then add back the ${formatShort(addBack)} you rounded up. The change is ${formatShort(paid - bill)}.`,
  };
}

/** When the customer hands over extra coins, take those coins off both amounts first. */
export function coinsFirstTip(bill: Cents, paid: Cents): Tip | null {
  const coins = paid % 100;
  if (coins === 0 || paid === bill || bill < coins) return null;
  const newBill = bill - coins;
  const newPaid = paid - coins;
  return {
    id: 'coins-first',
    title: 'Take the extra coins off first',
    text:
      `Take ${formatShort(coins)} off both amounts: ${formatEuro(bill)} becomes ${formatEuro(newBill)} ` +
      `and ${formatEuro(paid)} becomes ${formatEuro(newPaid)}. ` +
      `Counting up from ${formatEuro(newBill)} to ${formatEuro(newPaid)}, the change is ${formatShort(paid - bill)}.`,
  };
}

/** Every tip that applies to this round, with the answer worked out. */
export function workedTips(bill: Cents, paid: Cents): Tip[] {
  if (paid === bill) {
    return [
      {
        id: 'exact',
        title: 'Exact payment',
        text: `The customer paid exactly ${formatEuro(bill)}, so no change is due. Enter 0.`,
      },
    ];
  }
  return [countUpTip(bill, paid), roundAndAdjustTip(bill, paid), coinsFirstTip(bill, paid)].filter(
    (t): t is Tip => t !== null,
  );
}

/** A nudge in the right direction that does not give the answer away. */
export function hintFor(bill: Cents, paid: Cents): string {
  if (paid === bill) {
    return `Compare the amounts digit by digit: ${formatEuro(bill)} and ${formatEuro(paid)}.`;
  }
  if (roundAndAdjustTip(bill, paid) && bill % 100 >= 80) {
    const rounded = bill - (bill % 100) + 100;
    return `${formatEuro(bill)} is just under ${formatShort(rounded)}. Subtract ${formatShort(rounded)} from ${formatEuro(paid)}, then add back the difference.`;
  }
  const steps = countUpSteps(bill, paid);
  if (steps.length >= 2) {
    const [first] = steps;
    return `Count up from ${formatEuro(bill)}: add ${formatShort(first.add)} to reach ${formatEuro(first.reach)}. How much more to reach ${formatEuro(paid)}?`;
  }
  if (paid - bill < 100 && paid % 100 === 0) {
    return `Look only at the cents: what do you add to ${bill % 100}¢ to make a whole euro?`;
  }
  if (paid - bill < 100) {
    return `Count up from ${formatEuro(bill)} to ${formatEuro(paid)} in small jumps.`;
  }
  return `Both amounts are whole euros: count up from ${formatEuro(bill)} to ${formatEuro(paid)}.`;
}
