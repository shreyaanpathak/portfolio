# The fight's chapters

The film's eleven chapters, in the order `film.js` runs them. Each chapter file exports `CHAPTERS`, a list of
`{name, setup(ctx), play(ctx) -> Promise}`: `setup` puts you both where the chapter starts (it's the checkpoint), and
`ctx` is the film's world (the street, the bodies, the HUD, `ctx.sound`, and the sets, built on demand by
`ctx.building()`, `ctx.sky()` and `ctx.crater()`). The free parts, a fight of your own, end on his health rather than a
goal on screen; `health.js` says how much.

| File          | What it is                                                                                                                                                      |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `street.js`   | 1 the walk, 2 the squall (then the brawl and the matched punch), 3 the launch.                                                                                  |
| `air.js`      | 4 the air: the orbit, then down the tower face and into the facade.                                                                                             |
| `building.js` | 5 inside the building, 6 the return (windows shattering, the lamp posts torn out).                                                                              |
| `sky.js`      | 7 the sky, and the fall past the towers like a comet.                                                                                                           |
| `crater.js`   | 8 the crater, 9 the counter (the cannonball punch), 10 his rage.                                                                                                |
| `end.js`      | 11 the end: his last words, the DRAM, the one button, then the burn (`../burn.js`).                                                                             |
| `health.js`   | His health through the film (`hisAt(n)`, `markOf(n)`, `toughAt(n)`): all of it in the squall, then a quarter, a third, two fifths and half of what he has left. |
