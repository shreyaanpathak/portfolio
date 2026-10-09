# Fight phase 7: the four fixes

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** the four places our fight departs from the film (`docs/fight-choreography.md`, "Where our fight differs"),
put right.

**Architecture:** chapter set pieces only (`chapters/air.js`, `building.js`, `crater.js`), with the moves and effects
they need; the fought parts (phase 3's scripts, phase 6's orbit) stay.

**Tech stack:** static ES modules, three.js 0.169, Python Playwright tests against localhost:5173.

**Spec:** `docs/superpowers/specs/2026-10-08-fight-control-and-crowd-design.md` (the order, sections 6, 7, 11, 12;
build order, phase 7).

## Global constraints

- No em or en dashes; sentence case; never "Neo" or "Mr. Anderson" on screen.
- The view never moves with the mouse.
- Core suite green after each task.

## Rulings (during the build)

- The fall starts 14 m above the hole, in front of the facade, the orbit falling at 9 m/s with blows traded on the
  way down; at the hole's height his blow snaps your head back and his heavy punch puts you through.
- Inside, he flies in through the hole and tackles you; you skid together into the back wall, which craters (no
  being driven through walls). His exit: he's flown at a window along the street wall (3.6 m from the hole), then
  straight out from it, so the glass he goes through is never the hole's.
- His rage: the lapels hold you just off your feet; the uppercut's arc is 11 m across the crater, 5 m high; you skid
  2.4 m in the mud and lie still.

---

### Task 1: the crater (no energy ball)

After the cannonball (and his face rippling), one ordinary punch knocks him off his feet into the crater wall, buried;
you hold the punch out, then drop your arms.
Test (`film.py ch9`): rush, counter, cannon, ripple, then the punch and buried; no ball.

### Task 2: his rage (the lapels, the uppercut, the mud)

After the battering he hauls you up by the coat, both fists in your lapels, screaming up at you; the uppercut throws
you up and back across the crater, and you land skidding in the mud, a wave of brown water; spread-eagled. No throat,
no trench.
Test (`film.py ch10`): burst, battering, lapels, uppercut, mud; no throat, no trench.

### Task 3: into the building (the fall)

The air's set piece: no hammer throw. You fall together down the nearest tower's face (the orbit, falling), still
trading blows; his punch hurls you into the facade, which breaks open round you.
Test (`film.py ch4`): the fall (both coming down beside the facade), his punch, the hole, inside.

### Task 4: inside (the tackle, the window)

He follows you in through the hole and tackles you, the two of you skidding across the floor; after the fury and the
beckon, your spinning back kick blasts him out through a window, not the hole; no bullet-time barrage.
Test (`film.py ch5`): tackle, fury, the kick, out through a window (his line leaves through the windows' wall, not
the hole); no barrage.
