# The worlds

The worlds the main page can be, one at a time; the rest are reached by finding things on the site. A world is
`<id>.css` (its whole look) and `<id>.js` (a classic script that runs before the page is built and leaves its hooks in
`window.SKIN`), plus an optional `<id>/` folder of modules and images that `SKIN.mount()` loads once the page is up.
The rules for building one are `docs/superpowers/specs/theme-contract.md`. `main/index.html` picks the world in its
head (the visitor's current one from `themes.v1`, or `?theme=<id>` to preview any), writes its stylesheet, and loads
`themes.js`, `chart.js` and the world's script before `page/main.js`.

| File                          | What it is                                                                                                                                                                                        |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `themes.js`                   | The registry (each world's name, colour, hint and unlock coordinates), the Navigate button, unlocking, and travelling between worlds (`window.THEMES`).                                           |
| `themes.css`                  | The nav's place for the Navigate button, and the short fade to black when you leave a world.                                                                                                      |
| `chart.js`, `chart.css`       | The navigation chart: the operator's display with every world on a map (the Matrix, limbo, the real world), the route from where you are, and Set course (`CHART.open`). The same in every world. |
| `depth.js`, `depth.css`       | Broadcast Depth, the default: the sewers as a descent (deck, hold, sewer, deep); Sentinels search here but can't find you.                                                                        |
| `fields.js`, `fields.css`     | The Fields: the machines' power plant, a pod tower under a permanent storm, red its only light.                                                                                                   |
| `lastcity.js`, `lastcity.css` | The Last City: one cold shaft of light in a warm, dark city underground; after root, the siege.                                                                                                   |
| `room303.js`, `room303.css`   | Room 303: the hotel corridor at the end of the first film, seen as code.                                                                                                                          |
| `white.js`, `white.css`       | The White Room: the Architect's room, one long white wall of monitors.                                                                                                                            |
| `mobil.js`, `mobil.css`       | Mobil Ave: the station in limbo, walked sideways on a wide screen, with a Green Line trolley behind the glass.                                                                                    |
| `city.js`, `city.css`         | 01, the Machine City: a storm-lit sky, biomechanical spires, lightning as the main light.                                                                                                         |
| `smith.js`, `smith.css`       | Agent Smith's world: his code falling over the dark, the page on dark glass in his green; where the fight is called in.                                                                           |
| `source.js`, `source.css`     | The Source: the machines' mainframe made of light, gold on umber; the reward for letting Smith in.                                                                                                |
| `depth/`                      | Broadcast Depth's entrance.                                                                                                                                                                       |
| `fields/`                     | The Fields' modules and art.                                                                                                                                                                      |
| `lastcity/`                   | The Last City's modules and textures.                                                                                                                                                             |
| `room303/`                    | Room 303's modules (the corridor, the scenes, the effects).                                                                                                                                       |
| `white/`                      | The White Room's modules.                                                                                                                                                                         |
| `mobil/`                      | Mobil Ave's modules, and its textures in `mobil/tex/`.                                                                                                                                            |
| `city/`                       | 01's modules and cloud images.                                                                                                                                                                    |
| `smith/`                      | Agent Smith's world: its modules, the 3D street the fight is played in, and its textures in `smith/tex/`.                                                                                         |
| `source/`                     | The Source's modules.                                                                                                                                                                             |
