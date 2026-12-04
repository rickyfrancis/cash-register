import { type Category, MENU, menuItem, type OrderLine, orderLine, orderTotal } from './menu';
import type { Cents } from './money';
import { type Rng, pick, randInt } from './rng';

export type RoundKind = 'next-euro' | 'round-note' | 'large-note' | 'with-coins' | 'exact';

export interface Round {
  id: number;
  level: number;
  kind: RoundKind;
  /** What the customer ordered. The bill is the sum of its lines. */
  order: OrderLine[];
  /** At the higher levels the receipt has no total: the player adds the order up first. */
  totalHidden: boolean;
  bill: Cents;
  paid: Cents;
  change: Cents;
}

export interface LevelInfo {
  level: number;
  name: string;
  description: string;
}

export const LEVELS: LevelInfo[] = [
  { level: 1, name: 'Small change', description: 'Paid with the next whole euro, so the change is under €1' },
  { level: 2, name: 'Round notes', description: 'Paid with a €5, €10 or €20 note' },
  { level: 3, name: 'Larger bills', description: 'Big orders up to €190, paid with larger notes' },
  { level: 4, name: 'Add it up', description: 'No total on the receipt: add up the order first. Customers add coins, and some pay exactly' },
  { level: 5, name: 'Mixed', description: 'Anything goes, and you still add up every order yourself' },
];

export const MAX_LEVEL = LEVELS.length;

/** From this level on the receipt shows no total. */
export const HIDDEN_TOTAL_FROM = 4;

/** Extra thinking time a round deserves before the speed bonus starts to drop: adding up takes a while. */
export const addUpAllowanceMs = (round: Round): number => (round.totalHidden ? 3000 * round.order.length : 0);

/** Smallest multiple of `unit` strictly above `amount`. */
const nextMultipleAbove = (amount: Cents, unit: Cents) => Math.floor(amount / unit) * unit + unit;

/** How the customer pays a given bill. */
const PAYMENTS: Record<RoundKind, (bill: Cents, rng: Rng) => Cents> = {
  'next-euro': (bill) => nextMultipleAbove(bill, 100),

  'round-note': (bill, rng) => nextMultipleAbove(bill, pick(rng, [500, 1000, 2000])),

  'large-note': (bill, rng) => {
    const options = [nextMultipleAbove(bill, 1000), nextMultipleAbove(bill, 5000)];
    const singleNote = [2000, 5000, 10000, 20000].find((n) => n > bill);
    if (singleNote) options.push(singleNote);
    return pick(rng, options);
  },

  /** Notes plus some coins, usually to get rounder change back. */
  'with-coins': (bill, rng) => {
    const cents = bill % 100;
    const notes = nextMultipleAbove(bill, pick(rng, [100, 500, 1000]));
    const coinOptions = [
      cents, // clears the cents completely: €9.45 paid €10.45
      Math.ceil(cents / 10) * 10, // to the next 10¢: €9.45 paid €10.50
      cents % 10, // clears the odd cents: €25.43 paid €30.03
      cents <= 50 ? 50 : 0,
    ].filter((c) => c > 0 && c < 100);
    return notes + pick(rng, coinOptions);
  },

  exact: (bill) => bill,
};

interface OrderSpec {
  lines: [min: number, max: number];
  /** Most of one item, unless the item itself allows fewer. */
  maxQty: number;
  categories: Category[];
  /** The bill must land in this range (cents). */
  min: Cents;
  max: Cents;
}

const SINGLES: Category[] = ['bakery', 'pizza', 'pasta', 'drink', 'side', 'chicken', 'salad', 'dessert', 'menu'];

/** What kind of order suits each kind of payment: a snack for small change, a party order for big notes. */
const ORDERS: Record<RoundKind, OrderSpec> = {
  'next-euro': { lines: [1, 2], maxQty: 2, categories: SINGLES, min: 50, max: 2999 },
  'round-note': { lines: [1, 3], maxQty: 3, categories: SINGLES, min: 100, max: 4999 },
  'large-note': {
    lines: [2, 4],
    maxQty: 6,
    categories: ['pizza', 'pasta', 'drink', 'side', 'chicken', 'salad', 'menu', 'sharing'],
    min: 1000,
    max: 18999,
  },
  'with-coins': { lines: [1, 3], maxQty: 3, categories: [...SINGLES, 'sharing'], min: 100, max: 9999 },
  exact: { lines: [1, 3], maxQty: 3, categories: [...SINGLES, 'sharing'], min: 100, max: 9999 },
};

/** When the player adds the order up, it is two or three lines: enough to need adding, few enough to hold in the head. */
const HIDDEN_LINES: [number, number] = [2, 3];

/** Fits every level, for the (practically impossible) case that no random order does. */
const FALLBACK_ORDER = () => [orderLine(menuItem('wings-6'), 1), orderLine(menuItem('chicken-strips'), 1)];

function randomOrder(spec: OrderSpec, lines: [number, number], rng: Rng): OrderLine[] {
  const pool = MENU.filter((item) => spec.categories.includes(item.category));
  const count = randInt(rng, lines[0], lines[1]);
  const order: OrderLine[] = [];
  while (order.length < count && pool.length > 0) {
    const [item] = pool.splice(Math.floor(rng() * pool.length), 1);
    // Rolls are bought by the bagful whatever the occasion.
    const cap = item.category === 'bakery' ? item.maxQty : Math.min(spec.maxQty, item.maxQty);
    order.push(orderLine(item, randInt(rng, 1, cap)));
  }
  return order;
}

/**
 * An order whose total suits the kind of payment. The total never lands on a whole euro,
 * so every round needs real mental arithmetic.
 */
export function generateOrder(kind: RoundKind, totalHidden: boolean, rng: Rng): OrderLine[] {
  const spec = ORDERS[kind];
  const lines = totalHidden ? HIDDEN_LINES : spec.lines;
  for (let attempt = 0; attempt < 80; attempt++) {
    const order = randomOrder(spec, lines, rng);
    const total = orderTotal(order);
    if (total >= spec.min && total <= spec.max && total % 100 !== 0) return order;
  }
  return FALLBACK_ORDER();
}

const KIND_BY_LEVEL: Exclude<RoundKind, 'exact'>[] = ['next-euro', 'round-note', 'large-note', 'with-coins'];

/** Share of exact payments at each level (exact payments start at level 4). */
const EXACT_RATE: Record<number, number> = { 4: 0.1, 5: 0.15 };

let nextId = 1;

export function generateRound(level: number, rng: Rng): Round {
  const lvl = Math.min(Math.max(1, Math.round(level)), MAX_LEVEL);
  let kind: RoundKind;
  if (rng() < (EXACT_RATE[lvl] ?? 0)) kind = 'exact';
  else if (lvl === MAX_LEVEL) kind = pick(rng, KIND_BY_LEVEL);
  else kind = KIND_BY_LEVEL[lvl - 1];

  const totalHidden = lvl >= HIDDEN_TOTAL_FROM;
  const order = generateOrder(kind, totalHidden, rng);
  const bill = orderTotal(order);
  const paid = PAYMENTS[kind](bill, rng);
  return { id: nextId++, level: lvl, kind, order, totalHidden, bill, paid, change: paid - bill };
}
