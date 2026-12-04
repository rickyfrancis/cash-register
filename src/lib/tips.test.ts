import { describe, expect, it } from 'vitest';
import { coinsFirstTip, countUpSteps, countUpTip, hintFor, roundAndAdjustTip, workedTips } from './tips';

describe('count up', () => {
  it('matches the spec example for €25.43 paid with €26.00', () => {
    expect(countUpTip(2543, 2600).text).toBe(
      'From €25.43, add 7¢ to reach €25.50, then 50¢ to reach €26.00. The change is 57¢.',
    );
  });

  it('never passes the amount paid and always sums to the change', () => {
    for (const [bill, paid] of [
      [2543, 3003],
      [995, 2000],
      [13745, 20000],
      [945, 1050],
      [1, 20000],
      [2540, 2600],
    ]) {
      const steps = countUpSteps(bill, paid);
      expect(steps.reduce((sum, s) => sum + s.add, 0)).toBe(paid - bill);
      expect(steps.at(-1)!.reach).toBe(paid);
      for (const s of steps) {
        expect(s.add).toBeGreaterThan(0);
        expect(s.reach).toBeLessThanOrEqual(paid);
      }
    }
  });

  it('handles payments that include coins', () => {
    expect(countUpTip(2543, 3003).text).toBe(
      'From €25.43, add 7¢ to reach €25.50, then 50¢ to reach €26.00, then €4 to reach €30.00, then 3¢ to reach €30.03. The change is €4.60.',
    );
  });
});

describe('round and adjust', () => {
  it('matches the spec example for €9.95 paid with €20', () => {
    const tip = roundAndAdjustTip(995, 2000);
    expect(tip?.text).toContain('subtract €10, then add back the 5¢ you rounded up. The change is €10.05.');
    expect(tip?.text).toBe(
      'Round €9.95 up to €10. From €20.00, subtract €10, then add back the 5¢ you rounded up. The change is €10.05.',
    );
  });

  it('is skipped when rounding up would not help', () => {
    expect(roundAndAdjustTip(2543, 3000)).toBeNull(); // cents < 50
    expect(roundAndAdjustTip(2560, 2600)).toBeNull(); // rounds straight to the amount paid
  });
});

describe('coins first', () => {
  it('cancels the extra coins on both amounts', () => {
    expect(coinsFirstTip(945, 1050)?.text).toBe(
      'Take 50¢ off both amounts: €9.45 becomes €8.95 and €10.50 becomes €10.00. Counting up from €8.95 to €10.00, the change is €1.05.',
    );
  });

  it('only applies when coins were handed over', () => {
    expect(coinsFirstTip(2543, 2600)).toBeNull();
    expect(coinsFirstTip(2543, 2543)).toBeNull();
  });
});

describe('workedTips', () => {
  it('explains exact payments', () => {
    const tips = workedTips(1234, 1234);
    expect(tips).toHaveLength(1);
    expect(tips[0].text).toContain('no change is due');
  });

  it('includes every tip that applies', () => {
    expect(workedTips(995, 2050).map((t) => t.id)).toEqual(['count-up', 'round-adjust', 'coins-first']);
  });
});

describe('hintFor', () => {
  it('gives the first count-up step but not the answer', () => {
    const hint = hintFor(2543, 2600);
    expect(hint).toBe('Count up from €25.43: add 7¢ to reach €25.50. How much more to reach €26.00?');
    expect(hint).not.toContain('57');
  });

  it('uses pairs to 100 when the change is a single jump under a euro', () => {
    expect(hintFor(1691, 1700)).toBe('Look only at the cents: what do you add to 91¢ to make a whole euro?');
  });

  it('suggests rounding when the bill is just under a euro', () => {
    expect(hintFor(995, 2000)).toContain('just under €10');
    expect(hintFor(995, 2000)).not.toContain('10.05');
  });
});
