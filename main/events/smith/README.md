# Agent Smith's takeover

Smith copying himself over the main page, in whatever world it's in, from root in the terminal (act 1) to the fight
(act 7). `early.js` runs first, so his versions of the Matrix effects are in place before the Matrix layer starts;
`main.js` runs the takeover itself; both are loaded by `main/index.html`, and the story is `STATE.story.smith`. His
other parts live elsewhere: the terminal's in `terminal/smith.js`, the mainframe's in `resume/mainframe.js`, the
fight in `main/events/fight/`.

| File        | What it is                                                                                                                                                                                                                                    |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `main.js`   | The takeover: root sends you to the tunnels to watch him take them; then every world but Mobil Ave, the Last City and 01 is his, section by section, faster as he spreads, kept through reloads; the acts follow how much he has.             |
| `early.js`  | Installs `hijack.js` before the Matrix layer starts (only where he is), and, once he's beaten, the thin gold scar down the bus.                                                                                                               |
| `hijack.js` | The Matrix effects, hijacked: a rabbit in a suit, cracks leaking black ooze (one leaking gold in act 5), swaps that are always his copies, his face in the wrong strip, suits walking the Penrose loop, the arrival resolving into his faces. |
| `copy.js`   | Copying a section: the glossy black copy wave with green code in it, and the section comes out as him (every word Smith); what he overwrites is kept, so it can all be put back in gold.                                                      |
| `crowd.js`  | His world while he spreads: rain behind everything, suits in the margins (one for each section taken), his sunglasses in a panel's glass, an earpiece coil on the cursor.                                                                     |
| `faces.js`  | Smith drawn as line art over flat shapes (`drawSmith`, `smithTile`, `suitFigure`), from a 40 px tile to a face across a monitor.                                                                                                              |
| `smith.css` | The takeover's look, only through the page's tokens and simple filters, so it runs over any world.                                                                                                                                            |
