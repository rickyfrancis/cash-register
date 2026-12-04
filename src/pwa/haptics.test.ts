import { afterEach, describe, expect, it, vi } from 'vitest';
import { haptics, setHaptics } from './haptics';

describe('haptics', () => {
  afterEach(() => {
    setHaptics(true);
    Reflect.deleteProperty(navigator, 'vibrate');
  });

  it('does nothing on devices that cannot vibrate', () => {
    expect(() => haptics.correct()).not.toThrow();
  });

  it('buzzes on phones that can, and stays still when sound effects are off', () => {
    const vibrate = vi.fn();
    Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true });

    haptics.key();
    expect(vibrate).toHaveBeenCalledWith(8);

    setHaptics(false);
    haptics.wrong();
    expect(vibrate).toHaveBeenCalledTimes(1);
  });

  it('ignores a browser that refuses to vibrate', () => {
    Object.defineProperty(navigator, 'vibrate', {
      value: () => {
        throw new Error('blocked');
      },
      configurable: true,
    });
    expect(() => haptics.levelUp()).not.toThrow();
  });
});
