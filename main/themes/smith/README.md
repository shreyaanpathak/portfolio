# Agent Smith's world: modules

`smith.js` loads `world.js` (behind the page) and `enter.js` (the entrance), and calls the fight in
(`main/events/fight/call.js`). The 3D street (`street.js`, with `road.js`, `storm.js`, `code.js` and `agent.js`) is
no longer drawn behind the page (`STREET` is off in `world.js`): the fight builds it as its set
(`main/events/fight/film.js`). Textures are in `tex/`.

| File        | What it is                                                                                                                                                                                                        |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `world.js`  | The world behind the page: columns of his green code falling over the dark, only ever spelling SMITH, at about 30 fps. Can put the 3D street behind it (`STREET`, off).                                           |
| `enter.js`  | The entrance: dark, heavy rain through a green gloom, then lightning, and in its flash the page.                                                                                                                  |
| `street.js` | The rain fight's street in three.js: a wet street between glass and brick towers, lit windows, street lamps, rain and green-black fog, the storm, agents in the rain (`createStreet({canvas, quality, agents})`). |
| `road.js`   | The street's one soaked surface: wet asphalt with standing water in its dips (Fresnel, ripples) and a blurred mirror; `hole()` cuts the crater out of it.                                                         |
| `storm.js`  | The storm: forked bolts (`main/vendor/lightning/`), sheet flashes, every flash lighting the street, thunder after it at the speed of sound (`makeStorm`).                                                         |
| `code.js`   | The code in the world: the glyph atlas, rain that falls as strips of glyphs, and a ring of glyphs running out from a big impact.                                                                                  |
| `agent.js`  | An agent built from smooth shapes, with a rig of joints and a few poses (`agent(THREE, {wet})`); `street.js` stands them in the rain.                                                                             |
| `tex/`      | The street's textures and environment maps (see its README).                                                                                                                                                      |
