# The siege of the Last City

The game played in the Last City once Smith is in (act 2 or later): you fly the Nebuchadnezzar out of the dock while
the Sentinels pour in through the opening at the top of the dome, which is also the only way out. `game.js` is the
entry point (`window.SIEGE`: `preload()`, `start({name})`), called in by `main/themes/lastcity/siege.js`; it also uses
`../siege-foes.js` and `../siege-fx.js`. Everything is three.js, in metres.

| File           | What it is                                                                                                                                                                                                             |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `game.js`      | The game: loads everything, runs the loop and the controls (mouse to aim, click to fire, Space for the EMP, W and S, A and D, V, Esc), the one line of the job; resolves won, lost, aborted, or skipped without WebGL. |
| `budget.js`    | What this machine can take: a guess from the GPU's name, then the frame rate decides (`gpu`, `budget`, `tip`). Used by the fight too.                                                                                  |
| `zion.js`      | The place: the dock's dome carved in rock, its ribs, tiers, cranes, the tower and its beam, the docking pads; collision (`buildZion`).                                                                                 |
| `digger.js`    | The opening: the city shakes and a ball of metal teeth grinds in through the top of the dome (or the wall), and the Sentinels pour in after it (`makeDigger`).                                                         |
| `fleet.js`     | The defenders: APUs, gun emplacements, gunships and dropships firing tracers, from the Sketchfab models in `main/models/` (one that's missing is left out).                                                            |
| `swarm.js`     | The river of Sentinels coiling round the dome: scenery, instanced from `main/models/sentinel-swarm.glb`.                                                                                                               |
| `latch.js`     | The Sentinels that grab the hull and ride it, shaking and draining it until shot, EMPed or rolled off.                                                                                                                 |
| `pilot.js`     | Flying the ship: the mouse is your eyes, W and S set the speed, A and D slide, V switches between the helm and a chase camera.                                                                                         |
| `cockpit.js`   | The helm from inside: a riveted bulkhead, the three-pane windscreen, green CRTs (radar, hull, EMP), the yoke.                                                                                                          |
| `neb.js`       | The Nebuchadnezzar from outside ("Matrix Nebuchadnezzar" by 863jsarts, CC BY): worn steel mapped from three sides, glowing pads, running lights; its steel is the cockpit's too.                                       |
| `hud.css`      | The overlay: one line for the job, two bars, a crosshair, the operator's words.                                                                                                                                        |
| `play.html`    | The siege on a page of its own (a dev page, left out of the build).                                                                                                                                                    |
| `harness.html` | The dock alone (`zion.js`) from fixed views, `?view=floor`, `up`, `high` or `top`, for screenshots (a dev page, left out of the build).                                                                                |
| `tex/`         | The dock's textures (see its README).                                                                                                                                                                                  |
