# The 3D models

The glTF models the site draws with three.js, and `use.js`, which loads them. `manifest.json` lists each model's
file, title, author, licence and source; `model(key)` resolves to the loaded glTF or null, so a caller can fall back
to whatever it builds itself. The Sketchfab models are fetched and compressed by `tools/fetch_models.py` (raw
downloads kept in the git-ignored `tools/.models-raw/`); the fight's two bodies are rigged onto the shared skeleton by
`tools/rig_onto.py` and its moves baked by `tools/moves.py`. Credits are in the root README and the terminal's
`credits` command.

| File                                                                    | What it is                                                                                                                                                                        |
| ----------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `use.js`                                                                | Loads a model by its manifest key, meshopt-decoded, once per key (`has`, `model`, `credits`).                                                                                     |
| `manifest.json`                                                         | Every model's file, title, author, licence, URL and size: the site reads it, the tools write it.                                                                                  |
| `sentinel.glb`                                                          | The Sentinel ("Sentinel" by DuduOliveira, CC BY 4.0), simplified and Draco-compressed (`tools/sentinel-render/README.md`): `main/sentinel.js` and the siege's foes.               |
| `sentinel-far.glb`                                                      | A welded, simplified Sentinel for the siege's dock, made from `sentinel.glb` by `tools/sentinel_far.mjs`.                                                                         |
| `sentinel-swarm.glb`                                                    | A lighter Sentinel still, instanced for the siege's swarm (`siege/swarm.js`); how it was made isn't recorded.                                                                     |
| `smith.glb`                                                             | Smith in the fight ("Matrix Agent Smith" from open3dmodel.com, author and licence not stated), rigged onto the shared skeleton by `tools/rig_onto.py`.                            |
| `you.glb`                                                               | You in the fight, in the long black coat (coleyboi979797, CC BY 4.0), rigged onto the shared skeleton by `tools/rig_onto.py`, the coat's skirt on chains of bones.                |
| `moves.glb`, `moves.json`                                               | The fight's motion capture (Motifect) and walk, idle, run and jog (Quaternius) baked onto the shared skeleton, and each move's source, trim and travel; made by `tools/moves.py`. |
| `neb.glb`                                                               | The Nebuchadnezzar ("Matrix Nebuchadnezzar" by 863jsarts, Thingiverse, CC BY), converted from STL: the siege.                                                                     |
| `apu.glb`, `emplacement.glb`, `vtol.glb`, `gunship.glb`, `dropship.glb` | The dock's defenders in the siege (`siege/fleet.js`), from Sketchfab, CC BY 4.0.                                                                                                  |
| `street_lamp.glb`                                                       | The street lamps in Smith's street (Kenney's City Kit (Roads), CC0).                                                                                                              |
| `agent_smith.glb`                                                       | "Be Agent Smith" (Miguelangelo Rosario, CC BY 4.0), the source of the shared skeleton (the rig tool reads the raw download). Not loaded by the site.                              |
| `businessman.glb`                                                       | "Businessman (Rigged)" (Jungle Jim, CC BY 4.0): the suited body you wore in the fight before; `tools/rig_onto.py` can still fit it. Not loaded by the site.                       |
| `neo.glb`                                                               | The long-coat figure as downloaded and compressed, before rigging (`you.glb` is made from the raw copy). Not loaded by the site.                                                  |
| `cockpit.glb`                                                           | "Sci-fi Spaceship Cockpit 02" (NotARealStudio, CC BY 4.0); the siege builds its helm in code instead (`siege/cockpit.js`). Not loaded by the site, only by `tests/cockpit.html`.  |
