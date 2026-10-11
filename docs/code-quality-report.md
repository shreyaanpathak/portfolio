# Code quality report

Audit of the site's JavaScript (plain ES modules, three.js 0.169, no build step), October 2026. Scope, in priority
order: `main/events/fight/`, then `main/events/siege/` (and `siege-*.js`, `pod.js`, `smith/`), `main/matrix/`,
`main/page/`, `main/themes/`, `shared/`, `terminal/`, `resume/`, `intro/`. Vendor code, model binaries, `dist/`,
`node_modules/` and `tests/` were skipped (tests are mentioned only where they show coupling). No source file was
changed. Every finding cites `file:line` as of the working tree at commit `3248bca` plus the uncommitted changes.

Size, for scale: 151 in-scope JS files, 19,361 lines. 3,206 lines are longer than 120 characters, 1,468 longer than
160, 220 longer than 250, and 1,310 lines hold four or more statements. The fight folder alone is 4,407 lines, with
848 lines over 120 characters (moves.js: 163 of its 374 lines), the longest at 748 characters (`fx.js:71`).

## Summary: the ten biggest problems

1. **A mid-line `//` comment switches off the brawl's main mechanic.** `chapters/street.js:164` comments out
   `yf.crowd = true; yf.pressure = 0; c.free = true; c.hint('crowd', true);`, so pressure and the six clears never
   run in the real film, and your controls depend on a later line happening to re-enable them (7.1.1). The unit
   tests build their own fighters and stay green.
2. **film.js `start()` is a 360-line closure** that builds the DOM, loads assets, wires every system, owns two
   clocks, routes input, draws every event, runs the loop, the dialogs, the checkpoints and the cleanup
   (`film.js:61` to `:422`). combat.js's `act`, `update` and `strike` are the same problem at smaller scale (2.1).
3. **Geometry is re-derived by hand everywhere.** "Yaw toward a point" exists six times as `turnTo` plus 13 inline
   copies; angle wrapping 7 times; ground distance 19 times; smoothstep 19 times site-wide; clamp 98 times. There
   is no `geom.js` or `shared/math.js`, and the copies already disagree (the move travel curve in `moves.js:238` and
   `animator.js:36` give different numbers) (F1 to F8, S5).
4. **Shared helpers exist but are bypassed.** `matrix/code.js` exports `hiDPI`, `glyphSheet` and `rainField`, yet
   the canvas setup is redone by hand 30 times and the code rain written four times; `siege-fx.js` exports `clamp`
   and `smooth` that nothing imports; `wait` is defined 33 times with three behaviours; the glyph string 13 times;
   reduced motion read afresh in more than 40 files (S1 to S7).
5. **No data structure says what it is.** The fighter is an untyped bag of about 60 fields whose types shift
   (`f.down` is a countdown and also `1e9` for "forever"; `f.crowd` is a boolean read elsewhere as a count). Five
   clocks run side by side without names. The coordinate convention (yaw 0 faces +z, metres, y up) is stated only in
   passing in five files (section 4).
6. **Magic numbers outside the tables.** `RULES` and `PROFILES` are good starts, but the rules still carry `1.1`,
   `2.2`, `.9`, `8`, `5.2`, `1e9`, `1.4` and dozens more inline; chains such as `into()`, `stop()` and `situation()`
   should be tables (4.4, 4.5).
7. **Names that mean two things.** `sided`, `free`, `stop`, `go`, `ease`, `LONG`, `standing`, `ahead` (radians in
   one file, degrees in the other), `pick`, `hold` (six meanings), `on` (five), and single capitals used as
   module-level names (`V`, `B`, `P`, `S`, `T`, `U`, `H`), with `S` alone meaning ten different things (3.1, 3.2,
   3.5).
8. **Unreadable line density.** 3,206 lines over 120 characters, 1,310 lines with four or more statements, lines up
   to 748 characters (`fight/fx.js:71`); this density is what let bug 1 hide.
9. **Small real bugs.** The terminal's reset keeps the fight checkpoint; a fast double click reads as a held punch;
   the automatic block's monkey style can never trigger; a roll's kills never open the siege exit; a failed Sentinel
   load sticks for the session; an unescaped quote can break out of a terminal link; resources and intervals
   outlive their use (section 7).
10. **No folder READMEs, no linter, and tests coupled to internals.** Only the root has a README; there is no lint
    setup to catch any of the above; `tests/film.py` reads hooks film.js no longer exposes, and `tests/combat.py`
    re-declares move data by hand (sections 5, 6, 7.1.5).

The good news: every fight file opens with a clear API comment, the factories are consistently named `make*`, the
combat is already free of drawing, and the PROFILES and CLEARS tables show the shape the rest of the numbers should
take. Most fixes are mechanical.

---

## 1. DRY: logic repeated more than twice

### 1.1 Fight folder

Each row names the pattern, every place it appears, and the one helper that should replace it. Unless noted, the
helper goes in a new `main/events/fight/geom.js` (pure functions, no three.js import, so the Python tests can load it).

| #   | Pattern                                                                                                                                                                      | Locations                                                                                                                                                                                                                                                                                                                                                                                                              | Replace with                                                                                                                                                                                                                                                                                                       |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| F1  | Yaw from one point to another, `Math.atan2(p.x - f.pos.x, p.z - f.pos.z)` (the local `turnTo`, defined six times)                                                            | `chapters/air.js:6`, `chapters/building.js:13`, `chapters/crater.js:10`, `chapters/end.js:5`, `chapters/sky.js:6`, `chapters/street.js:13`; inline at `smith-ai.js:76`, `you.js:58`, `you.js:93`, `director.js:11`, `crowd.js:106`, `crowd.js:125`, `orbit.js:18`, `chapters/street.js:37`, `:109`, `:119`, `:188`, `:268`, `chapters/sky.js:52`                                                                       | `yawTo(from, to)`: radians, from and to are `{x, z}`. The chapters call `yawTo(f.pos, p)`.                                                                                                                                                                                                                         |
| F2  | Angle wrapped to (-pi, pi]: `k = Math.atan2(Math.sin(k), Math.cos(k))`                                                                                                       | `you.js:58`, `you.js:93`, `smith-ai.js:76`, `director.js:11`, `crowd.js:106`, `chapters/street.js:38`; a while-loop version at `body.js:197`; also `siege/fleet.js:95`                                                                                                                                                                                                                                                 | `wrapAngle(rad)`. For body.js's "keep it continuous with the last value" case, `unwrapNear(rad, previous)`.                                                                                                                                                                                                        |
| F3  | Turning a yaw toward a goal: proportional (`yaw += k * Math.min(1, dt * rate)`) or clamped step (`Math.sign(k) * Math.min(Math.abs(k), rate)`)                               | proportional: `you.js:58`, `crowd.js:106`, `chapters/street.js:38`; clamped: `smith-ai.js:76`                                                                                                                                                                                                                                                                                                                          | `turnToward(yaw, goal, {rate, dt, maxStep})` returning the new yaw. The difference (proportional versus capped) becomes the two options.                                                                                                                                                                           |
| F4  | Distance on the ground plane, `Math.hypot(a.pos.x - b.pos.x, a.pos.z - b.pos.z)`                                                                                             | `combat.js:146`, `:175`, `:199` (a local `dist`), `brawl.js:36` (`near`), `director.js:21` (twice), `chapters/street.js:14` (a local `flat`), `:37`, `:160`, `:189`, `chapters/crater.js:77`, `burn.js:68`, `crowd.js:111`, `:124`, `:133`, `you.js:59`, `you.js:82`, `him.js:36`, `sets/crater.js:49`                                                                                                                 | `flatDistance(a, b)` on `{x, z}`; `flatDistanceSq` for the sort in `combat.js:89`.                                                                                                                                                                                                                                 |
| F5  | Forward and right vectors from a yaw: forward `(sin y, 0, cos y)`, right `(-cos y, 0, sin y)`                                                                                | `combat.js:127` (left), `combat.js:211`, `combat.js:273` (local to world), `combat.js:300`, `combat.js:339`, `you.js:70`, `you.js:129`, `him.js:22`, `cine.js:32`, `chapters/street.js:66`, `:185`                                                                                                                                                                                                                     | `forwardOf(yaw, out)`, `rightOf(yaw, out)`, `toLocal(v, yaw) -> {forward, right}` and `localToWorld(dx, dz, yaw) -> {x, z}`. One place then documents the convention (see section 4).                                                                                                                              |
| F6  | Smoothstep written out, `u * u * (3 - 2 * u)`                                                                                                                                | `animator.js:41`, `animator.js:79`, `body.js:234`, `body.js:240`, `cine.js:26` (named `ease`), `combat.js:252`, `moves.js:243`                                                                                                                                                                                                                                                                                         | `smoothstep01(u)` (clamps first). Seven more copies outside the fight: see 1.2.                                                                                                                                                                                                                                    |
| F7  | Clamp, `Math.max(lo, Math.min(hi, x))`                                                                                                                                       | 32 times in 27 lines: `film.js:104` (three), `:211`, `:299`, `:400`, `you.js:93` (two), `:127`, `:129`, `combat.js:83`, `:211`, `moves.js:240`, `:273`, `animator.js:38`, `:58`, `body.js:233`, `:240`, `brawl.js:49`, `burn.js:16`, `coat.js:29`, `crowd.js:109`, `:135`, `smith-ai.js:171`, `trace.js:128`, `chapters/sky.js:19` (three), `chapters/street.js:185`, `sets/building.js:112`, `:113`, `sets/sky.js:54` | `clamp(x, lo, hi)`, `clamp01(x)`.                                                                                                                                                                                                                                                                                  |
| F8  | The move's travel curve, written twice and already different                                                                                                                 | `moves.js:238` `travelAt` and `animator.js:36` `travel`. They differ: moves.js eases punches and specials out (`1 - (1 - 2.2u)^2`) and defaults `d.travel                                                                                                                                                                                                                                                              |                                                                                                                                                                                                                                                                                                                    | 0`; animator.js uses smoothstep for everything and no default. animator's result (`update()`return,`animator.js:88`) is computed every frame and ignored by both callers (`you.js:86`, `him.js:40`). | Delete animator's copy; import `travelAt` from moves.js. Drop the return value from `animator.update`. |
| F9  | Throwing a fighter: start the move, set `thrown` from `release ?? dur ?? 1.2` over `speed`, clear guard, start `hammer_thrown` or `stagger`, emit `throw` and `thrown`       | `combat.js:153` to `:154` and `throwOn` at `combat.js:168` to `:171` (same code; only `groundAfter` differs)                                                                                                                                                                                                                                                                                                           | `combat.js:153` calls `throwOn(f, g, 'hip_throw', false)`.                                                                                                                                                                                                                                                         |
| F10 | Picking at random: an integer in [lo, hi], an element of a list, a weighted entry                                                                                            | integer: `combat.js:133`, `:135`, `smith-ai.js:64` (`count`), `blocks.js:50`; element: `combat.js:134`, `:138`, `:180`, `blocks.js:38`, `:53`, `director.js:22`, `sets/crater.js:60`; weighted: `smith-ai.js:80` to `:85`, `blocks.js:38`                                                                                                                                                                              | `randomInt(rand, lo, hi)`, `pickOne(rand, list)`, `pickWeighted(rand, entries, weightOf)` in `geom.js` (or `shared/random.js`, see 1.2). The seeded `rand` stays a parameter, as it is now.                                                                                                                        |
| F11 | Move with fallback, `def('x') ? 'x' : 'stagger'`                                                                                                                             | `combat.js:115`, `:149` (twice), `:153`, `:155`, `:170`, `:190`, `:245`, `:287`, `:383`                                                                                                                                                                                                                                                                                                                                | `moveOr(name, fallback)` inside makeCombat, or better: `loadMoves` guarantees the core moves exist and the checks go.                                                                                                                                                                                              |
| F12 | Draining the one queued press, `const a = f.queue; f.queue = null; act(f, a);`                                                                                               | `combat.js:250`, `:274`, `:277`                                                                                                                                                                                                                                                                                                                                                                                        | `playQueued(f)`.                                                                                                                                                                                                                                                                                                   |
| F13 | Focus gained, capped at 1, `f.focus = Math.min(1, f.focus + x)`                                                                                                              | `combat.js:235`, `:336`, `:368`, `:378`                                                                                                                                                                                                                                                                                                                                                                                | `gainFocus(f, amount)`.                                                                                                                                                                                                                                                                                            |
| F14 | Default force, `(h.force \|\| 1)`                                                                                                                                            | `combat.js:356` (twice), `:370` (twice), `:375`, `:377`, `:379`, `:384`, `:397` (twice)                                                                                                                                                                                                                                                                                                                                | Default `force: 1` once, where hits are built (`moves.js:338`, `:330`), then read `h.force`.                                                                                                                                                                                                                       |
| F15 | Ending bullet time by hand, `combat.clock.focus = false; combat.clock.focusBy = null; c.U.uSlow.value = 0;`                                                                  | `chapters/air.js:32`, `chapters/sky.js:34`, `chapters/building.js:75`, `chapters/street.js:220`, `chapters/crater.js:103`, `:109`, `film.js:272`; inside combat at `combat.js:114` and `:255`                                                                                                                                                                                                                          | `combat.endFocus()`, which also emits `focus_off` (film.js already zeroes `uSlow` on `focus_off`, `film.js:181`, so the chapters would stop touching the shader uniform).                                                                                                                                          |
| F16 | "Nobody is down or flying through the air": `yf.down <= 0 && yf.thrown <= 0 && hf.down <= 0 && hf.thrown <= 0`                                                               | `chapters/air.js:31`, `chapters/sky.js:33`, `chapters/building.js:76`, `chapters/crater.js:149`, `chapters/street.js:219`; the same idea as `director.js:10` (`standing`), `smith-ai.js:88` (`can`), `combat.js:198` (`standing`)                                                                                                                                                                                      | `combat.isStanding(f)`; chapters use `c.until(() => [yf, hf].every(combat.isStanding))`.                                                                                                                                                                                                                           |
| F17 | Wrapping up a scripted exchange: `c.free = false; c.ai.stop(); if (hf.out) combat.revive(hf); if (yf.guard) combat.act(yf, 'guard_off'); await c.until(standing); end focus` | `chapters/air.js:29` to `:34`, `chapters/sky.js:31` to `:35`, `chapters/building.js:72` to `:76`, `chapters/street.js:217` to `:220`, `chapters/crater.js:148` to `:149`                                                                                                                                                                                                                                               | `ctx.endExchange({timeout = 4})` in film.js (or `chapters/shared.js`).                                                                                                                                                                                                                                             |
| F18 | Steering a body at a point every frame, `x.vel.copy(tmp.subVectors(target, x.pos).normalize().multiplyScalar(speed))`                                                        | `chapters/air.js:62`, `chapters/sky.js:58`, `chapters/building.js:43`, `:87`, `chapters/crater.js:76`, `:112`, `chapters/street.js:67`, `:159`, `:188`                                                                                                                                                                                                                                                                 | `ctx.steer(f, target, speed, {flat = false, within = 0}) -> stop()`. `flat` covers the `.setY(0)` variants; `within` covers "stop when this close".                                                                                                                                                                |
| F19 | Squaring the two of you up: `you.at(yf.pos, turnTo(yf, hf.pos)); hf.yaw = turnTo(hf, yf.pos);`                                                                               | `chapters/air.js:41`, `:51`, `chapters/sky.js:40`, `chapters/building.js:60`, `:77`, `chapters/street.js:223`, `chapters/crater.js:88`                                                                                                                                                                                                                                                                                 | `ctx.faceEachOther()`.                                                                                                                                                                                                                                                                                             |
| F20 | A scripted arc through the air (lerp from, to, plus `sin(u * PI) * height`)                                                                                                  | `chapters/street.js:111`, `chapters/crater.js:160`                                                                                                                                                                                                                                                                                                                                                                     | `ctx.arc(f, from, to, {dur, height}) -> Promise`.                                                                                                                                                                                                                                                                  |
| F21 | The mid-air collision set piece: slow, "click as you meet", flash, two rings, spray, code ring, the towers' glass, the health cost of missing it                             | `chapters/street.js:277` to `:292` (the launch) and `chapters/building.js:118` to `:133` (the second collision), nearly line for line                                                                                                                                                                                                                                                                                  | `meetInTheAir(c, {speedYou, speedHim, towersWithin, ringSize, push})` in a new `chapters/shared.js`.                                                                                                                                                                                                               |
| F22 | Everyone airborne: `for (const f of [yf, hf]){ f.air = true; f.flying = true; ... }`                                                                                         | `chapters/air.js:17`, `:33`, `:40`, `chapters/sky.js:18`, `:35`                                                                                                                                                                                                                                                                                                                                                        | `combat.setFlying(f, on)`.                                                                                                                                                                                                                                                                                         |
| F23 | A thing that fires on a random interval (the strobe, the bolts)                                                                                                              | `chapters/air.js:27`, `chapters/sky.js:29`, `chapters/street.js:210`, `chapters/crater.js:145`                                                                                                                                                                                                                                                                                                                         | `ctx.every([min, max], fn) -> stop()`.                                                                                                                                                                                                                                                                             |
| F24 | You and him as animated fighters: the stand-in clip for the stance (`shown`), holding it 0.3 s (`steady`), the smoothed ground speed, the limb lookup                        | `you.js:66` to `:78` and `him.js:18` to `:31` (`steady` is character for character the same); speed at `you.js:82` to `:83` and `him.js:36` to `:37`; body adapter at `you.js:34` and `him.js:16`                                                                                                                                                                                                                      | `makeLocomotion(fighter, {runAt, jogAt, still})` in a new `main/events/fight/locomotion.js` returning `{clip(), steady(clip, dt), trackSpeed(dt)}`. Differences as parameters: him has run and jog thresholds (`him.js:24`), you allow `fly_rise` (`you.js:68`), the still threshold is .6 for you and .5 for him. |
| F25 | Limb code to bone name, `{hL:'hand_l', hR:'hand_r', fL:'ball_l', fR:'ball_r'}`                                                                                               | `you.js:31`, `him.js:9`, `moves.js:265`, `trace.js:160`, and a variant with `both` at `film.js:191`                                                                                                                                                                                                                                                                                                                    | `export const LIMB_BONE` from `body.js`.                                                                                                                                                                                                                                                                           |
| F26 | Stripping or adding the mirror suffix, `.replace(/_m$/, '')`                                                                                                                 | `combat.js:180`, `film.js:169`, `moves.js:340`, `moves.js:348`, `blocks.js:21`, `blocks.js:29`                                                                                                                                                                                                                                                                                                                         | `baseMove(name)` and `isMirrored(name)` exported from moves.js.                                                                                                                                                                                                                                                    |
| F27 | Lists of which moves are "long", "open" or crack the glass, kept in four places that disagree                                                                                | `moves.js:234` (`LONG`), `film.js:56` (also `LONG`, a different set), `combat.js:66` (`OPEN`: heavy_hit, elbow, kick_axe), `moves.js:231` (`DOES`: elbow and palm are `open`, kick_axe is `finish`), `film.js:183` (a regex repeating `OPEN`)                                                                                                                                                                          | One table in moves.js: each def gets `long`, `does` and `cracksGlass`; combat and film read the def.                                                                                                                                                                                                               |
| F28 | The burn's timing, `burnAt = .25 + dist * .18 + random * .4`, glow `k / .7`, burn `(k - .6) / 2.4`                                                                           | `crowd.js:133` to `:135`, `burn.js:68`, `burn.js:74` to `:75`                                                                                                                                                                                                                                                                                                                                                          | `burnProgress(t, burnAt) -> {glow, burn}` and `burnStart(dist, rand)` in body.js (which owns the burn shader).                                                                                                                                                                                                     |
| F29 | Drawing a branching fracture on a 2D canvas                                                                                                                                  | `hud.js:30` to `:36` and `burn.js:51`                                                                                                                                                                                                                                                                                                                                                                                  | `drawFracture(ctx2d, {x, y, angle, length, width, depth, maxDepth, branchChance})` in hud.js.                                                                                                                                                                                                                      |
| F30 | The katakana glyph string                                                                                                                                                    | `trace.js:14`, `burn.js:10` (and the code rain elsewhere, see 1.2)                                                                                                                                                                                                                                                                                                                                                     | `shared/glyphs.js` exporting `GLYPHS`.                                                                                                                                                                                                                                                                             |
| F31 | Sizing a 2D canvas to the window at the device pixel ratio (capped at 2)                                                                                                     | `hud.js:23`, `hud.js:54`, `burn.js:15`                                                                                                                                                                                                                                                                                                                                                                                 | `fitCanvas(canvas, {width, height, maxRatio = 2}) -> ctx2d` (site-wide, see 1.2).                                                                                                                                                                                                                                  |
| F32 | `wait(ms)`                                                                                                                                                                   | `hud.js:5`, `burn.js:9`, `call.js:8`                                                                                                                                                                                                                                                                                                                                                                                   | The existing `main/matrix/state.js:6` `wait` (or the shared one proposed in 1.2).                                                                                                                                                                                                                                  |
| F33 | Seeded xorshift generator written inline                                                                                                                                     | `sets/building.js:13`, `sets/sky.js:22`                                                                                                                                                                                                                                                                                                                                                                                | `makeXorshift(seed)`; `main/themes/city/towers.js:9` already exports an `rng`.                                                                                                                                                                                                                                     |
| F34 | `rnd(a, b)`                                                                                                                                                                  | `fx.js:57`, `sets/crater.js:13`                                                                                                                                                                                                                                                                                                                                                                                        | `randomBetween(rand, a, b)`.                                                                                                                                                                                                                                                                                       |
| F35 | Absorbing a blocked blow: `g.poise -= force * k; g.vel.addScaledVector(dir, a + force * b); stop({force:.5})`                                                                | `combat.js:356`, `combat.js:370`                                                                                                                                                                                                                                                                                                                                                                                       | `absorb(g, h, dir, {poise, push})`.                                                                                                                                                                                                                                                                                |
| F36 | Lazy set loaders that import, build, then `try { await renderer.compileAsync(scene, camera) } catch {}`                                                                      | `film.js:218` to `:228`, `:230` to `:235`, `:236` to `:242`                                                                                                                                                                                                                                                                                                                                                            | `lazySet(build) -> () => Promise<set>` in film.js.                                                                                                                                                                                                                                                                 |
| F37 | Circling at a distance (re-pick direction every 1.5 to 3 s, velocity perpendicular to `dir`)                                                                                 | `smith-ai.js:189` to `:190` and `smith-ai.js:203` to `:206`                                                                                                                                                                                                                                                                                                                                                            | `circle(sdt, speed)` inside makeSmithAI.                                                                                                                                                                                                                                                                           |
| F38 | Abandoning the plan: `if (plan) end(x); dropGuard();`                                                                                                                        | `smith-ai.js:127`, `:236`, `:253`, `:257`, `:258`, `:260`, `:266`, `:271`, `:272`, `:273`, `:277`, `:278`                                                                                                                                                                                                                                                                                                              | `abandon(gap)`.                                                                                                                                                                                                                                                                                                    |
| F39 | Sorting crowd spots by distance to a point                                                                                                                                   | `crowd.js:111`, `crowd.js:124`                                                                                                                                                                                                                                                                                                                                                                                         | `nearestSpots(point)` inside makeCrowd.                                                                                                                                                                                                                                                                            |
| F40 | DOM element made, classed, filled and appended                                                                                                                               | `controls.js:47`, `:48`, `:51` to `:53`, `:102`, `:103`, `film.js:59`, `film.js:65`, `hud.js:56`                                                                                                                                                                                                                                                                                                                       | `el(tag, {className, html, attrs}, parent)`; `main/matrix/dom.js` is the natural home (see 1.2).                                                                                                                                                                                                                   |

### 1.2 The rest of the site

The fight's helpers have the same gaps site-wide, and in several cases **a shared helper already exists but is
bypassed**. Note for every proposal: the theme entry files (`themes/<id>.js`, `themes.js`, `chart.js`) and
`shared/state.js` are classic scripts (`main/index.html:302` to `:305` loads the world by `document.write`), so a
shared helper must either be an ES module imported only by the ES submodules, or a classic script exposing one
global (for example `window.KIT`). The proposals below are ES modules under `shared/` (reachable from `main/`,
`terminal/`, `resume/` and `intro/` by relative import), plus a classic `shared/kit.js` shim for the entry scripts.

| #   | Pattern                                                  | Locations                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | Existing helper being bypassed                                                                                                                                                             | Replace with                                                                                                                                                                                                                                                                                                                                                                                                                         |
| --- | -------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| S1  | `wait(ms)` / `sleep(ms)`                                 | 33 definitions. Plain: `siege/game.js:21`, `pod.js:12`, `matrix/state.js:6`, `resume/mainframe.js:15`, `fight/hud.js:5`, `fight/call.js:8`, and in themes `depth/enter.js:4`, `fields/enter.js:3`, `mobil/enter.js:4`, `smith/enter.js:3`, `source/enter.js:3`, `fields/fx.js:19`, `lastcity/fx.js:13`, `lastcity/alarm.js:6`, `lastcity/gate.js:5`, `lastcity/siege.js:10`, `mobil/fx.js:17`, `mobil/loop.js:8`, `mobil/train.js:10` (unused), `mobil/trolley.js:16`, `room303/fx.js:14`, `city/events.js:6`, `city/fx.js:8`, `white/screens.js:9`. Reduced-motion aware (skips the wait): `nospoon.js:7`, `smith/main.js:22`, `smith/surge.js:11`, `terminal/index.html:104`, `themes/themes.js:42`, `themes/chart.js:15`, and `page/util.js:7` (named `sleep`). Capped: `fight/burn.js:9`. | `matrix/state.js:6` and `page/util.js:7` both export one, with different behaviour                                                                                                         | `shared/time.js`: `wait(ms)` and `waitMotion(ms, {reduced = REDUCED, cap = 0})`. The difference (skip, cap, or plain) becomes the option, and the name says which one you get.                                                                                                                                                                                                                                                       |
| S2  | `matchMedia('(prefers-reduced-motion: reduce)').matches` | more than 40 files ( every theme module, every event, `resume/mainframe.js:14`, `terminal/index.html:103`, `intro/index.html:228`); `matrix/room.js:115` calls it again as `still` although it imports `matrix/state.js`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | `matrix/state.js:2` and `page/util.js:3` both export `reduce`                                                                                                                              | `shared/env.js` exporting `REDUCED_MOTION` (read once) and `IS_SMALL_SCREEN`.                                                                                                                                                                                                                                                                                                                                                        |
| S3  | Seeded generators, four algorithms                       | xorshift32 at `fight/sets/building.js:13`, `fight/sets/sky.js:22`, `siege/zion.js:21`, `matrix/room.js:47`, `page/bus.js:13`, `themes/fields.js:21`, `smith/street.js:24`, `:72`, `smith/road.js:24`, `source/lanes.js:88`, `white/screens.js:41`, `city/fore.js:13`; mulberry32 at `room303.js:26`, `source.js:17`, `source/city-render.js:9`, `city/towers.js:9`; Park-Miller at `depth.js:36`, `lastcity.js:67`, `:150`; an integer hash at `city.js:154`. `city/fore.js:13` and `city/towers.js:9` are both called `rng` and are different algorithms in the same folder.                                                                                                                                                                                                                 | `city/towers.js:9` exports `rng`                                                                                                                                                           | `shared/random.js`: `makeRandom(seed) -> () => [0, 1)` (one algorithm, mulberry32), `randomBetween(rand, a, b)`, `randomInt(rand, lo, hi)`, `pickOne(rand, list)`, `pickWeighted(rand, entries, weightOf)`, `hashString(s)`.                                                                                                                                                                                                         |
| S4  | `rand(a, b)` unseeded                                    | `siege-fx.js:8`, `matrix/state.js:4`, `sentinel.js:15`, `intro/index.html:232`, `fight/fx.js:57`, `fight/sets/crater.js:13`, and 15 theme files (`city/fx.js:9`, `depth.js:24`, `fields/fx.js:18`, `fields.js:20`, `lastcity/fx.js:11`, `lastcity/mount.js:12`, `mobil/fx.js:15`, `mobil/station.js:9`, `room303/fx.js:13`, `room303/scenes.js:13`, `white/screens.js:7`, `white.js:17`, ...); `(Math.random() - .5)` written inline 41 more times in the siege and matrix                                                                                                                                                                                                                                                                                                                    | `siege-fx.js:8`, `matrix/state.js:4`, and the Matrix api's `api.rand`, `api.pick` (used at `source/fx.js:34`)                                                                              | `randomBetween(Math.random, a, b)` from S3.                                                                                                                                                                                                                                                                                                                                                                                          |
| S5  | clamp, lerp, smoothstep, easing                          | inline clamp 98 times (21 in the siege and matrix, more than 40 in themes); smoothstep inline at `pod.js:166`, `siege/pilot.js:37`, `smith/copy.js:160`, `matrix/hunt.js:105`, `resume/mainframe.js:281`, `source/fx.js:24`, `city.js:166`, `white/fx.js:76`; named helpers `room303/fx.js:15` (`smooth`), `source/lanes.js:78` (`ease`, actually a smoothstep), `mobil/rail.js:19` (`clamp`), `smith/agent.js:108` (`lerp`)                                                                                                                                                                                                                                                                                                                                                                  | `siege-fx.js:9` exports `clamp` and `:10` exports `smooth`, which nothing imports                                                                                                          | `shared/math.js`: `clamp`, `clamp01`, `lerp`, `smoothstep(edge0, edge1, x)`, `smoothstep01(u)`, `easeOutCubic`, `easeInOutCubic`, `easeInOutQuad`, `wrapAngle`, `TAU`, `interpolateStops(stops, u)` (seven hand-written versions: `fields.js:201`, `city.js:163`, `source.js:119`, `room303.js:29`, `source/fx.js:32`, `city/sky.js:15`, `smith/storm.js:16`).                                                                       |
| S6  | Hi-DPI canvas setup                                      | by hand at `smith/main.js:62`, `smith/hijack.js:53`, `smith/copy.js:59`, `:149`, `smith/faces.js:41`, `:50`, `page/dram.js:81`, `:93`, `:97`, `page/latency.js:68`, `resume/mainframe.js:146`, `:249`, `pod.js:119`, `siege-fx.js:355`, `intro/index.html:263`, `fight/hud.js:23`, `:54`, `fight/burn.js:15`, and 14 theme sites with three different caps (2, 1.5, .85: `smith/street.js:35`)                                                                                                                                                                                                                                                                                                                                                                                                | `matrix/code.js:42` exports `hiDPI(cv, w, h, cap)` (used by glitch, grid, room, nospoon, hijack); `city/towers.js:13` `canvas()`, `city/fore.js:12` `mk()`, `room303/scenes.js:32` `fit()` | Move `hiDPI` to `shared/canvas.js` as `fitCanvas(canvas, {width, height, maxRatio = 2}) -> ctx2d`, plus `makeCanvas(width, height)` for offscreen textures and `onResize(fn, ms = 150) -> off()` (debounced resize is written out at 8 theme sites: `lastcity/mount.js:84`, `mobil/scene.js:104`, `room303/corridor.js:325`, `room303/flat.js:52`, `source/city.js:30`, `white/room.js:54`, `depth.js:110`, `room303/scenes.js:49`). |
| S7  | The glyph string and the code rain                       | the katakana string at `matrix/code.js:6`, `siege-fx.js:255`, `siege/cockpit.js:109`, `smith/copy.js:7`, `resume/mainframe.js:177`, `:252`, `terminal/index.html:238`, `intro/index.html:229`, `fight/trace.js:14`, `fight/burn.js:10`, `themes/room303.js:22`, `smith/code.js:7`, `source.js:15`; the rain itself at `siege-fx.js:354` to `:383`, `terminal/index.html:239` to `:268`, `intro/index.html:262` to `:339` (the brightness formula `1-(l-1)/(L-1)*.82` is verbatim at `matrix/code.js:17`, `siege-fx.js:362`, `terminal/index.html:247`)                                                                                                                                                                                                                                        | `matrix/code.js:10` to `:41` exports `glyphSheet` and `rainField`                                                                                                                          | `shared/glyphs.js` (`GLYPHS`) and the existing `rainField`, moved to `shared/rain.js`.                                                                                                                                                                                                                                                                                                                                               |
| S8  | Storage access                                           | `localStorage` with its own try/catch at `fight/film.js:44` to `:47`, `matrix/visitor.js:8`, `:27`, `shared/state.js:9`, `terminal/smith.js:16`, `terminal/index.html:111`, `:187` (no try/catch); about 15 one-line `sessionStorage` try/catch blocks with string keys in 9 files (`matrix/grid.js:11`, `matrix/crack.js:76`, `smith/main.js:155`, `siege/budget.js:34`, `resume/mainframe.js:297`, `terminal/index.html:170`, `:283`, `:310`, `terminal/smith.js:46`, `intro/index.html:1148`, `themes/themes.js:58`, `city.js:26`, `mobil/rail.js:79`, `:146`, `fight/call.js:24`)                                                                                                                                                                                                         | `shared/state.js:9` `read`/`write` (private to the IIFE)                                                                                                                                   | `shared/storage.js`: `readJSON(area, key, fallback)`, `writeJSON(area, key, value)`, `takeOnce(area, key)` (read and remove, the pattern at `call.js:24`, `grid.js:11`, `smith/main.js:155`), and a `KEYS` registry that `forget()` walks (fixes bug 7.1.4).                                                                                                                                                                         |
| S9  | Typewriter text                                          | `siege/game.js:124`, `smith/main.js:42`, `nospoon.js:11`, `matrix/room.js:113`, `resume/mainframe.js:213`, `terminal/index.html:119` (`typeLine`), `terminal/smith.js:50` (`slowLine`), `fight/hud.js:11` (`say`), `lastcity/gate.js:14`, `chart.js:190`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | none                                                                                                                                                                                       | `shared/text.js`: `typeOut(el, text, {msPerChar = 32, reduced})`.                                                                                                                                                                                                                                                                                                                                                                    |
| S10 | DOM creation and "fade in, then remove"                  | createElement plus className plus `aria-hidden` plus append about 70 times in events and matrix (9 in `matrix/hunt.js`) and 51 times in 30 theme files; the six theme `enter.js` files share the overlay skeleton (`depth/enter.js:8`, `fields/enter.js:6`, `mobil/enter.js:8`, `smith/enter.js:6`, `source/enter.js:6`, `white/enter.js:5`); fade then remove at `siege/budget.js:37`, `siege/game.js:65`, `smith/crowd.js:72`, `smith/hijack.js:31`, `smith/surge.js:18`, `matrix/rabbit.js:35`, `resume/mainframe.js:91`, `terminal/smith.js:65`                                                                                                                                                                                                                                           | `resume/mainframe.js:19` `el()`; `main/matrix/dom.js`                                                                                                                                      | `shared/dom.js`: `el(tag, {className, html, attrs, hidden}, parent)`, `flash(el, {inClass = 'on', removeAfterMs})`, `escapeHtml(s)` (S11), and for themes `entrance(api, {className, html}) -> el`.                                                                                                                                                                                                                                  |
| S11 | HTML escaping, three behaviours                          | `page/util.js:8` (`<>&"`), `matrix/room.js:127` (numeric, also `'`), `terminal/index.html:105` (`<>&` only, used inside an attribute: bug 7.2.3), and five more `esc` in themes (`themes.js:43` unused, `chart.js:16`, `mobil.js:19`, `white.js:16`, `white/room.js:10`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | `page/util.js:8`                                                                                                                                                                           | one `escapeHtml` that escapes `<>&"'`.                                                                                                                                                                                                                                                                                                                                                                                               |
| S12 | requestAnimationFrame loop with clamped dt               | `dt = Math.min(.05, (now - last) / 1000); last = now; ...; requestAnimationFrame(frame)` copied 14 times (`siege/game.js:254`, `nospoon.js:23`, `smith/crowd.js:27`, `smith/hijack.js:74`, `matrix/code.js:51`, `matrix/glitch.js:17`, `matrix/grid.js:27`, `matrix/swap.js:78`, `page/dram.js:144`, `sentinel.js:174`, `resume/deus.js:129`, `resume/mainframe.js:130`, `:150`, `terminal/index.html:255`), plus 42 self-rescheduling loops in themes, many of which reschedule before returning early and so never stop (`lastcity/mount.js:60`, `city/face.js:65`, `city/sky.js:291`, `smith/world.js:18`, `:56`, `room303/corridor.js:317`, `room303/flat.js:252`, `room303/scenes.js:22`, `source/city-render.js:192`)                                                                   | none                                                                                                                                                                                       | `shared/loop.js`: `startLoop(draw(dt, now), {maxDt = .05, fps, isPaused}) -> {stop()}` and `isWorldResting()` (the "page is busy or hidden" test has eight variants: `depth.js:119`, `lastcity/mount.js:152`, `fields/world.js:85`, `:93`, `mobil/station.js:50`, `city/sky.js:292`, `room303/corridor.js:319`, `smith/world.js:57`).                                                                                                |
| S13 | The Sentinel, copied into the siege                      | `siege-foes.js:15` to `:28` and `sentinel.js:43` to `:56` (`hinge`, identical but for the THREE parameter); the tentacle vertex shader `siege-foes.js:31` to `:50` and `sentinel.js:124` to `:144`; the material recolouring `siege-foes.js:57` and `sentinel.js:79`; the finger loop `siege-foes.js:83` and `sentinel.js:97`; the eye glow texture `:128` and `:150`; the spring integrator `:227` and `:222`; the bolt sprites `:152`, `:256` and `:155`, `:248`                                                                                                                                                                                                                                                                                                                            | none                                                                                                                                                                                       | `main/sentinel-rig.js` exporting `rigSentinel(THREE, gltf, {instanced})`, `WRITHE_SHADER`, `springStep(pos, vel, target, k, dt)`; both callers import it.                                                                                                                                                                                                                                                                            |
| S14 | three.js setup and teardown                              | renderer colour space, ACES and exposure at `siege/game.js:86`, `sentinel.js:61`, `resume/deus.js:80`; texture loader helper at `siege/game.js:46` and `siege/zion.js:19`; `siege/zion.js:228` re-implements `mergeGeometries`, which `siege/swarm.js:5` imports; two post stacks (`siege-fx.js:5` pmndrs, `resume/deus.js:12` three/addons)                                                                                                                                                                                                                                                                                                                                                                                                                                                  | `siege-fx.js:386` `disposeTree` (unused by `resume/deus.js:154` and `sentinel.js`)                                                                                                         | `shared/three-kit.js`: `makeRenderer(canvas, {exposure})`, `loadTexture(url, {repeat})`, `disposeTree(root)`.                                                                                                                                                                                                                                                                                                                        |
| S15 | Theme lighting and scheduling                            | `every(a, b, fn)` identical at `depth.js:209` and `lastcity/mount.js:179` (variants at `mobil/station.js:262`, `mobil/trolley.js:194`, `source/glow.js:40`, `white/room.js:297`); `darkness()` identical at `depth.js:124` and `lastcity/mount.js:154`; lamp dim and cut at `depth.js:130`, `lastcity/mount.js:160`, `mobil/station.js:232`; flicker at `depth.js:197`, `lastcity/mount.js:174`, `lastcity/fx.js:26`                                                                                                                                                                                                                                                                                                                                                                          | `mobil/station.js:250` `flicker(t, cls, ms)`                                                                                                                                               | `themes/kit/lights.js`: `makeLamps({prefix, darkClass}) -> {dim, cut, hold, isQuiet}`, `every(minS, maxS, fn) -> cancel`, `flicker(el, {className = 'flick', ms = 1150})`.                                                                                                                                                                                                                                                           |
| S16 | Photo grading                                            | `themes/fields.js:202`, `city.js:173`, `mobil.js:122`, `source.js:127` (draw, read pixels, map through a LUT, write back)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | none                                                                                                                                                                                       | `themes/kit/photo.js`: `gradePhoto(img, {maxWidth = 900, flag, map(l, x, y)})`.                                                                                                                                                                                                                                                                                                                                                      |
| S17 | Story and theme constants                                | section ids at `shared/data.js:113`, `matrix/visitor.js:51`, `smith/main.js:20`, `fight/call.js:7`, `page/bus.js:71`; theme ids at `shared/state.js:11`, `terminal/index.html:197`, `smith/main.js:21`, re-typed at `smith/early.js:7`; the act test `typeof act === 'number' && act >= N` at `smith/early.js:7`, `smith/main.js:27`, `:86`, `:109`, `terminal/smith.js:72`, `resume/mainframe.js:18`, `:234`, `:295`; the visitor tag at `shared/state.js:34`, `matrix/visitor.js:52`, `terminal/index.html:113`                                                                                                                                                                                                                                                                             | `shared/state.js`                                                                                                                                                                          | Export `SECTION_IDS`, `THEME_IDS`, `story.actReached(n)` and `tag()` from `shared/state.js` and import them everywhere.                                                                                                                                                                                                                                                                                                              |
| S18 | Page layout numbers copied into themes                   | the DRAM grid (`W < 480 ? 7 : 9`) at `city.js:82`, `mobil.js:66` copied from `page/dram.js:84`; the 1200 px rail breakpoint at `depth.js:180`, `lastcity/mount.js:17`, `mobil/train.js:9`, `mobil/rail.js:13`, `page/bus.js:7`; nav height as 76, 84, 90 and 60 (`matrix/dom.js:20`, `matrix/wrong-panel.js:14`, `matrix/impossible.js:32`, `smith/hijack.js:25`, `matrix/crack.js:51`, `matrix/swap.js:67`, `smith/crowd.js:68`)                                                                                                                                                                                                                                                                                                                                                             | none                                                                                                                                                                                       | `shared/layout.js`: `NAV_HEIGHT_PX`, `RAIL_BREAKPOINT_PX`, `dramGrid(width)`; better, read them from CSS custom properties once.                                                                                                                                                                                                                                                                                                     |

---

## 2. One method, one job

### 2.1 Fight folder

**film.js `start()` is the whole film in one closure** (`film.js:61` to `:422`, about 360 lines). It builds the overlay
DOM (`:65` to `:73`), loads the models (`:82`), sets up the street, post chain and crowd (`:86` to `:96`), wires
combat, you, him, the AI, the brawl, the orbit (`:99` to `:119`), owns two clocks and the promise-based waits (`:122`
to `:140`), routes input (`:143` to `:156`), draws every combat event (`:164` to `:184`), handles his long-attack
trace (`:186` to `:209`), lazily builds the sets (`:216` to `:242`), defines the chapters' world object (`:249` to
`:278`), runs the frame loop (`:296` to `:333`) with a performance governor (`:285` to `:292`) and a profiler (`:294`
to `:295`), warms shaders (`:336` to `:348`), shows the lose and resume dialogs (`:354` to `:375`), runs and saves the
chapters (`:376` to `:412`), exposes test hooks (`:413`) and cleans up (`:419`). Nothing in it can be tested alone.
Proposed split, each a factory taking what it needs:

| New module          | Job                                                                                                               | Moves out of film.js                               |
| ------------------- | ----------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| `film/overlay.js`   | `makeOverlay(name) -> {root, $, bars, dialogs}`: the DOM and CSS link                                             | `:59`, `:65` to `:79`, `:248`                      |
| `film/clock.js`     | `makeFilmClock() -> {fightT, realT, wait, until, input, slow, step(real)}`: both clocks and the timers            | `:101`, `:122` to `:140`, `:210`, `:302` to `:304` |
| `film/reactions.js` | `makeReactions({...}) -> {handleEvent(type, e), longTell, stepLong}`: what each event looks like, as a table      | `:159` to `:213`                                   |
| `film/sets.js`      | `makeSets({...}) -> {physics(), building(), sky(), crater(), update()}`                                           | `:216` to `:242`, `:322`                           |
| `film/context.js`   | `makeChapterContext({...})`: the `ctx` API, documented with a typedef                                             | `:249` to `:278`                                   |
| `film/loop.js`      | `makeFrameLoop({...}) -> {start(), stop(), prof, load}` with the governor and profiler                            | `:281` to `:333`                                   |
| `film/runner.js`    | `runChapters(chapters, ctx, {save, dialogs}) -> 'won' \| 'aborted'` with `saved`, `lose`, `resume`, `play`, `run` | `:43` to `:47`, `:353` to `:412`                   |
| `film.js`           | composes the above; `start`, `release`, `window.FIGHT`                                                            | the rest                                           |

**combat.js** (`makeCombat` is `combat.js:79` to `:406`):

- `act()` (`combat.js:109` to `:163`, 55 lines, 25 branches on the action string). Replace the if-chain with a table
  `const ACTIONS = {guard_on: guardOn, guard_off: guardOff, focus: toggleFocus, jump, punch, ...}` and keep the
  cross-cutting rules (hit-stop queueing `:110`, held `:119`, breakout `:123`, busy `:124`, pressure clear `:125`) as
  a short guard sequence before the lookup.
- `update()` (`combat.js:248` to `:303`) does the hit-stop, the ease back, the focus drain, every per-fighter timer,
  pressure, holds, clears, throws, getting up, advancing the move and its travel, the press queue, gravity, flight,
  friction, the floor, landing, and body separation. Split into `tickClock(dt) -> dt`, `tickTimers(f, fdt)`,
  `tickBrawl(f, fdt)`, `advanceMove(f, fdt)`, `integrate(f, fdt)` and `separate()`.
- `strike()` (`combat.js:343` to `:396`, 54 lines) runs nine outcomes in sequence (dodged, auto-blocked, Open through
  a guard, guard broken, parried, blocked, landed with skyward, knocked out, put in a state). A list of handlers
  `[dodged, autoBlocked, openedThroughGuard, guarded, landed]`, each returning true when it settled the blow, keeps
  each rule in one function.
- One-line statements doing many jobs: `combat.js:383` (452 characters, 13 statements: the whole skyward kick,
  including a second `on('hit')` call with a different payload from `:384`), `combat.js:205`, `:211`, `:220`,
  `:231`, `:232`, `:250`, `:263` to `:265`, `:401`.

**moves.js** mixes a 180-line data table (`moves.js:45` to `:226`) with baking, mirroring, mocap strike detection,
clip fitting and path sampling. Split into `moves-data.js` (`B`, `P`, `HAND`, `DOES`, `LONG`, `MOCAP`, `mirror`) and
`moves.js` (`loadMoves`, `bake`, `strikes`, `at`, `travelAt`, `mainHit`). In the table, the pole's rest pose
`{hR:[-.12, 1.2, .1], hL:[.06, 1.3, .42]}` is written out 12 times (`:166` to `:181`); it belongs in `B.pole`.

**body.js `makeBody()`** (`body.js:95` to `:267`) holds the material dressing, the culling bounds, a two-bone IK
solver (`:128` to `:153`), the fist and thumb solver (`:157` to `:175`), the wrist solver (`:178` to `:203`), head
aiming, the pose language and the hurt spheres; `burnable()` (`:33` to `:66`) is a GLSL patcher. Split into
`burn-shader.js` (`NOISE`, `INK`, `burnable`), `ik.js` (`turnWorld`, `turnModel`, `aim`, `reach`), `hands.js`
(`fist`, `handFrame`, `wrist`) and `body.js` (assembly, `pose`, `solve`, the queries).

**controls.js** builds three DOM widgets (hint, pause screen, key strip: `controls.js:47` to `:53`), runs the keyboard
(`:61`), mouse (`:72`), pointer lock (`:86`), touch (`:101` to `:113`) and decides hint policy (`:56`). Split into
`hints.js` (`makeHints(root) -> {show(name, force), hide()}`), `keystrip.js` (`glow`, `taunt`) and `controls.js`
(input to actions only).

**smith-ai.js `update()`** (`smith-ai.js:121` to `:207`, 87 lines) is the cover-up, the guard, the approach, the tell,
the strike, the waiting turn, the grab and the spacing. Each phase of `plan.phase` deserves its own function
(`stepApproach`, `stepTell`, `stepStrike`, `stepIdle`), as `runScript` already is (`:210`).

**crowd.js `bake()`** (`crowd.js:35` to `:66`) is CPU skinning (`:45` to `:52`) plus material conversion plus
instancing; `bakePose(gltf, pose) -> geometries` would make it reusable and testable.

**burn.js `burn()`** (`burn.js:12` to `:92`) is four scenes in one function; name them `takeYou`, `crackGold`,
`burnEveryone`, `warmLight`.

**Chapters.** `chapters/street.js` `crowd()` (`:155` to `:192`) is the whole brawl director, and every `play()` mixes
choreography with effect bursts (for example `chapters/street.js:283` to `:291`). Effects that appear together
(flash, rings, spray, shards, shake) should be named set-piece helpers (see F21).

**Very long single lines in the fight folder** (characters): `fx.js:71` (748, a whole canvas texture built in an
inline function), `moves.js:209` (494), `burn.js:83` (465), `combat.js:383` (452), `moves.js:215` (448),
`sets/crater.js:19` (437), `burn.js:51` (418, a recursive function on one line), `sets/building.js:62` (396),
`fx.js:83` (389), `chapters/crater.js:88` (364, the whole `square` helper), `film.js:102` (301, the combat event
fan-out to five listeners).

### 2.2 The rest of the site

The same shape (one factory closure doing everything) repeats:

| Function                                                                      | Size                                                                                               | Jobs mixed                                                                                      | Split into                                                                                                               |
| ----------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `intro/index.html:225` to `:1155` (one inline IIFE)                           | about 930 lines; `build()` `:801` to `:1062` about 260, `frame()` `:364` to `:466` about 100       | the rain, the scene, the plan playback, input, the pills                                        | move to `intro/intro.js` with `rain.js`, `scene.js`, `pills.js`                                                          |
| `siege/game.js:58` `start()`                                                  | about 300; `frame()` `:253` to `:337` about 85                                                     | HUD DOM, renderer, input, spawn rules, steering, collision, scoring, the end sequence, teardown | `siege/hud.js`, `siege/input.js`, `siege/rules.js` (kills, EMP, opening; this is where bug 7.2.1 lives), `siege/loop.js` |
| `terminal/index.html:101` to `:312`                                           | about 210                                                                                          | the command table, history, rain, boot, reset                                                   | `terminal/terminal.js` and `terminal/commands.js` (a table of `{name, describe, run}`)                                   |
| `siege/zion.js:16` `buildZion`                                                | about 210                                                                                          | geometry, materials, collision radii                                                            | geometry table plus `collisionRadiusAt(y)` derived from it (section 4)                                                   |
| `city/sky.js:17` `createSky`                                                  | about 337                                                                                          | build, gold baking, bolts, draw, loop, API                                                      | `sky-build.js`, `bolts.js`, `sky-draw.js`                                                                                |
| `themes/depth.js:20` `SKIN.mount`                                             | about 200                                                                                          | dressing, observers, lights, water, steam, scheduler, globals                                   | the kit modules of S15                                                                                                   |
| `source/city-render.js:14`, `smith/street.js:32`, `room303/corridor.js:249`   | 194, 181, 110 lines; three shaders inline in street.js (`:91`, `:112` to `:143`, `:164` to `:175`) | build, shaders, update                                                                          | shaders to their own `.glsl.js` files                                                                                    |
| `page/dram.js:6`, `page/bus.js:6`, `page/cistern.js:8`, `siege/cockpit.js:10` | 180, 158, 145, 145                                                                                 | art, model, lookup rules, UI, test hooks                                                        | model (pure) plus view                                                                                                   |
| `siege-foes.js:135` `one()`                                                   | 130; its `update` (`:187` to `:262`) is a 75 line state machine                                    | AI state, animation, uniforms                                                                   | `foe-brain.js` (states as a table) and the rig (S13)                                                                     |
| `sentinel.js:59` `build`, `:192` `spawn`                                      | 130, 110                                                                                           |                                                                                                 | with S13                                                                                                                 |

Giant one-line statements outside the fight: `siege/fleet.js:59` (465 characters: the whole `ship` helper),
`siege/digger.js:42` (426, a recursive crack drawer, 16 statements), `resume/mainframe.js:39` (16 statements),
`page/faq.js:94` (13, the whole `set()` body), `siege-foes.js:185` (363, `blast()`, with a comma-operator
assignment), `themes/lastcity.js:168` (595, the longest line in the project), `themes/fields.js:201` (367, a LUT
built in an IIFE), `shared/state.js:15` (306, `themes.load` normalisation).

`source/city-render.js:103` `draw(T, cam, pass)` uses a `pass` flag to do two different jobs: make it `drawBodies`
and `drawGlow`. `themes/white/room.js` mixes DOM dressing, an input tracker (`:237` to `:248`), reaction rules
(`:221` to `:228`) and a scheduler; `themes/mobil/rail.js` mixes scroll physics, DOM re-parenting, storage, hash
routing and `SKIN.overHost`; `themes/chart.js` mixes map art, a route finder (`:53` to `:59`), keyboard navigation and
speech.

---

## 3. Naming

### 3.1 Cryptic one and two letter names beyond a tiny scope

These live for a whole module or a whole factory closure (hundreds of lines), not a loop.

| Where                                                       | Names                                                                 | Rename to                                                                                           |
| ----------------------------------------------------------- | --------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `film.js:76`, `:80`, `:87`, `:91`, `:95`, `:159`            | `H`, `$`, `ST`, `U`, `G`, `V`, `Z0`, `NAME`                           | `hud`, `query`, `street`, `grade` (the post uniforms), `gpuInfo`, `vec3`, `STREET_Z`, `visitorName` |
| `combat.js:81`, `:128`, `:260`, `:352`                      | `V`, `W`, `P`, `A`                                                    | `vec3`, `weapon`, `pressureRules`, `autoBlock`                                                      |
| `body.js:97`, `:115`, `:154`                                | `BU`, `V`, `Q`, `W`                                                   | `burnUniforms`, `vec3`, `quat`, `modelToWorld`                                                      |
| `moves.js:22`, `:39`                                        | `B`, `P` (both exported, `moves.js:374`)                              | `POSES`, `pose(base, overrides)`                                                                    |
| `animator.js:19`, `:21`                                     | `V`, `B`                                                              | `vec3`, `bones`                                                                                     |
| `crowd.js:32`, `:33`, `:43`                                 | `U`, `M`, `T`, `N3`, `N`, `P`, `Nn`                                   | `burnUniforms`, `matrix`, `boneMatrix`, `normalMatrix`, `count`, `positions`, `normals`             |
| `smith-ai.js:65`                                            | `P` (the current profile)                                             | `profile`                                                                                           |
| `blocks.js:60`, `director.js:12`, `coat.js:8`, `coat.js:18` | `B`, `D`, `G`, `K`, `S`                                               | `blocks`, `director`, `GRAVITY`, `SPRING`, `springs`                                                |
| `call.js:6`                                                 | `S` (window.STATE)                                                    | `state`                                                                                             |
| `trace.js:14`, `burn.js:10`, `trace.js:17`                  | `GL`, `N`                                                             | `GLYPHS`, `TRACE_POINTS`                                                                            |
| chapters, all files                                         | `c`, `yf`, `hf`, `cr`, `b`, `R`, `s`, `F` (`chapters/building.js:28`) | `ctx`, `youF`, `himF` (or `you.fighter` directly), `crater`, `building`, `room`, `side`, `floorY`   |
| `smith-ai.js:123`, `combat.js:257`, `film.js:310`           | `sdt`, `fdt`, `pdt`                                                   | `aiDt`, `fighterDt`, `poseDt`                                                                       |
| `film.js:101`                                               | `ft`, `rt`                                                            | `fightTime`, `realTime`                                                                             |

### 3.2 One name, different meanings (functions with similar names should behave alike)

| Name                                    | Meanings                                                                                                                                                                                | Fix                                                                                                                          |
| --------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `sided`                                 | `combat.js:166`: a move or its mirror, at random. `blocks.js:40`: the mirror if the blow comes from the other side (deterministic).                                                     | `randomlyMirrored(name)` and `mirroredForSide(name, side)`.                                                                  |
| `free`                                  | `combat.js:105`: can this fighter act now (predicate). `brawl.js:24`: take a free body from the pool (allocator).                                                                       | `canAct(f)`; `takeFreeBody()`.                                                                                               |
| `stop`                                  | `combat.js:397`: start a hit-stop. `smith-ai.js:278`: switch the AI off. `cine` and `controls` have neither.                                                                            | `startHitStop(hit)`; `ai.disable()` (with `ai.enable()` replacing `go()`).                                                   |
| `go`                                    | `smith-ai.js:77`: set his velocity toward you (its `dt` argument is unused). `smith-ai.js:279`: hand the AI back.                                                                       | `moveAlongDir(speed)`; `enable()`.                                                                                           |
| `ease`                                  | `cine.js:26`: smoothstep. `trace.js:128`: cubic ease out. `themes/depth/enter.js:5` and `resume/deus.js:76`: cubic ease in out. `themes/room303/corridor.js:298`: cubic ease out.       | Name the curve: `smoothstep01`, `easeOutCubic`, `easeInOutCubic`, in one shared module.                                      |
| `LONG`                                  | `moves.js:234`: attacks that are never auto-blocked. `film.js:56`: attacks that crack the glass (another set).                                                                          | `def.long` and `def.cracksGlass` (see F27).                                                                                  |
| `standing`                              | `combat.js:198`: list of foes still up. `director.js:10`: predicate. `brawl.js:78`: getter returning a list.                                                                            | `standingFoes(f)`, `isStanding(f)`, `brawl.standingFighters`.                                                                |
| `ahead`                                 | `combat.js:211`: foes inside a cone given in radians. `director.js:11`: predicate with the cone in degrees.                                                                             | `foesInCone(f, foes, {range, halfAngleRad})` and `isInFront(f, halfAngleRad)`; one unit.                                     |
| `pick`                                  | `smith-ai.js:80`: weighted move. `blocks.js:41`: block for a blow. `blocks.js:64`: auto-block pick with another signature.                                                              | `nextMove()`, `chooseBlock(blow, state)`, `autoBlock.chooseFor(def, hit, from, me)`.                                         |
| `hold`                                  | `controls.hold(on)` (drop input), `you.hold(weapon)`, `ai.hold = v` (wait your turn), `pole.hold(body)`, `director({hold})` (seconds), `move.hold` (clip clamps at its end)             | `controls.suppressInput(on)`, `you.equip(weapon)`, `ai.waiting`, `pole.attachTo(body)`, `turnSeconds`, `def.holdsLastFrame`. |
| `on`                                    | `makeCombat({on})` (sink), `controls.on(fn)` (subscribe, no unsubscribe), `orbit.on` (a boolean), `brawl.js:35` `on` (the current target), `ctx.on(type, fn)` (subscribe, auto-removed) | Observers: `addListener(type, fn) -> remove` everywhere (or `on`/`off` pairs). `orbit.enabled`, `brawl` `target`.            |
| `down`                                  | `combat.js:246` (function: knock down), `f.down` (seconds left on the ground, also `1e9` for "for good"), the `down` clip (`moves.js:203`), `crowd.js:69` (the lying instanced set)     | `knockDown(f)`, `f.groundedFor`, keep the clip name, `lyingCopies`.                                                          |
| `t`                                     | `f.t` (seconds into the current clip), `clock.t` (fight seconds), smith-ai's `t` (its own clock), you.js's `t` (`you.js:54`, accumulated and never read)                                | `f.moveTime`, `clock.now`, `aiNow`; delete you.js's `t`.                                                                     |
| `out`                                   | `f.out` (beaten for good), and `out` as the output vector parameter everywhere                                                                                                          | `f.finished`.                                                                                                                |
| `held` / `heldBy` / `holding` / `holds` | `f.held` (seconds a wind-up has been held), `f.heldBy` (array of grabbers), `f.holding` (the one grabbed), `f.holds` (boolean: this fighter grabs)                                      | `windUpHeld`, `grabbedBy`, `grabbing`, `canGrab`.                                                                            |

### 3.3 Nouns for values, verbs for actions

Functions that perform actions but are named like values or adjectives:

- combat.js: `perfect(f, g)` (`:335`) applies a perfect dodge: `applyPerfectDodge`. `cleared(f)` (`:219`) applies a
  clear: `applyClear`. `into(g, f, does, dir)` (`:187`): `pushIntoNextState`. `down(f)` (`:246`): `knockDown`.
  `idle(f)` (`:102`): `returnToStance`. `knock(f, name, stun)` (`:165`): `stagger`. `def(n)` (`:92`) returns a value
  and is fine as `moveDef`.
- film.js: `css()` (`:59`): `ensureStylesheet`. `crack()` (`:163`): `crackGlass`. `plain()` (`:425`):
  `playWithoutWebGL`. `quiet` (`:53`): `ignoreStopRejection`. `alive(t)` (`:125`) throws: `assertAlive`. `pace`
  (`:285`): `adaptQuality`. `lap` (`:295`): `recordLap`. `webgl()` (`:49`) is a predicate: `hasWebGL2()`.
- controls.js: `key`, `down`, `up`, `menu` (`:61`, `:72`, `:81`, `:85`) are event handlers: `onKey`, `onMouseDown`,
  `onMouseUp`, `onContextMenu`.
- crowd.js `put()` (`:77`): `writeInstance`. body.js `fist`, `wrist` (`:157`, `:191`): `curlFist`, `turnWrist`.
  you.js and him.js `shown()` returns a clip name: `standInClip()`; `steady()`: `holdStandIn()`.

Functions named like actions that return values or mix both:

- `smith-ai.js:72` `toYou()` returns the distance and also writes the module-level `dir`. Split into
  `directionToYou(out)` and `distanceToYou()`, or rename `measureToYou()` and document the side effect.
- `film.js:217` `getPhysics`, `:218` `getBuilding`, `:230` `getSky`, `:236` `getCrater` build on first call
  (`ensureBuilding`), and the chapters see them as `ctx.building()` beside `ctx.sets.building` (`film.js:252`,
  `:253`): a function and a value with the same noun. Use `ctx.loadBuilding()` and `ctx.sets.building`.
- `controls.js:116` the `look` getter resets the accumulated deltas when read: a getter with a side effect. Make it
  `takeLookDelta()`.

### 3.4 Conventions

- Factories are consistently `makeX` (good). The exceptions are `createStreet` (`themes/smith/street.js`, used at
  `film.js:87`) and `loadMoves` (fine, it is async loading).
- Event names are snake_case strings (`guard_break`, `perfect_dodge`, `script_done`), state names are cryptic short
  words (`off`, `spun`, `air`, `ground`, `open`, `rising`: `combat.js:64`, `:70`), limb codes are two letters
  (`hL`, `fR`). Keep snake_case for data strings but list every event and its payload in one typedef (section 4).
- Events disagree on the key for the subject: `{f}` for start, launch, down, up, state; `{from, to}` for hit, block,
  throw, open; `{f, by}` for cleared, skyward, finished. Pick `{subject, by}` or keep `{from, to}` for all.
- Failure modes differ for similar calls: `combat.start` returns false for an unknown move (`:95`), `moves.def`
  returns undefined, `moves.clip` and `moves.path` return null (`:353`, `:366`), `cine.shot` rejects
  (`cine.js:65`), `blocks.pick` returns null (`:43`), `crowd.lie` returns false (`:116`). Choose one (return null)
  and document it.
- Unit suffixes are missing from almost every number name: `RULES.hold` is seconds while `RULES.reach`, `RULES.grab`
  and `RULES.apart` are metres (`combat.js:53`); `director({hold})` is seconds; `orbit({gap})` metres;
  `PROFILES.walk` metres per second. Suffix them: `holdS`, `reachM`, `walkMps`, or group them by unit (section 4).

### 3.5 The rest of the site

**Single capitals overloaded across files.** `S` is the game state (`siege/game.js:117`), a time scale
(`siege/digger.js:17`), a size vector (`siege/latch.js:11`), fps stats (`siege/budget.js`), `window.STATE`
(`smith/main.js:19`, `terminal/smith.js:11`, `resume/mainframe.js:13`, `fight/call.js:6`, `lastcity/siege.js:9`),
`window.SITE` (`smith/surge.js:56`), a stage (`sentinel.js:195`), a pixel size (`matrix/crack.js:12`,
`matrix/impossible.js:11`), the street (`smith/world.js:46`) and the scene state (`intro/index.html:248`). `T` is a
texture loader (`siege/game.js:46`, `siege/zion.js:19`), timings (`digger.js:18`), tracers (`fleet.js:77`), a template
(`siege-foes.js:126`), a tile size (grid, swap, hijack), TERMINAL (`terminal/smith.js:11`), THEMES
(`matrix/room.js:36`) and a timer (`page/writing.js:44`). `Z` is Zion, a glass depth (`siege/cockpit.js:22`) and the
+z axis (`siege/swarm.js:23`). Module-level one-letter names also at `siege/game.js:69` (`K`, `FX`), `:89` (`G`),
`:91` (`Z`), `:93` (`P`), `:108` (`F`), `digger.js:13` (`V`), `:35` (`R`), `:64` (`G`), `siege-fx.js:101`
(`P`, `V`, `L`, `LM`, `K`), `:147` (`S0`, `S1`, `A`, `R`), `pod.js:120` (`R`, `W`, `H`), `page/main.js:8` (`U`),
`:22` (`C`), `terminal/index.html:106` (`D`), `resume/mainframe.js:208` (`D`), `:254` (`P`), `room303.js:13` (`R3`),
`:77` (`T`), `source.js:59` (`G`), `city/sky.js:13` (`K`), `fields/fx.js:21` (`F`), `room303/corridor.js:253` and
`smith/road.js:75` (`U`). The 2D context is `x` in some files (`smith/code.js:11`, `smith/street.js:22`,
`city/towers.js:16`, `siege/cockpit.js:117`) and `c` in others; in `city/towers.js:287` to `:289` `sx` is the
context and `x` a coordinate in the same function.

**One concept, several names.** Delay: `wait`, `sleep`, `api.wait`, `T.wait`. Typewriter: `say`, `type`,
`typeLine`, `slowLine`. Reduced motion: `reduce`, `still`, `REDUCE`. The visitor: `me()`, `ME`, `S.visitor()`,
`store.load()`. Unlocking a theme: `STATE.themes.unlock(id, true)` and `THEMES.unlock` on adjacent lines
(`matrix/crack.js:58`, `:59`). The current world: `WORLD` (`smith/main.js:24`) and `W` (`smith/early.js:5`).
Theme module entry points use about 20 verbs for one role: `mount`, `install`, `hooks`, a default export,
`create`, `createSky`, `createStreet`, `makeRoad`, `agent`, `corridor`, `flat`, `dress`, `arm`, `loop`, `track`,
`schedule`, `cork`, `rail`; entrances are `enter`, `arrive` (`lastcity/gate.js:18`) or `arrival`; teardown is
`destroy` (`room303/corridor.js:356`, `room303/flat.js:75`, `mobil/rail.js:164`) or `dispose`
(`smith/street.js:210`, `smith/road.js:130`); pausing is `hold`, `pause`, `rest`, `quiet` or `awake`. Proposed
contract for every theme submodule: `export function mountX(api, opts) -> {update?(dt), pause(), resume(),
dispose()}`. `ease` (four curves), `smooth` (smoothstep in `room303/fx.js:15` and `siege-fx.js:10`, path rounding in
`source/lanes.js:55` and `resume/mainframe.js:46`) and `rng` (two algorithms in `city/`) each mean different things.

**Nouns for actions.** `matrix`: `glitch()`, `impossible()`, `wrongPanel()`, `crack()`, `rabbit()`,
`sentinel()`, `emp()`; `smith/main.js:51` `stage()`; `siege/game.js` `objective()`, `css()`; `pod.js:100` `gl()`;
`resume/mainframe.js` `tag(p, msg, well)` (runs a challenge, and collides with `STATE.tag`), `deus()`, `ooze()`;
`themes/white/room.js:58` to `:309` (`banks`, `heroRow`, `simdLanes`, `versions`, `doors`, `labels`, `floors`,
`channels`), `room303/scenes.js:92` to `:306` (`cistern`, `graph`, `phone`, `traces`, `pour`), `chart.js:134`
`places()`. Rename to `showGlitch`, `drawBanks`, `runPortChallenge`, and so on; keep nouns for functions that
return the thing (`page/cistern.js:38` `flooded()` returns SVG and should be `floodedSvg()`).

**Abbreviations.** `page/faq.js` (`drawB`, `kb`, `NB`, `BS`, `sysB`), `page/bus.js` (`mlbl`, `mbus`, `rebus`),
`page/writing.js` (`nbr`, `syn`, `annT`), `page/cistern.js` (`bkts`, `blk1`), `page/latency.js` (`pct`, `GZ`,
`lastF`), `siege/game.js` (`kd`, `ku`, `muz`, `toF`, `hd`). Storage keys mix dotted (`architect.v1`, `mx.awaken`,
`gpu.tip`, `fight.v1`) and bare (`redpill`, `travel`, `cinematic`) names. No snake_case JavaScript identifiers were
found anywhere; the convention problem is abbreviation and length, not case.

**Private state on shared objects and DOM nodes.** `SKIN._ice`, `SKIN._rim` (`source.js:154`, `:278`, read by
`source/glow.js:18`), `sec._cw` (`depth.js:33`), `_r3on` (`room303/scenes.js:19`), `_chip`, `_tick`, `_ring`
(`page/bus.js`), `_sm`, `_was` (`smith/copy.js`), function properties as storage (`resize.t` in
`room303/flat.js:52`, `light.t` in `chart.js:172`). Use a `WeakMap` per module.

---

## 4. Make data mean something

### 4.1 The fighter object has no definition

A fighter is a plain object that grows about 60 fields across six files. `combat.js:401` sets 27 of them,
`film.js:269` resets 30 (a different list), `brawl.js:53` sets 9 more, and the rest appear on first write
(`lunge`, `lungeNext`, `opening`, `snaps`, `openAt`, `special`, `barrage`, `catFor`, `catDoes`, `state`, `heldBy`,
`holding`, `holds`, `pressure`, `crowd`, `clearing`, `skyward`, `groundAfter`, `thrownBy`, `cats`, `stepIn`,
`autoBlock`, `weapon`, `target`, `alive`, `out`, `scripted`, `rage`, `tell`, `lift`, `burst`, `floor`, `pile`,
`yawRight`, `winAt`, `queue`). Types change by field: `f.down` is a countdown in seconds that is also set to `1e9`
for "down for good" (`combat.js:232`, `film.js:175`); `f.crowd` is a boolean, but `blocks.js:64` passes it as
"how many are close" (see bugs). Proposed typedef at the top of combat.js:

```js
/**
 * A fighter in the combat. World space: metres, y up, the street runs along z.
 * @typedef {object} Fighter
 * @property {string} id                 'you', 'smith', or 'brawl<n>'
 * @property {'you'|'smith'} side        blows never land on their own side
 * @property {THREE.Vector3} pos          feet, world metres
 * @property {THREE.Vector3} vel          world metres per second
 * @property {number} yaw                 radians about +y; 0 faces +z; forward = (sin yaw, 0, cos yaw)
 * @property {number} hp                  0..maxHp
 * @property {number} poise               0..1; at 0 the next blow staggers
 * @property {number} focus               0..1; bullet time spends RULES.focusSpend per second
 * @property {MoveDef|null} move          the clip being played
 * @property {number} moveTime            seconds into move, in the clip's own time (before speed)
 * @property {number} stunLeft            seconds, fighter time; 0 when free
 * @property {number} groundedLeft        seconds, fighter time; Infinity when finished (not 1e9)
 * @property {number} thrownLeft          seconds, fighter time
 * @property {number} invulnerableLeft    seconds (was iframes)
 * @property {{name: FighterState, untilT: number}|null} state   untilT on clock.now
 * ...
 */
```

The same applies to the move def (documented in prose at `moves.js:12` to `:16`, but `does`, `long`, `style`,
`answers`, `opens`, `pace`, `root`, `mirrored`, `held` are not listed), the hit (`moves.js:12`, missing `t0`/`t1`
units and that `limb` may be `'pole'`), the combat events (`combat.js:7` to `:8` lists names, not payloads), the
chapter context (`film.js:249`: 50 members, no list anywhere), the pose (`body.js:6` to `:11` describes it well;
make it a `@typedef Pose`), and the AI script step (`smith-ai.js:17` to `:19`).

### 4.2 Coordinate conventions are scattered

The real conventions are consistent but written down only in passing: y up and metres (`body.js:7`), a body faces
+z at yaw 0 (`body.js:7`, `animator.js:9`, `moves.js:235`, `trace.js:157`), your right is -x when you face +z
(`you.js:128`), a camera looks down its own -z so the view adds pi (`you.js:95`), pose hand and foot points are in
the body's own space with +x the figure's left (implied by `moves.js:23`, never stated), and the street is the strip
x in [-12.5, 12.5], z in [Z0 - 40, Z0 + 32] with `Z0 = -26` (`film.js:95`, `:104`). Put all of it in one comment
block in `geom.js` next to `forwardOf` and `rightOf`, and have the other files link to it.

### 4.3 Five clocks, none named for what they are

| Clock                | Where                  | What it is                                                                                                |
| -------------------- | ---------------------- | --------------------------------------------------------------------------------------------------------- |
| `rt`                 | `film.js:101`, `:301`  | real seconds since the film began, paused when the game is paused                                         |
| `ft`                 | `film.js:101`, `:303`  | real seconds times the film's slow factor times the replay scale                                          |
| `combat.clock.t`     | `combat.js:80`, `:253` | `ft` minus hit-stops, eased back after each one                                                           |
| fighter time (`fdt`) | `combat.js:257`        | clock time times bullet time times `f.scale`; all of `stun`, `down`, `thrown`, `iframes` count down in it |
| clip time (`f.t`)    | `combat.js:268`        | fighter time times the move's `speed`                                                                     |
| the AI's `t`         | `smith-ai.js:124`      | yet another accumulation of fighter time, used for its own timeouts                                       |

Absolute times (`guardT`, `dodgeT`, `state.until`, `winAt`) are on `clock.t`; countdowns are in fighter time. Name
fields by kind (`...AtT` for an absolute time on `clock.now`, `...Left` for a countdown) and say which clock in the
typedef. The chapters' `c.wait(s)` is `ft`, `c.real(s)` is `rt`, `c.until(..., {timeout})` is `rt` (`film.js:131`):
worth a line in the ctx typedef, since a timeout during slow motion is not the same length as a wait.

### 4.4 Magic numbers that should be named

In combat.js, beyond `RULES` (which is a good start: `combat.js:53` to `:58`):

| Value                                                   | Meaning                                                                            | Where                                                                    |
| ------------------------------------------------------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| `1.1`                                                   | seconds on the ground in the `ground` state                                        | `combat.js:192`, `:264`, `film.js:152`; `combat.js:49` says "down 1.1 s" |
| `2.2`                                                   | seconds of an ordinary knockdown                                                   | `combat.js:246`                                                          |
| `.9`                                                    | stun while getting up                                                              | `combat.js:233`, `:265`                                                  |
| `1.2`                                                   | fallback throw time                                                                | `combat.js:153`, `:169`                                                  |
| `8`                                                     | ground friction, 1/s (also in the stepIn math)                                     | `combat.js:241`, `:290`                                                  |
| `5.2`, `.32`                                            | dodge speed (m/s) and invulnerability (s)                                          | `combat.js:126` to `:127`                                                |
| `3.5`, `7`, `.5`, `.28`, `.9`                           | push on `off`, launch speed on `air`, stagger after escape, hit stun, stagger stun | `combat.js:189`, `:191`, `:231`, `:395`, `:394`                          |
| `.02`, `.04`, `.11`                                     | poise cost of an auto-block, a block, a hit (times force)                          | `combat.js:356`, `:370`, `:377`                                          |
| `.25`, `.3`, `1.2`                                      | focus needed for bullet time, focus from a beckon, damage multiplier in focus      | `combat.js:114`, `:235`, `:375`                                          |
| `14`, `.5`, `2.2`                                       | flight lift accel, burst drag, normal drag                                         | `combat.js:283`                                                          |
| `.9`, `3`, `2.4`, `.8`, `.85`, `1`, `4.5`, `2.6`, `3.5` | step-in reach and maximum per move kind                                            | `combat.js:128`, `:130`, `:181`                                          |
| `RULES.grab + 1.4`                                      | how far a throw can reach in a choice                                              | `combat.js:183`                                                          |
| `1e9`, `99`, `9`, `1e-9`, `1e-6`                        | sentinels for "forever", "no target", "zero length"                                | `combat.js:88`, `:146`, `:175`, `:232`, `:83`                            |

In smith-ai.js the PROFILES table is the model to follow (`smith-ai.js:39` to `:59`); the numbers outside it are
not: `1.65` and `1.25` (the 1.4 m spacing between attacks, `:204` to `:205`), `4.8`, `3.2`, `-2.2`, `1.1` (the
waiting ring, `:190`), `2.5` (approach timeout, `:157`), `.45`, `.8`, `3`, `1.5`, `2.5` (guard and press windows,
`:140`, `:148`, `:223`), `.1` (the parry lead, `:141`, `:144`), `1.2` (streak window, `:262`). They belong in a
`SPACING` and a `TIMING` table beside PROFILES.

In you.js: the eye height `1.6` and `1.62` (`you.js:57`, `:59`) next to `EYE = {up:.07, fwd:.1}` (`:24`); the knock
envelope `.05`, `.08`, `.6` (`:45`); the perceive limits `.5`, `-.45`, `.1` (`:93`); the FOV widening `14` (`:100`);
the flip threshold `.6` and `1.2` (`:106`). In the chapters: positions like `Z0 + 15`, `Z0 + 3.2`, `-8.5`, heights
`12`, `12.4`, `H0 = 110`, speeds `15`, `20`, `22`, `26`, `30`, `36`, and the health floors `.2`, `.25`, `.3` with costs
`.05`, `.1`, `.12`, `.15` (`chapters/sky.js:42`, `:73`, `chapters/street.js:291`, `chapters/building.js:133`,
`chapters/crater.js:157`). A per-chapter `STAGE` table (`{youAt, himAt, stormLevel, profile}`) would make each
`setup` a lookup.

### 4.5 If/else chains that should be tables

- `combat.js:187` to `:195` `into()`: four branches on the next state. A table:
  `const STATE_EFFECT = {off:{clip:'stagger', push:3.5}, spun:{clip:'spin_away'}, air:{clip:'stagger', up:7},
ground:{knockDown:true, groundedS:1.1}}` with one function applying it.
- `combat.js:397` `stop()`: force thresholds `>= 5` finisher, `>= 2` heavy, else light. A bracket table
  `HIT_STOP = [{minForce:5, seconds:.2}, {minForce:2, seconds:.11}, {minForce:0, seconds:.05}]`, the "tax bracket"
  shape, replacing both the ternary and `RULES.stop`.
- `combat.js:200` to `:210` `situation()`: seven rules in order (held by two, held by one, swung at from all round,
  ten close, four very close, three in a line, two close). A list of `{kind, test(f, foes)}` checked in order.
- `moves.js:349`: a four-level nested ternary for `does`. A `DOES_BY_KIND = {block:'block', parry:'block',
react:'react', special:'special'}` lookup.
- `moves.js:328`: height bands `y > 1.3 ? 'high' : y > .75 ? 'mid' : 'low'`. `HEIGHT_BANDS = [[1.3, 'high'],
[.75, 'mid'], [-Infinity, 'low']]`.
- `blocks.js:20` to `:26` `blowOf()`: regex and kind tests. A table keyed by `(kind, height)`.
- `film.js:164` to `:184` `react()`: a 13-branch else-if on event type. `const REACTIONS = {hit, block, parry,
guard_break, state, open, perfect_dodge, finished, down, focus_on, focus_off, start}`.
- `moves.js:257` to `:264` `MOCAP`: positional tuples `['kick', 1.5, .4, true, {release, end}]` described by two
  contradicting comments (`moves.js:255`, `:256`). Use objects: `{kind:'kick', speed:1.5, travelScale:.4, air:true}`.
- `moves.js:44`: every key carries a third entry (`'out'`, `'lin'`, `'in'`) that the comment says is no longer used.
  Remove it from all 180 lines of `HAND`, or use it.

### 4.6 The rest of the site

- **The story record is documented wrongly.** `shared/state.js:6` documents `story.v1` as `{pod, watched, siege,
smith:{act, taken, at, away}}`. `watched` is never used; the keys actually written include `fieldsWarn`,
  `shotOnce`, `scar`, `mainframe`, `fight`, `smith.worlds`, `smith.clock`, `smith.next`, `smith.hinted`,
  `smith.said`, `smith.started`, and `smith.act` is a number or the string `'done'`. Replace the comment with a
  `@typedef Story` listing every field, its type and who writes it.
- **The DRAM render state** `st = {W, H, gut, cell, cols, rows, TOP, row, refreshing, ptr, bits, charge, t, count,
recent, p95, p99, mx, total}` is destructured by every theme (`fields.js:117`, `city.js:97`, `room303.js:143`,
  `source.js:61`) and defined nowhere. A `@typedef DramState` in `page/dram.js`, with units (pixels, seconds).
- **SVG viewBox spaces with no named size.** The cistern's 1000 by 720 box is converted with `/10` and `/7.2`
  (`room303/scenes.js:100`, `source.js:287`), the writing graph's 1000 by 656 with `/6.56` (`source/glow.js:80`), the
  chart's 1000 by 620 with `/6.2` (`chart.js:141`). Export `CISTERN_VIEWBOX = {width:1000, height:720}` and a
  `toPercent(point, viewBox)` helper. `room303/scenes.js:96` to `:143` re-types cistern geometry (445, 505, 565,
  `756-250`, 553, 592) instead of using the `{L1, L2, L3}` the page already passes to the other themes.
- **Terse data keys.** `shared/data.js` writing nodes `{t, k, x, y, w}`, WAL entries `{yr, t, d}`, `cls:'a'` to
  `'d'`, and positional tuples for the FAQ, clusters and worlds. Name the keys (`title`, `kind`, ...); a content file
  is read far more often than it is written.
- **Clocks.** `siege-foes.js:270` `NOW` is in milliseconds derived from the game's seconds; `siege/pilot.js:69` pulses
  from `performance.now()` and keeps running while paused; `sentinel.js:214` to `:255` mixes `now` (ms) with `t`
  (s); `siege/game.js:347`, `:351` run the end animation at a fixed `1/60` dt, so it plays twice as fast at 120 Hz.
  Name times with their unit (`nowMs`, `tS`).
- **Tuning numbers in the siege.** The low-hull threshold `.35` appears three times (`siege/game.js:212`, `:312`,
  `:333`); the EMP radius 90 (`:203`), strike distance 45 (`:302`), view cones `cos(.5)` and `cos(.75)` (`:301`,
  `:305`), range 260 (`:224`, `:226`), fire cooldown `.11` (`:307`) belong in one `SIEGE` table like the fight's
  `RULES`. `Z.HOLE || 15` (`siege/digger.js:61`) defaults to a value that disagrees with the real 15.6, and `Z.K || 1`
  (`siege/fleet.js:42`, `:51`, `:59`) never takes its default. `6.28` and `arc(..., 0, 7)` stand for 2 pi in eight
  places (`siege/swarm.js:22`, `siege/fleet.js:59`, `siege-fx.js:172`, `:202`, `siege-foes.js:260`, `sentinel.js:251`,
  `siege/cockpit.js:123`, `:127`); `matrix/impossible.js` uses both `.8660254` (`:13`) and `.866` (`:33`, `:35`).
- **Chains that should be tables.** `siege/zion.js:213` derives collision radii from height with a ternary chain
  (`pd.y<10?27:pd.y<26?23:pd.y<38?17:11`) typed separately from the tier table at `:158`; derive it from the table.
  Also `page/bus.js:27` to `:30` (sides 0 to 3), `resume/mainframe.js:39`, `matrix/room.js:74` to `:78` (mouth by
  reaction, while tilt and brow are already tables at `:52`, `:67`), `terminal/smith.js:76` to `:84`, `matrix/hunt.js:88`
  (a six-deep ternary), `siege/game.js:157` to `:162` (keys), `themes/white/screens.js:59` to `:72`, `:128` to `:132`,
  `city/towers.js:60` to `:78`, `chart.js:159` to `:161` (whose two branches at `:161` are identical).
- **Shader surface ids.** `room303/corridor.js:40` to `:130` branches on `s == 0` to `s == 6`, matched by hand to the
  instance layout at `:256` to `:261`. Name them once in JS and inject them as `#define`s.
- **JS timers matched by hand to CSS durations.** 1150 ms in `depth.js:200` against 1.1 s at `depth.css:112`; the same
  pair at `lastcity/mount.js:177` and `lastcity.css:99`; 1200 ms at `mobil/station.js:250` against `mobil.css:52`.
  Listen for `animationend`, or read the duration from the CSS variable.

---

## 5. Folder documentation

The only READMEs in the project are the root `README.md` and `tools/sentinel-render/README.md`. The root README
describes `main/`'s folders in one table but not their files. Every in-scope folder lacks a README:

| Folder                                                                                                                                                | Notes                                                                                                                         |
| ----------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `main/`                                                                                                                                               | the root README covers it in one table; a folder README should list `index.html`, `matrix.css`, `sentinel.js`                 |
| `main/events/`                                                                                                                                        | `pod.js`, `nospoon.js`, `siege-foes.js`, `siege-fx.js` sit beside three subfolders                                            |
| `main/events/fight/`                                                                                                                                  | 28 files plus two subfolders; draft in appendix A                                                                             |
| `main/events/fight/chapters/`                                                                                                                         | covered by appendix A (one line per chapter file)                                                                             |
| `main/events/fight/sets/`                                                                                                                             | covered by appendix A                                                                                                         |
| `main/events/siege/`                                                                                                                                  | 13 files, including `harness.html` and `play.html`                                                                            |
| `main/events/smith/`                                                                                                                                  | 7 modules and a stylesheet                                                                                                    |
| `main/matrix/`                                                                                                                                        | 15 modules                                                                                                                    |
| `main/page/`                                                                                                                                          | 12 modules and 12 stylesheets                                                                                                 |
| `main/themes/` and each of `city/`, `depth/`, `fields/`, `lastcity/`, `mobil/`, `mobil/tex/`, `room303/`, `smith/`, `smith/tex/`, `source/`, `white/` | 12 folders; `themes/lastcity.js:14` points readers to `lastcity/README.txt`, which does not exist                             |
| `shared/`                                                                                                                                             | `state.js` has a good header comment, but it is out of date (section 4.6)                                                     |
| `terminal/`, `resume/`, `intro/`, `intro/tools/`                                                                                                      |                                                                                                                               |
| `tools/`, `tests/`, `docs/`                                                                                                                           | outside the audit, but `tests/` especially needs a map (which suite needs the snapshot server, which page each script drives) |

The fight folder is the best placed to start, because every file already opens with a header comment describing its
API; the README draft in appendix A is taken from those headers.

---

## 6. ESLint

There is no lint setup. The rules that would catch this codebase's real problems, and roughly how often they would
fire on today's code:

| Rule                                           | Setting                                                                                    | What it catches here                                                                                                                                                                                                                                         | Expected volume                                                                                                                            |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `max-statements-per-line`                      | `{max: 2}`                                                                                 | the packed one-liners (`combat.js:383` holds 13)                                                                                                                                                                                                             | very high: about 1,300 lines hold 4 or more statements; 410 in the fight folder                                                            |
| `max-len`                                      | `{code: 120, ignoreStrings, ignoreTemplateLiterals, ignoreRegExpLiterals}`                 | the 3,206 lines over 120 characters                                                                                                                                                                                                                          | very high (moves.js alone: 163)                                                                                                            |
| `id-denylist`                                  | `V, Q, B, D, S, T, U, P, G, H, W, M, N, A`                                                 | module and closure scoped single capitals (section 3.1)                                                                                                                                                                                                      | high in fight, themes, siege                                                                                                               |
| `id-length`                                    | `{min: 2, exceptions: [i, j, k, n, t, u, x, y, z, a, b, e, f, g, h, p, q, r, s, v, w, _]}` | catches the remaining one letter names outside loops; the exception list keeps loop and math variables                                                                                                                                                       | medium                                                                                                                                     |
| `max-lines-per-function`                       | `{max: 80, skipComments: true, skipBlankLines: true}`                                      | `film.js` `start` (about 360), `combat.js` `makeCombat` (about 330), `makeBody`, `makeSmithAI`, most theme mounts                                                                                                                                            | medium (the factories are closures, so expect every `make*`)                                                                               |
| `complexity`                                   | `15`                                                                                       | `act`, `strike`, `update`, `react`, `situation`, `smith-ai update`, `hear`                                                                                                                                                                                   | medium                                                                                                                                     |
| `max-depth`                                    | `4`                                                                                        | nested tick callbacks in chapters                                                                                                                                                                                                                            | low                                                                                                                                        |
| `no-unused-vars`                               | `{args: 'after-used', argsIgnorePattern: '^_', caughtErrors: 'none'}`                      | `you.js:26` `controls`, `you.js:36` `t`, `animator.js:45` and `:54` `fade`, `smith-ai.js:77` `dt`, `combat.js:61` `DIRKICK` reachable only by actions no one sends                                                                                           | medium                                                                                                                                     |
| `no-shadow`                                    | `{hoist: 'functions'}`                                                                     | `brawl.js:41` `pool` shadows the pool of `:21`; the arrow parameter `h` shadows a local `h` at `brawl.js:25`, `:37`, `:74`; `combat.js:134` `can` shadows the `can` of `:136`                                                                                | medium                                                                                                                                     |
| `no-use-before-define`                         | `{functions: false, variables: true}`                                                      | the call-order dependencies: `film.js:152` (`taunting`, declared `:162`), `film.js:105` (`ctx`, `:249`), `smith/main.js:109`, `page/bus.js:46`, `:139`                                                                                                       | low, each one worth fixing                                                                                                                 |
| `prefer-const`                                 | `error`                                                                                    | `let` never reassigned                                                                                                                                                                                                                                       | low to medium                                                                                                                              |
| `eqeqeq`                                       | `['error', 'always', {null: 'ignore'}]`                                                    | loose comparisons: only `themes/white/room.js:194` today; keeps it that way                                                                                                                                                                                  | very low                                                                                                                                   |
| `no-unused-expressions`                        | `{allowShortCircuit: false}`                                                               | `chapters/crater.js:100` (`headPos(tmp) && ripple.set(...)`), `orbit.js:40` (`start(...) \|\| start(...)`)                                                                                                                                                   | low                                                                                                                                        |
| `no-empty`                                     | `{allowEmptyCatch: false}`                                                                 | 39 one-line empty `catch (e) {}` blocks site-wide, 10 in the fight (for example `film.js:46`, `:226`, `:233`, `:240`, `:357`, `:419`); the one at `film.js:419` swallows a failure halfway through `start.cleanup`, leaving the rest of the disposals undone | medium                                                                                                                                     |
| `no-implicit-globals`, `no-restricted-globals` | restrict `window.X =` writes                                                               | `window.FIGHT`, `__film`, `SMITH_STREET_PAUSE`, `STATE`, `THEMES`, `MATRIX` (`film.js:413`, `:438`, `call.js:22`)                                                                                                                                            | low, but useful to keep the globals deliberate                                                                                             |
| `local/no-code-in-line-comment`                | custom, below                                                                              | a `//` comment that swallows code after it on the same line                                                                                                                                                                                                  | 3 hits on today's code: the real bug at `chapters/street.js:164`, and two harmless ones (`themes/city/fore.js:137`, `themes/mobil.js:306`) |

No core rule detects "code after a mid-line `//`", which is the worst bug found (section 7). The config in appendix B
includes a 20-line local rule that does; it was checked against the whole tree with the same pattern.

**Adding it with a minimal footprint.** The site ships no build, so the linter should be a dev-only tool:

1. Add a root `package.json` with only `"private": true`, a `"type": "module"`, a `lint` script and three
   devDependencies (`eslint@9`, `@eslint/js@9`, `globals@15`). `node_modules/`, `package.json` and
   `package-lock.json` are already in `.gitignore` (the last two at the bottom), so either commit them deliberately
   (remove those two lines) or keep them local.
2. Put `eslint.config.js` (appendix B) at the root.
3. Run `npm run lint` (or `npx eslint main shared terminal resume intro`).
4. Start with the high-volume layout rules (`max-len`, `max-statements-per-line`, `max-lines-per-function`) at
   `warn` so the real errors (`no-unused-vars`, `no-shadow`, `no-undef`, the comment rule) are not buried, and turn
   them to `error` folder by folder as the refactor reaches each one.

A zero-install alternative is `npx eslint@9 ...`, which works only if the config imports nothing: drop the two
imports, replace `js.configs.recommended` with the rules you want listed by hand, and list the browser globals the
code uses (window, document, matchMedia, requestAnimationFrame, performance, localStorage, sessionStorage,
innerWidth, innerHeight, devicePixelRatio, addEventListener, removeEventListener, getComputedStyle, fetch, crypto,
URL, URLSearchParams, location) instead of importing `globals`.

---

## 7. Bugs and fragile patterns found in passing

### 7.1 Fight folder

1. **A comment swallows four statements (real bug).** `chapters/street.js:164`:
   `c.mark('crowd'); you.view('over');   // (your view: on whoever comes at you, brawl.js) yf.crowd = true; yf.pressure = 0; c.free = true; c.hint('crowd', true);`
   Everything after `//` is a comment, so in the real brawl `yf.crowd` is never true. The whole pressure system and
   all six clears (`combat.js:120`, `:125`, `:260`, the CLEARS table at `:75`) never run for you; the "crowd" hint
   never shows; and `c.free` stays false (set at `:156`) until `copyAttempt` happens to set it at `:81`. If no body
   steps out for the copy attempt (`:64` returns early), you cannot act for the whole brawl. The unit test of
   pressure (`tests/combat.py:27`) builds its own fighters, so the suite stays green. Fix: move the comment to its
   own line above. Introduced before the current uncommitted changes (it is in `3248bca`).
2. **The monkey style can never be chosen.** `blocks.js:64` passes `crowd: me.crowd ?? 1`, but `f.crowd` is the
   boolean "in the brawl" flag. `makeBlocks` expects a count (`blocks.js:6`, `:34`: `(state.crowd || 1) >= 3`), and
   `true >= 3` is false. Pass the number of standing foes within a couple of metres instead (combat already computes
   it for pressure at `combat.js:260`).
3. **A fast second click counts as a held punch.** `controls.js:78` to `:79` starts a 250 ms timer that checks the
   shared `lmb`, not the press that started it. Click, release and click again within 250 ms (the hint at
   `controls.js:18` asks for exactly that rhythm) and the first timer sees the second press, emits `punch_hold`
   almost at once, and the release then emits `punch_release`. In bullet time that is a cannon punch
   (`film.js:149`). Fix: `const press = lmb = {...}; setTimeout(() => { if (lmb === press && !press.heavy) ... })`.
4. **The terminal's reset does not reset the fight.** `shared/state.js:36` to `:41` (`forget`, called from
   `terminal/index.html:204`) clears three localStorage keys and six sessionStorage keys, but not `fight.v1`
   (`film.js:43`), so after "forget everything" the fight still says "You got as far as ..." and offers to skip the
   chapters won before. It also leaves `architect.secret` (`matrix/visitor.js:27`), `fight.from` (`call.js:24`),
   `smith.corrupt` (`terminal/smith.js:46`) and `gpu.tip` (`siege/budget.js:34`). Commit `96e13d9` describes reset
   as wiping everything. Fix: one registry of storage keys in `shared/state.js` (see the storage helper in 1.2).
5. **Stale test hooks.** `tests/film.py:400` reads `window.__film.push`, which film.js no longer exposes
   (`film.js:413` to `:414`), so `r['push'] > 1` compares `None` and the f-string `:.1f` raises in Python. The test
   bot (`tests/film.py:193` to `:205`) still sets `F.controls.held.w` (removed with walking) and sends `guard_on` /
   `guard_off`, which `press()` now drops (`film.js:154`). `tests/combat.py:65` to `:70` re-declares move defs by
   hand, so any change to `moves.js` data has to be mirrored there. The chapters also leave results on the shared
   ctx for the tests and for later chapters (`c.broken`, `c.torn`, `c.mashed`, `c.rim`, `c.outAt`, `c.buriedAt`,
   `c.wallAt`: `chapters/building.js:90`, `:95`, `:132`, `chapters/sky.js:70`, `chapters/crater.js:30`, `:116`,
   `:130`); `rage.setup` reads `c.buriedAt` from the chapter before (`chapters/crater.js:128`). Give the test hooks
   one documented object (`window.__film.probe`) and keep chapter results in `ctx.results[chapterName]`.
6. **Touch input is half wired.** The touch layer emits `guard_on`, `guard_off`, `dodge_l`, `dodge_r` and `focus`
   (`controls.js:104` to `:112`), but film.js forwards only `ACTS` (`film.js:58`, `:154`), so holding, swiping and the
   "Slow" button do nothing, while the header (`controls.js:15` to `:16`) still promises them.
7. **Dead branches after the last commit removed guard, dodge and the WASD kicks.** `combat.js:61` (`DIRKICK`) maps
   actions nothing sends; `combat.js:60` (`KICKS`) is reachable only by a fighter without `cats`, and every AI sets
   `cats` (`smith-ai.js:69`). The chapters still drop a guard you can no longer raise (`chapters/air.js:30`,
   `chapters/sky.js:32`, `chapters/crater.js:148`, `chapters/street.js:106`, `:131`, `:156`, `:218`), and the
   crater's rush still waits for a parry or perfect dodge you cannot make (`chapters/crater.js:72` to `:74`).
8. **physics.js keeps a stale scale.** In `box()` (`physics.js:24` to `:32`) the module scratch vector `s` is set only
   when the target is an Object3D (`:26`), yet `b.scale = s.clone()` is stored for every body. An instanced brick
   therefore inherits the scale of whichever Object3D was boxed last. Harmless today only because the scaled rubble
   (`sets/crater.js:53` to `:55`) is created after the last brick is smashed. Also, `physics.js:40` copies a world
   quaternion into a child's local quaternion while correcting only the position for the parent, and there is no
   `dispose()` (the Rapier world is never freed).
9. **Cleanup stops at the first failure and misses half the resources.** `film.js:419` wraps seven disposals in one
   `try { ... } catch (e) {}`; the first throw skips the rest silently. FX, the code rings, the trace (which has a
   `dispose`, `trace.js:154`), the sets (`sets/building.js:124`, `sets/sky.js:56`), physics, the brawl's bodies and the
   pole are never disposed.
10. **The DRAM never stops drawing.** `hud.js:64` to `:73` redraws all 19,712 dots every frame for as long as the
    canvas is attached, long after the reveal ends, and a second `dram()` call starts a second loop on the same
    canvas.
11. **Misplaced comments that now describe the wrong line.** `combat.js:77` ends the CLEARS table with "the states a
    dodge gets you out of", which describes `BREAK` at `:71`; `combat.js:196` "down for good" sits above `standing`,
    while `finish` is at `:232`; `film.js:116` carries the pole's comment, which belongs on `:115`; `chapters/sky.js:10`
    ends with "how high: above the towers", which describes `H0` at `:7`; `moves.js:255` and `:256` give two
    different layouts for the same MOCAP tuple.
12. **Event payloads differ for the same event.** The skyward hit emits `hit` without `counter` (`combat.js:383`)
    while the ordinary hit includes it (`:384`).
13. **Temporal dead zone ordering in film.js.** `press()` reads `taunting` (`film.js:152`) declared ten lines later
    (`:162`); the `bounds` callback passed at `:105` reads `ctx`, declared at `:249`; `react()` runs during
    `makeYou` (via `combat.add`, `combat.js:402`) before `you` exists, which the comment at `:182` works around by
    comparing ids. It works because of call order only; splitting film.js (section 2) removes it.

### 7.2 The rest of the site

1. **A double-tap roll's kills never open the exit.** `siege/game.js:162` adds `latch.roll(side)` to `S.kills` but,
   unlike every other kill path (`:188`, `:193`, `:206`), never checks `S.kills >= OPEN_AT` to call `openUp()`, and
   charges no EMP. If the last kills come from a roll, the way out stays shut until another kill. A single
   `addKills(n)` used by all four paths fixes it and is the DRY fix too.
2. **A failed Sentinel load is cached for the session.** `sentinel.js:18` to `:28` keeps the rejected promise in
   `kit`, so one network blip disables Sentinels until reload; `siege/game.js:52` resets its own copy on failure,
   `sentinel.js` does not. The same function loads `'models/sentinel.glb'` and `'textures/fx/...'` relative to the
   page (`:24` to `:25`), so it only works from `main/`; `siege/game.js:19` uses `import.meta.url` correctly.
3. **Attribute escaping holes.** `terminal/index.html:105` `esc` does not escape `"`, and it is used inside
   `href="${esc(x.url)}"` (`:156`, `:160`). `page/writing.js:25` to `:26` put `${n.t}` into innerHTML and a `title`
   attribute unescaped although `:20` escapes the same value; also `page/writing.js:40` (`data-q="${q}"`), `:62`,
   `:67`, `:93` to `:94` and `page/cistern.js:97` to `:99`. The data is the owner's own today, but the visitor's name
   flows into some of these pages; one `escapeHtml` (S11) closes it.
4. **Dead code.** `siege-fx.js:144` to `:308` (`makePuffs`, `makeFlares`, `dotTexture`, `makeDust`, `glyphAtlas`,
   `screenMaterial`, about 165 lines) and the `smooth` export at `:10` are used nowhere (checked by grep across the
   tree). `SKIN.leave` is never called (worlds switch by reload, `themes/themes.js:56` to `:67`), so
   `lastcity.js:288` with `lastcity/gate.js:31` to `:41`, `room303.js:229` with `room303/fx.js:48` to `:54`, and
   `white.js:343` with `white/fx.js:165` to `:174` are dead, as are `white/fx.js:148` to `:162` and `mobil/fx.js:159`
   to `:177`. Unused imports and names: `siege-foes.js:10` `clamp`, `matrix/main.js:11` `$` and `:15` `uncover`,
   `siege/fleet.js:10` `DEG`, `page/simd.js:26` `running` (written, never read), `resume/deus.js:107`
   (`small ? 34 : 34`), `siege-foes.js:168` `lurk`, `themes/themes.js:43` `esc`, `white/room.js:7` `wait` and
   `onScreen`, `smith/street.js:178` (four unused scratch objects).
5. **Resources and listeners that outlive their use.** `room303/corridor.js:356` `destroy()` cancels the frame loop
   only: the resize listener (`:325`), the ResizeObserver (`:326`), a `setInterval(measure, 2500)` that forces layout
   every 2.5 s even in a hidden tab (`:327`) and the GL resources stay. `smith/street.js:210` `dispose()` skips
   `road.dispose()` (`smith/road.js:130`), the PMREM texture (`:51`) and the storm material. `resume/mainframe.js`
   never calls the Deus scene's `dispose()`, so its WebGL context and loop live on; `:125` to `:127` never remove
   four listeners. `siege/game.js:166`, `:168` never remove the root's `pointerdown` and `contextmenu`.
   `smith/main.js:106`, `matrix/visitor.js:69`, `matrix/hunt.js:162` start intervals that never stop, and
   `smith/main.js:106` re-parses localStorage up to nine times per tick. `source.js:143` never revokes its object URLs.
6. **Timers that race.** Rapid EMP cuts do not clear the previous cut's timers, so the lights come back early
   (`mobil/station.js:236` to `:239`, `city/sky.js:346` to `:347`); `depth` and `lastcity` do clear them.
7. **Misc.** `page/faq.js:58` `alloc('sys')` can return -1 and `pool[-1].toks` then throws. `matrix/crack.js:82`
   shows an error page as source because it never checks `r.ok`. `smith/surge.js:85` restores the page title from a
   hard-coded string instead of the one `smith/main.js:149` replaced. `smith/surge.js:86` and `matrix/crack.js:58`
   call `window.STATE` without the guard used everywhere else. `white/screens.js:202` resizes only when the width
   changes, so a height-only change stretches the image. `white/room.js:194` is the one `==` in the codebase.
   `terminal/index.html:114` `let prompt` and `:201` `let confirm` shadow the window functions, and `confirmNo` is
   used by `exec` (`:209`) before its declaration (`:232`); `smith/main.js:109` (`busy`, declared `:120`) and
   `page/bus.js:46` (`TARGET`, declared `:71`) rely on the same call-order luck as film.js. `smith/road.js:90`,
   `:104` put `//` comments inside GLSL strings spliced into three.js shader chunks: anything three.js appends on
   that line in a future version is commented out silently.
8. **Global state.** About 30 `window` globals are written (`SKIN`, `THEMES`, `CHART`, `CITY`, `FIELDS`, `LASTCITY`,
   `MOBIL`, `MOBIL_RAIL`, `R3`, `ROOM303`, `SMITH_STREET`, `SMITH_STREET_PAUSE`, `SOURCE`, `POD`, `SIEGE`, `SMITH`,
   `MATRIX`, `SITE`, `SENTINEL`, `STATE`, `TERMINAL`, `FIGHT`, `__film`, `__siege`, ...), several re-initialised in
   more than one file (`window.FIELDS` at `fields.js:25`, `fields/fx.js:120`, `fields/world.js:73`; the
   `Object.assign(window.MOBIL || {}, ...)` dance at `mobil/limbo.js:47`, `mobil/loop.js:75`, `mobil/station.js:86`,
   `mobil/trolley.js:102`). `SMITH_STREET_PAUSE` is written by the fight (`fight/call.js:22`) and read by the theme
   (`smith/world.js:19`, `:57`): a cross-folder contract nobody documents. List the globals in `main/README.md`.

---

## 8. Prioritized refactoring plan

Each step is small enough to land, run the relevant tests on, and commit on its own. "Tests" means the Playwright
suites in `tests/` (run against the frozen snapshot server on 5174, as the suite takes 30 to 50 minutes, and with the
browser pane off the fight page). Steps 1 to 4 fix bugs; steps 5 onward change no behaviour.

| Step | What                                                                                                                                                                                                                                                                                                                                                                                             | Files                                                                                              | Risk                                                                                                                                                                                                              |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1    | Move the comment off `chapters/street.js:164` so the four statements run. Then watch the brawl: pressure rises and the clears fire for the first time in the real film, so check the brawl still plays well (the clears are strong).                                                                                                                                                             | `chapters/street.js`                                                                               | Low in code, medium in feel: a new mechanic switches on. Run `tests/film.py` chapter 2 and `tests/brawl.py`.                                                                                                      |
| 2    | Fix the small real bugs: pass a count to the auto-block (`blocks.js:64`), tie the hold timer to its press (`controls.js:78`), add `fight.v1` and the missing keys to `forget()` (`shared/state.js:38`), check `OPEN_AT` after a roll (`siege/game.js:162`), reset `kit` on failure and use `import.meta.url` in `sentinel.js`, escape quotes in `terminal/index.html:105` and `page/writing.js`. | as listed                                                                                          | Low; each is a few characters.                                                                                                                                                                                    |
| 3    | Repair the stale test hooks: expose `push` again (or drop that check) in `tests/film.py:400`; remove `held.w`, `guard_on`, `guard_off` from the BOT.                                                                                                                                                                                                                                             | `tests/film.py`                                                                                    | Low.                                                                                                                                                                                                              |
| 4    | Make `start.cleanup` dispose every resource, each in its own try with a `console.warn`; stop the DRAM loop once lit; add `dispose()` to physics.                                                                                                                                                                                                                                                 | `film.js`, `hud.js`, `physics.js`                                                                  | Low.                                                                                                                                                                                                              |
| 5    | Add the linter (appendix B) at `warn`, commit the baseline count. Turn `no-unused-vars`, `no-shadow`, `no-undef` and `local/no-code-in-line-comment` to `error` now; they should pass after step 6.                                                                                                                                                                                              | new `package.json`, `eslint.config.js`                                                             | None at runtime.                                                                                                                                                                                                  |
| 6    | Delete dead code: `DIRKICK`, `KICKS` and the guard-off calls in chapters; animator's `travel` and its return value; the unused `fade`, `controls`, `t`; the third key entry in `HAND`; `siege-fx.js:144` to `:308`; the unused theme `leave`/arrival paths.                                                                                                                                      | `combat.js`, `animator.js`, `you.js`, `moves.js`, `chapters/*.js`, `siege-fx.js`, themes           | Low; grep proves each is unreferenced.                                                                                                                                                                            |
| 7    | Create `main/events/fight/geom.js` (`wrapAngle`, `yawTo`, `turnToward`, `flatDistance`, `forwardOf`, `rightOf`, `toLocal`, `clamp`, `smoothstep01`, `randomInt`, `pickOne`, `pickWeighted`) with the coordinate convention comment, and a tiny test page for it. Replace F1 to F7 and F10 call sites file by file.                                                                               | new `geom.js`; `you.js`, `him.js`, `smith-ai.js`, `director.js`, `crowd.js`, `combat.js`, chapters | Low if done one file per commit; the formulas are identical, so behaviour should not change. Watch the signs: `combat.js:127` builds the left vector and `you.js:70` the right one, so the dodge uses `-rightOf`. |
| 8    | One source of truth for move categories (F27): `def.long`, `def.does`, `def.cracksGlass`, `baseMove`, `LIMB_BONE`; combat and film read the def.                                                                                                                                                                                                                                                 | `moves.js`, `combat.js`, `film.js`, `body.js`, `trace.js`                                          | Medium: the two `LONG` sets differ today, so decide which moves crack the glass and keep that list in the test.                                                                                                   |
| 9    | In combat.js: `throwOn` for the grab (F9), `playQueued`, `gainFocus`, `endFocus`, `isStanding`, `setFlying`, default `force` in moves; write the `Fighter`, `MoveDef`, `Hit` and `CombatEvent` typedefs.                                                                                                                                                                                         | `combat.js`, `moves.js`, chapters                                                                  | Low; `tests/combat.py` covers combat in isolation.                                                                                                                                                                |
| 10   | Name the numbers: split `RULES` into unit-suffixed groups, add `STATE_EFFECT`, `HIT_STOP`, `CLEAR_RULES` tables (section 4.5), SPACING and TIMING in smith-ai.                                                                                                                                                                                                                                   | `combat.js`, `smith-ai.js`, `you.js`                                                               | Low, mechanical; keep every value identical.                                                                                                                                                                      |
| 11   | Chapter helpers in film.js ctx or `chapters/shared.js`: `endExchange`, `steer`, `faceEachOther`, `arc`, `every`, `meetInTheAir` (F15 to F23); then shrink each chapter. Results go in `ctx.results`.                                                                                                                                                                                             | `film.js`, `chapters/*.js`, `tests/film.py`                                                        | Medium: the chapters are choreography, so re-record the marks and compare screenshots per chapter.                                                                                                                |
| 12   | `locomotion.js` for you and him (F24).                                                                                                                                                                                                                                                                                                                                                           | `you.js`, `him.js`                                                                                 | Low; keep the parameters that differ.                                                                                                                                                                             |
| 13   | Split combat.js `act`, `update`, `strike` into named functions and an action table (section 2.1).                                                                                                                                                                                                                                                                                                | `combat.js`                                                                                        | Medium: order of the per-fighter updates matters; do it with `tests/combat.py` and `tests/arena.py` green after each extraction.                                                                                  |
| 14   | Split film.js into `film/overlay.js`, `clock.js`, `reactions.js`, `sets.js`, `context.js`, `loop.js`, `runner.js`. Rename `start` internals as you go (section 3).                                                                                                                                                                                                                               | `film.js` and new files                                                                            | Medium to high (the biggest change); do one module per commit, starting with the pure ones (clock, runner).                                                                                                       |
| 15   | Split moves.js (data versus baking), body.js (shader, IK, hands), controls.js (hints, key strip, input).                                                                                                                                                                                                                                                                                         | as listed                                                                                          | Low to medium.                                                                                                                                                                                                    |
| 16   | Site-wide helpers in `shared/` (S1 to S12) plus the classic `shared/kit.js` shim for the theme entry scripts; replace call sites one folder at a time (matrix, page, events, then each theme).                                                                                                                                                                                                   | `shared/*.js`, every folder                                                                        | Low per call site, but wide; the reduced-motion `wait` variants must keep their behaviour (pick `wait` or `waitMotion` deliberately at each call).                                                                |
| 17   | The Sentinel rig shared by `sentinel.js` and `siege-foes.js` (S13); the theme kit (S15, S16).                                                                                                                                                                                                                                                                                                    | as listed                                                                                          | Medium (shaders).                                                                                                                                                                                                 |
| 18   | READMEs: fight (appendix A) first, then each folder in section 5, then a globals list in `main/README.md`.                                                                                                                                                                                                                                                                                       | docs only                                                                                          | None.                                                                                                                                                                                                             |
| 19   | Tighten the linter folder by folder: `max-statements-per-line`, `max-len`, `max-lines-per-function`, `complexity`, `id-denylist` to `error` in each folder once it is refactored.                                                                                                                                                                                                                | `eslint.config.js`                                                                                 | None at runtime.                                                                                                                                                                                                  |

---

## Appendix A: draft `main/events/fight/README.md`

Ready to drop in as `main/events/fight/README.md`:

```markdown
# The fight

The trilogy's last fight, you against Agent Smith in the rain, played full screen over the Agent Smith world.
`call.js` starts it; `film.js` runs it chapter by chapter; `combat.js` decides what lands; the rest draws it.

Conventions used by every file here: world space is metres, y up; a body faces +z at yaw 0 (yaw in radians about
+y, forward = (sin yaw, 0, cos yaw)); combat times are seconds of the fight's clock (`combat.clock.t`), which
stops in a hit-stop and slows in bullet time; a move's own times are seconds of its clip.

## Entry points

| File        | Purpose                                                                                                                                                                                        |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `call.js`   | Decides whether he is waiting (`due()`), starts the film from the Smith world, and on a win cures every world and sends you to The Source.                                                     |
| `film.js`   | The director: builds the overlay, the street, the fighters and the effects, runs the frame loop and the chapters, saves checkpoints. Exposes `window.FIGHT` and the test hook `window.__film`. |
| `play.html` | Runs the fight on its own page; `?chapter=N` starts at a chapter.                                                                                                                              |
| `fight.css` | Styles for the overlay, the bars, the key strip, the hints and the dialogs.                                                                                                                    |

## The fight's rules

| File          | Purpose                                                                                                          |
| ------------- | ---------------------------------------------------------------------------------------------------------------- |
| `combat.js`   | The rules: moves, chains, hits, blocks, throws, states, pressure and clears, bullet time, hit-stops. No drawing. |
| `moves.js`    | Every move: the hand-keyed ones baked into clips, the motion capture with its hits found, travel curves, paths.  |
| `blocks.js`   | Picks the kung fu block that answers a blow (the automatic block).                                               |
| `smith-ai.js` | His side: tells, combinations, reading you, profiles per chapter, and the chapters' scripts.                     |
| `director.js` | In the brawl, which Smiths may attack now (a few turns at a time, never from behind).                            |
| `orbit.js`    | The mid-air exchange: keeps the two of you circling a shared centre.                                             |

## Bodies

| File          | Purpose                                                                                                          |
| ------------- | ---------------------------------------------------------------------------------------------------------------- |
| `body.js`     | A rigged body (Smith or you): the pose language, the IK solver, fists and wrists, hurt spheres, the burn shader. |
| `animator.js` | Plays moves on a body, eases every change of pose away, aims the head, adds flinches.                            |
| `you.js`      | Your fighter and body, the first-person camera at your eyes, the knocks to your view.                            |
| `him.js`      | Smith's fighter and body (also used for each of the brawl's Smiths).                                             |
| `coat.js`     | Your coat's skirt, swung by springs.                                                                             |
| `pole.js`     | The lamp post you tear out and fight with.                                                                       |
| `brawl.js`    | The brawl's Smiths: brought out of the crowd as full bodies, their AIs, laid down when beaten.                   |
| `crowd.js`    | The watching Smiths as instanced copies along the pavements and in the windows; the lying ones; their burn.      |

## Picture and sound of it

| File          | Purpose                                                                                                   |
| ------------- | --------------------------------------------------------------------------------------------------------- |
| `cine.js`     | Third-person shots for the set pieces and the slow replay.                                                |
| `controls.js` | Mouse, keys and touch turned into actions; the one-line hints; the key strip; pause on lost pointer lock. |
| `hud.js`      | On the glass: his lines, the prompts, the cracks, the flashes, the DRAM's dot matrix, the last button.    |
| `fx.js`       | Particles and decals: water spray, rings, sparks, gouges, glass shards, the crater, dust, embers, ash.    |
| `trace.js`    | The code trace that shows the path of his long attacks before they land.                                  |
| `post.js`     | The post-processing chain and the grade the fight drives (flash, red, fringing, bullet time, gold, dark). |
| `physics.js`  | Rapier, loaded on first use: bricks, chunks of road, rubble.                                              |
| `burn.js`     | The ending: his copy wave, the gold cracks, everything burning away.                                      |

## `chapters/`

Each file exports `CHAPTERS`, a list of `{name, setup(ctx), play(ctx)}`; `setup` is the checkpoint.

| File                   | Chapters                                               |
| ---------------------- | ------------------------------------------------------ |
| `chapters/street.js`   | 1 the walk, 2 the squall (and the brawl), 3 the launch |
| `chapters/air.js`      | 4 the air (and the fall down the tower face)           |
| `chapters/building.js` | 5 the building, 6 the second collision                 |
| `chapters/sky.js`      | 7 the sky                                              |
| `chapters/crater.js`   | 8 the crater, 9 the counterattack, 10 his rage         |
| `chapters/end.js`      | 11 the end                                             |

## `sets/`

Built the first time a chapter needs them (`ctx.building()`, `ctx.sky()`, `ctx.crater()`).

| File               | Purpose                                                                                            |
| ------------------ | -------------------------------------------------------------------------------------------------- |
| `sets/building.js` | The office floor inside a tower: the hole in the facade, brick walls that break, collision.        |
| `sets/sky.js`      | Clouds above the towers and the city of lights below.                                              |
| `sets/crater.js`   | The crater in the road: the bowl, the rim, pipes and cables, burying and bursting out of the wall. |
```

---

## Appendix B: `eslint.config.js`

`package.json` (dev only; nothing here ships):

```json
{
  "private": true,
  "type": "module",
  "scripts": { "lint": "eslint main shared terminal resume intro" },
  "devDependencies": {
    "eslint": "^9.12.0",
    "@eslint/js": "^9.12.0",
    "globals": "^15.11.0"
  }
}
```

`eslint.config.js`:

```js
// Lint for a static site of plain browser ES modules (three.js from the import map). Layout rules start as
// warnings; see docs/code-quality-report.md, section 6, for the plan to tighten them folder by folder.
import js from "@eslint/js";
import globals from "globals";

// A line comment that holds code after a statement, e.g. `a(); // note) b = 1; c();`: the code after `//` never runs.
const local = {
  rules: {
    "no-code-in-line-comment": {
      meta: {
        type: "problem",
        messages: {
          code: "This comment contains what looks like code; it is commented out.",
        },
      },
      create(context) {
        const looksLikeCode =
          /[;)}]\s*[A-Za-z_$][\w$.]*\s*(=[^=>]|\+\+|--|\.\w+\()/;
        return {
          Program() {
            for (const comment of context.sourceCode.getAllComments()) {
              if (
                comment.type === "Line" &&
                !/https?:/.test(comment.value) &&
                looksLikeCode.test(comment.value)
              ) {
                context.report({ loc: comment.loc, messageId: "code" });
              }
            }
          },
        };
      },
    },
  },
};

// the site's own globals, written by one script and read by others
const SITE_GLOBALS = Object.fromEntries(
  [
    "STATE",
    "THEMES",
    "SKIN",
    "MATRIX",
    "SMITH",
    "SITE",
    "FIGHT",
    "POD",
    "SIEGE",
    "SENTINEL",
    "TERMINAL",
    "CHART",
    "THEME_ID",
    "INTRO_CONFIG",
  ].map((name) => [name, "readonly"]),
);

export default [
  {
    ignores: [
      "dist/**",
      "**/node_modules/**",
      "main/vendor/**",
      "main/models/**",
      "tests/**",
      "tools/**",
      ".superpowers/**",
      ".claude/**",
      "machine-city/**",
      "simulation/**",
      "Matrix Fight Scenes/**",
    ],
  },
  js.configs.recommended,
  {
    files: ["**/*.js"],
    languageOptions: {
      ecmaVersion: 2024,
      sourceType: "module",
      globals: { ...globals.browser, ...SITE_GLOBALS },
    },
    plugins: { local },
    rules: {
      // real errors
      "local/no-code-in-line-comment": "error",
      "no-unused-vars": [
        "error",
        {
          args: "after-used",
          argsIgnorePattern: "^_",
          caughtErrors: "none",
          ignoreRestSiblings: true,
        },
      ],
      "no-shadow": ["error", { hoist: "functions", builtinGlobals: false }],
      "no-use-before-define": [
        "error",
        { functions: false, classes: true, variables: true },
      ],
      "no-restricted-globals": ["error", "name", "status", "event"], // an undeclared `name` is window.name
      eqeqeq: ["error", "always", { null: "ignore" }],
      "no-unused-expressions": [
        "error",
        { allowShortCircuit: false, allowTernary: false },
      ],
      "no-sequences": "error",
      "no-empty": ["warn", { allowEmptyCatch: false }],
      "prefer-const": ["error", { destructuring: "all" }],
      // one statement, one line; one function, one job
      "max-statements-per-line": ["warn", { max: 2 }],
      "max-len": [
        "warn",
        {
          code: 120,
          ignoreUrls: true,
          ignoreStrings: true,
          ignoreTemplateLiterals: true,
          ignoreRegExpLiterals: true,
        },
      ],
      "max-lines-per-function": [
        "warn",
        { max: 80, skipBlankLines: true, skipComments: true },
      ],
      complexity: ["warn", 15],
      "max-depth": ["warn", 4],
      "max-params": ["warn", 6],
      "no-nested-ternary": "warn",
      // names
      "id-denylist": [
        "warn",
        "V",
        "Q",
        "B",
        "D",
        "S",
        "T",
        "U",
        "P",
        "G",
        "H",
        "W",
        "M",
        "N",
        "A",
        "K",
        "F",
        "Z",
      ],
      "id-length": [
        "warn",
        {
          min: 2,
          max: 32,
          properties: "never",
          exceptions: [
            "i",
            "j",
            "k",
            "n",
            "t",
            "u",
            "x",
            "y",
            "z",
            "a",
            "b",
            "e",
            "f",
            "g",
            "h",
            "p",
            "q",
            "r",
            "s",
            "v",
            "w",
            "_",
            "$",
          ],
        },
      ],
      camelcase: ["warn", { properties: "never", ignoreDestructuring: true }],
    },
  },
  // classic scripts (loaded with <script>, not as modules)
  {
    files: [
      "shared/state.js",
      "shared/data.js",
      "main/themes/themes.js",
      "main/themes/chart.js",
      "main/themes/{city,depth,fields,lastcity,mobil,room303,smith,source,white}.js",
    ],
    languageOptions: { sourceType: "script" },
  },
  // the hand-keyed move table is data: long lines there are rows, not statements
  {
    files: ["main/events/fight/moves.js"],
    rules: { "max-len": ["warn", { code: 200 }] },
  },
];
```

Before relying on the classic-script list, confirm it against `main/index.html:302` to `:305` and the other pages'
`<script>` tags (any file loaded without `type="module"` belongs in it). Inline scripts in `terminal/index.html` and
`intro/index.html` are not linted until they move into `.js` files (plan step 16), which is one more reason to move
them.
