import { describe, expect, it } from 'vitest';
import { addUpTip, coinsFirstTip, countUpSteps, countUpTip, hintFor, roundAndAdjustTip, sumText, workedTips } from './tips';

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

describe('adding up an order', () => {
  it('adds the euros first, then the cents', () => {
    expect(addUpTip([2100, 350, 840]).text).toBe(
      'Add the euros first: 21 + 3 + 8 = 32. Then the cents: 50¢ + 40¢ = 90¢. The total is €32.90.',
    );
  });

  it('carries cents that add up to more than a euro', () => {
    expect(addUpTip([649, 699]).text).toBe(
      'Add the euros first: 6 + 6 = 12. Then the cents: 49¢ + 99¢ = 148¢, which is €1.48. The total is €13.48.',
    );
  });

  it('copes with lines under a euro and lines without cents', () => {
    expect(addUpTip([90, 45]).text).toBe('Add the cents: 90¢ + 45¢ = 135¢, which is €1.35. The total is €1.35.');
    expect(addUpTip([700, 345]).text).toBe('Add the euros first: 7 + 3 = 10. Then add the 45¢. The total is €10.45.');
    expect(addUpTip([90, 1050]).text).toBe('Start with the euros: 10. Then the cents: 90¢ + 50¢ = 140¢, which is €1.40. The total is €11.40.');
  });

  it('writes the order out as a sum', () => {
    expect(sumText([2100, 350, 840])).toBe('€21.00 + €3.50 + €8.40');
  });

  it('puts the adding-up tip first when the receipt showed no total', () => {
    expect(workedTips(3290, 4000, [2100, 350, 840]).map((t) => t.id)).toEqual(['add-up', 'count-up', 'round-adjust']);
    expect(workedTips(1348, 1348, [649, 699]).map((t) => t.id)).toEqual(['add-up', 'exact']);
    expect(workedTips(3290, 4000).map((t) => t.id)).not.toContain('add-up');
  });

  it('hints at the adding up without giving the total or the change away', () => {
    const hint = hintFor(3290, 4000, [2100, 350, 840]);
    expect(hint).toBe('Add up the order first: €21.00 + €3.50 + €8.40. Then count up from your total to €40.00.');
    expect(hint).not.toContain('32.90');
    expect(hint).not.toContain('7.10');
    expect(hintFor(1348, 1348, [649, 699])).toBe(
      'Add up the order first: €6.49 + €6.99. Then compare your total with the €13.48 they paid.',
    );
  });
});
