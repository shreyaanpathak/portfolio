# The résumé

The résumé page, in gold code; during Smith's takeover it is also the mainframe, the one program he can't copy and the
way through to the machines (act 6). `index.html` holds the résumé and loads `shared/state.js` and the module
`mainframe.js`, which leaves the page alone before the takeover and after he's beaten. Its speaker comes from
`main/shared/sfx.js`.

| File            | What it is                                                                                                                                                                                                                                 |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `index.html`    | The résumé page: the card, the bar with the speaker; it notes itself as the last page visited (`place.v1`).                                                                                                                                |
| `mainframe.js`  | Act 6, the mainframe: click the gold name and the card tears open on the port; hold it, type your anomaly tag, and the Deus Ex Machina asks what you want ("hire me"), reads the résumé and sends you back to Smith's world for the fight. |
| `mainframe.css` | The mainframe's look: the gold, the tear, the port, the Deus's words.                                                                                                                                                                      |
| `tear.js`       | The tear: one jagged line down the card in gold light, glyphs breaking off it, the halves parting like doors with the port in the gap (`split`).                                                                                           |
| `port.js`       | The port, drawn in gold code: an opening with the machines' code falling in it, ringed by glyphs that light as it fills (`drawPort`).                                                                                                      |
| `deus.js`       | The Deus Ex Machina: tens of thousands of points of light pouring together into a talking face shaped by a head scan (`createDeus`).                                                                                                       |
| `deus/`         | The head scan the face is sampled from, and its licence (see its README).                                                                                                                                                                  |
