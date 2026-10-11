# Mobil Ave Platform Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Mobil Ave becomes a station you walk along: a drawn platform scene behind the page, a full-height Green Line
trolley running behind the content, and (on desktop) scrolling that moves sideways bay to bay.

**Architecture:** Three new modules under `main/themes/mobil/`: `scene.js` (fixed background layer with the station
and the track), `lrv.js` + `trolley.js` (the trolley art and its runs, drawn inside the scene layer), `rail.js` (the
sideways layout: `<main>` fixed to the screen, sections side by side, the document's native vertical scroll mapped to
`main.scrollLeft` and each section's `scrollTop`). No transforms on the page's own layers, so every
`getBoundingClientRect`, IntersectionObserver and `scrollY` reader keeps working. Built behind `?rail=1`, switched on
in the last task.

**Tech Stack:** static HTML/CSS/JS ES modules, no build step. Tests: Python Playwright (`channel='chrome'`) against
`http://localhost:5173` (served by `tools/serve.py` or the user's live-reload server).

**Spec:** `docs/superpowers/specs/2026-10-04-mobil-ave-platform-design.md`

## Global Constraints

- Only the Mobil Ave world changes; no other world's look or behaviour moves (shared files get opt-in hooks only).
- No em or en dashes anywhere (copy, comments, commit messages).
- The live page is never broken: new code runs only under `?rail=1` until Task 6.
- Sideways walking only at `min-width: 1200px`; under that the page scrolls down and the scene drifts sideways.
- Trolley: Green Line look (cream body, green band along the bottom `#00843D`, black window band, rounded cab,
  destination sign), two articulated cars (`CARS = 2`, four body sections), full screen height, behind the content.
- Trolley timing: through 3200 ms at constant speed; stop chance 1 in 3 (`Math.random() < .34`); stop holds doors
  open about 4000 ms; scheduled every 40 to 80 s via `SKIN.events`; never while `.nav-chart[open]`, never on the
  contact bay, never with reduced motion.
- Content sits straight on the scene; loose text gets a pale halo (`text-shadow`), stronger while `html.mb-trolley`.
- Every effect failure is caught (`try/catch` + `console.error('mobil: ...')`), never breaks the page.

## Review Focus

1. Reload or Back mid-path: the browser restores `scrollY`; the bays must match it on first paint, not jump to bay 1.
2. Resize across 1200 px: rail mode tears down cleanly (main unfixed, scroll offsets cleared) and rebuilds.
3. Content growing after layout (FAQ answer opening, cistern result, images loading): the path must lengthen so the
   bottom of the bay is still reachable.
4. Keyboard: Space, Page Down, End, Home and Tab must walk the path; Tab into a bay off screen brings it into view.
5. Arriving with a hash (`/main/#writing`, or the chart reloading into Mobil Ave with one): land on that bay.

---

### Task 1: Test helper and the station scene

**Files:**

- Create: `tests/pw.py`, `tests/mobil_scene.py`
- Create: `main/themes/mobil/scene.js`
- Modify: `main/themes/mobil/station.js` (strip lights and flicker move onto the scene's tubes)

**Interfaces:**

- Produces `tests/pw.py`: `page(p, theme='mobil', w=1440, query='')` returns `(pg, errs)` with `/__mtime` blocked,
  `MATRIX.FX.sentinel = [99999,99999]` and `MATRIX.state.busy = true` set after load, `scroll-behavior:auto`.
- Produces `scene.js`: `mount() -> HTMLElement` (creates `.mb-scene` once, first child of `<body>`, with children
  `.mb-scene-art`, `.mb-scene-lights` (containing `.mb-tube` elements), `.mb-scene-train` (empty, the trolley's
  layer)); `setX(px: number)` (moves the art and lights sideways, `background-position-x: -px`); `trainLayer() ->
HTMLElement`; `trackY() -> number` (screen y of the rail tops, `innerHeight * .93`).
- The art is one bay as an SVG data URL, `innerWidth` wide and `innerHeight` tall, repeated on x: ceiling band with
  strip lights, mint wall of vertical tiles, two square pillars at 0 and 55% of the width, `MOBIL AVE` lettered on the
  wall (spaced capitals, no plaque), a bench, platform floor ending at 72% of the height, then dark green track bed
  with two rails at 93%. Rebuilt on resize. Colours from the reference: wall `#CFEFE4`, pillars `#9ED9C3`, track bed
  `#1F5E47` to `#0B2A20`.

- [ ] **Step 1: Write `tests/mobil_scene.py`**: loads `/main/?theme=mobil`, imports `/main/themes/mobil/scene.js`,
      calls `mount()` twice; asserts exactly one `.mb-scene`, its `background-image` starts with `url("data:image/svg`,
      `setX(300)` gives `background-position-x` `-300px`, `trainLayer()` is inside `.mb-scene`, `errs == []`; saves
      `shots/scene_1440.png` and `_375.png`.
- [ ] **Step 2: Run** `python tests/mobil_scene.py`. Expected: FAIL (module not found).
- [ ] **Step 3: Implement `scene.js`** to the interface above; make `station.js`'s `ambient()` pick tubes from
      `.mb-scene .mb-tube` and drop `strip()`, `pillars()`, `plaque()` and the lip from `dress()` only when
      `document.documentElement.classList.contains('mb-scene-on')` (so today's look still works until Task 6).
- [ ] **Step 4: Run** the test. Expected: `scene ok`, no errors. Look at both screenshots against the reference.
- [ ] **Step 5: Commit** `git commit -m "Mobil Ave: the station scene (behind ?rail=1)"`.

### Task 2: The Green Line trolley

**Files:**

- Create: `main/themes/mobil/lrv.js`, `main/themes/mobil/trolley.js`, `tests/mobil_trolley.py`
- Delete: `main/themes/mobil/cars.js`, `main/themes/mobil/express.js` (unshipped)

**Interfaces:**

- Consumes `scene.trainLayer()`, `scene.trackY()`, `station.hold(on)`.
- Produces `lrv.js`: `CAR = {W:2600, H:420, doors:[[...section 1 door centres], [...section 2]]}`;
  `lrv({lead:'l'|'r'|null, tail:'l'|'r'|null, n:number}) -> string` (SVG of one articulated car: two body sections
  joined by a dark bellows, three door pairs each, pocket-door leaves as `<g class="leaf l|r">` drawn under the body).
- Produces `trolley.js`: `run({dir?: -1|1, stop?: boolean}) -> Promise<void>`; `CARS = 2`; sets `html.mb-trolley`
  while a trolley is present; `.mb-lrv` element in the train layer, `.open` on it while the doors are open;
  exported `canRun() -> boolean` (false if running, reduced motion, hidden tab, chart open, or
  `window.MOBIL_RAIL && MOBIL_RAIL.current() === 'contact'`, or on narrow screens the section under the middle is
  `#contact`).
- Size: the trolley's box runs from 24 px below the top of the screen to `trackY() + 18` (roof near the ceiling,
  wheels on the rails); width per car `height * CAR.W / CAR.H`.

- [ ] **Step 1: Write `tests/mobil_trolley.py`**: mounts the scene, then `run({dir:-1, stop:false})` without awaiting:
      at 0.9 s `.mb-lrv` exists and its left edge moved; after 3.6 s it is gone and `html.mb-trolley` is cleared. Then
      `run({dir:1, stop:true})`: `.mb-lrv.open` exists between 5 s and 8 s, gone by 13.5 s. With a chart open
      (`THEMES.navigate()`), `canRun()` is false. `elementFromPoint` on the hero `h1` during a run returns the `h1`.
      Screenshots mid-pass and doors-open at 1440 and 375.
- [ ] **Step 2: Run** it. Expected: FAIL.
- [ ] **Step 3: Implement** `lrv.js` and `trolley.js`. Shake during a pass (900 to 2100 ms) animates only on-screen
      `main > section > .wrap` and the trolley, never `main` or `.nav` (a transform there flattens the page into one layer
      and the trolley paints over it). Stop: decelerate 3600 ms `cubic-bezier(.12,.62,.28,1)` so a middle door of the
      first car to arrive rests at the screen's centre, doors 1000 ms, hold 4000 ms, close, depart 3400 ms
      `cubic-bezier(.6,0,.9,.6)`.
- [ ] **Step 4: Run** it. Expected: all assertions pass; screenshots show cream cars with the green band behind the
      text.
- [ ] **Step 5: Commit** `git commit -m "Mobil Ave: the Green Line trolley (behind ?rail=1)"`.

### Task 3: Walking sideways

**Files:**

- Create: `main/themes/mobil/rail.js`, `tests/mobil_rail.py`
- Modify: `main/themes/mobil.js` (`mount()` loads `rail.js` after `loop.js` when `?rail=1`)

**Interfaces:**

- Consumes `scene.setX`, `scene.mount`.
- Produces `window.MOBIL_RAIL = {offsetOf(id: string) -> number, current() -> string, relayout() -> void,
destroy() -> void}` and `html.mb-rail` while active.
- Layout under `html.mb-rail`: `main` `position:fixed; inset:0; display:flex; overflow:hidden`; each
  `main > section` and the tunnel `.mb-runout` (moved into `main` as the last bay) `flex:0 0 100vw; height:100vh;
overflow:hidden`; `footer` moved into `#contact`; `<div id="mbRailSpace">` after `main` sets the document height to
  `pathLength + innerHeight`.
- The path, built from bays `b0..bn`: for each bay a sideways leg of `innerWidth` (none for the first), then a
  vertical leg of `max(0, bay.scrollHeight - innerHeight)`. On `scroll`: find the leg for `scrollY`, set
  `main.scrollLeft` (sideways legs interpolate between bays), the bay's `scrollTop` (bays already passed sit at their
  bottom, bays ahead at their top), `scene.setX(main.scrollLeft)`.
- `offsetOf(id)` is the start of that bay's vertical leg. Clicks on `a[href^="#"]` whose target is in a bay scroll to
  it; `focusin` inside a bay scrolls to `offsetOf + clamp(target top within bay - 120, 0, leg)`; a hash on load lands
  on its bay; `ResizeObserver` on every bay and `resize` call `relayout()` keeping the current bay; below 1200 px
  `destroy()` restores the normal page (and above it again, rebuilds).
- `SKIN.overHost = r => bay under the rect's centre` (Task 4 uses it).
- Below 1200 px (no rail), a passive `scroll` listener calls `scene.setX(scrollY * .5)` so the station drifts.
- The bus ticks on the platform strip (`sec._tick`) are placed at `offsetOf / pathLength`.

- [ ] **Step 1: Write `tests/mobil_rail.py`** (`?theme=mobil&rail=1`, 1440 x 900): `scrollHeight == path + 900`;
      `scrollTo(offsetOf('skills'))` puts `#skills` at `left == 0`; scrolling 300 px further raises `#skills.scrollTop`
      by 300; clicking the nav's Writing link lands `#writing` at `left == 0`; `keyboard.press('End')` shows
      `.mb-runout`; reload at `offsetOf('experience') + 50` shows `#experience` at `left == 0` with no first-frame jump;
      loading `#writing` lands on it; opening the first FAQ answer then scrolling to the end of the FAQ leg shows its
      last line; Tab from the nav brings a hero link into view; `resize` to 900 wide removes `html.mb-rail` and gives
      `main` its normal flow, back to 1440 restores it; every `.rv` in a visited bay gets `.in`; `scrollWidth == 1440`;
      no errors. At 375 wide, `html.mb-rail` is absent.
- [ ] **Step 2: Run** it. Expected: FAIL.
- [ ] **Step 3: Implement `rail.js`.**
- [ ] **Step 4: Run** it, plus `tests/mobil_scene.py` and `tests/mobil_trolley.py`. Expected: all pass.
- [ ] **Step 5: Commit** `git commit -m "Mobil Ave: walking the platform sideways (behind ?rail=1)"`.

### Task 4: The Matrix effects on the platform

**Files:**

- Modify: `main/matrix/dom.js` (`over()` honours `SKIN.overHost`)
- Modify: `main/themes/mobil.js` (effects off in rail mode where they can't work)
- Create: `tests/mobil_effects.py`

**Interfaces:**

- `over(el, r, pad)`: if `window.SKIN && SKIN.overHost` returns an element, `el` is appended to it and placed at
  `r.left - host.left + host.scrollLeft - pad`, `r.top - host.top + host.scrollTop - pad`; otherwise unchanged.
- In rail mode `SKIN.fx.chooseSwap` returns `null` (swaps model a vertical page and are off here).

- [ ] **Step 1: Write `tests/mobil_effects.py`** (rail on): for `glitch`, `crack`, `impossible`, `wrongPanel`,
      `rabbit` via `MATRIX.fire.*`: the overlay's rect overlaps its target's rect within 4 px right after it appears and
      still does after scrolling 200 px; no errors. One run without rail asserts `over()` still appends to `body`.
- [ ] **Step 2: Run** it. Expected: FAIL for the overlays (they drift).
- [ ] **Step 3: Implement** the `over()` hook and the swap switch-off. If `wrongPanel` still fails its assertion,
      wrap it to return early in rail mode the same way.
- [ ] **Step 4: Run** all `tests/mobil_*.py`. Expected: pass.
- [ ] **Step 5: Commit** `git commit -m "Matrix effects stay with their target on the Mobil Ave platform"`.

### Task 5: The new look

**Files:**

- Modify: `main/themes/mobil.css`

- [ ] **Step 1: Extend `tests/mobil_rail.py`** with a contrast check: for the hero `h1`, each section `h2` and
      `.lede`, the computed `text-shadow` is not `none` under `html.mb-scene-on`; screenshots of every bay at 1440 and
      every section at 375, and one mid-trolley at the hero.
- [ ] **Step 2: Write the styles**, all under `html.mb-scene-on`: sections transparent (no tile wall, strip, pillar,
      plaque, lip, light pool); the text halo `0 0 2px` and `0 0 14px` of `rgba(236,250,244,.95)`, doubled under
      `html.mb-trolley`; the vertical bus, chips and traces hidden under `html.mb-rail`, the platform strip `.mbus`
      shown at the top on desktop under `html.mb-rail`; `#contact` keeps its tunnel wall; `.mb-runout` as a full bay;
      the scene's `.mb-tube` lights reuse the `mb-dim`/`mb-out`/`mb-back` rules.
- [ ] **Step 3: Run** the tests and review every screenshot (text readable on the wall and over the trolley, no
      overflow, the last bay is the tunnel).
- [ ] **Step 4: Commit** `git commit -m "Mobil Ave: the platform look"`.

### Task 6: Switch over

**Files:**

- Modify: `main/themes/mobil.js` (scene, rail and trolley on by default; `SKIN.events` `train` replaced by
  `{name:'trolley', every:[40, 80], run:() => import('./mobil/trolley.js').then(m => m.canRun() && m.run())}`)
- Modify: `main/themes/mobil/train.js` (remove `pass` and `shudder`; `track()` stays)
- Modify: `main/themes/mobil/station.js` (remove `strip`, `pillars`, `plaque`, the lip; `dress()` keeps the tunnel
  mouth, the poster and the lamps)
- Modify: `main/themes/mobil.css` (remove the old tile-bay rules and the `.mb-train`/`.mb-x` rules)
- Modify: `docs/superpowers/specs/2026-10-04-mobil-ave-platform-design.md` (status: built)
- Create: `tests/worlds.py` (loads all nine worlds via `?theme=<id>`, prints `<id> ok` or the page errors, exits 1 on
  any error)

- [ ] **Step 1: Update the tests** to load without `?rail=1` and assert the new look is the default.
- [ ] **Step 2: Run** them. Expected: FAIL (still behind the flag).
- [ ] **Step 3: Make the switch** and remove the old code listed above.
- [ ] **Step 4: Run** every `tests/mobil_*.py`, `python tests/worlds.py` (all nine worlds load with no
      errors), and `MSYS_NO_PATHCONV=1 python tools/build_dist.py --strict --base /portfolio/`. Expected: all
      pass, "every local reference resolves".
- [ ] **Step 5: Commit and push** `git commit -m "Mobil Ave: the platform you walk along"`, `git push`.
