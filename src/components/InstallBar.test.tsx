import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { InstallBar } from './InstallBar';

describe('InstallBar', () => {
  it('stays out of the way until the browser offers an install, then shows its dialog', async () => {
    const user = userEvent.setup();
    render(<InstallBar />);
    expect(screen.queryByRole('button', { name: /Install/ })).not.toBeInTheDocument();

    const prompt = vi.fn(() => Promise.resolve());
    const offer = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
      prompt,
      userChoice: Promise.resolve({ outcome: 'accepted' as const }),
    });
    act(() => {
      window.dispatchEvent(offer);
    });
    // The browser's own banner is held back in favour of the game's button.
    expect(offer.defaultPrevented).toBe(true);

    await user.click(screen.getByRole('button', { name: /Install/ }));
    expect(prompt).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('button', { name: /Install/ })).not.toBeInTheDocument();
  });
});
