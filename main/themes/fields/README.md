# The Fields: modules and art

`fields.js` loads `world.js` and `fx.js` once the page is up, and `enter.js` for each arrival. The art: `stack.webp`
and `wall.webp` are drawn from scratch by `tools/fields-art/make.py` (run `python tools/fields-art/make.py` to
regenerate them); `fog.webp` and `metal.webp` come from CC0 Poly Haven sources (industrial_sunset_puresky,
rusty_metal_04).

| File         | What it is                                                                                                                                                                                                  |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `enter.js`   | The entrance: pitch black, then the pod tower lights row by row from the ground up.                                                                                                                         |
| `world.js`   | Mounted: each ring's stamp (TOWER 07 · RING 03) and the fog at its base, the pods breathing at the page's edges, and the world's lights (`FIELDS.lamp`, `SKIN.scene`) that a Sentinel dims and an EMP cuts. |
| `fx.js`      | The Matrix effects here (a breached pod for a crack, a loop of feed cables, the tower turned for a swap) and the world's own events: lightning, a Sentinel's sweep, the harvest. `install(SKIN)`.           |
| `stack.webp` | A column of pods seen up close, tiling vertically, at both edges of the page.                                                                                                                               |
| `wall.webp`  | What's behind it, fixed: the mist and the next towers over.                                                                                                                                                 |
| `fog.webp`   | Mist along each ring's base and through the skills drawing.                                                                                                                                                 |
| `metal.webp` | Rusty tower metal, a pattern in the skills drawing.                                                                                                                                                         |
