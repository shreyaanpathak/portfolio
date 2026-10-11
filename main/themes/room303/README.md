# Room 303: modules

`room303.js` loads these by name: `fx.js` first, then the background (`corridor.js`, or `flat.js` on phones and with
reduced motion), then `scenes.js`. They share `window.R3` (the glyphs, the pointer, reduced motion), which
`room303.js` sets up. Everything is drawn at runtime; there are no images.

| File          | What it is                                                                                                                                                                                                                                        |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `corridor.js` | The corridor behind the page, in one WebGL2 canvas: walls, floor and ceiling as grids of glyphs, a lit end you walk toward as you scroll, doors where the sections sit; an agent can cross the far end and the corridor can flex. At most 30 fps. |
| `flat.js`     | What phones and reduced motion get instead: one 2D canvas of slow falling code that answers the same calls (at most 20 fps; still with reduced motion).                                                                                           |
| `scenes.js`   | The components that need more than CSS to become code: the project photos as glyph art, the cistern as a cloud of glyphs, the DiskANN graph, the phone; and the bus, the SIMD ALUs, the FAQ and the packet turned into code.                      |
| `fx.js`       | The Matrix effects here (the code-vision arrival, cracks of white light, a white rabbit, swaps that show the clean site) and the world's own three events: bullets, agents, the flex.                                                             |
