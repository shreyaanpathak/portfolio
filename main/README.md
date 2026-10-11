# The main page

The portfolio itself: one page of eight sections, each a memory-system idea (DRAM, SIMD, iceberg hashing, a
write-ahead log, DiskANN, PagedAttention), shown as one of the worlds from the films. `index.html` loads it all in a
fixed order: `shared/state.js` first, then a script in the head picks the world (the visitor's current one, or
`?theme=<id>`) and writes its stylesheet; at the end of the body come `shared/data.js` (the content),
`themes/themes.js`, `themes/chart.js` and the world's `themes/<id>.js`, then the modules `page/main.js` (builds the
components), `events/smith/early.js`, `matrix/main.js` (the Matrix layer), `events/smith/main.js` and `sentinel.js`,
and last the classic script `events/pod.js`.

| File          | What it is                                                                                                                                                                                                                     |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `index.html`  | The page: the eight sections (`hero, now, projects, skills, experience, writing, faq, contact`, each on a chip of the bus), the Architect's room, and every stylesheet and script in load order.                               |
| `matrix.css`  | The Matrix layer's look: the code grid, glitches and tears, the misplaced squares, cracks, the rabbit, a Sentinel's hits and the ship's EMP.                                                                                   |
| `sentinel.js` | The 3D Sentinel (three.js, `models/sentinel.glb`): it comes out of the dark, stares, scans, lunges, and takes several EMP hits to kill. `SENTINEL.preload()`, `SENTINEL.spawn({hp})`; `matrix/hunt.js` decides when one comes. |
| `page/`       | One module and stylesheet per component, built from the content (see its README).                                                                                                                                              |
| `matrix/`     | One module per Matrix effect, intruding on the page (see its README).                                                                                                                                                          |
| `themes/`     | The worlds: the registry, the navigation chart, and a stylesheet, a script and a folder per world (see its README).                                                                                                            |
| `events/`     | The story's set pieces: the pod, Agent Smith's takeover, the siege, the fight (see its README).                                                                                                                                |
| `shared/`     | Modules the pages and the games share: the sound engine, the site's sound layer, the events' font.                                                                                                                             |
| `models/`     | The 3D models and their loader (`models/manifest.json` lists them).                                                                                                                                                            |
| `sound/`      | The sound clips and the fight's music, built by `tools/sounds.py` (credits in `sound/CREDITS.txt`).                                                                                                                            |
| `textures/`   | Photo textures, generated overlays and particle sprites the worlds share.                                                                                                                                                      |
| `vendor/`     | Third-party code kept here because the version the site uses no longer ships it.                                                                                                                                               |
