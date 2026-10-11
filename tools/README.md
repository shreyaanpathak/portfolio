# Tools

Scripts that serve, build and check the site, and that make its assets; none of them is published. Run them from the
repository root (`python tools/<name>.py`); the ones that work in a browser drive Chrome through Playwright and need
the dev server running. The raw downloads they work from stay in git-ignored folders here (`.models-raw/`,
`.anim-raw/`, `.sounds-raw/`, `.music-raw/`, `.assets-raw/`).

| File                                          | What it is                                                                                                                                                                                |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `serve.py`                                    | The dev server: nothing cached, live reload, the site's 404 for missing paths (`python tools/serve.py [PORT] [ROOT] [--no-reload]`, port 5173 by default).                                |
| `build_dist.py`                               | Builds the public site into `dist/` (only what visitors need) and checks every local reference resolves with the same case (`--base`, `--strict`); `.github/workflows/pages.yml` runs it. |
| `fetch_models.py`                             | Downloads the Sketchfab models with your API token, compresses them with glTF-Transform into `main/models/` and records them in its `manifest.json` (`list`, `get [keys]`, `pack`).       |
| `sentinel_far.mjs`                            | Makes `main/models/sentinel-far.glb` (welded, simplified, Draco) from `sentinel.glb` (Node, glTF-Transform).                                                                              |
| `rig_onto.py`, `rig_onto.js`, `rig_onto.html` | Puts a body on the fight's shared skeleton (Smith, the businessman, or the long-coat figure) and packs it into `main/models/`: the Python drives the JS in Chrome through the page.       |
| `moves.py`, `moves.js`, `moves.html`          | Bakes the Motifect motion capture and the Quaternius walk, idle, run and jog onto the shared skeleton, into `main/models/moves.glb` and `moves.json`, the same way.                       |
| `sounds.py`                                   | Builds every clip in `main/sound/` and its `names.json` from the recordings in `.sounds-raw/` (ffmpeg): trimmed, levelled, Ogg; and the score in `main/sound/music/` from `.music-raw/`.  |
| `pretty.py`                                   | Writes JSON (or formats a file) the way the repo keeps them, with Prettier's defaults, for the tools that write files the site reads.                                                     |
| `beatmap.py`                                  | The fight music's beat map (`python tools/beatmap.py SOURCE OUT.json [BPM]`), for `main/sound/music/`.                                                                                    |
| `fields-art/`                                 | Draws the Fields' pod tower art (see its README).                                                                                                                                         |
| `sentinel-render/`                            | How the Sentinel model was shrunk for the web, and a page for rendering stills of it (see its README).                                                                                    |
