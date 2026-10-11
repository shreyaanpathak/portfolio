# Shared textures

Photo textures and generated overlays the worlds share (mostly Broadcast Depth's `themes/depth.css`, some the Last
City's and the cistern's), with particle sprites in `fx/`. The `.jpg` photos are Poly Haven's CC0 1k diffuse maps
(`https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/<id>/<id>_diff_1k.jpg`, per
`docs/superpowers/plans/2026-10-04-sewers-theme.md`); the `.webp` overlays were generated for the page. No script
regenerates them.

| File                                                         | What it is                                                                                                       |
| ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| `metal_plate_02.jpg`                                         | The ship's hull plates (`--tx-hull`).                                                                            |
| `metal_plate.jpg`                                            | Diamond-plate deck (`--tx-tread`); also in the cistern drawing (`page/cistern.js`).                              |
| `castle_brick_01.jpg`                                        | The sewers' brick vault (`--tx-brick`); also the cistern.                                                        |
| `plaster_brick_01.jpg`                                       | Wet plaster at the waterline (`--tx-foot`).                                                                      |
| `rust_coarse_01.jpg`                                         | Rust (`--tx-rust`).                                                                                              |
| `blue_metal_plate.jpg`                                       | Painted plate (`--tx-plate`); also the cistern.                                                                  |
| `metal_grate_rusty.jpg`                                      | The grates (`--tx-grate`).                                                                                       |
| `grime-dirt.webp`, `grime-streaks.webp`, `grime-smudge.webp` | Tileable grime: dirt blotches, water and rust streaks, smudges on glass (dirt and streaks in the Last City too). |
| `grain.webp`                                                 | Film grain over the sections (Broadcast Depth and the Last City).                                                |
| `haze.webp`                                                  | The sewers' band of haze.                                                                                        |
| `water-caustics.webp`                                        | Light rippling off the water (`--tx-caustics`).                                                                  |
| `fx/`                                                        | Particle sprites (see its README).                                                                               |
