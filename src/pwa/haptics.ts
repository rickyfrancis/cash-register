/** Short vibrations on phones that support them (Android; iOS has no web vibration). */
let enabled = true;

export function setHaptics(on: boolean): void {
  enabled = on;
}

function buzz(pattern: number | number[]): void {
  if (!enabled || typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
  try {
    navigator.vibrate(pattern);
  } catch {
    // Some browsers throw when vibration is blocked; it is only decoration.
  }
}

export const haptics = {
  key: () => buzz(8),
  correct: () => buzz([18, 40, 30]),
  wrong: () => buzz(70),
  levelUp: () => buzz([20, 40, 20, 40, 60]),
};
