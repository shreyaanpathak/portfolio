# Assets: what's in, what could be better, what only you can provide

## In the site now

Downloaded with your Sketchfab API token by `tools/fetch_models.py` (it keeps the raw download in
`tools/.models-raw/`, git-ignored, and compresses each into `main/models/` with glTF-Transform). All CC BY 4.0 and
credited in the README and the terminal's `credits`; `main/models/manifest.json` has the details.

| Model                                                                                           | Author               | Used for                                                     |
| ----------------------------------------------------------------------------------------------- | -------------------- | ------------------------------------------------------------ |
| [Be Agent Smith](https://sketchfab.com/3d-models/4305a9ddf4294609949fcd7b7203a214)              | Miguelangelo Rosario | Smith and every copy in the fight (rigged, posed by code)    |
| [Sci-fi Spaceship Cockpit 02](https://sketchfab.com/3d-models/c6825892999242319c1a29326c4e7713) | NotARealStudio       | The Neb's helm in the siege                                  |
| [APU - The Matrix](https://sketchfab.com/3d-models/753c7600e7944c0a9821688b83d497db)            | dylongfiala          | The dock's APUs                                              |
| [Twin Cannon Emplacement](https://sketchfab.com/3d-models/3d489870062d40f9a8059fd88f26d20d)     | SovietGranny         | Gun emplacements on the tiers                                |
| [Heavy VTOL gunship](https://sketchfab.com/3d-models/86d336e0fa6f40329de8cda4a71d8a17)          | Kai Xiang            | Gunships flying patrol                                       |
| [Drop Ship or light attack](https://sketchfab.com/3d-models/0b169f4ebcac4eb287002f129d55bfff)   | marsmotion           | Gunships over the dock                                       |
| [Sci-fi Dropship](https://sketchfab.com/3d-models/709a1916c0cc4cbebe197e7ef26964cb)             | Pascal T. Monette    | Dropships on the pads                                        |
| [Businessman (Rigged)](https://sketchfab.com/3d-models/8933d61fcb1e46f3aead661227bb4fed)        | Jungle Jim           | Your body in the fight before (tools/rig_onto.py can fit it) |

Also in: the Sentinel (DuduOliveira, CC BY 4.0, with a simplified copy for the dock made by `tools/sentinel_far.mjs`),
the head scan behind the Deus Ex Machina (Lee Perry-Smith, CC BY 3.0, from the three.js examples), and CC0 textures
from ambientCG and Poly Haven.

The zip you sent (`5192_open3dmodel.zip`, an Agent Smith OBJ) was tried and not used: about 2,200 vertices with
textures that didn't load (DDS), it looked like a game rip, and the Sketchfab Smith is far better.

## Could be better (to fetch, add the key to `MODELS` in `tools/fetch_models.py` and run `python tools/fetch_models.py get <key>`)

| What                             | Candidate                                                                                                                                                                                                         | Licence | Would replace                                                              |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- | -------------------------------------------------------------------------- |
| Smith's pistol                   | [Desert Eagle](https://sketchfab.com/3d-models/cabde59f5cf24effaf80536e35d04e95) by ELIZION (13k faces) or [Desert Eagle](https://sketchfab.com/3d-models/c41c8c87d9cc4cdba914e100fae70e2f) by wallon (10k faces) | CC BY   | Nothing now: the film fight has no guns (a pistol was once built in code)  |
| The sign pole and street props   | [Street Asset Pack](https://sketchfab.com/3d-models/f3eb47d02e2e4ab290e66752fa354b48) by vmatthew                                                                                                                 | CC BY   | The sign built in code; could also dress the Smith street (hydrants, bins) |
| The Nebuchadnezzar, from outside | Nothing downloadable found on Sketchfab under "nebuchadnezzar" or "matrix hovercraft"                                                                                                                             |         | (only needed for a third-person view of the siege)                         |

## Only you can provide

- **Your face photo** for the DRAM (the spec: it shows your face, to be uploaded later). A square, well-lit head
  shot, at least 512 px; the DRAM turns it into dots.
- **The résumé file** (the résumé page's content is a placeholder built from the portfolio until then).
- **Sounds**: see `docs/sound-effects.md` (what plays where, and the few still to make).
