import { describe, expect, it } from 'vitest';
import { MENU, orderTotal } from './menu';
import { addUpAllowanceMs, generateOrder, generateRound, HIDDEN_TOTAL_FROM, MAX_LEVEL, type RoundKind } from './rounds';
import { mulberry32 } from './rng';

const sample = (level: number, n = 500) => {
  const rng = mulberry32(level * 1000 + 7);
  return Array.from({ length: n }, () => generateRound(level, rng));
};

describe('generateRound', () => {
  it('is deterministic for a given seed', () => {
    const a = generateRound(3, mulberry32(42));
    const b = generateRound(3, mulberry32(42));
    expect({ ...a, id: 0 }).toEqual({ ...b, id: 0 });
  });

  it('always has paid ≥ bill and change = paid − bill', () => {
    for (let level = 1; level <= MAX_LEVEL; level++) {
      for (const r of sample(level)) {
        expect(r.paid).toBeGreaterThanOrEqual(r.bill);
        expect(r.change).toBe(r.paid - r.bill);
        expect(Number.isInteger(r.bill) && Number.isInteger(r.paid)).toBe(true);
      }
    }
  });

  it('level 1: paid with the next whole euro, change under €1', () => {
    for (const r of sample(1)) {
      expect(r.paid % 100).toBe(0);
      expect(r.change).toBeGreaterThan(0);
      expect(r.change).toBeLessThan(100);
    }
  });

  it('level 2: paid with round notes, change at most €20', () => {
    for (const r of sample(2)) {
      expect(r.paid % 500).toBe(0);
      expect(r.change).toBeLessThanOrEqual(2000);
    }
  });

  it('level 3: larger bills paid with notes', () => {
    const rounds = sample(3);
    for (const r of rounds) expect(r.paid % 1000).toBe(0);
    expect(Math.max(...rounds.map((r) => r.bill))).toBeGreaterThan(10000);
  });

  it('level 4: payments include coins, with some exact payments', () => {
    const rounds = sample(4);
    for (const r of rounds) {
      if (r.kind === 'exact') expect(r.change).toBe(0);
      else expect(r.paid % 100).not.toBe(0);
    }
    expect(rounds.some((r) => r.kind === 'exact')).toBe(true);
  });

  it('level 5 mixes every kind', () => {
    const kinds = new Set(sample(5).map((r) => r.kind));
    expect(kinds).toEqual(new Set(['next-euro', 'round-note', 'large-note', 'with-coins', 'exact']));
  });

  it('never produces exact payments below level 4', () => {
    for (let level = 1; level < 4; level++) {
      expect(sample(level).every((r) => r.change > 0)).toBe(true);
    }
  });
});

describe('orders', () => {
  const everyLevel = () => Array.from({ length: MAX_LEVEL }, (_, i) => sample(i + 1)).flat();

  it('bills are the sum of real menu items at their menu prices', () => {
    for (const r of everyLevel()) {
      expect(r.order.length).toBeGreaterThan(0);
      expect(r.bill).toBe(orderTotal(r.order));
      for (const line of r.order) {
        expect(MENU).toContain(line.item);
        expect(line.qty).toBeGreaterThanOrEqual(1);
        expect(line.qty).toBeLessThanOrEqual(line.item.maxQty);
        expect(line.total).toBe(line.qty * line.item.price);
      }
      // No item is listed twice.
      expect(new Set(r.order.map((line) => line.item.id)).size).toBe(r.order.length);
    }
  });

  it('never lands on a whole-euro bill, so there is always something to work out', () => {
    expect(everyLevel().every((r) => r.bill % 100 !== 0)).toBe(true);
  });

  it('varies the order: every menu item and different quantities turn up', () => {
    const rounds = everyLevel();
    const seen = new Set(rounds.flatMap((r) => r.order.map((line) => line.item.id)));
    expect(seen.size).toBe(MENU.length);
    expect(new Set(rounds.flatMap((r) => r.order.map((line) => line.qty))).size).toBeGreaterThan(4);
    expect(rounds.some((r) => r.order.some((line) => line.item.category === 'menu'))).toBe(true);
  });

  it('keeps each order within what its payment can cover', () => {
    const ranges: Record<RoundKind, [number, number]> = {
      'next-euro': [50, 2999],
      'round-note': [100, 4999],
      'large-note': [1000, 18999],
      'with-coins': [100, 9999],
      exact: [100, 9999],
    };
    for (const r of everyLevel()) {
      const [min, max] = ranges[r.kind];
      expect(r.bill).toBeGreaterThanOrEqual(min);
      expect(r.bill).toBeLessThanOrEqual(max);
    }
  });

  it('shows the total up to level 3 and hides it from level 4, on orders of two or three lines', () => {
    expect(HIDDEN_TOTAL_FROM).toBe(4);
    for (const r of everyLevel()) {
      expect(r.totalHidden).toBe(r.level >= 4);
      if (r.totalHidden) {
        expect(r.order.length).toBeGreaterThanOrEqual(2);
        expect(r.order.length).toBeLessThanOrEqual(3);
      } else {
        expect(r.order.length).toBeLessThanOrEqual(4);
      }
    }
  });

  it('allows extra thinking time only when the order has to be added up', () => {
    const shown = sample(2)[0];
    const hidden = sample(4)[0];
    expect(addUpAllowanceMs(shown)).toBe(0);
    expect(addUpAllowanceMs(hidden)).toBe(3000 * hidden.order.length);
  });

  it('is deterministic for a given seed', () => {
    expect(generateOrder('round-note', false, mulberry32(9))).toEqual(generateOrder('round-note', false, mulberry32(9)));
  });
});

describe('menu', () => {
  it('has unique ids, short names and sensible prices', () => {
    expect(new Set(MENU.map((m) => m.id)).size).toBe(MENU.length);
    for (const item of MENU) {
      expect(item.name.length).toBeLessThanOrEqual(16);
      expect(item.price).toBeGreaterThanOrEqual(40);
      expect(item.price).toBeLessThanOrEqual(4000);
      expect(item.maxQty).toBeGreaterThanOrEqual(1);
    }
  });

  it('prices set menus below their parts, and says what is in them', () => {
    const price = (id: string) => MENU.find((m) => m.id === id)!.price;
    expect(price('wings-menu')).toBeLessThan(price('wings-6') + price('fries') + price('cola'));
    expect(price('pizza-menu')).toBeLessThan(price('pizza-margherita') + price('cola'));
    for (const item of MENU.filter((m) => m.category === 'menu' || m.category === 'sharing')) {
      expect(item.includes).toBeTruthy();
    }
  });
});
