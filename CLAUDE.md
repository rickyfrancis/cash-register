# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

cash-register is a browser **game** for practising mental change calculation (euros). It is meant to feel playful, fast and cheerful: a cartoon shop, customers who react, cash graphics, a chunky till, music, sound effects, score and streaks. Keep that tone when changing the UI.

The shop is a German snack bar. Each round a customer orders food (pizza, Brötchen, wings, set menus…), the receipt lists the order, the customer hands over cash, and the player types the change due. At levels 1–3 the receipt shows the total; from level 4 it does not, and the player adds the order up first. A wrong answer gets a hint and one retry, then the calculation is shown. There are two modes: an untimed practice shift with adaptive levels, and a 60-second rush hour with a high score. First-try accuracy and response time persist in localStorage.

Stack: React 19 + TypeScript + Vite, with tests in Vitest + React Testing Library (jsdom). Graphics are inline SVG and CSS, and all audio is synthesised with Web Audio; the only image files are the app icons in `public/`. Fonts are bundled through `@fontsource`.

It is an installable PWA (`vite-plugin-pwa`): it works offline and is meant to be played from a phone's home screen like a native game.

## Commands

- `npm run dev`: dev server
- `npm test`: run all tests once (`npm run test:watch` for watch mode)
- Single test file or test: `npx vitest run src/lib/tips.test.ts -t "count up"`
- `npm run lint`: type-check (`tsc --noEmit`)
- `npm run build`: type-check and production build to `dist/`

## Architecture

Logic is pure and lives in `src/lib` and `src/game`. React, graphics and audio sit on top.

- `src/lib/money.ts`: **all money is integer cents**. `formatEuro` (€25.43), `formatShort` (7¢ / €10 / €10.05, used in tip text), `parseAmount` (player input, where a bare integer means euros), `breakdown` (notes and coins).
- `src/lib/menu.ts`: `MENU`, the shop's items with realistic German prices in cents, a category, an icon and a `maxQty`. Set menus carry `includes`. Names are English with German touches and at most 16 characters, so a receipt line fits a phone. `OrderLine` is item × quantity.
- `src/lib/rounds.ts`: `LEVELS` and `generateRound(level, rng)`. A round is an order plus a payment: `generateOrder` draws menu items until the total suits the kind of payment (`ORDERS` gives each kind its line count, quantities and price range; whole-euro totals are rejected), then `PAYMENTS` decides what the customer hands over. Levels 1–5 go from small change, to round notes, to big orders, to adding up the order yourself with coins in the payment (exact payments start at level 4), to mixed. `totalHidden` is true from `HIDDEN_TOTAL_FROM` (level 4): those orders have 2–3 lines. Pass a seeded RNG from `lib/rng.ts` (`mulberry32`) for determinism.
- `src/lib/tips.ts`: mental-math tips built from the round's amounts: `countUpTip`, `roundAndAdjustTip`, `coinsFirstTip`, `addUpTip` (euros first, then cents), `workedTips` (all that apply) and `hintFor` (a nudge that withholds the answer). Pass the order's line totals to `workedTips`/`hintFor` when the total was hidden: the hint then must not reveal the total either. Tests pin the exact strings from the spec examples.
- `src/lib/progression.ts`: adaptive practice level. Advance after 5 first-try correct answers; drop back after 3 misses in a row.
- `src/lib/scoring.ts`: points (base by level + speed bonus, times a streak multiplier at 3/6/10 in a row), rush-hour stars and praise words. Rounds with a hidden total get extra thinking time before the speed bonus drops (`addUpAllowanceMs` in `rounds.ts`, `paceMs` in the reducer).
- `src/lib/stats.ts`: `RoundRecord`, `summarize`, `trend`, and rush-hour results (`isBetter` ranks by score).
- `src/lib/storage.ts`: versioned localStorage (`cash-register:v1`) holding records (last 500), progress, high score and sound settings. It validates the data and never throws.
- `src/game/gameReducer.ts`: the pure state machine. `screen` is `title` or `game`; a round goes `answering → retry → revealed`. Stats, streak and score are decided on the **first** submit only. Rush hour goes `countdown → running → finished`. Rounds are generated outside the reducer and passed in through actions.
- `src/game/useGame.ts`: wires the reducer to RNG, the clock, persistence and the rush-hour timer. `App` accepts `rng`, `now`, `timedDurationMs`, `countdownStepMs`, `practiceAutoNextMs` and `rushAutoNextMs` as props so tests can control time (tests turn the countdown and auto-advance off by default).
- `src/audio/sound.ts`: the `sound` singleton. Procedural music (a 16-bar loop whose tempo follows the mood: title, practice, rush, panic) and every sound effect. It does nothing until `unlock()` runs in a user gesture, and nothing at all without Web Audio (tests). `useGameSounds.ts` maps state changes to sounds.
- `src/components/`: `TitleScreen`, `GameScreen` (HUD, `Scene`, `Coach`, `Register`), `RushOverlays` (countdown and results), `StatsDialog`. Graphics are components too: `Customer` (a face generated from a seed, with moods), `Shop`, `Money` (notes and coins), `Food` (one drawing per `FoodIcon`, tinted per item), `Penny` (the tip-giving coin), `Confetti`. `Scene` holds the `Receipt` (order lines, and the total or "€ ?") and, on wide screens, the food waiting on the counter.
- `src/styles.css`: one stylesheet. Colours and the spring easing are CSS variables at the top; keyframes are grouped near the end; `prefers-reduced-motion` switches animation off. Hover effects sit inside `@media (hover: hover)` so they do not stick after a tap.
- `src/pwa/pwa.ts`: registers the service worker and tracks install/update state (`usePwa`, `promptInstall`, `updateNow`); `InstallBar` shows it on the title screen. `src/pwa/haptics.ts`: short vibrations, switched off with the sound effects.

## Phone layout

On phones the game must fit the screen exactly, with nothing to scroll. Check any UI change at phone sizes (320×568 up to 430×932, and landscape) as well as on desktop.

- The "compact" media query `(max-width: 760px), (max-height: 560px)` in `styles.css` turns `.game` into one grid filling `100dvh` (HUD, rush clock, shop, Penny, till), padded by `env(safe-area-inset-*)`. The shop takes the leftover height; the till sizes its keys from `dvh`. In landscape the till runs down the right-hand side. `COMPACT_QUERY` in `src/game/useCompact.ts` must stay the same query.
- `.scene` is a size container named `scene`: inside it, sizes use `cqw`/`cqh` so the shop scales to whatever space it gets. The title screen is a container named `title`, and drops its extras (card pictures, Penny, descriptions, tagline) as the usable height shrinks.
- `ResultPanel` (calculation, tips, "Next customer") renders under Penny's words on roomy screens, and as a sheet over the till on compact ones (`useCompact` in `GameScreen` picks). On compact screens the stats and sound buttons fold behind the HUD's menu button.

## PWA and deployment

- The manifest and Workbox config are in `vite.config.ts`. `registerType: 'prompt'`: a new version waits until the player taps "Update now" on the title screen or closes the app, so a run is never reloaded mid-game. Everything in the build is precached; a new file type needs adding to `workbox.globPatterns`.
- Manifest shortcuts open `/?mode=practice` and `/?mode=rush`; `App` reads the parameter once on launch.
- App icons in `public/` are rendered by `scripts/make-icons.mjs` (the artwork is the SVG in that script).
- `Dockerfile` builds the site and serves it with nginx using `nginx.conf`: `sw.js` and the page are never cached, hashed `/assets/` are cached for good.

After a first-try correct answer the next customer arrives automatically (quickly in rush hour, after a short pause in practice). After a miss the game waits for "Next customer" so the calculation can be read.
