# The Source: modules

`source.js` loads `lanes.js`, `city.js`, `glow.js` and `fx.js` once the page is up (each a default export taking
`SKIN`), and `enter.js` for each arrival. There are no images: everything is drawn.

| File             | What it is                                                                                                                                                                                                                  |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `city.js`        | The Machine City behind the page: one fixed canvas, drawn in a worker when the browser can hand it one, otherwise on the page; it tells the drawing how deep the page is scrolled, how big the screen is, and when to stop. |
| `city-worker.js` | The worker: takes the canvas as an OffscreenCanvas and runs `city-render.js` off the page's thread.                                                                                                                         |
| `city-render.js` | The drawing: spires of gold filaments rising out of a carpet of lights into umber haze; scrolling flies you down toward it (at most 30 fps).                                                                                |
| `lanes.js`       | The bus as a braid of gold filaments, and each section's lanes as nerves reaching its component; redrawn whenever the page rewires its traces.                                                                              |
| `glow.js`        | The page's life: labels flickering into gold code, sparks round the panels' rims, FAQ answers streaming in as gold code, the writing graph's hops as a white spark, the phone flooding the screen with light.               |
| `fx.js`          | The Matrix effects seen in gold: burns, a seam of white light for a crack, a Penrose loop of gold filaments, a misplaced program in heat haze, gold swaps.                                                                  |
| `enter.js`       | The entrance: darkness, a door with gold light at its seams; its leaves swing open and the light fills everything.                                                                                                          |
