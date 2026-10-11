# Mobil Ave: modules

`mobil.js` loads these from `SKIN.mount()`: `scene.js` first (the station behind the page), then `station.js`,
`cork.js` and `rail.js` on top of it, and `train.js`, `trolley.js`, `limbo.js` and `loop.js` beside them; `fx.js`
holds the Matrix effects and `enter.js` the entrance. The 404 page reuses the scene and the trolley. Textures are in
`tex/`; the design is `docs/superpowers/specs/2026-10-04-mobil-ave-platform-design.md`.

| File         | What it is                                                                                                                                                                                                                     |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `scene.js`   | The station behind the whole page, one bay wide and repeated sideways: the strip lights' housing, tiled pillars with their signs, benches, the track bed. `setX(px)` walks along it; `trainLayer()` is where the trolley runs. |
| `station.js` | The dressing on the page: a MOBIL AVE plaque per section, the collage poster, the tunnel mouth with the payphone; the strip lights flickering, `SKIN.scene`, and `tubeOver(el)` for the effects.                               |
| `cork.js`    | A framed cork board behind each section's content, hung in the scene between the wall and the trolley.                                                                                                                         |
| `rail.js`    | Walking the platform: from 1200 px wide the vertical scroll walks you sideways from bay to bay, each bay fitted to the screen (`window.MOBIL_RAIL`).                                                                           |
| `lrv.js`     | The trolley's art: one car of a Green Line Type 7, side on, with pocket doors (`lrv({lead, tail, n})`, `CAR`).                                                                                                                 |
| `trolley.js` | The trolley on the track behind the page, through at speed or stopping with its doors open (`run`, `schedule`); stepping through its door is the 404's way back.                                                               |
| `train.js`   | The scroll packet as a train on the line down the left gutter, slowing at each station (`track()`).                                                                                                                            |
| `limbo.js`   | The station repeats: walking on, you arrive at a bay you already passed and MOBIL reads LIMBO (the section swap, sideways).                                                                                                    |
| `loop.js`    | The tunnel past the footer: push on past the end and you come out at the top of the platform (a plain link does the same for the keyboard).                                                                                    |
| `fx.js`      | The Matrix effects as a station has them: a dying tube, a cracked tile, the Loop line, the repeated platform, a pasted scrap of poster, the arrival in the dark.                                                               |
| `enter.js`   | The entrance: a Green Line train taller than the screen roars through, and the station is behind it.                                                                                                                           |
| `tex/`       | The station's textures (see its README).                                                                                                                                                                                       |
