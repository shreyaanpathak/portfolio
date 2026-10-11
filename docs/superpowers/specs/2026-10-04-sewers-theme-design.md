# Sewers theme for the main page: design

Date: 2026-10-04 · Status: approved and implemented (look revised to the film references)

## Intent

Turn `main/` into the **Sewers**: the Matrix's real world, the dead tunnels under the surface where the
hovercraft hide, Sentinels hunt and the crew work by caged lamps. The page stops being "a website" and
becomes a walk down a tunnel; each section is a chamber off the main line. It must look **polished**,
using photo-real textures where they beat procedural ones.

**Said by the user:** implement every idea from the brainstorm; photo-real textures where they look
better; keep the current black-and-blue page as a copy for a future Machine City theme; no theme
system yet.

**Assumed (correct me):** content and copy stay the same except the skills section, which is renamed
for the cistern; the terminal page, résumé page, intro and the Architect's room are unchanged.

**Success:** at a glance it reads as an underground tunnel lit by lamps; every component still does its
job (bus, DRAM, latency, SIMD, projects, skills lookup, WAL, DiskANN search, FAQ, contact); the Matrix
layer (glitches, swaps, cracks, rabbit, terminal unlock) still works; scrolling stays smooth; nothing
runs for reduced-motion users beyond static styling.

## Already done

- `machine-city/` is a copy of the current page (index.html, matrix.js, matrix.css), marked in its
  header comment as the Machine City starting point.

## Look (revised 2026-10-04 after the user's film references)

The first build (warm amber caged lamps, concrete chambers, rust) read as a generic industrial tunnel. The user
sent two stills: the sewer-tunnel concept art and the Nebuchadnezzar's operator deck. The page now follows them:
**you are aboard the hovercraft, deep in the tunnels.**

- **Behind the page, the tunnel (tunnel.js):** a fixed canvas, drawn at half resolution so it sits out of focus.
  Lumpy, broken biomechanical ribs recede to the ship's searchlight: black silhouettes up close, blue haze far
  away. Conduits run along the walls, cables sag between ribs, searchlight beams sweep through the haze, dust
  catches the light, the floor water throws back thin streaks, and clusters of red Sentinel eyes wait in the
  dark. Scrolling flies the ship down the tunnel. Reduced motion: one still frame.
- **On the page, the ship (sewers.js):** every section's ceiling is a mass of hanging cables (some loose, with
  plugs) under cold fluorescent tubes that light the cables near them and stutter now and then.
- **Palette:** blacks and cold steel (`#04070A`; surfaces `#0A0F13 / #0E151A / #131C22`; text
  `#DCE5EA / #97A6AE / #5C6B74`). Fluorescent white and searchlight blue are light. CRT green `#72F2A6` is screens
  only (the operator's monitors). Sentinel red `#FF2A2A` is the only red. Blue `#4D8DFF` stays the UI accent.
  No amber.
- **Type:** unchanged (IBM Plex Sans / Mono; Big Shoulders Stencil Display for painted markers).
- **Textures:** the same five Poly Haven photos, recoloured cold (CSS `background-blend-mode: luminosity` or an
  SVG colour matrix) and always over a fallback colour.

## Components

| Component                  | Sewers version                                                                                                                                                                                                                                                                                         |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Nav                        | The ship's deck plate, recoloured cold, with a thin cold edge light; links unchanged                                                                                                                                                                                                                   |
| System bus                 | A riveted conduit pipe (metal shading, joints every ~150 px, rust stains) with a narrow glass channel down the middle                                                                                                                                                                                  |
| Scroll packet              | A light travelling inside the glass channel; it still hides under junction boxes and still shows the scroll address                                                                                                                                                                                    |
| Lanes                      | Four rubber cables per section, zip-tied together (ties every ~70 px) into the component; pulses travel inside them                                                                                                                                                                                    |
| Chips                      | Steel junction boxes, bolted corners, stencilled label plate, a green status light; the die wiring shows as a fuse panel behind a grille; pipe flanges where the conduit enters                                                                                                                        |
| Hero DRAM bank             | One of the operator's green CRTs: phosphor dots spell the name and fade as charge leaks; the bus-triggered refresh is a bright line sweeping down; scanlines and a curved bezel                                                                                                                        |
| Latency panel              | Four analogue pressure gauges (p50, p95, p99, max) with needles, plus a green oscilloscope trace (red dashed p95)                                                                                                                                                                                      |
| SIMD                       | Registers as pipes with four sight-glass chambers (fill with blue liquid when written); the ALU row is four valve handwheels that spin when they fire; the program listing is on a green CRT                                                                                                           |
| Projects                   | Blue painted-metal lockers bolted to the wall: vent slats, rivets, stencilled names; photos lit cold                                                                                                                                                                                                   |
| Skills (iceberg → cistern) | A flooded cistern: level 1 cages hang just under the waterline (front yard), level 2 are two overflow channels (backyard, emptier wins), level 3 are drain grates with real chains (chained hashing); murky water, light shafts from a grate above, bubbles. Copy becomes "Skills, sunk in a cistern." |
| WAL                        | Records as spray-stencilled tunnel markers (`LSN 0004 · 2023`); the checkpoint is a maintenance logbook on a clipboard                                                                                                                                                                                 |
| DiskANN                    | A tunnel map: junctions are manholes, edges are tunnels, the search is the ship's route; the memory panel is the hovercraft's nav console                                                                                                                                                              |
| FAQ / KV cache             | A transmission log (`RX-01` …); KV blocks are storage lockers                                                                                                                                                                                                                                          |
| Contact                    | A caged hardline wall phone that rings (handset shakes); answering lifts the handset                                                                                                                                                                                                                   |
| Sector markers             | Each section gets a faint stencilled `SECTOR 0N · CHIP` on the bulkhead                                                                                                                                                                                                                                |

## Matrix layer in the tunnels

- **Crack:** water seeps out and drips; clicking still opens the source and unlocks the terminal.
- **Rabbit:** unchanged.
- **Swap glimpse squares:** a cold searchlight tint.
- **New, Sentinel (rare, every 70 to 140 s):** red eyes and a tentacled silhouette slide past out in the
  tunnel, behind the ship's cables (about 5 s); the tubes and the tunnel light dim, bus pulses and drips pause.
- **New, EMP (rare, every 120 to 240 s):** a blue-white flash with arcs, then every light cuts out for about
  0.7 s and stutters back.

## Structure

- `main/sewers.css`: tokens, textures, all component re-skins, decoration styles. Loaded after the
  page's own styles so it wins.
- `main/tunnel.js`: the tunnel behind the page (canvas). `TUNNEL.setLight / flicker` for the Matrix layer.
- `main/sewers.js`: the ship's ambience only (cable ceilings, fluorescent tubes, sector stencils, drips, steam,
  searchlight). No content logic. `SEWERS.lamps / hold` for the Matrix layer.
- `main/index.html`: components that change shape are redrawn in place (bus cables, DRAM bulbs,
  gauges, cistern SVG, phone markup).
- `main/matrix.js` / `matrix.css`: Sentinel and EMP join the scheduler; crack drips; torchlight tint.
- `main/textures/`: the five JPGs.

## Performance and accessibility

- Ambient effects run only while the tab is visible and pause during the Architect's room.
- DRAM bulbs use pre-rendered sprites and draw at 30 fps.
- Reduced motion: no ambience, no Sentinel or EMP; textures and lighting stay.
- Text contrast on textured surfaces must stay readable (text sits on darkened, low-contrast textures).

## Verification

- No console errors on main, terminal, résumé, intro.
- Every component still works: DRAM refresh on bus arrival, latency gauges update, SIMD run, project
  cards, cistern lookups (level 1, 2, 3 and miss), WAL replay, DiskANN search, FAQ prefill/decode,
  phone answer and hang up, crack → terminal, rabbit → room, section swap glimpse.
- No horizontal overflow at 375 px; layout holds at 1440×900.
- Screenshots of hero, a mid-page section and the cistern reviewed for polish.

## Out of scope

Theme system and switching; Machine City styling; changes to terminal, résumé, intro, Architect's room.

## Also added (user request during implementation)

- Terminal `reset` (marked DANGER): asks y/N, then erases the visitor record (`architect.v1`) and the session
  flags (`redpill`, `mx.awaken`, `architect.counted`) and returns to the intro's connect screen.

## Revision 3: the descent (approved 2026-10-04, supersedes the tunnel backdrop)

The fly-through tunnel canvas was blurry, too 3D and heavy; the first build's textures, grime and dripping water
were right, its warm bunker look was not. Middle ground: the first build's construction (static, full-resolution
photo textures, drips, steam, haze, water), graded cold, dressed with the film's props, and arranged as a descent.

| Depth           | Sections                    | Walls / top / floor                                                                                                                        | Ambience                                                                                                                                                     |
| --------------- | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1 · On deck     | Hero, Right now             | welded hull plates (`metal_plate_02`); a riveted frame with cable masses and fluorescent tubes; a diamond-plate deck strip (`metal_plate`) | tube flicker, conduit steam, rare drips                                                                                                                      |
| 2 · Below decks | Projects                    | the same hull, darker and rustier; one failing tube; a grated floor over water; ends at an **open floor hatch with a ladder**              | more drips, ripples under the grate                                                                                                                          |
| 3 · The sewers  | Skills, Experience, Writing | wet brick vault (`plaster_brick_01`); overhead grates with searchlight beams; a channel of dark water                                      | drips and ripples, drifting haze, an occasional sweeping beam; the ladder arrives at the top of Skills; the cistern's basin is wet brick (`castle_brick_01`) |
| 4 · The deep    | FAQ, Contact                | darker wet brick (`castle_brick_01`); the water band is deeper; dark openings with red eyes                                                | heaviest drips, thickest haze; water spills over a grate from Writing into FAQ                                                                               |

- Every texture is recoloured cold (luminosity blend over a cold base) over a fallback colour. Blue is UI, green
  is screens, red is Sentinels. No canvas backdrop; only small things move. `tunnel.js` is removed.
- Components keep their current (cold) forms: the DRAM bank and listing are green CRTs, gauges and oscilloscope,
  lockers, cistern, stencilled markers and logbook, the map plate and junction console, the radio relay log, the
  caged hardline phone.
- Sentinels pass only in the sewers and the deep (you're outside the ship there); an EMP can happen anywhere.
- A depth readout: the scroll packet's label and the mobile bus bar read DECK, HOLD, SEWER or DEEP.
- Sections carry `data-depth` in the markup; when the Matrix swaps sections, a section keeps its own depth.

## The Sentinel hunt (added 2026-10-04 at the user's request)

- **The machine:** the user's 3D model ("Sentinel" by DuduOliveira, CC BY 4.0; 179 MB, 3M triangles) is rendered
  offline with three.js into a body image and an eyes-with-glow image (147 KB together; `tools/sentinel-render/`).
  The tentacles' red bands are recoloured gunmetal to match the film. Credited in the footer.
- **When:** every 45 to 90 s, only while you're in the sewers or the deep. It slides in, prowls behind the page
  (bobbing, turning toward where it goes) and the lights drop. It stays until it's destroyed; it leaves if you
  climb back aboard, or after 45 s.
- **Shooting:** over its body the cursor becomes a crosshair; a click fires the ship's EMP as a bolt from the
  scroll packet on the conduit (from below on phones) to where you hit. It takes **three hits**: each one
  electrocutes it, knocks it back, dims its eyes and makes it dodge faster; once damaged it keeps sparking. The
  last hit sets off the full EMP (flash, rings, arcs, every light out), its eyes die and it falls. Kills are kept
  in the visitor record and shown by the terminal's `whoami`.
- **Effects art:** Kenney's Particle Pack (CC0), six sprites recoloured electric blue (`textures/fx/`).
- The ship's own random EMP never fires while a Sentinel is hunting.

## Revision 4: a live 3D Sentinel, grime (2026-10-04, user request)

- The Sentinel is the user's model drawn live in 3D (three.js, one transparent canvas behind the page, rendered
  only while one hunts). Simplified and Draco-compressed from 179 MB to 1.7 MB, fetched 4 s after load. It
  comes out of the dark down the tunnel (fog), prowls in 3D (faces its heading, banks, looks across the page at
  you three-quarters on), its tentacles undulate (vertex-shader wave), its eyes light its armour red. Hits are
  tested against an ellipsoid around its body. Three hits: lightning sprites in 3D around it, knocked spinning,
  eyes dimmer; then the full EMP, eyes out, it tumbles into the dark. It comes every 10 to 20 s in the sewers
  and the deep. Without WebGL there are simply no Sentinels.
- Grime: generated tileable textures (dirt blotches, clumped water and rust streaks, glass smudges) over the
  walls, the conduit, every panel, locker, junction box and the nav; slime at the sewer waterline; scum on the
  water; dark corners; smoke sprites (Kenney, CC0) for the steam; dust drifting in the searchlight beams.
