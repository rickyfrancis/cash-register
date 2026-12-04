/** All amounts in the app are integer cents. */
export type Cents = number;

const pad2 = (n: number) => String(n).padStart(2, '0');

/** Full form used for prices and positions: €25.43, €26.00, €0.57. */
export function formatEuro(cents: Cents): string {
  const sign = cents < 0 ? '−' : '';
  const abs = Math.abs(Math.round(cents));
  return `${sign}€${Math.floor(abs / 100)}.${pad2(abs % 100)}`;
}

/** Short form used for amounts in tips: 7¢, €10, €10.05. */
export function formatShort(cents: Cents): string {
  const abs = Math.abs(Math.round(cents));
  if (abs < 100) return `${cents < 0 ? '−' : ''}${abs}¢`;
  if (abs % 100 === 0) return `${cents < 0 ? '−' : ''}€${abs / 100}`;
  return formatEuro(cents);
}

/**
 * Parses what a player typed as the change due.
 * Accepts "0.57", ".57", "0,57", "€0.57", "10" (euros) and "57c" / "57¢" (cents).
 * Returns null when the input is not a valid amount.
 */
export function parseAmount(input: string): Cents | null {
  const s = input.trim().replace(/\s+/g, '').replace(/^€|€$/g, '');
  if (s === '') return null;

  const centsMatch = /^(\d{1,4})(c|¢|ct)$/i.exec(s);
  if (centsMatch) return Number(centsMatch[1]);

  const m = /^(\d{0,6})(?:[.,](\d{0,2}))?$/.exec(s);
  if (!m) return null;
  const [, whole, frac] = m;
  if (whole === '' && (frac === undefined || frac === '')) return null;
  return Number(whole || '0') * 100 + Number((frac ?? '').padEnd(2, '0') || '0');
}

const DENOMINATIONS: Cents[] = [20000, 10000, 5000, 2000, 1000, 500, 200, 100, 50, 20, 10, 5, 2, 1];

/** Splits an amount into euro notes and coins, largest first (greedy is optimal for euro). */
export function breakdown(cents: Cents): Cents[] {
  const out: Cents[] = [];
  let rest = cents;
  for (const d of DENOMINATIONS) {
    while (rest >= d) {
      out.push(d);
      rest -= d;
    }
  }
  return out;
}

export const isNote = (d: Cents) => d >= 500;
