import { describe, expect, it } from 'vitest';
import { breakdown, formatEuro, formatShort, parseAmount } from './money';

describe('formatEuro', () => {
  it('formats cents as euros with two decimals', () => {
    expect(formatEuro(2543)).toBe('€25.43');
    expect(formatEuro(57)).toBe('€0.57');
    expect(formatEuro(0)).toBe('€0.00');
    expect(formatEuro(2000)).toBe('€20.00');
  });
});

describe('formatShort', () => {
  it('uses cents under a euro, whole euros without decimals', () => {
    expect(formatShort(7)).toBe('7¢');
    expect(formatShort(57)).toBe('57¢');
    expect(formatShort(1000)).toBe('€10');
    expect(formatShort(1005)).toBe('€10.05');
  });
});

describe('parseAmount', () => {
  it.each([
    ['0.57', 57],
    ['.57', 57],
    ['0,57', 57],
    ['€0.57', 57],
    [' € 0.57 ', 57],
    ['10', 1000],
    ['10.', 1000],
    ['10.5', 1050],
    ['10.05', 1005],
    ['0', 0],
    ['57c', 57],
    ['57¢', 57],
  ])('parses %j as %i cents', (input, cents) => {
    expect(parseAmount(input)).toBe(cents);
  });

  it.each(['', '.', 'abc', '1.234', '1.2.3', '-5', '€', '5 euros'])('rejects %j', (input) => {
    expect(parseAmount(input)).toBeNull();
  });
});

describe('breakdown', () => {
  it('splits into notes and coins', () => {
    expect(breakdown(3003)).toEqual([2000, 1000, 2, 1]);
    expect(breakdown(2600)).toEqual([2000, 500, 100]);
  });
});
