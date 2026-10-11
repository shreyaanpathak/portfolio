# Shared modules

Modules that several pages and both games import: the sound engine, the site's sound layer on top of it, and the
events' interface font. The terminal, the résumé, the intro and the 404 import `sfx.js` from here
(`main/shared/sfx.js`), so moving it means changing them too. Not to be confused with the root `shared/` folder (the
content and the browser's memory, as classic scripts).

| File       | What it is                                                                                                                                                                                                                                 |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `sound.js` | The sound engine (Web Audio): `makeSound({base, only})` plays the clips in `main/sound/` once or looped, streams music, and slows (`pace`) and muffles (`dull`) everything for the fight.                                                  |
| `sfx.js`   | The site's sound: one engine for every page but the games, silent and fetching nothing until the visitor turns it on with a speaker button (`STATE.sound`, `sound.v1`). `play`, `bed`, `loop`, `button`; `window.SFX` for classic scripts. |
| `fonts.js` | The events' interface font, Satoshi from Fontshare: `useSatoshi()` adds its stylesheet once; `UI_FONT` is the stack for text drawn on canvases.                                                                                            |
