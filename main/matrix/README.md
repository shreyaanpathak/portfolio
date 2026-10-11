# The Matrix layer

Everything that intrudes on the main page without changing what it says, one module per effect. `main.js` is the
entry point, loaded by `main/index.html` after `page/main.js`: it schedules the effects (their rates are `FX` in
`state.js`, and only one runs at a time), lets the active world replace or recolour any of them (`SKIN.fx`) or add its
own (`SKIN.events`), and exposes `window.MATRIX`. Reduced motion keeps only the room and the console. The look is
`main/matrix.css` and `room.css`.

| File                  | What it is                                                                                                                                                                                              |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `main.js`             | Entry point: wires the ten effects, the scheduler and the world's own events, and exposes `window.MATRIX`.                                                                                              |
| `state.js`            | What every effect shares: the rates (`FX`), the flags that keep effects from overlapping (`mx`), the world's hooks, small helpers.                                                                      |
| `code.js`             | Falling code: the glyph sheet and the rain every code effect draws, in the world's colours (`SKIN.fx.code`).                                                                                            |
| `dom.js`              | Placing effects: overlays in page coordinates (or inside a world's own host, `SKIN.overHost`), what's on screen, inert copies of sections, DOM changes that move nothing.                               |
| `grid.js`             | 1. Arriving: the world's entrance (`SKIN.fx.arrival`) or the first screen resolving out of code; the pod takes its place the first time after the red pill.                                             |
| `glitch.js`           | 2. A small part of the page glitches into code for a second, or tears.                                                                                                                                  |
| `impossible.js`       | 3. A section's bus bends out into a Penrose triangle with pulses running round it (`SKIN.fx.tribar`).                                                                                                   |
| `wrong-panel.js`      | 4. A strip of another section sits in the wrong component for 3 s (`SKIN.fx.strip`).                                                                                                                    |
| `swap.js`             | 5. Sections swap slots as you scroll toward them, with a subliminal glimpse of the right one (`SKIN.fx.glimpse`, `SKIN.fx.onSwap`).                                                                     |
| `crack.js`            | 6. A crack in the page: click it and the source shows through; the first one carries you to the terminal and unlocks Room 303 (`SKIN.fx.crackArt`).                                                     |
| `rabbit.js`           | 7. The white rabbit, for a second, anywhere: following it opens the Architect's room and unlocks the White Room.                                                                                        |
| `room.js`, `room.css` | 8. The Architect's room: the wall of monitors, him on the big screen, you and the other visitors on the rest, a door either side. Over the page in other worlds; the top of the page in the White Room. |
| `door.js`             | 9. The way into the terminal: locked until a crack is opened (or three quick backtick knocks); then the nav's `>_` button and the backtick key.                                                         |
| `hunt.js`             | 10. Sentinels hunt you, in worlds that allow them: they stare, attack, and take ten EMP hits to kill; in the tunnels they search and leave. The first kill unlocks the Last City.                       |
| `visitor.js`          | The visitor as the system records them (`architect.v1`), and the shared wall when `hosted.js` names a table.                                                                                            |
| `hosted.js`           | The Supabase project URL and publishable key for the shared wall; left empty, each browser sees only itself (`docs/visitor-wall.sql` sets the table up).                                                |
