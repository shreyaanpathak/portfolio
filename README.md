# Shrey Pathak · portfolio

A developer portfolio built as the Matrix. Visitors connect, watch a cinematic, and choose a pill: the red pill leads
into the site, where every section is a memory-system idea (DRAM, SIMD, iceberg hashing, a write-ahead log,
DiskANN, PagedAttention) and the page is one of several worlds from the films, unlocked by finding things. The blue
pill leads to the simulation (a work in progress). Static HTML, CSS and JavaScript: no build step, no framework.

## Pages

| Path          | What                                                                                                                               |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `intro/`      | The connect screen and the cinematic, then the choice of pills.                                                                    |
| `main/`       | The portfolio.                                                                                                                     |
| `terminal/`   | A console on an old CRT, unlocked by opening a crack on the main page.                                                             |
| `resume/`     | The résumé, in gold code.                                                                                                          |
| `simulation/` | The blue pill (placeholder: its spec is still being written).                                                                      |
| `404.html`    | The real 404 page, as Mobil Ave: the platform from the third film, where a train stops and stepping on takes you back to the site. |
| `index.html`  | The front door: a first visit goes to `intro/`; a returning visitor goes back to the page they were on last.                       |

## How `main/` is put together

| Folder                   | What                                                                                                                                                                              |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `page/`                  | One module and stylesheet per component (bus, DRAM, latency, SIMD, projects, cistern, WAL, writing, FAQ, contact).                                                                |
| `matrix/`                | One module per Matrix effect (the code grid, glitches, the impossible loop, section swaps, cracks, the white rabbit, the Architect's room, the way into the terminal, Sentinels). |
| `themes/`                | The worlds: `themes.js` (registry, unlocks, travel), `chart.js` (the Navigate chart) and a `<id>.css` + `<id>.js` per world.                                                      |
| `events/`                | The story's set pieces: the pod, the siege of the Last City, Agent Smith's takeover, the fight.                                                                                   |
| `shared/`                | What several pages share: the sound (`sound.js`, and `sfx.js`, the site's sound layer and its speaker button), the fonts.                                                         |
| `sound/`                 | The clips, built by `tools/sounds.py` (credits in `sound/CREDITS.txt`).                                                                                                           |
| `sentinel.js`, `models/` | The 3D Sentinel and the other models (three.js; `models/manifest.json` lists them).                                                                                               |

Every folder has a `README.md` listing its files.

Content lives in `shared/data.js`; what a visitor has found lives in their browser (`shared/state.js`), and so does
their choice of sound: sound is on, and every page has a speaker button to turn it off. The design
and the rules for building a world are in `docs/superpowers/specs/` (start with `theme-contract.md`; current status in
`2026-10-04-handoff.md`).

## Run it locally

```bash
python tools/serve.py
```

Then open http://localhost:5173/. The dev server disables caching, reloads open pages when a file changes, and serves
`404.html` for missing paths. For automated tests, run it without live reload: `python tools/serve.py 5174 --no-reload`.

## Deploy

**GitHub Pages (set up):** every push to `main` runs `.github/workflows/pages.yml`, which builds the public site and
publishes it to https://shreyaanpathak.github.io/portfolio/. One-time setting: Settings > Pages > Build and
deployment > Source: **GitHub Actions** (not "Deploy from a branch", which would publish the whole repository,
docs included).

**Anywhere else:**

```bash
python tools/build_dist.py
```

That copies only the public files into `dist/` and checks every local reference resolves with the exact same case
(web hosts are case-sensitive; Windows isn't). Upload `dist/` to any static host (Cloudflare Pages, Netlify). Pass
`--base /some/path/` when the site doesn't live at the domain root.

Every page uses relative paths, so the site works under any base path. The one exception is `404.html`, which a host
serves at whatever URL was missing: it carries `<base href="/">` and paths relative to the site root, and the build
rewrites that base for the host.

**The Architect's wall, shared:** by default each browser only sees itself on the wall. To show every visitor, make a
free Supabase project, run `docs/visitor-wall.sql` in its SQL editor, and put the project's URL and publishable key in
`main/matrix/hosted.js`. The key is meant to be public: the table is closed, and a visitor's row can only be
overwritten with the secret their browser made it with.

## Credits

- "Sentinel" by DuduOliveira, CC BY 4.0, https://sketchfab.com/3d-models/sentinel-cce7deaefb0841ba9da042d328b3a90b (simplified for the web).
- 3D models from Sketchfab (main/models/, compressed for the web; fetched by tools/fetch_models.py):
  - "Be Agent Smith" by Miguelangelo Rosario, CC BY 4.0, https://sketchfab.com/3d-models/4305a9ddf4294609949fcd7b7203a214: Agent Smith in the fight
  - "Neo" by coleyboi979797, CC BY 4.0, https://sketchfab.com/3d-models/095e142550e643388b812508d3b1ec04: you in the fight, in the long black coat (rigged onto the shared skeleton by tools/rig_onto.py, main/models/you.glb)
  - "Businessman (Rigged)" by Jungle Jim, CC BY 4.0, https://sketchfab.com/3d-models/8933d61fcb1e46f3aead661227bb4fed: the suited body you wore in the fight before (main/models/businessman.glb; tools/rig_onto.py can still fit it)
  - "Sci-fi Spaceship Cockpit 02" by NotARealStudio, CC BY 4.0, https://sketchfab.com/3d-models/c6825892999242319c1a29326c4e7713: the Nebuchadnezzar's cockpit in the siege
  - "Sci-fi Dropship" by Pascal T. Monette, CC BY 4.0, https://sketchfab.com/3d-models/709a1916c0cc4cbebe197e7ef26964cb: the dropships on the pads
  - "APU - The Matrix" by dylongfiala, CC BY 4.0, https://sketchfab.com/3d-models/753c7600e7944c0a9821688b83d497db: the dock's APUs
  - "Twin Cannon Emplacement" by SovietGranny, CC BY 4.0, https://sketchfab.com/3d-models/3d489870062d40f9a8059fd88f26d20d: the gun emplacements on the tiers
  - "Heavy VTOL gunship" by Kai Xiang, CC BY 4.0, https://sketchfab.com/3d-models/86d336e0fa6f40329de8cda4a71d8a17: the VTOL gunships
  - "Drop Ship or light attack, mars defense force" by marsmotion, CC BY 4.0, https://sketchfab.com/3d-models/0b169f4ebcac4eb287002f129d55bfff: the gunships over the dock
- "Matrix Agent Smith", found on open3dmodel.com (https://open3dmodel.com/3d-models/matrix-agent-smith_11821.html); its author and
  licence are not stated: Smith in the fight, rigged onto the shared skeleton by tools/rig_onto.py (main/models/smith.glb).
- "Matrix Nebuchadnezzar" by 863jsarts, CC BY, https://www.thingiverse.com/thing:3291500: the Nebuchadnezzar in the siege (main/models/neb.glb).
- "Motifect Martial Arts Motion Pack" by Motifect (https://motifect.itch.io/motifect-martial-arts-motion-pack), free for use in
  games: the fight's kicks, throws and takedowns, baked onto the shared skeleton by tools/moves.py (main/models/moves.glb);
  the raw files are not redistributed.
- "Universal Animation Library" (the free standard pack) by Quaternius, CC0, https://quaternius.com/packs/universalanimationlibrary.html:
  the fight's walk, idle, run and jog, baked onto the shared skeleton by tools/moves.py (in main/models/moves.glb).
- "Infinite, 3D Head Scan" by Lee Perry-Smith (Infinite Realities), CC BY 3.0, from the three.js examples: the shape of the
  Deus Ex Machina's face on the résumé (resume/deus/LICENSE.txt).
- Textures for the siege's dock: ambientCG (Rock030, MetalPlates013, MetalPlates006, Concrete046), CC0; for the fight's
  crater: ambientCG (Ground054, Concrete039), CC0.
- The overcast sky in Agent Smith's street: Poly Haven's Potsdamer Platz HDRI, CC0, https://polyhaven.com/a/potsdamer_platz
  (main/themes/smith/tex/overcast.hdr).
- The street lamp in Agent Smith's street: Kenney's City Kit (Roads), CC0, https://kenney.nl/assets/city-kit-roads (main/models/street_lamp.glb).
- Sounds: BigSoundBank (CC0), Freesound (CC0, and three CC BY 4.0: "RoboChorus2.wav" by johnnypanic, "Heartbeat
  Mono.wav" by Benboncan, "Throwing a bucket of water" by eddybennet), Kenney (CC0), Mixkit (the Mixkit Sound Effects
  Free License), OpenGameArt (CC0) and Pixabay (the Pixabay Content License); each recording and what it became is
  listed in `main/sound/CREDITS.txt`.
- Soundscapes, used with permission: "The Matrix Code | The Matrix Has You | Ambient Soundscape" by A L I E N W O R L D S,
  "1 MINUTE RAIN MATRIX CODE ft HIGH TECH SOUND EFFECTs !" by Bonuke KING, and "Matrix Sound Design Demo" by Michael
  Wolfe (YouTube; links in `main/sound/CREDITS.txt`).
- Music: Don Davis, from the Matrix films' scores, used with permission: "Main Title / Trinity Infinity", "That's Gotta
  Hurt", "Oracle Cookies", "A Morpheus Moment", "Nascent Nauseous Neo", "Threat Mix", "Bow Whisk Orchestra" and
  "Neodämmerung" (main/sound/music/; which plays where, in `main/sound/CREDITS.txt`).
- Particle sprites: Kenney, CC0. Photo textures: Poly Haven, CC0 (each world's own sources are credited in its files).
- three.js (MIT; its r150 LightningStrike vendored in main/vendor/lightning/ for the storm), @pmndrs/vanilla
  (MIT; BlurPass for the wet road's reflection, Clouds for the sky fight), Rapier (@dimforge/rapier3d-compat, Apache-2.0; what
  breaks and flies in the fight), GSAP (intro), Phosphor Icons (MIT), IBM Plex and other fonts from Google Fonts (OFL).
