# Sewers Theme Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Re-skin `main/` as the Sewers (the Matrix's real-world tunnels) with photo-real textures, reshaped components and two new Matrix effects, without breaking any existing behaviour.

**Architecture:** A theme stylesheet (`sewers.css`) loads after the page's inline styles and re-skins everything; an ambience script (`sewers.js`) adds lamps, stencils, drips, steam, puddle, haze and searchlight; components whose shape changes are redrawn in place in `index.html`; the Sentinel and EMP join `matrix.js`'s scheduler.

**Tech Stack:** Static HTML/CSS/JS (no build), Google Fonts (IBM Plex, Big Shoulders Stencil Display), Poly Haven CC0 1k JPG textures, Canvas 2D, inline SVG.

**Spec:** `docs/superpowers/specs/2026-10-04-sewers-theme-design.md`

## Global Constraints

- No em or en dashes anywhere in copy or comments.
- Tokens: bg `#05080A`; surfaces `#0A1013 / #0E161A / #131D22`; text `#DDE5E8 / #9AA9AF / #5F6E74`; rust `#7A3F26`; verdigris `#2F7D6E`; steel `#2A3338`; lamp `#FFB347`; Sentinel `#FF2A2A`; signal blue `#4D8DFF` unchanged.
- Stencil font only for painted markers (chip plates, sector stencils, LSN markers, locker numbers, project names).
- Textures live in `main/textures/` as 1k JPGs: `concrete_wall_006`, `ribbed_concrete_wall`, `rust_coarse_01`, `blue_metal_plate`, `metal_grate_rusty` (about 3 MB total).
- Reduced motion: no ambience, no Sentinel or EMP; static styling stays.
- Ambient effects pause when the tab is hidden or the Architect's room is open.
- The dev server live-reloads; every task ends with the main page loading without console errors.
- Not a git repo: "commit" steps are replaced by a checkpoint note in the session.

## Review Focus

1. **A texture fails to load** (offline, 404): every textured surface must still read correctly on its fallback colour. Test in Task 1: block `/main/textures/` and check that the panels keep a background colour.
2. **Narrow screens (375 px):** the side pipe, junction boxes, cables and lamps' side fixtures are hidden or adapted; no horizontal overflow. Test in Task 11.
3. **Text contrast on textures:** body text on any textured surface stays readable (texture opacity capped so the effective surface stays dark). Test in Task 1: the computed text colour sits on a surface whose average luminance is below 0.12.
4. **Ambient load:** drips, steam and lamp flickers must not pile up (caps on live elements). Test in Task 2: after 60 s with fake timers, live drip and steam elements stay at or below 6 and 3.
5. **Hidden tab / room open:** ambience and the new effects stop, and resume cleanly. Test in Task 2 (visibility) and Task 10 (room).

---

### Task 1: Shell (textures, tokens, fonts, wall, nav catwalk, section lighting)

**Files:**

- Create: `main/textures/*.jpg` (download from `https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/<id>/<id>_diff_1k.jpg`)
- Create: `main/sewers.css`
- Modify: `main/index.html` (font link; `<link rel="stylesheet" href="sewers.css">` after the inline `</style>`)

**Interfaces:**

- Produces: CSS custom properties `--tx-concrete`, `--tx-ribs`, `--tx-rust`, `--tx-plate`, `--tx-grate` (url values); tokens `--lamp`, `--rust`, `--copper`, `--steel`, `--sentinel`; classes `.lamp-pool` behaviour via `section::before` (lamplight) and `section::after` (haze).

- [ ] **Step 1: Check (expected to fail): textures are served and the wall is textured**
      In the browser pane at 1440×900 on `/main/`: `getComputedStyle(document.body, '::before').backgroundImage.includes('concrete_wall_006')` and `fetch('/main/textures/rust_coarse_01.jpg').then(r => r.status)` resolves `200`.
- [ ] **Step 2: Download the five textures with curl into `main/textures/`; confirm sizes are each under 1 MB.**
- [ ] **Step 3: Write `sewers.css` shell:** tokens; `body::before` fixed tunnel wall (concrete texture, darkened, vignette); grain overlay (procedural SVG noise, fixed); nav as tread-plate catwalk with a 3 px hazard edge; `section::before` lamplight pool plus a ribbed arch band at the top; `section::after` bottom haze; fallback background colours on every textured surface.
- [ ] **Step 4: Re-run Step 1; also check the Review Focus 1 and 3 conditions; no console errors.**
- [ ] **Step 5: Checkpoint.**

### Task 2: Ambience (`sewers.js`)

**Files:**

- Create: `main/sewers.js` (loaded after `matrix.js`)

**Interfaces:**

- Consumes: sections (`main > section[data-chip]`), `window.MATRIX.room` (open state via `#architect[hidden]`).
- Produces: `window.SEWERS = {lamps:{dim(on:boolean), cut(ms:number)}, hold(on:boolean)}` (used by Task 10); per-section `.lamp` fixture and `.sector` stencil elements.

- [ ] **Step 1: Check (expected to fail):** `document.querySelectorAll('main > section .lamp').length === document.querySelectorAll('main > section[data-chip]').length` and `typeof SEWERS.lamps.cut === 'function'`.
- [ ] **Step 2: Implement:** lamp fixtures and random flicker; sector stencils (`SECTOR 0N · CHIP`); drips from visible panel ledges (cap 6 live); steam puffs beside the pipe (cap 3 live); puddle with ripples at the foot of the hero; searchlight sweep every 40 to 80 s; `hold(true)` pauses all of it; pause on `document.hidden`, when the room is open, and entirely for reduced motion.
- [ ] **Step 3: Re-run Step 1; run Review Focus 4 (fake timers, 60 s) and 5 (hidden tab); no console errors.**
- [ ] **Step 4: Checkpoint.**

### Task 3: Bus pipe, cables, junction boxes, packet

**Files:**

- Modify: `main/index.html` `wire()` (cable highlight path class `tr2`, zip-tie path class `zip` along the bundle centre with `stroke-dasharray` ties every ~70 px)
- Modify: `main/sewers.css` (`.bus`, `.bus-pkt`, `.chip`, `.pkg`, `.die`, `.mark`, `.led`, `.traces` cable styles)

**Interfaces:**

- Consumes: existing `wire(sec, bx)`, `PINS`, `SP`, `CH`.
- Produces: SVG classes `tr` (cable body), `tr2` (cable highlight), `zip` (ties), `sig` (pulse, unchanged), `pad` (connector).

- [ ] **Step 1: Check (expected to fail):** every visible section's `.traces` contains one `.zip` path and four `.tr2` paths.
- [ ] **Step 2: Implement** the cable paths and the pipe, glass channel, packet and junction box styles.
- [ ] **Step 3: Re-run Step 1; screenshot hero and one mid section; packet still hides under junction boxes (`#busPkt.under` while a chip is at 45%).**
- [ ] **Step 4: Checkpoint.**

### Task 4: DRAM bulb panel

**Files:**

- Modify: `main/index.html` DRAM block (`paint()` draws bulb sprites; frame capped at 30 fps; stencil address labels)
- Modify: `main/sewers.css` (`.bank` corroded panel, bolts, plate)

**Interfaces:**

- Consumes: `bits`, `charge`, `refreshing`, `bus:arrive` (unchanged).
- Produces: `bulbSheet(cell:number, dpr:number) -> {cv:HTMLCanvasElement, s:number, levels:12}`.

- [ ] **Step 1: Check (expected to fail):** a lit bit's pixel in `#dram` is warm (r > g > b) rather than blue.
- [ ] **Step 2: Implement** sprites (12 brightness levels plus an empty socket) and the panel styling; the maintenance sweep is an amber bar.
- [ ] **Step 3: Re-run Step 1; dispatch `bus:arrive` on `#hero` and confirm the status tag reads `refreshing`.**
- [ ] **Step 4: Checkpoint.**

### Task 5: Latency gauges and strip chart

**Files:**

- Modify: `main/index.html` (latency markup: `#gauges` replaces `#latRows`; `dash()` updates needles and draws the strip)
- Modify: `main/sewers.css` (`.lat` instrument panel, `.gauge`, `#spark` paper strip)

**Interfaces:**

- Produces: `gauge(name:string, colour:string) -> SVGElement` with a `.needle` group rotated `-120deg + 240deg * min(1, v / max)`.

- [ ] **Step 1: Check (expected to fail):** `document.querySelectorAll('#gauges .gauge').length === 4`.
- [ ] **Step 2: Implement** gauges and the paper strip-chart (beige paper, grid, ink trace, p95 line).
- [ ] **Step 3: Re-run Step 1; after `dash()` the p50 needle's rotation is a finite number.**
- [ ] **Step 4: Checkpoint.**

### Task 6: SIMD pipes and valves; project lockers

**Files:**

- Modify: `main/sewers.css` (`.simd`, `.asm` CRT bezel, `.regrow .bar` pipe, `.reg-lane` sight glass with fill, `.alu` handwheel that spins on `.fire`; `.card` lockers with vents, rivets, stencilled names)

- [ ] **Step 1: Check (expected to fail):** `getComputedStyle(document.querySelector('.alu b')).borderRadius === '50%'` and `.card h3` uses the stencil font.
- [ ] **Step 2: Implement.**
- [ ] **Step 3: Re-run Step 1; run the SIMD program (`#run`) and confirm zmm0 lanes fill; screenshot.**
- [ ] **Step 4: Checkpoint.**

### Task 7: WAL markers, DiskANN tunnel map, FAQ transmission log

**Files:**

- Modify: `main/sewers.css` (`.rec` spray markers, `.rec.ckpt` clipboard logbook; `.graph` map, `.edge` tunnels, `.gn i` manholes, `.mem` nav console; `.qa` with `RX-0n` counters, `.kb` lockers)

- [ ] **Step 1: Check (expected to fail):** `getComputedStyle(document.querySelector('.qa button.q'), '::before').content` includes `RX-0`.
- [ ] **Step 2: Implement.**
- [ ] **Step 3: Re-run Step 1; run a DiskANN search and open a FAQ answer; both still complete; screenshot.**
- [ ] **Step 4: Checkpoint.**

### Task 8: The cistern

**Files:**

- Modify: `main/index.html` (skills heading and lede copy; cistern SVG replaces the iceberg; level labels; chain links for level 3)
- Modify: `main/sewers.css` (cages, overflow channels, drain grates, water, light shafts)

**Interfaces:**

- Consumes/produces: unchanged `where`, `blk1`, `blk2`, `bkts`, `nulls`, `center`, `iceLookup()`.

- [ ] **Step 1: Check (expected to fail):** `document.querySelector('#skills h2').textContent === 'Skills, sunk in a cistern.'` and the stage SVG contains at least four `.link` chain links.
- [ ] **Step 2: Implement.**
- [ ] **Step 3: Re-run Step 1; look up `python`, `grafana`, `valgrind`, `haskell`; each result panel shows the expected path; screenshot.**
- [ ] **Step 4: Checkpoint.**

### Task 9: Caged hardline phone

**Files:**

- Modify: `main/index.html` (phone markup: an SVG wall phone in a cage; the click handler stops swapping icon classes and toggles `.answered` only)
- Modify: `main/sewers.css` (ringing shake on the handset, lifted handset when answered)

- [ ] **Step 1: Check (expected to fail):** `#phone svg .handset` exists.
- [ ] **Step 2: Implement.**
- [ ] **Step 3: Re-run Step 1; click `#phone` twice: `Connected` then `Incoming call`.**
- [ ] **Step 4: Checkpoint.**

### Task 10: Sentinel, EMP, crack drips, torchlight

**Files:**

- Modify: `main/matrix.js` (FX entries `sentinel:[70, 140]`, `emp:[120, 240]`; `sentinel()`, `emp()`; drips under an open crack; both added to `MATRIX.fire`)
- Modify: `main/matrix.css` (`.mx-sentinel`, `.mx-emp`, crack drips, `.mx-truth` torchlight tint)

**Interfaces:**

- Consumes: `SEWERS.hold(on)`, `SEWERS.lamps.dim(on)`, `SEWERS.lamps.cut(ms)` from Task 2 (guarded if absent).

- [ ] **Step 1: Check (expected to fail):** `typeof MATRIX.fire.sentinel === 'function' && typeof MATRIX.fire.emp === 'function'`.
- [ ] **Step 2: Implement.**
- [ ] **Step 3: Re-run Step 1; fire each: a `.mx-sentinel` element appears then is removed within 7 s; `.mx-emp` flash appears and lamps return; neither runs while the room is open.**
- [ ] **Step 4: Checkpoint.**

### Task 11: Whole-page verification

- [ ] **Step 1:** `/main/`, `/terminal/`, `/resume/`, `/intro/` load with no console errors.
- [ ] **Step 2:** At 375 px, `document.documentElement.scrollWidth === innerWidth` on `/main/`.
- [ ] **Step 3:** Run the spec's verification list (DRAM refresh, gauges, SIMD, lockers, cistern lookups, WAL replay, DiskANN, FAQ, phone, crack to terminal, rabbit to room, swap glimpse).
- [ ] **Step 4:** Screenshots of hero, a mid section and the cistern; fix anything that doesn't look polished.
- [ ] **Step 5:** Checkpoint and summary.
