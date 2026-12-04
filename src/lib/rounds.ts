import type { Cents } from './money';
import { type Rng, pick, randInt } from './rng';

export type RoundKind = 'next-euro' | 'round-note' | 'large-note' | 'with-coins' | 'exact';

export interface Round {
  id: number;
  level: number;
  kind: RoundKind;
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
  { level: 3, name: 'Larger bills', description: 'Bills up to €200, paid with larger notes' },
  { level: 4, name: 'Coins in payment', description: 'The customer adds coins, and some pay the exact amount' },
  { level: 5, name: 'Mixed', description: 'Anything goes, including exact payments' },
];

export const MAX_LEVEL = LEVELS.length;

/** Bill with non-zero cents, so every round needs real mental arithmetic. */
function billWithCents(rng: Rng, minEuros: number, maxEuros: number): Cents {
  return randInt(rng, minEuros, maxEuros) * 100 + randInt(rng, 1, 99);
}

/** Smallest multiple of `unit` strictly above `amount`. */
const nextMultipleAbove = (amount: Cents, unit: Cents) => Math.floor(amount / unit) * unit + unit;

function nextEuro(rng: Rng): [Cents, Cents] {
  const bill = billWithCents(rng, 0, 29);
  return [bill, nextMultipleAbove(bill, 100)];
}

function roundNote(rng: Rng): [Cents, Cents] {
  const bill = billWithCents(rng, 1, 49);
  const unit = pick(rng, [500, 1000, 2000]);
  return [bill, nextMultipleAbove(bill, unit)];
}

function largeNote(rng: Rng): [Cents, Cents] {
  const bill = billWithCents(rng, 10, 189);
  const options = [nextMultipleAbove(bill, 1000), nextMultipleAbove(bill, 5000)];
  const singleNote = [2000, 5000, 10000, 20000].find((n) => n > bill);
  if (singleNote) options.push(singleNote);
  return [bill, pick(rng, options)];
}

/** The customer hands over notes plus some coins, usually to get rounder change back. */
function withCoins(rng: Rng): [Cents, Cents] {
  const bill = billWithCents(rng, 1, 99);
  const cents = bill % 100;
  const notes = nextMultipleAbove(bill, pick(rng, [100, 500, 1000]));
  const coinOptions = [
    cents, // clears the cents completely: €9.45 paid €10.45
    Math.ceil(cents / 10) * 10, // to the next 10¢: €9.45 paid €10.50
    cents % 10, // clears the odd cents: €25.43 paid €30.03
    cents <= 50 ? 50 : 0,
  ].filter((c) => c > 0 && c < 100);
  return [bill, notes + pick(rng, coinOptions)];
}

function exact(rng: Rng): [Cents, Cents] {
  const bill = billWithCents(rng, 1, 99);
  return [bill, bill];
}

const GENERATORS: Record<Exclude<RoundKind, 'exact'>, (rng: Rng) => [Cents, Cents]> = {
  'next-euro': nextEuro,
  'round-note': roundNote,
  'large-note': largeNote,
  'with-coins': withCoins,
};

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

  const [bill, paid] = kind === 'exact' ? exact(rng) : GENERATORS[kind](rng);
  return { id: nextId++, level: lvl, kind, bill, paid, change: paid - bill };
}
