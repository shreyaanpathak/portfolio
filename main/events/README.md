# The story's set pieces

What happens to the visitor over whatever world the page is in: the pod (the first red pill), Agent Smith's takeover,
the siege of the Last City, and the fight. `main/index.html` loads `pod.js`, `smith/early.js` and `smith/main.js`; the
Last City world calls the siege in (`themes/lastcity/siege.js`) and the Agent Smith world calls the fight in
(`themes/smith.js`). Where the story stands is `STATE.story` (`shared/state.js`, `story.v1`).

| File                | What it is                                                                                                                                                                                                                  |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pod.js`, `pod.css` | The pod: after the first red pill with the whole cinematic watched, you wake inside a pod and punch its membrane open (five punches, one WebGL shader), waking in the Fields. `window.POD.play()`, run by `matrix/grid.js`. |
| `nospoon.js`        | The Architect's other door: the boy with the spoon ("There is no portfolio"), and a portal of code that leads out of the site to https://tilakpatell.com in a new tab.                                                      |
| `siege-foes.js`     | The Sentinels that come at you in the siege: one template made from `main/sentinel.js`'s model with its still parts merged, cloned for each (`makeFoes`).                                                                   |
| `siege-fx.js`       | The siege's pooled effects: lightning ribbons, sparks, steam, flares, dust, the CRT code shader, the post-processing chain, and the code rain that ends a lost fight.                                                       |
| `smith/`            | Agent Smith's takeover of the main page (see its README).                                                                                                                                                                   |
| `siege/`            | The siege of the Last City, the game (see its README).                                                                                                                                                                      |
| `fight/`            | The fight against Smith in the rain (see its README).                                                                                                                                                                       |
