# The page's components

One module and (mostly) one stylesheet per component of the main page. `main.js` is the entry point, loaded by
`main/index.html` as a module after the world's script: it takes the content from `shared/data.js` (re-voiced by the
world through `SKIN.content` and `SKIN.copy`) and calls each component's `init(ctx)` in turn, so one failing never
takes the rest down. How each is drawn is up to the world's hooks in `window.SKIN` (listed in
`docs/superpowers/specs/theme-contract.md`); what the Matrix layer, the worlds and the story need is left on
`window.SITE`.

| File                          | What it is                                                                                                                                                                                                         |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `main.js`                     | Entry point: builds the content and every component, eases `.rv` elements in as they come on screen, then calls the world's `SKIN.built(SITE)`.                                                                    |
| `util.js`                     | Small helpers every component shares: `$`, `reduce`, `once`, `sleep`, `esc`, `hx`, `fnv`, `pic`.                                                                                                                   |
| `base.css`                    | The design tokens every world overrides, the reset, and what all components share (buttons, fields, panels, the reveal).                                                                                           |
| `nav.css`                     | The sticky nav and its logo, the impossible triangle in the world's colour.                                                                                                                                        |
| `hover.css`                   | Every button grows a little under the pointer; loaded after the stylesheets that make those buttons.                                                                                                               |
| `bus.js`, `bus.css`           | The system bus: one trace down the page with a chip per section (DRAM, CPU, PCH, DPU, SSD, NAND, GPU, NIC); the glowing packet is your scroll position. A strip across the top on narrow screens.                  |
| `hero.css`                    | The hero's layout, and the DRAM bank's.                                                                                                                                                                            |
| `dram.js`                     | The DRAM bank in the hero: the name (or a photo) stored as memory cells that leak and refresh; the cursor is a write head (a line under it says so). A world swaps the cells, glass, inks and words (`SKIN.dram`). |
| `simd.js`, `simd.css`         | "Right now" as a SIMD register file: each 64-bit lane holds 8 bytes of text, one `vpaddq` against the scalar loop.                                                                                                 |
| `projects.js`, `projects.css` | Projects: a card per research thread (`SKIN.card`, `SKIN.photo`; `SITE.projects.draw` redraws them).                                                                                                               |
| `cistern.js`, `cistern.css`   | Skills as iceberg hashing, drawn as a flooded cistern: front-yard blocks, backyard bins, chained buckets (a 1000 by 720 frame).                                                                                    |
| `wal.js`, `wal.css`           | Experience as a write-ahead log, each record under its year, ending in a checkpoint that points to LinkedIn and the papers (`SKIN.wal`).                                                                           |
| `writing.js`, `writing.css`   | Writing as a DiskANN search: hop by hop through the graph to the closest matches (a 1000 by 656 frame).                                                                                                            |
| `faq.js`, `faq.css`           | The FAQ as a PagedAttention KV cache: 24 blocks of 4 tokens, a shared system prompt, each answer decoded into them, the least recently used evicted.                                                               |
| `contact.js`, `contact.css`   | Contact: the phone rings while it's on screen until you pick it up.                                                                                                                                                |
| `sound.js`                    | The page's sound: the speaker in the nav, the world's ambience and track of the score (`SKIN.sound`), and the Matrix's ambience under them.                                                                        |
