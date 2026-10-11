# The fight's sets

The places the fight goes beyond the street, each built the first time a chapter needs it (`ctx.building()`,
`ctx.sky()`, `ctx.crater()` in `../film.js`), with Rapier (`../physics.js`) taking whatever breaks loose. The
crater's textures are in `tex/`.

| File          | What it is                                                                                                                                                 |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `building.js` | The office floor 12 m up inside a tower: the hole in the facade, brick walls built of blocks that break loose, collision (`makeBuilding`).                 |
| `sky.js`      | Banks of cloud 150 to 220 m up (pmndrs' Clouds, lit from inside by the bolts) and the city of lights far below (`makeSky`).                                |
| `crater.js`   | The crater in the road: the bowl, the rim, broken pipes and sparking cables, water pouring in; burying a body in its wall and bursting out (`makeCrater`). |
| `tex/`        | The crater's textures (see its README).                                                                                                                    |
