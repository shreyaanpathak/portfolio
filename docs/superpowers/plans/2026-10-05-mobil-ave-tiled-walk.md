# Mobil Ave Tiled Walk Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Mobil Ave goes back to its original tiled look while keeping the sideways walk; the trolley runs between the
tiled wall and the content with see-through windows; every bay fits one screen; panel shuffling works sideways.

**Architecture:** The scene layer (`scene.js`) draws the tiled bay instead of the reference illustration: wall, strip
lights, pillars behind the trolley, the platform edge with alcoves in front of it. The sections lose the glass and
get their enamel plaques back (`station.js`). `rail.js` fits each bay to the screen (a per-section rail layout in
`mobil.css`, then CSS `zoom` on the bay's `.wrap` for whatever still overflows, floor 0.6). A new `limbo.js` does the
sideways shuffle. Everything new runs under `?tiled=1` until the last task switches it on and removes the glass and
the illustration.

**Tech Stack:** static HTML/CSS/JS ES modules; Python Playwright tests in `tests/` against `localhost:5173`.

**Spec:** `docs/superpowers/specs/2026-10-04-mobil-ave-platform-design.md` (Revision 2 section is binding where it
differs from the rest).

## Global Constraints

- Only Mobil Ave changes; the shared `over()` hook stays as it is.
- No em or en dashes anywhere.
- The live page stays on the current (glass) version until Task 6; new code only under `?tiled=1`.
- Desktop (min-width 1200 px): every bay fits one screen, walking is purely sideways; zoom never below 0.6.
- Phones: scroll down, tiled wall behind, original vertical swaps.
- Trolley: in front of the wall, behind the content, wheels behind the platform edge; windows see-through.
- The old tiled styles and the plaque code come back from git (`git show 4d2718f^:main/themes/mobil.css`,
  `git show 4d2718f^:main/themes/mobil/station.js`), not rewritten from memory.

## Review Focus

1. Short laptop screens (1280 x 720, 1366 x 768): bays still fit, nothing clipped, zoom stays at or above 0.6.
2. A bay's content changing after the fit (FAQ answer opening, cistern result, Experience replay): the fit is redone.
3. The shuffle while the trolley runs, or while a Matrix effect is on the bay: neither breaks the other.
4. Resizing across 1200 px with a zoomed bay: the zoom is cleared on the normal page.
5. The tunnel bay and the contact bay: no trolley, no shuffle, no plaque on the tunnel.

---

### Task 1: The tiled scene

**Files:** Modify `main/themes/mobil/scene.js`, `main/themes/mobil.css`, `tests/mobil_scene.py`

**Interfaces:**

- Produces: `scene.mount()` reads `html.mb-tiled` (set by `mobil.js` under `?tiled=1`, Task 6 makes it permanent) and
  draws the tiled bay: `.mb-scene-art` = tile wall (`mobil/tex/tile.webp` at 512 px, the old `--wall` light
  gradient), the strip-light housing at `top: 92px` (below the nav and the platform strip) with three `.mb-tube` per
  bay, a tiled pillar at each bay's edge (x = 0 and x = W, width `clamp(48px, 4vw, 72px)`), all moving with `setX`.
  `.mb-scene-front` = the old lip (cream line, worn edge, alcove row) as the bottom 44 px of the screen.
  `trackY()` = `innerHeight - 16`; `frontY()` = `innerHeight - 44`.
- [ ] Step 1: extend `tests/mobil_scene.py` for `?tiled=1`: art background includes `tile.webp`; 3 or more
      `.mb-tube` visible; `.mb-scene-front` top within 1 px of `innerHeight - 44`; `trackY() == innerHeight - 16`;
      screenshots `scene_tiled_1440`, `_375`.
- [ ] Step 2: run, expect FAIL. Step 3: implement. Step 4: run, expect pass; compare the screenshot with the first
      picture sent to Shrey (`scratchpad/shots/mobil_1440_experience.png`). Step 5: commit
      `"Mobil Ave: the tiled wall as the scene (behind ?tiled=1)"`.

### Task 2: See-through trolley windows

**Files:** Modify `main/themes/mobil/lrv.js`, `tests/mobil_trolley.py`

**Interfaces:**

- `lrv()`: the lit inside is drawn only behind the door openings; the window band is a frame with holes (evenodd)
  around each pane; panes are `<rect class="pane">` with fill `#1B2A24` at `fill-opacity .22` plus a diagonal
  reflection stroke. Nothing opaque sits behind a pane.
- [ ] Step 1: add to `tests/mobil_trolley.py`: during a stop, `elementFromPoint` (pointer events on, page UI hidden)
      at the centre of a `.pane` outside the doors returns the pane, and with panes hidden returns scene art (not a
      trolley element); every `.pane` has `fill-opacity <= .3`.
- [ ] Steps 2 to 5: run (FAIL), implement, run (pass, look at `trolley_open_1440`), commit
      `"Mobil Ave: the trolley's windows are see-through"`.

### Task 3: Plaques back, no glass

**Files:** Modify `main/themes/mobil/station.js`, `main/themes/mobil.css`, `tests/mobil_rail.py`

**Interfaces:**

- `station.dress()` under `html.mb-tiled` adds the enamel plaque to every section but the contact (restored
  `plaque()` from git); the restored `.mb-plaque` rules; under `html.mb-tiled` the glass rules don't apply.
- [ ] Step 1: `tests/mobil_rail.py` LOOK for `?tiled=1`: no `.wrap` with a backdrop filter; one `.mb-plaque` per
      section except `#contact`; sections' own backgrounds none (the wall is the scene).
- [ ] Steps 2 to 5: run (FAIL), implement, run (pass, review bay screenshots), commit
      `"Mobil Ave: the plaques are back, no glass (behind ?tiled=1)"`.

### Task 4: Every bay fits one screen

**Files:** Modify `main/themes/mobil/rail.js`, `main/themes/mobil.css`; Create `tests/mobil_fit.py`

**Interfaces:**

- `rail.js fit(bay)`: clears the bay `.wrap`'s zoom, measures, sets `zoom = max(.6, min(1, available / height))`
  where available is `bay.clientHeight - top padding - 44` (the platform edge); runs in `measure()` before the legs
  are computed and on every ResizeObserver change; `destroy()` clears every zoom.
- Rail layouts in `mobil.css` under `html.mb-rail` (each a decision, tuned by the test's zoom readout):
  hero two columns as now with the latency board beside the lede; Projects cards in one row of three; Experience a
  horizontal timeline (records left to right, the line across the top, the poster beside the intro); Skills the
  lookup left and the cistern right; Writing the line map left and the memory panel right; FAQ questions in two
  columns, the KV pool beside them; Right now (SIMD) the program and the lanes side by side.
- [ ] Step 1: `tests/mobil_fit.py` (`?tiled=1`) at 1440 x 900, 1920 x 1080, 1366 x 768 and 1280 x 720: every
      `MOBIL_RAIL` vertical leg is 0; every bay's zoom is at least .6 (print each zoom); after opening an FAQ answer the
      FAQ bay still has leg 0; at 900 wide no `.wrap` has a zoom; screenshots of every bay at 1440 and 1280 x 720.
- [ ] Steps 2 to 5: run (FAIL), implement, run (pass; review every screenshot; any bay under .75 at 1440 x 900 gets
      its rail layout reworked), commit `"Mobil Ave: every bay fits one screen"`.

### Task 5: Shuffling sideways

**Files:** Create `main/themes/mobil/limbo.js`, `tests/mobil_limbo.py`; Modify `main/themes/mobil.js`

**Interfaces:**

- `limbo.js`: `arm()` listens to the walk; when a sideways leg into bay `i` starts (forward), `i >= 2`, no shuffle in
  the last 60 s, not the contact or tunnel bay, no trolley running, `!MATRIX.state.busy`, and `Math.random() < .25`,
  it covers bay `i` with `.mb-limbo-bay`: an inert copy (`MATRIX.api.inertClone`) of a bay already passed, absolutely
  over bay `i`, whose `.mb-name` letters slide to LIMBO (fx.js `rearrange`). When `MOBIL_RAIL.current()` is no longer
  bay `i`, or 8 s after arriving, the copy flickers out (300 ms). `MOBIL.fire.limbo()` forces the next one.
  On phones nothing changes (the original swaps run).
- [ ] Step 1: `tests/mobil_limbo.py`: `MOBIL.fire.limbo()`, walk into bay 3: a `.mb-limbo-bay` covers it, its
      plaque's name reads LIMBO, its copy is of an earlier bay (its plaque says a lower platform number); walk on: gone;
      no errors.
- [ ] Steps 2 to 5: run (FAIL), implement, run (pass), commit `"Mobil Ave: panel shuffling, sideways"`.

### Task 6: Switch over

**Files:** Modify `main/themes/mobil.js`, `scene.js`, `mobil.css`, `station.js`, the tests, the spec (status)

- [ ] Step 1: tests drop `?tiled=1` and assert the tiled look is the default.
- [ ] Step 2: run, expect FAIL.
- [ ] Step 3: `html.mb-tiled` always; remove the illustration code from `scene.js`, the glass rules, and the flag.
- [ ] Step 4: run every `tests/mobil_*.py`, `tests/worlds.py`, `MSYS_NO_PATHCONV=1 python tools/build_dist.py
--strict --base /portfolio/`. Expected: all pass.
- [ ] Step 5: commit `"Mobil Ave: the tiled platform, walked sideways"` and push.
