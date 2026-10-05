# The Remaining Work Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Everything in the 2026-10-05 spec: quick fixes, Mobil Ave polish, main-page features, the Architect's
room, entrance transitions, the Machine City and Agent Smith worlds, and the events (takeover, 3D siege, mainframe,
3D fight and surge), plus the sound-effects list and the model download list.

**Architecture:** Static ES modules, no build step. Each new piece is its own module next to what it belongs to
(`main/page/`, `main/matrix/`, `main/themes/<world>/`, `main/events/`, `resume/`). Every task is test-first with a
Python Playwright script in `tests/`; the live page switches to new code only when its task's tests pass.

**Tech Stack:** HTML/CSS/JS, three.js r0.169 (import map), Python Playwright (`channel='chrome'`).

**Spec:** `docs/superpowers/specs/2026-10-05-remaining-work.md` (wins over the older specs where they differ).

## Global Constraints

- No em or en dashes anywhere. "Shreyaan Pathak" everywhere. Modular files. The live page is never broken.
- Every task: its test fails first, then passes; screenshots at 1440 x 900 and 375 x 812 reviewed; `tests/worlds.py`
  green; pushed when done.
- 3D: three.js only; PBR materials; textures from Poly Haven / ambientCG (CC0) downloaded into the world's folder at
  1K or 2K as `.webp` or `.jpg`; nothing low-poly; target 50+ fps at 1440 x 900 on this machine's Chrome.
- Siege is desktop only (min-width 1000 px and a fine pointer); phones get a message and skip it.
- State: `STATE.story` holds the story (`smith.act`, `siege`, `mainframe`, `shotOnce`); `STATE.forget()` clears it.

## Review Focus

1. A reload in the middle of any event: the story resumes at the right act, nothing is stuck half-infected.
2. Reduced motion: every transition and event still completes (shortened), nothing waits forever.
3. Travelling during the takeover: infected worlds stay infected, Mobil Ave, Last City and 01 never are.
4. WebGL unavailable or a slow GPU: the 3D events fall back to a message and still let the story continue.
5. Tabs in the background: timers don't pile up (no ten trolleys, no burst of Sentinels when you come back).

---

### Group 1: quick fixes

**Task 1.1 Copy and footer.** `main/index.html`, `shared/data.js`, `terminal/index.html`, `resume/index.html`,
`intro/*`, `simulation/index.html`, `404.html`: "Shrey Pathak" → "Shreyaan Pathak" (not the email); the main page's
footer element removed. Test `tests/quick.py`: no page's text or `<title>` contains "Shrey Pathak" or "Shrey "
followed by a non-"a" letter; `body > footer` absent on `main/`.

**Task 1.2 Intro isolation.** The intro shows the main page in a hidden frame; a frame must never apply the current
world. Fix in `main/index.html`'s head bootstrap: when `window.top !== window`, use the default world and no theme
script hooks. Test: with `themes.v1` current `fields`, load `intro/`, the frame's `<html>` has no world stylesheet but
the default (and the wake-up screenshot shows no red).

**Task 1.3 Packet highlight.** `main/page/bus.js`: on every packet arrival (the first included) the target component
gets `.rx`, and only it: the element named in `TARGET` if it has a box (border or background), else its section's
`h2`. Test: fire arrivals for each section; exactly one element per arrival carries `.rx`, it is the expected one,
and the first arrival lights it.

**Task 1.4 No one-at-a-time rule.** `main/matrix/main.js` `every()`: effects no longer wait on `mx.busy`; each runs
on its own schedule (a given effect never overlaps itself). Keep `mx.busy` for the hunt and events that need the
screen. Test: with two effects forced due together, both start within 1 s.

**Task 1.5 Nav: Résumé and the location icon.** `main/index.html` nav gets a Résumé link (`../resume/`); class
`gold` while `STATE.story.smith.act` is between 1 and 7. `themes.js navButton()` puts the current world's chart mark
(`CHART.mark(id)`, exported from chart.js) in place of the swatch. Test: link present in every world; gold during a
faked act 3; the button's svg matches the world.

### Group 2: Mobil Ave polish

**Task 2.1 Finish the Mobil verification** (plan 2026-10-05-mobil-ave-tiled-walk Task 6): run every
`tests/mobil_*.py`, fix what fails, build check, ledger; self-review of both Mobil plans.

**Task 2.2 Wheels below the track.** `lrv.js`/`scene.js`: the trolley's lowest body edge sits on the platform edge
line (`frontY()`); wheels and bogies are below it, hidden by `.mb-scene-front`. Test: no wheel circle's top is above
`frontY()`.

**Task 2.3 The wall: bench, details, cork.** `scene.js` tiled bay gains a bench on the platform behind the trolley,
a station clock, a framed line map, wall fittings and grime; `mobil.css` gives each section's `.wrap` a cork board
behind its components (a layer in the scene's train order: wall, cork, trolley, content). Implementation: the cork
boards are drawn in a `.mb-cork` layer inside the scene, positioned from each bay's `.wrap` rect on layout (rail
`measure()` and resize), so the trolley (in `.mb-scene-train`, above `.mb-cork`) passes in front of them. Test: per
bay one cork board whose rect contains the `.wrap` rect within 24 px; stacking order cork < train < main.

**Task 2.4 The 404 in the tiled look.** `404.html` reuses `main/themes/mobil/tex/` and the tiled styles (plaque,
strip, pillars, alcoves). Test: 404 status, plaque present, Mobil unlocked, no errors.

### Group 3: main-page features

**Task 3.1 DRAM picture.** `main/page/dram.js`: the default image is drawn from `shared/face.png` (dithered to the
bank's cells) if it exists, else the text SHREYAAN / PATHAK on two lines. Test: without the file the bank's lit-cell
pattern spells the text (sample the cells against a rendered mask); with a test image present it matches the image.

**Task 3.2 Painted cells fade.** `dram.js`: visitor-painted cells light at 35% of full and decay to the default image
over 3 s. Test: paint a cell, its level is <= .4 at once and equals the default at 3.5 s.

**Task 3.3 Sentinel hints.** `matrix/hunt.js` + `events/pod.js`: the pod's 2.6 s transmission moves to the first
Sentinel of a Fields visit; a "click it to shoot it" label follows every Sentinel until `STATE.story.shotOnce`
(set on the first hit). Tunnels: Sentinels are shootable while they scan (`sentinelsSearch` keeps hit testing).
Test: after a pod, no chart until a Sentinel appears; label present until a hit, absent after; a tunnels Sentinel can
be shot down.

### Group 4: the Architect's room

**Task 4.1** `main/matrix/room.js`, `main/themes/white/room.js`: the room in the White Room look; doors: one closes
the room (back to the page), one opens `main/events/nospoon.js`: black, "There is no portfolio.", then a portal of
falling code with "Free your mind" that opens https://tilakpatell.com in a new tab. Test: both doors; the portal's
link has `target=_blank` and `rel=noopener`.

### Group 5: entrance transitions

**Task 5.1 The framework.** `main/themes/enter.js`: on every load of a world, `SKIN.enter(api)` if the world has
one, else the code reveal; leaving is a 350 ms fade (`THEMES.go`). Reduced motion: a 200 ms fade. Test: each world's
entrance runs once per load, the page is interactive within its stated time, no errors.

**Task 5.2 to 5.10** One module per world, `main/themes/<id>/enter.js`, each with its test in `tests/enter.py`
(runs, ends under 3.5 s, leaves no overlay, screenshot mid-way): white (blinding light fading), mobil (a train
sweeping across), depth (searchlight in the dark), fields (towers lighting row by row), lastcity (the gate parting),
room303 (corridor from falling code), city (the storm tear-through, already `fx.arrival`), source (a gold door
opening), smith (rain and a lightning flash).

### Group 6: worlds

**Task 6.1 01 Machine City, deeper.** `main/themes/city/`: the sky gains depth layers (far spires, mid towers with
lit windows, near cable masses framing the screen like the reference), lightning that lights the clouds, the
Deus Ex Machina chamber's blue light on the FAQ; the name "01 Machine City". Test: screenshots, fps >= 50, no errors.

**Task 6.2 Agent Smith.** `main/themes/smith.css`, `smith.js`, `smith/`: green, heavy rain, lightning flashes,
Matrix code reading SMITH in the background, every component in his look (the infected-section look from
`events/smith/copy.js` made a whole world). Test: screenshots of every section, fps, no errors.

### Group 7: events

**Task 7.1 The takeover rework.** Wire `events/smith/*` per the wiring plan in the handoff, with the spec's changes:
`root` → back to the tunnels, copies sweep its sections to ~80% (about 1.2 s each), then the chart's urgent
transmission to Last City; every world but mobil, lastcity, city reads as infected on the chart and on load; the
spread ramps (one section per 60 s at first, faster each act); persists; cured on victory. Test: an end-to-end story
script from `root` to the transmission; infected and clean worlds checked by loading each.

**Task 7.2 The siege, rebuilt.** `main/events/siege/` (replaces `events/siege*.js`): `zion.js` (the dock: the dome,
the beam, radial platforms and walkways, towers, docked hoverships with glowing rings, steam, lights; PBR, CC0
textures), `neb.js` (the cockpit seen from inside: frame, glass, consoles, the crosshair), `foes.js` (Sentinels
pouring through the top, 1 hit each here), `fly.js` (pointer to steer, click to fire, W/S throttle; the exit is the
hole at the top), `siege.js` (start, alarms, win/lose, cleanup, `window.SIEGE`). Trigger glue in
`themes/lastcity.js`. Test `tests/siege.py`: starts after root in Last City, a scripted run can win (fly to the hole)
and lose, fps >= 45, no errors; phones get the message.

**Task 7.3 The mainframe.** `resume/mainframe.js` + `resume/deus.js` (three.js particle face with bloom): the spec's
sequence with the single "hire me" and the reading animation; available only after the siege is won; the résumé gold
during the takeover; the résumé button glows in 01. Test `tests/mainframe.py`.

**Task 7.4 The fight and the burn.** `main/events/fight/` (`scene.js` the rain-soaked street, wet PBR ground, rain,
lightning, mist; `smith-model.js` the suited figure; `fight.js` the strikes, his blows, copies stepping out;
`burn.js` the gold burn). After the mainframe, "go back" → Agent Smith world → the fight → Let him in → the burn →
cure, The Source applied. Test `tests/fight.py`: hits register, copies multiply, the button appears, the burn ends
in The Source with no infected worlds left.

### Group 8: lists

**Task 8.1** `docs/sound-effects.md` (each sound: what, where it plays, what to search for). `docs/assets-to-download.md`
(Sketchfab candidates with links, licences, what each replaces).
