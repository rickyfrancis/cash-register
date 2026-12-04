# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

cash-register is a browser **game** for practising mental change calculation (euros). It is meant to feel playful, fast and cheerful: a cartoon shop, customers who react, cash graphics, a chunky till, music, sound effects, score and streaks. Keep that tone when changing the UI.

Each round a customer walks up with a bill total and hands over cash, and the player types the change due. A wrong answer gets a hint and one retry, then the calculation is shown. There are two modes: an untimed practice shift with adaptive levels, and a 60-second rush hour with a high score. First-try accuracy and response time persist in localStorage.

Stack: React 19 + TypeScript + Vite, with tests in Vitest + React Testing Library (jsdom). No image or audio assets: graphics are inline SVG and CSS, and all audio is synthesised with Web Audio. Fonts are bundled through `@fontsource`.

## Commands

- `npm run dev`: dev server
- `npm test`: run all tests once (`npm run test:watch` for watch mode)
- Single test file or test: `npx vitest run src/lib/tips.test.ts -t "count up"`
- `npm run lint`: type-check (`tsc --noEmit`)
- `npm run build`: type-check and production build to `dist/`

## Architecture

Logic is pure and lives in `src/lib` and `src/game`. React, graphics and audio sit on top.

- `src/lib/money.ts`: **all money is integer cents**. `formatEuro` (€25.43), `formatShort` (7¢ / €10 / €10.05, used in tip text), `parseAmount` (player input, where a bare integer means euros), `breakdown` (notes and coins).
- `src/lib/rounds.ts`: `LEVELS` and `generateRound(level, rng)`. Levels 1–5 go from small change, to round notes, to larger bills, to coins in the payment (exact payments start at level 4), to mixed. Pass a seeded RNG from `lib/rng.ts` (`mulberry32`) for determinism.
- `src/lib/tips.ts`: mental-math tips built from the round's amounts: `countUpTip`, `roundAndAdjustTip`, `coinsFirstTip`, `workedTips` (all that apply) and `hintFor` (a nudge that withholds the answer). Tests pin the exact strings from the spec examples.
- `src/lib/progression.ts`: adaptive practice level. Advance after 5 first-try correct answers; drop back after 3 misses in a row.
- `src/lib/scoring.ts`: points (base by level + speed bonus, times a streak multiplier at 3/6/10 in a row), rush-hour stars and praise words.
- `src/lib/stats.ts`: `RoundRecord`, `summarize`, `trend`, and rush-hour results (`isBetter` ranks by score).
- `src/lib/storage.ts`: versioned localStorage (`cash-register:v1`) holding records (last 500), progress, high score and sound settings. It validates the data and never throws.
- `src/game/gameReducer.ts`: the pure state machine. `screen` is `title` or `game`; a round goes `answering → retry → revealed`. Stats, streak and score are decided on the **first** submit only. Rush hour goes `countdown → running → finished`. Rounds are generated outside the reducer and passed in through actions.
- `src/game/useGame.ts`: wires the reducer to RNG, the clock, persistence and the rush-hour timer. `App` accepts `rng`, `now`, `timedDurationMs`, `countdownStepMs`, `practiceAutoNextMs` and `rushAutoNextMs` as props so tests can control time (tests turn the countdown and auto-advance off by default).
- `src/audio/sound.ts`: the `sound` singleton. Procedural music (a 16-bar loop whose tempo follows the mood: title, practice, rush, panic) and every sound effect. It does nothing until `unlock()` runs in a user gesture, and nothing at all without Web Audio (tests). `useGameSounds.ts` maps state changes to sounds.
- `src/components/`: `TitleScreen`, `GameScreen` (HUD, `Scene`, `Coach`, `Register`), `RushOverlays` (countdown and results), `StatsDialog`. Graphics are components too: `Customer` (a face generated from a seed, with moods), `Shop`, `Money` (notes and coins), `Penny` (the tip-giving coin), `Confetti`.
- `src/styles.css`: one stylesheet. Colours and the spring easing are CSS variables at the top; keyframes are grouped near the end; `prefers-reduced-motion` switches animation off.

After a first-try correct answer the next customer arrives automatically (quickly in rush hour, after a short pause in practice). After a miss the game waits for "Next customer" so the calculation can be read.
