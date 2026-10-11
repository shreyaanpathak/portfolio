# The Last City: modules and textures

`lastcity.js` loads these by name: `mount.js` and `fx.js` once the page is up, `gate.js` to arrive and to leave, and
`alarm.js` and `siege.js` when the siege is due. The textures are styled in by `lastcity.css`: the four material
textures are CC0 photo textures (ambientCG, Poly Haven), relit and recoloured warm; the section walls were rendered
from a small 3D scene, which isn't in the repository, so they can't be regenerated from here.

| File                                                   | What it is                                                                                                                                                                                               |
| ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `mount.js`                                             | Mounted: a girder, a bay stencil and sodium lamps over every level, the dome and the core, dust and embers drifting through the shaft, a stuttering lamp, a welder, a lift; the lights for `SKIN.scene`. |
| `fx.js`                                                | The Matrix effects as the real world has them: brownouts, cracks in steel plate, a sparking conduit loop, a plate bolted on in the wrong bay, tremors.                                                   |
| `gate.js`                                              | The dock gate: how you arrive (`SKIN.fx.arrival`) and leave (`SKIN.leave`).                                                                                                                              |
| `alarm.js`                                             | The siege alarm (`SKIN.alarm`): every lamp red, beacons sweeping, the klaxon, SIEGE · ALL DOCKS, about 3 s.                                                                                              |
| `siege.js`                                             | Calls the siege in: once root has let Smith in (act 2 or later), the alarm, then `main/events/siege/game.js` until it's won (01 unlocks and you fly there).                                              |
| `steel.webp`, `plates.webp`, `tread.webp`, `rust.webp` | Tiling material textures (`--tx-steel`, `--tx-plates`, `--tx-tread`, `--tx-rust`).                                                                                                                       |
| `dock.webp`                                            | The view behind the hero, now and projects (`--scene`).                                                                                                                                                  |
| `city.webp`                                            | The view behind skills and experience.                                                                                                                                                                   |
| `core.webp`                                            | The view behind writing, the FAQ and contact.                                                                                                                                                            |
