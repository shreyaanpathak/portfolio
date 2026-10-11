# The White Room: modules

`white.js` loads `screens.js`, `room.js` and `fx.js` on demand, and `enter.js` for each arrival. There are no images:
the screens' sepia, static and scanlines are drawn at runtime. The Architect's room itself (the top of this world's
page) is `main/matrix/room.js`.

| File         | What it is                                                                                                                                                                                                                   |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `screens.js` | The screens: the visitor's character as the wall shows it (the Architect's room's character, regraded to sepia, able to turn its head), the other channels, and the list of every screen on the page.                        |
| `room.js`    | The dressing: each section a bay of the wall on a glossy floor, banks of monitors showing your character, the SIMD lanes as four monitors, the WAL as versions, two doors at contact, the bus as a blueprint seam; Observed. |
| `fx.js`      | The Matrix effects on the wall's screens (static, rolling, black), the rabbit on a monitor, swaps as channel changes, monitors powering on as you arrive and off as you leave; the room's own events, Echo and Observed.     |
| `enter.js`   | The entrance: a blinding white light that slowly comes down until the room is there.                                                                                                                                         |
