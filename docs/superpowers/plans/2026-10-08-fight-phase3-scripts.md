# Fight phase 3: Smith's film scripts, and his loop on you

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** every exchange you fight follows the film (his attacks in its order, no goal on screen), and Smith runs your
own loop on you.

**Architecture:** `smith-ai.js`'s `script(steps)` (built for the squall) drives each fighting chapter; a chapter waits
for `script_done` (or for you to finish him, where it allows that), then plays its set piece. The loop on you reuses
combat.js's states and categories with him as the one choosing.

**Tech stack:** static ES modules, three.js 0.169, Python Playwright tests against localhost:5173.

**Spec:** `docs/superpowers/specs/2026-10-08-fight-control-and-crowd-design.md` (Part B "Symmetric", Part E; build
order, phase 3). The scripts come from `docs/fight-choreography.md`.

## Global constraints

- No em or en dashes; sentence case; never "Neo" or "Mr. Anderson" on screen.
- Seeded randomness where a test needs it; core suite green after each task.

## Rulings

- The chapters keep their current set pieces (the hammer throw, the barrage, the energy ball, the throat and the
  trench) until phase 7's four fixes; only their fought parts change here.
- A script's attack the film gives as a catch or a grab (his catching your fist or shin) is thrown as the punch it
  answers (grabs are long and never blocked for you, and would stall the exchange).
- His finish on you is a knockdown, never the end: you can't be finished, only beaten on health as now.
- While a script runs, a lightning bolt doesn't start his raging flurry (the script is his part).

---

### Task 1: his loop on you

**Files:** `main/events/fight/combat.js`, `main/events/fight/smith-ai.js`, `main/events/fight/him.js` or `film.js`
(him.cats), `tests/combat.py`, `tests/film.py` (ai).

- His long attack landing on you opens you (state `open`, the `open` event, 1.2 s).
- He chooses as you do (`him.cats`): from your state, the strong next (open: Drive; off balance: Turn; spun: Lift; in
  the air: his finish, a knockdown), after a short tell.
- A dodge breaks you out of a state he put you in (the state goes, the dodge plays).
- Tests: `combat.py` (`theirs`: his long kick lands, you're open; his Drive, you're off balance; `breakout`: a dodge
  while off balance clears it and dodges; `nofinish`: his finish knocks you down, not out, your health above 0).
  `film.py ai` (`loop`: you only stand; after one of his long attacks lands, the states on you come open, off, spun,
  in that order).

### Task 2: the scripts

**Files:** `chapters/air.js`, `chapters/building.js`, `chapters/sky.js`, `chapters/crater.js`, `smith-ai.js` (bolt),
`tests/film.py`.

From the choreography: the fall (air), the fury (building), the sky, the crater exchange (counterattack), his rage.
No goal line in any of them; each waits for `script_done`, then its set piece as now.

- Tests (`film.py`): for each of ch4, ch5, ch7, ch9, ch10 the goal line never shows, and his scripted blows come in
  the chapter's order; the chapters still play through with the bot.
- Core suite; commit and push.
