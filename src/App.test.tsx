import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import type { GameOptions } from './game/useGame';
import { MENU } from './lib/menu';
import { parseAmount } from './lib/money';
import { mulberry32 } from './lib/rng';
import { loadState } from './lib/storage';

const euros = (cents: number) => (cents / 100).toFixed(2);

/** Auto-advance and the rush-hour countdown are off unless a test asks for them. */
const renderApp = (seed: number, options: GameOptions = {}) =>
  render(<App rng={mulberry32(seed)} practiceAutoNextMs={0} countdownStepMs={0} {...options} />);

/** The receipt's lines as [quantity, name, line total in cents]. */
function orderLines() {
  return within(screen.getByRole('list', { name: 'Order' }))
    .getAllByRole('listitem')
    .map((li) => {
      const qty = parseInt(li.querySelector('.ticket__qty')!.textContent!, 10);
      const name = li.querySelector('.ticket__name')!.firstChild!.textContent!;
      const total = parseAmount(within(li).getByTestId('line-total').textContent!)!;
      return { qty, name, total };
    });
}

/** Reads the round off the screen. When the receipt has no total, the lines are added up as the player would. */
function currentRound() {
  const shown = screen.queryByTestId('bill');
  const bill = shown ? parseAmount(shown.textContent!)! : orderLines().reduce((sum, line) => sum + line.total, 0);
  const paid = parseAmount(screen.getByTestId('paid').textContent!)!;
  return { bill, paid, change: paid - bill };
}

const openShop = (user: ReturnType<typeof userEvent.setup>) => user.click(screen.getByRole('button', { name: /Open the shop/ }));
const answer = (user: ReturnType<typeof userEvent.setup>, cents: number) =>
  user.type(screen.getByLabelText(/change due/i), `${euros(cents)}{Enter}`);

async function openStats(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: 'Stats' }));
  const dialog = within(screen.getByRole('dialog', { name: 'Your stats' }));
  return (label: string) => within(dialog.getByRole('row', { name: new RegExp(`^${label}`) })).getAllByRole('cell');
}

describe('App', () => {
  it('starts on the title screen with both modes on offer', () => {
    renderApp(1);
    expect(screen.getByRole('heading', { name: 'Cash Register' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Open the shop/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Start the rush/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Level 2: Round notes (locked)' })).toBeDisabled();
  });

  it('plays a round: wrong answer → hint and retry → calculation → next customer', async () => {
    const user = userEvent.setup();
    renderApp(1);
    await openShop(user);

    const { bill, paid, change } = currentRound();
    expect(paid % 100).toBe(0); // level 1: next whole euro
    expect(change).toBeLessThan(100);
    expect(screen.getByLabelText('Change due')).toHaveFocus();

    // Wrong answer
    await answer(user, change + 10);
    expect(screen.getByText(/Not quite/)).toBeInTheDocument();
    expect(screen.getByText(/too high/)).toBeInTheDocument();
    expect(screen.getByText(/Count up from|just under|Look only at the cents|small jumps/)).toBeInTheDocument();

    // Retry, correct
    await user.type(screen.getByLabelText('Try again: change due'), `${euros(change)}{Enter}`);
    expect(screen.getByText('Got it on the retry.')).toBeInTheDocument();
    expect(screen.getByLabelText('Calculation')).toHaveTextContent(`€${euros(paid)} − €${euros(bill)} = €${euros(change)}`);
    expect(screen.getByRole('heading', { name: 'Count up to the amount paid' })).toBeInTheDocument();
    expect(screen.getByLabelText('Score 25')).toBeInTheDocument();
    expect(screen.getByLabelText('First-try accuracy 0%')).toBeInTheDocument();

    // Enter moves to the next customer
    expect(screen.getByRole('button', { name: /Next customer/ })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(screen.getByLabelText('Change due')).toHaveFocus();
    expect(screen.queryByText(/Not quite/)).not.toBeInTheDocument();
  });

  it('scores a first-try answer, builds a streak and shows the worked tips', async () => {
    const user = userEvent.setup();
    let clock = 0;
    renderApp(8, { now: () => clock });
    await openShop(user);
    clock = 4000;
    await answer(user, currentRound().change);
    expect(screen.getByLabelText('Score 150')).toBeInTheDocument();
    expect(screen.getByLabelText('Streak 1')).toBeInTheDocument();
    expect(screen.getByLabelText('First-try accuracy 100%')).toBeInTheDocument();
    expect(screen.getByLabelText('Average response 4.0s')).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'Mental math tips' })).toBeInTheDocument();
  });

  it('works with the on-screen keypad', async () => {
    const user = userEvent.setup();
    renderApp(9);
    await openShop(user);
    const { change } = currentRound();
    const keypad = within(screen.getByRole('region', { name: 'Cash register' }));
    for (const ch of euros(change)) {
      await user.click(keypad.getByRole('button', { name: ch === '.' ? 'Decimal point' : ch }));
    }
    expect(screen.getByLabelText('Change due')).toHaveValue(euros(change));
    await user.click(keypad.getByRole('button', { name: 'Delete' }));
    await user.click(keypad.getByRole('button', { name: euros(change).at(-1)! }));
    await user.click(keypad.getByRole('button', { name: 'Check' }));
    expect(screen.getByLabelText('Streak 1')).toBeInTheDocument();
  });

  it('rejects input that is not an amount without counting an attempt', async () => {
    const user = userEvent.setup();
    renderApp(2);
    await openShop(user);
    await user.type(screen.getByLabelText('Change due'), 'abc{Enter}');
    expect(screen.getByText(/Type an amount in euros/)).toBeInTheDocument();
    expect(screen.getByLabelText('Change due')).toBeInTheDocument();
    expect(screen.getByLabelText('First-try accuracy –')).toBeInTheDocument();
  });

  it('shows a tip with the answer withheld', async () => {
    const user = userEvent.setup();
    renderApp(3);
    await openShop(user);
    const { change } = currentRound();
    await user.click(screen.getByRole('button', { name: 'Show a tip' }));
    const tip = screen.getByText('Tip').parentElement!;
    expect(tip.textContent).not.toContain(`${change}¢`);
  });

  it('brings the next customer by itself after a first-try correct answer', async () => {
    const user = userEvent.setup();
    renderApp(10, { practiceAutoNextMs: 40 });
    await openShop(user);
    const first = currentRound();
    await answer(user, first.change);
    await waitFor(() => expect(screen.getByLabelText('Change due')).toBeEnabled());
    expect(screen.getByLabelText('Streak 1')).toBeInTheDocument();
  });

  it('levels up after five first-try correct answers and persists progress across reloads', async () => {
    const user = userEvent.setup();
    const { unmount } = renderApp(4);
    await openShop(user);
    for (let i = 0; i < 5; i++) {
      await answer(user, currentRound().change);
      if (i < 4) await user.click(screen.getByRole('button', { name: /Next customer/ }));
    }
    expect(screen.getByText(/Level up! Next: level 2, Round notes/)).toBeInTheDocument();
    expect(screen.getByLabelText('Streak 5')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Next customer/ }));
    expect(currentRound().paid % 500).toBe(0); // level 2: round notes

    unmount();
    renderApp(5);
    expect(screen.getByText(/Level 2: Round notes/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Level 2: Round notes' })).toHaveAttribute('aria-current', 'step');
    const row = await openStats(user);
    expect(row('Rounds')[1]).toHaveTextContent('5');
    expect(row('First-try accuracy')[1]).toHaveTextContent('100%');
  });

  it('lets the player go back to an unlocked level', async () => {
    const user = userEvent.setup();
    localStorage.setItem(
      'cash-register:v1',
      JSON.stringify({ records: [], progress: { level: 3, maxLevel: 3, correctAtLevel: 0, missStreak: 0 }, bestTimed: null }),
    );
    renderApp(6);
    await user.click(screen.getByRole('button', { name: 'Level 1: Small change' }));
    await openShop(user);
    expect(currentRound().change).toBeLessThan(100);
  });

  it('runs rush hour: countdown, auto-advance, results and a high score', async () => {
    const user = userEvent.setup();
    let clock = 0;
    renderApp(6, { now: () => clock, timedDurationMs: 60_000, rushAutoNextMs: 20 });

    await user.click(screen.getByRole('button', { name: /Start the rush/ }));
    expect(screen.getByRole('progressbar', { name: 'Time left' })).toBeInTheDocument();

    clock = 3000;
    const first = currentRound();
    await answer(user, first.change);
    expect(screen.getByLabelText('Score 163')).toBeInTheDocument();

    // The next customer arrives without pressing anything.
    await waitFor(() => expect(screen.getByLabelText('Change due')).toBeEnabled());

    clock = 61_000;
    expect(await screen.findByRole('heading', { name: 'New high score!' })).toBeInTheDocument();
    const results = within(screen.getByRole('dialog'));
    expect(results.getByLabelText('Score 163')).toBeInTheDocument();
    expect(results.getByLabelText('0 out of 3 stars')).toBeInTheDocument();
    expect(within(results.getByLabelText('This run')).getByText('1/1')).toBeInTheDocument();
    expect(within(results.getByLabelText('This run')).getByText('3.0s')).toBeInTheDocument();

    await user.click(results.getByRole('button', { name: 'Home' }));
    expect(screen.getByText('163')).toBeInTheDocument(); // high score on the title screen
    expect(loadState().bestTimed).toMatchObject({ score: 163, firstTryCorrect: 1 });
  });

  it('remembers the music and sound settings', async () => {
    const user = userEvent.setup();
    const { unmount } = renderApp(7);
    const music = screen.getByRole('button', { name: 'Music' });
    expect(music).toHaveAttribute('aria-pressed', 'true');
    await user.click(music);
    expect(music).toHaveAttribute('aria-pressed', 'false');
    unmount();
    renderApp(7);
    expect(screen.getByRole('button', { name: 'Music' })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('button', { name: 'Sound effects' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('resets stats after confirmation', async () => {
    const user = userEvent.setup();
    renderApp(7);
    await openShop(user);
    await answer(user, currentRound().change);
    const row = await openStats(user);
    expect(row('Rounds')[1]).toHaveTextContent('1');
    await user.click(screen.getByRole('button', { name: 'Reset stats' }));
    await user.click(screen.getByRole('button', { name: 'Yes, reset' }));
    expect(row('Rounds')[1]).toHaveTextContent('0');
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  describe('orders', () => {
    const startAt = (level: number) =>
      localStorage.setItem(
        'cash-register:v1',
        JSON.stringify({ records: [], progress: { level, maxLevel: level, correctAtLevel: 0, missStreak: 0 }, bestTimed: null }),
      );

    it('shows what the customer ordered, with prices that add up to the total', async () => {
      const user = userEvent.setup();
      startAt(3);
      renderApp(12);
      await openShop(user);

      const lines = orderLines();
      expect(lines.length).toBeGreaterThanOrEqual(2);
      for (const line of lines) {
        const item = MENU.find((m) => m.name === line.name)!;
        expect(item).toBeDefined();
        expect(line.total).toBe(item.price * line.qty);
      }
      const total = parseAmount(screen.getByTestId('bill').textContent!)!;
      expect(lines.reduce((sum, line) => sum + line.total, 0)).toBe(total);
    });

    it('from level 4 hides the total until the round is over, and coaches the adding up', async () => {
      const user = userEvent.setup();
      startAt(4);
      renderApp(21);
      await openShop(user);

      expect(screen.queryByTestId('bill')).not.toBeInTheDocument();
      expect(screen.getByLabelText('Not shown: add up the order')).toBeInTheDocument();
      expect(screen.getByText('Add it up! What’s the change?')).toBeInTheDocument();
      const round = currentRound();

      // A wrong answer gets a hint that names the prices to add, but not their total.
      await answer(user, round.change + 100);
      const hint = screen.getByText(/Add up the order first:/);
      expect(hint).not.toHaveTextContent(euros(round.bill));
      expect(screen.queryByTestId('bill')).not.toBeInTheDocument();

      // Once the round is over the total and the sum are shown.
      await answer(user, round.change);
      expect(screen.getByTestId('bill')).toHaveTextContent(euros(round.bill));
      expect(screen.getByLabelText('Order total')).toHaveTextContent(`= €${euros(round.bill)}`);
      expect(screen.getByRole('heading', { name: 'Add up the order' })).toBeInTheDocument();
    });
  });

  describe('as an installed app', () => {
    afterEach(() => {
      vi.unstubAllGlobals();
      window.history.replaceState(null, '', '/');
    });

    it('opens straight into rush hour from the home-screen shortcut', async () => {
      window.history.replaceState(null, '', '/?mode=rush');
      renderApp(4, { rushAutoNextMs: 0 });

      expect(await screen.findByRole('progressbar', { name: 'Time left' })).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /Open the shop/ })).not.toBeInTheDocument();
      // The shortcut is used once: going home and reloading must not start another run.
      expect(window.location.search).toBe('');
    });

    it('opens straight into practice from the home-screen shortcut', () => {
      window.history.replaceState(null, '', '/?mode=practice');
      renderApp(4);
      expect(screen.getByLabelText(/change due/i)).toBeInTheDocument();
    });

    it('on a phone, shows the result over the till and moves on from there', async () => {
      // Phone-sized screen: the compact layout is chosen by a media query.
      vi.stubGlobal('matchMedia', (query: string) => ({
        matches: query.includes('max-width: 760px'),
        media: query,
        addEventListener: () => {},
        removeEventListener: () => {},
      }));
      const user = userEvent.setup();
      renderApp(7);
      await openShop(user);
      const first = currentRound();

      await answer(user, first.change + 100);
      await answer(user, first.change + 200);

      const till = screen.getByRole('region', { name: 'Cash register' });
      const result = within(till).getByRole('group', { name: 'Result' });
      expect(within(result).getByLabelText('Calculation')).toHaveTextContent(euros(first.change));
      expect(within(screen.getByRole('region', { name: "Penny's notes" })).queryByLabelText('Calculation')).not.toBeInTheDocument();

      await user.click(within(result).getByRole('button', { name: /Next customer/ }));
      expect(screen.queryByRole('group', { name: 'Result' })).not.toBeInTheDocument();
      expect(screen.getByLabelText(/change due/i)).toHaveValue('');
    });
  });
});
