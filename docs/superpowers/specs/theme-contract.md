# The theme contract (main/)

How a world (theme) plugs into the main page. Read with `2026-10-04-themes-and-events.md` (what each world is) and
the brief (`ThemesAndSmithEvent.docx`, as plain text in `brief-themes-and-smith.txt` next to this file).

## Files

A world is exactly two files, plus an optional folder:

| File                   | What                                                                                                                                                                                                                                                       |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `main/themes/<id>.css` | Its whole look. Loaded **instead of** any other world's CSS (only one is ever loaded), after `page/*.css`, so it wins. It starts from the bare page (`page/base.css` + `page/<component>.css`: a clean black and blue site), **not** from Broadcast Depth. |
| `main/themes/<id>.js`  | A classic script that runs **before** the page is built. It sets `window.SKIN` (hooks, below).                                                                                                                                                             |
| `main/themes/<id>/`    | Anything else it needs: extra modules (load them with `import('./<id>/x.js')` from `mount`), images, textures.                                                                                                                                             |

Ids: `depth` (Broadcast Depth, the default), `fields`, `lastcity`, `room303`, `white`, `mobil`, `city` (01), `smith`,
`source`. The registry (names, colours, hints, unlock coordinates) is in `main/themes/themes.js`. Don't edit it.

Preview any world, locked or not: `http://localhost:5173/main/?theme=<id>`.

Shared files belong to the integrator. **Do not edit them**: `main/index.html`, `main/page/*`, `main/matrix/*`,
`main/matrix.css`, `main/sentinel.js`, `main/themes/themes.*`, `main/themes/depth.*`, `shared/*`, other worlds'
files, `main/events/*`. If a hook you need is missing, do it from your own files (post-process the DOM in
`SKIN.built` or `SKIN.mount`), and say so in your report.

## Load order

1. `<head>`: `shared/state.js`; the bootstrap picks the world and writes `<link href="themes/<id>.css">`.
2. End of `<body>`: `shared/data.js` (the content), `themes/themes.js` (registry, switcher), **`themes/<id>.js`**,
   then the modules `page/main.js` (builds every component using `SKIN`) and `matrix/main.js` (the Matrix layer),
   `sentinel.js`, and the story events.
3. On `DOMContentLoaded`: `SKIN.mount()`.

## The page's DOM (what your CSS restyles)

Sections are `main > section[data-chip][data-name]` with ids `hero, now, projects, skills, experience, writing, faq,
contact`. Each gets, from `page/bus.js`: `svg.traces` (four lanes `.tr`, signals `.sig`, `.pad`) and `button.chip >
.pkg > .led, .die (svg wiring .w .blk .cell .bp .cur), .mark b, small`. The current section has `.on`; a chip the
packet passes has `.hit`. The bus is `.bus` (left gutter, `--busx`), the packet `#busPkt.bus-pkt > span`. Under
1200px the bus is hidden and `.mbus` (top strip) shows instead.

| Section    | Component | Key DOM                                                                                                                                                                                                         |
| ---------- | --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| hero       | DRAM bank | `figure.panel.bank > .bank-h, canvas#dram, .bank-f`; latency `aside.lat > .gauges > .gauge, canvas#spark`                                                                                                       |
| now        | SIMD      | `#simd.panel.simd > .asm .l(.pc), .rf > .regrow > .bar > .reg-lane(.full,.fire)`, `.alu(.fire)`                                                                                                                 |
| projects   | cards     | `#bento.bento > article.card.(a                                                                                                                                                                                 | b   | c   | d) > .media > img, .body > .kind, h3, p, .meta span` |
| skills     | cistern   | `#ice.ice-stage` (backdrop svg + `.ice-blk.cage/.bin`, `.ice-chip(.found)`, `.ice-bkt`, `.ice-null`, `.ice-lvl`, `.bubble`), `#iceRes`, `#iceForm`                                                              |
| experience | WAL       | `#wal.wal > .rec(.in) > .lsn b, .title, .d, .sync`; `.rec.ckpt` (checkpoint, `.pubs`)                                                                                                                           |
| writing    | DiskANN   | `.ann > form.q, .graph > svg#gsvg (.tun, .edge(.hot), .hop, .cl-label), .gn(.entry/.seen/.visited/.result)`, `aside .tier, .hits li`, `.mem .mrow, .cpu-out, .pq i(.cmp), .slot(.full), .sec-b(.reading/.done)` |
| faq        | KV cache  | `.pool > .blocks > .kb(.sys/.used/.read/.write/.hit/.evict)`, `.kvstat`, `#faqList .qa(.open) > button.q, .a .txt .tk, .badge, .btab`                                                                           |
| contact    | phone     | `.exit .callid`, `button#phone.phone(.answered)` (svg inside), `#mail`, `#copy`, `.links`                                                                                                                       |

Nav: `.nav > .wrap > .brand, ul a, .nav-r > #themeSwitch .th-btn/.th-menu, #conBtn.con-btn, .btn-primary`. Résumé
links carry `.gold-link` (they must stay gold during Smith's takeover; don't hide them).

Design tokens (override on `:root` in your CSS): `--bg --surface --surface-2 --surface-3 --line --line-2 --text
--text-2 --muted --accent --accent-soft --accent-glow --on-accent --acc-rgb --hi --hi-rgb --hi-2 --ink-rgb --bg-rgb
--ok --warn --hot --bad --r --rs --mono`. `--*-rgb` are bare `r,g,b` triples used as `rgba(var(--acc-rgb),.3)`.

## SKIN: the hooks (all optional)

```js
window.SKIN = {
  id:'fields',
  sentinel:{fog:0x0, rim:0x0, rimI:1.4, top:0x0, topI:.35, fill:0x0, fillI:.25},   // how the 3D Sentinel is lit here
  copy:{'#skills h2':'Skills, in a <em>pod tower.</em>'},   // selector -> innerHTML, applied before anything is built
  content(C){ /* edit and return the content (shared/data.js shape): C.wal, C.faq, C.projects, C.now... */ return C; },
  dram:{
    words:['SHREY','PATHAK'],      // what the bank spells
    cells(cell, dpr, L){ /* return {cv, S, s}: a sprite strip of L+2 frames, each S x S css px (S = cell*2), s = device px.
                            frames 0..L-1: a lit cell, dim to bright; frame L: a dead (leaked) cell; L+1: an empty socket */ },
    glass(gc, W, H){},             // paint the static front layer (scanlines, reflections...)
    ink:{addr, hi, rule, cross, sweep:'r,g,b', line},   // gutter text, highlights, the refresh sweep
    blend:'lighter', levels:12, fps:30, font:'700 {px}px "IBM Plex Sans"',
    labels:{refreshing, leaking, idle, ref, wr},        // the header's words
    over(c, st){},                 // your own paint each frame, between the cells and the glass (st: W H gut cell cols rows TOP row refreshing ptr bits charge t)
  },
  gauges:{colors:['#..','#..','#..','#..'], make(name, color, i){ return el; }, set(el, v, max, text, i){}},   // the four percentiles
  spark(ctx, w, h, st){},          // the strip under the gauges; st: {recent:[ms], p50, p95, p99, mx, total, count}
  card(p, i){ return '<html for .media>'; },   // replace a project's photo
  photo(img){},                    // treat a project's photo once loaded (img is CORS-enabled: you may draw it to a canvas)
  cistern({L1, L2, L3, chain, w1}){ return '<svg viewBox="0 0 1000 720" ...>'; },   // the skills backdrop (levels at the same coordinates)
  cisternBubbles:false,            // no rising bubbles (they're water)
  levels:{l1:['Level 1','...'], l2:[...], l3:[...]},   // the level captions
  wal:{sync:'fsync ok', lsn:n => 'LSN 0001', ckpt:'CHECKPOINT', title:n => '...', d:'...', more:'Read the rest of the log'},
  ann:{curve(a, b){ return 'svg path d'; }, backdrop:'<svg markup inside the 1000x656 graph>'},
  sysPrompt:['<s>', ...],          // the KV pool's shared prompt tokens
  sound:{bed:'amb_depth', vol:.5, enter:'hatch', hum:true},   // your ambience, its level, your arrival, the data's hum under it (page/sound.js)
  phone(btn){ btn.innerHTML = '<svg>...</svg>'; },     // the contact phone's art (.answered is toggled on click)
  built(SITE){},                   // after every component is built (SITE: below)
  mount(){},                       // after the page and the Matrix layer: dressing, ambience, your own events
  scene:{lamps:{dim(on){}, cut(ms){}}, hold(on){}},    // set this in mount() if your world has lights: a Sentinel dims them, an EMP cuts them
  events:[{name:'lightning', every:[20, 40], run:async api => {}}],   // scheduled by the Matrix layer, one event at a time
  fx:{ /* the Matrix effects in your world: see below */ },
  leave:async toId => {},          // your way out when travelling to another world (default: the page floods with code)
};
```

`window.SITE` (after `page/main.js`): `content`, `skin`, `placeBus()`, `sections`, `dram.{write(words), refresh(),
rebuild()}`, `lat.label(name, v, n)`, `simd.{load(fields, learning, building, shipping), run()}`, `projects.draw(list)`,
`cistern.lookup(key)`, `wal.draw(records)`, `writing.{search(q), rename(fn)}`, `faq.{set(list), open(i)}`,
`callLine(seconds)` (assign it), `reveal(el)`.

### The Matrix effects (`SKIN.fx`)

Every scheduled effect can be replaced: `fx.glitch(api)`, `fx.impossible(api)`, `fx.wrongPanel(api)`,
`fx.crack(api, first)`, `fx.emp(api)`. Wrap the default instead of rewriting it: `api.base.glitch({el, mode})`,
`api.base.crack(first, {art, cls, open})`, `api.base.impossible({look})`. Finer hooks:

| Hook                                                                                                | Effect                                                                                                                         |
| --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `fx.code = {head, rgb, glow}`                                                                       | the colour of all falling code in your world (default `#E8FFF0`, `69,224,127`, `#45E07F`)                                      |
| `fx.tribar = {faces:[3], lane, edge, loop, glow}`, `fx.tribarExtra(geom)`                           | the impossible loop's look                                                                                                     |
| `fx.crackArt(S)`                                                                                    | the crack's art (S px square) instead of glass and water                                                                       |
| `fx.rabbit(api)`                                                                                    | show the white rabbit your way; call `api.caught()` when clicked (keep it to about 1 s visible + 1.5 s clickable)              |
| `fx.strip(box, {src, target})`                                                                      | dress the wrong-place strip                                                                                                    |
| `fx.glimpse(mask, {wrong, truth})`, `fx.onSwap({wrong, truth, phase})`, `fx.chooseSwap(candidates)` | section swaps                                                                                                                  |
| `fx.arrival(api)`                                                                                   | arrive your own way instead of the code grid (call `api.uncover()` when the page should show; `api.codeGrid()` is the default) |

`api` = `{rand, wait, pick, over(el, rect), onScreen(sel, minW, maxArea, mostly), inertClone, holdStill, code:{glyphSheet,
rainField, hiDPI, cover}, me(), tag(v), tribar, crackSVG, showSource, deny, state, base, reduce, lamps()}`.
`window.MATRIX.fire.<effect>()` runs one now (testing). `MATRIX.FX.sentinel = [99999, 99999]` stops Sentinels.

## Rules

- **Film-faithful.** Each world looks like the films' place (see the brief and the user's notes). Not generic.
- **Deep, not a recolour.** Every component is redrawn as the brief lists, every Matrix effect re-skinned, the world's
  new effects added. Copy changes where the brief asks.
- **Modular.** Small named functions, one job each. If a world grows past about 800 lines, split it into modules in
  `themes/<id>/`.
- **Never break the page.** Wrap risky work in try/catch; a hook that throws must not take the page down.
- **Performance (the user has an Intel Iris Xe).** At least 50 fps scrolling at 1440x900. No animated full-screen
  blend modes, masks or filters; few composited layers (check with the CDP LayerTree); background canvases at reduced
  resolution, at most 30 fps, paused when off screen or the tab is hidden. Textures as webp, about 1 MB total per world.
- **Phones.** At 375px wide: no horizontal scroll, everything readable.
- **Reduced motion.** Nothing moves; everything still reads.
- **Text.** No em dashes or en dashes anywhere (copy, comments, alt text). Original lines only, no film quotes.
- **Licences.** CC0 assets preferred (Poly Haven, ambientCG, Kenney); credit them in a comment, and tell the
  integrator what to add to the footer credits.

## Testing

Python Playwright with `channel='chrome'`, `wait_until='load'` (never networkidle: the dev server's live-reload polls),
`python -u`, small return values from `page.evaluate`. Screenshot every section at 1440x900 and at 375x812, fire each
effect and screenshot it, and measure fps while scrolling.
