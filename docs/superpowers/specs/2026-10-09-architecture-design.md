# The site's architecture (design)

Goal: a codebase that is maintainable, keeps the load on whoever reads it low, and is easy to extend. Written from
a survey of the code as it is (2026-10-09) and `docs/code-quality-report.md`; approved in conversation with these
decisions: worlds switch by a page reload (it hands back all the GPU memory, so it stays fast however many times
you switch); every script an ES module, with a small classic shim for the pages that still read `STATE`; files move
into the new folders with `git mv`; `machine-city/` is brought in.

## 1. What makes it hard today

- About 25 window globals (`STATE`, `SKIN`, `SITE`, `MATRIX`, `THEMES`, `CHART`, `PORTFOLIO`, `SENTINEL`, `POD`,
  `SMITH`, `SIEGE`, `FIGHT`, `SMITH_STREET`, `SMITH_STREET_PAUSE`, per-world `SEWERS`, `FIELDS`, `LASTCITY`, `R3`,
  `ROOM303`, `MOBIL*`, `CITY`, `SOURCE`, test handles `__film`, `__siege`), and polling of `<html data-enter>` and
  classes: who reads what is invisible.
- No common shapes: five lazy loaders across the worlds, four entry names for a world's pieces, two near-copies of
  the event launcher (`fight/call.js`, `lastcity/siege.js`).
- Helpers copied: reduced motion (34 files), `wait` (28, behaving differently), `rand` (15), `smoothstep` (12), `$`
  (10), `pick` (8), `esc` (7), a seeded random (4); three model loaders, two post-processing chains, two WebGL
  checks, four ways of loading CSS.
- Giant units: `film.js`'s `start()` (465 lines, every job), the chapters' 50-field `ctx`, `combat.js`'s `act`,
  `update`, `strike`, `moves.js` (pose data and baking together), `smith-ai.js`'s `update`.
- Mixed styles: classic scripts beside modules; `make*` / `create*` / `default init`.
- Saved state in several places (`fight.v1`, `architect.secret`, session flags outside `STATE`): "forget me" misses
  some.
- Folders that don't say what they are: `events/siege-fx.js` and `siege-foes.js` outside `siege/`; `themes/smith/`
  and `events/smith/`; the fight depending on `themes/smith/street.js`, which depends on `events/siege/budget.js`.

## 2. The layers

Four layers. A module imports only from its own layer or the ones below it, never above (the linter checks it).

```
core/      knows nothing of the site: building blocks
site/      the shell: start-up, the world registry, the page, the Matrix effects
worlds/    one folder per world (theme)
events/    one folder per event (the fight, the siege, the Smith takeover, the pod, no spoon)
```

### 2.1 `core/`

| Module     | Holds                                                                                                                                             |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `env.js`   | `reducedMotion`, `wait(ms, {motion})`, `nextFrame`, `seededRandom(seed)`, `randomInt`, `pickOne`, `pickWeighted`, `clamp`, `smoothstep01`, `bump` |
| `geom.js`  | angles and the fight's conventions: `wrapAngle`, `yawTo`, `flatDistance`, `forwardOf`, `rightOf`, `toLocal` (metres, y up, +z forward)            |
| `dom.js`   | `$`, `$$`, `escapeHtml`, `useStyle(href)` (one way to load CSS), `onScreen`                                                                       |
| `store.js` | every saved key, local and session, behind one API: `get`, `set`, `patch`, `forget` (clears all of them); `STATE` becomes a view of it            |
| `bus.js`   | named events: `on(name, fn)`, `emit(name, data)`, `once(name)`; the list of names and what they carry in one table                                |
| `load.js`  | one cache for models (meshopt and Draco), modules, styles, sounds and JSON                                                                        |
| `gfx.js`   | `createRenderer`, the WebGL check, `createPost` (the one post-processing chain, configured by each user), the frame budget (`budget.js`)          |
| `audio.js` | the sound (today's `shared/sound.js`)                                                                                                             |
| `fonts.js` | the interface font                                                                                                                                |
| `debug.js` | `window.__debug`: the one handle tests use (`__debug.film`, `__debug.siege`, `__debug.world`)                                                     |

### 2.2 `site/`

- `boot.js`: picks the world (from `store`, `?theme=`, the pod, an iframe), sets `html[data-world]`, loads the
  world's style and module, then the page and the Matrix effects, in a fixed order, as modules (no `document.write`).
- `worlds.js`: the registry, the one list of worlds (ids, names, what unlocks them), and `go(id)` (the reload).
- `page/`: the portfolio sections as components, each `create<Section>(ctx)`; data from `data.js` (a module).
- `matrix/`: the effects (glitches, the rabbit, the door, the room, the hunt), each scheduled through one scheduler,
  talking through `bus`.
- `shim/state.js`: the classic script the terminal, resume and intro pages keep loading: `window.STATE` over
  `core/store` (built once from the module).

### 2.3 `worlds/<id>/`

Every world, the same shape:

```
worlds/<id>/
  index.js     export default {id, skin, mount(ctx)}   (ctx: {store, bus, load, page, matrix})
  skin.js      its data: copy, colours, scene settings, which effects it overrides
  style.css
  scenes/      its 3D and canvas pieces, each export create<Piece>(ctx), loaded with core/load
  README.md    what it shows, its pieces, its test hooks
```

`SKIN` stops being a mutable global: the page and the effects read the world's `skin` from `ctx`; overrides are
fields of `skin`, not patches.

### 2.4 `events/<id>/`

Every event, the same contract:

```
export default {id, due(store) -> boolean, run(ctx) -> Promise<result>}
```

One launcher in `site/` (`runEvent`) does what `fight/call.js` and `lastcity/siege.js` both do now (wait for the
entrance, quiet the hunt, the dialog, run, write the result, unlock, go). An event talks to the site only through
`store` and `bus`.

## 3. Inside the fight (`events/fight/`)

| Folder    | Holds                                                                                                                                                                                  |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `app.js`  | wiring only: makes the parts, hands each what it needs                                                                                                                                 |
| `time/`   | `clock.js` (real, fight and world time; every slowdown named: guard break, special, bullet, cine), `beat.js`                                                                           |
| `rules/`  | `combat.js` split into systems (`act`, `move`, `contact`, `strike`, `states`, `clears`, `heal`) over tables (`RULES` in named, unit-suffixed groups; state effects; hit stops; clears) |
| `moves/`  | data (`hand.js` poses, `styles.js`, `reactions.js`, `blocks.js`, the motion-capture table) apart from baking (`bake.js`)                                                               |
| `bodies/` | `body.js`, `animator.js`, `coat.js`, `you.js`, `him.js`, locomotion shared by both                                                                                                     |
| `ai/`     | `smith-ai.js` split (`plan`, `spacing`, `tell`, `script`), `director.js`, `brawl.js`                                                                                                   |
| `stage/`  | the street (moved here from `themes/smith/`), the sets, the crowd, the pole                                                                                                            |
| `show/`   | presentation: one table from combat events to their effects (sound, HUD, camera knock, post, FX), the HUD, the cine, the trace                                                         |
| `story/`  | the runner (chapters, checkpoints, retries, the lose and resume dialogs) and `chapters/`, each given a small named context                                                             |

The siege gets the same split (`time`, `rules`, `stage`, `show`, `story`), with `siege-fx.js` and `siege-foes.js`
moved into it and its post chain replaced by `core/gfx`.

## 4. Rules for every file

- ES modules only (the shim is the one classic script).
- `create<Thing>(...)` for anything that builds something; nouns for values, verbs for actions; units in names
  (`durS`, `distM`) where a number has one.
- No window globals but `__debug`; no polling of `<html>` for coordination (it's `bus`).
- One job per function; tables, not if/else chains; nothing defined more than twice (if a third copy appears it
  moves to `core/`).
- A README per folder: what it holds, its contract, its test hooks.
- JSDoc types for the shapes that cross modules (`Fighter`, `MoveDef`, `Hit`, `CombatEvent`, `World`, `Event`),
  checked by the editor (`// @ts-check`), no build step.
- The linter enforces the layers and the rules, tightened folder by folder as each is done.

## 5. Extending it

- A world: a folder with the contract, one line in `site/worlds.js`.
- An event: a folder with the contract, one line in the registry.
- A move, a reaction, a sound, a slowdown: a row in its table.

## 6. machine-city

The old black-and-blue snapshot becomes a world on this structure (`worlds/machine-city/`: its look as a skin and
style; its own `matrix.js` retired in favour of `site/matrix/`), so nothing in it is a second copy of the site.

## 7. Order

1. `core/` (env, geom, dom, store with the shim, bus, load, gfx, audio, fonts, debug), each replacing its copies.
2. The fight, folder by folder (time, rules, moves, bodies, ai, stage, show, story), then the siege.
3. `site/`: boot, the registry, the launcher, page, matrix; globals and polling replaced by `bus` and `ctx`.
4. The worlds, one per commit, onto the contract; then machine-city.
5. READMEs, types and the linter's rules, as each folder lands.

Each step lands on its own commit with the critical end-to-end tests green (every chapter of the film, the siege's
win and loss), and the rest of the suite run after it's pushed.
