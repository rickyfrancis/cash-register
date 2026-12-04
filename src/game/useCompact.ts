import { useEffect, useState } from 'react';

/** Must match the "compact" media query in styles.css. */
export const COMPACT_QUERY = '(max-width: 760px), (max-height: 560px)';

const query = () => (typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? window.matchMedia(COMPACT_QUERY) : null);

/** True on phone-sized screens, where the game fills the screen exactly and the result card covers the keypad. */
export function useCompact(): boolean {
  const [compact, setCompact] = useState(() => query()?.matches ?? false);
  useEffect(() => {
    const mq = query();
    if (!mq) return;
    const onChange = () => setCompact(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return compact;
}
