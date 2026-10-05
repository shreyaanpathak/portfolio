# Shrey Pathak · portfolio

A developer portfolio built as the Matrix. Visitors connect, watch a cinematic, and choose a pill: the red pill leads
into the site, where every section is a memory-system idea (DRAM, SIMD, iceberg hashing, a write-ahead log,
DiskANN, PagedAttention) and the page is one of several worlds from the films, unlocked by finding things. The blue
pill leads to the simulation (a work in progress). Static HTML, CSS and JavaScript: no build step, no framework.

## Pages

| Path | What |
|---|---|
| `intro/` | The connect screen and the cinematic, then the choice of pills. |
| `main/` | The portfolio. |
| `terminal/` | A console on an old CRT, unlocked by opening a crack on the main page. |
| `resume/` | The résumé, in gold code. |
| `simulation/` | The blue pill (placeholder: its spec is still being written). |
| `404.html` | The real 404 page, as Mobil Ave (not written yet). |
| `index.html` | The front door: sends visitors to `intro/`. |

## How `main/` is put together

| Folder | What |
|---|---|
| `page/` | One module and stylesheet per component (bus, DRAM, latency, SIMD, projects, cistern, WAL, writing, FAQ, contact). |
| `matrix/` | One module per Matrix effect (the code grid, glitches, the impossible loop, section swaps, cracks, the white rabbit, the Architect's room, the way into the terminal, Sentinels). |
| `themes/` | The worlds: `themes.js` (registry, switcher, unlocks, travel) and a `<id>.css` + `<id>.js` per world. |
| `events/` | The story's set pieces: the pod, the siege of the Last City, Agent Smith. |
| `sentinel.js`, `models/` | The 3D Sentinel (three.js). |

Content lives in `shared/data.js`; what a visitor has found lives in their browser (`shared/state.js`). The design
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

## Credits

- "Sentinel" by DuduOliveira, CC BY 4.0, https://sketchfab.com/3d-models/sentinel-cce7deaefb0841ba9da042d328b3a90b (simplified for the web).
- Particle sprites: Kenney, CC0. Photo textures: Poly Haven, CC0 (each world's own sources are credited in its files).
- three.js (MIT), GSAP (intro), Phosphor Icons (MIT), IBM Plex and other fonts from Google Fonts (OFL).
