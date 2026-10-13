# The fight

The trilogy's last fight, you against Agent Smith in the rain, played full screen over the Agent Smith world once
you've connected to the mainframe. `call.js` starts it; `film.js` builds the street, the bodies and the effects and
runs the chapters (`chapters/`) one by one, each a checkpoint; `combat.js` decides what lands; the rest poses, draws
and sounds it. The words for its moves are `docs/fight-lexicon.md`.

Conventions every file here keeps (`geom.js`): world space is metres, y up; a body's own space faces +z, its left is
+x; yaw is the turn about y in radians, 0 facing +z (forward is (sin yaw, 0, cos yaw)); combat times are seconds of
the fight's clock (`combat.clock.t`), which stops in a hit-stop and slows in bullet time; a move's own times are
seconds of its clip.

## Entry points

| File        | What it is                                                                                                                                                                                                                                                                                                                                                                                     |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `call.js`   | Called in by the Smith world: decides whether he's waiting (after the mainframe), starts the film, and on a win cures every world and sends you to The Source; abandoned, he waits for next time.                                                                                                                                                                                              |
| `film.js`   | The director: the overlay, the street (`themes/smith/street.js`), the fighters, the effects, the sound and the music (its beat locked to `beat.js`), the frame loop, the chapters and their checkpoints. Builds the sets on demand (`ctx.building()`, `ctx.sky()`, `ctx.crater()`) and gives the chapters `ctx.sound` for their own sounds. `window.FIGHT`, and `window.__film` for the tests. |
| `play.html` | The fight on a page of its own (a dev page, left out of the build); `?chapter=N` starts at chapter N.                                                                                                                                                                                                                                                                                          |
| `fight.css` | Everything the fight puts on screen: the overlay, the visor, his lines, the bars, the vitals, the category keys, the hints, the marks, the dialogs.                                                                                                                                                                                                                                            |

## The rules

| File           | What it is                                                                                                                                                                                                                   |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `combat.js`    | The rules, with no drawing: moves, chains, hits, blocks, throws, states, pressure and the clears, the heal, bullet time, hit-stops; `on(type, e)` hears every event.                                                         |
| `duel.js`      | The one on one, your side: the automatic block and the one blow in three that gets through, Snaps and the Open, the gold plates and their keys, plain moves, bullet time's combo.                                            |
| `beat.js`      | The beat every exchange runs to, on the fight's clock: his blows land on it (quickened, one on one, at his stage's rate, they no longer wait for it); locked to the music's beat map once it's loaded (`main/sound/music/`). |
| `moves.js`     | Every move as a clip on the shared skeleton: the motion capture (`main/models/moves.glb`) with its hits found, and the hand-keyed moves baked from `body.js`'s posing language; each move's def (hits, chain, travel, tell). |
| `styles.js`    | The kung fu styles' 33 attacks, each in its category (Snap, Open, Drive, Turn, Lift, Floor), hand-keyed with his reaction to each.                                                                                           |
| `reactions.js` | His reaction to each attack of yours that lands (a jab snaps his head, a sweep takes his legs), mirrored for the other side.                                                                                                 |
| `openings.js`  | Where each of your categories takes him in the duel (Drive the chest, Turn the flank, Lift the chin, Floor the thigh) and the state it leaves him in.                                                                        |
| `blocks.js`    | Which kung fu block answers each of his blows (your automatic block): truly random, seeded.                                                                                                                                  |
| `names.js`     | The name the screen gives the move you just did, and its style.                                                                                                                                                              |
| `smith-ai.js`  | His side: tells, combinations, reading and punishing you, how he fights in each chapter, and the chapters' scripts.                                                                                                          |
| `director.js`  | In the brawl, which Smiths may attack now: two turns at a time, never from behind.                                                                                                                                           |
| `orbit.js`     | The exchange in the air: the two of you locked in an orbit round a shared centre whose plane keeps turning; the fall down the tower face.                                                                                    |
| `gyro.js`      | The orbit tumbling every way up: the fight's own frame (both bodies, its effects, your view) turned round the orbit's centre against the world, over the whole sphere, for the drawing only; upright again when it ends.     |

## Bodies

| File          | What it is                                                                                                                                                           |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `body.js`     | A rigged body (Smith or you) on the shared skeleton: the posing language, two-bone IK, fists and hands, where blows land, and the burn compiled into every material. |
| `animator.js` | Plays moves on a body: crossfades, eases every change of pose away (no pose ever jumps), aims the head, adds flinches.                                               |
| `you.js`      | You: your body in its long black coat, the camera at your eyes (your head hidden from it), the view locked on him, a blow knocking your view.                        |
| `him.js`      | Smith's body as a fighter (each of the brawl's Smiths too), and the gait his feet show.                                                                              |
| `coat.js`     | Your coat's skirt, swung by springs, flaring out when you spin.                                                                                                      |
| `pole.js`     | The lamp post torn out of the road and swung in both hands.                                                                                                          |
| `brawl.js`    | The brawl's Smiths: brought out of the crowd as full bodies, their AIs and turns, laid down where they fall.                                                         |
| `crowd.js`    | The watching Smiths, instanced along the pavements; the beaten ones lying in the road; their burn.                                                                   |

## Picture and sound

| File          | What it is                                                                                                                                                                                        |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `cine.js`     | Third-person shots for the set pieces, and the slow replay round a finisher.                                                                                                                      |
| `controls.js` | Mouse, keys and touch turned into actions; the one-line hints; a square for each category with its key; pause when the pointer lock is lost.                                                      |
| `hud.js`      | On the glass, as if inside his sunglasses: his lines and yours, the prompts, the cracks, the flashes, the marks for your moves, the telegraph's combo, the DRAM's dot matrix and the last button. |
| `bars.js`     | The health bars: code flowing inside the fill, glyphs knocked loose by a blow.                                                                                                                    |
| `vitals.js`   | Your body in the chair, as the crew would watch it: the brain's EEG (your focus), the heart and the blood, following the fight.                                                                   |
| `fx.js`       | What flies off it: water, shockwave rings, sparks and gouges, glass, the crater's dust, embers and ash, and his opening's gold plate.                                                             |
| `post.js`     | The post-processing chain and the grade the fight drives: flash, red, fringing, bullet time, gold, dark, the warp round a telegraphed blow.                                                       |
| `physics.js`  | Rapier, loaded on first use: blocks knocked out of walls, chunks of road, the lamp post.                                                                                                          |
| `burn.js`     | The end: his copy wave, gold cracking out of the black, every Smith burning away.                                                                                                                 |
| `geom.js`     | Shared geometry and easing (`smoothstep01`, `bump`), and the conventions above.                                                                                                                   |

## Folders and the rest

| File        | What it is                                                                                                                                           |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `chapters/` | The film's eleven chapters, and his health through them (see its README).                                                                            |
| `sets/`     | The building, the sky and the crater, built when a chapter needs them (see its README).                                                              |
| `sfu.html`  | A saved copy of the SFU motion capture database's web page (an HTTrack mirror, without its assets): reference only, used by no code, and not in git. |
