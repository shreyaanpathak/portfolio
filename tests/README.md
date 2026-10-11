# The tests

Checks written in Python with Playwright, each driving headless Chrome against the local server (`SITE`, by default
`http://localhost:5173`; see `pw.py`), and HTML harness pages that put one part of the fight or the siege on a page of
its own. Serve the repository with `python tools/serve.py 5173 --no-reload` (live reload would interrupt a run), then
run `python tests/<name>.py [parts]`; screenshots go to the git-ignored `tests/shots/`. The fight's suites (`moves`,
`models`, `combat`, `arena`, `fight`, `brawl`, `film`) take 30 to 50 minutes together, so run them against a frozen
copy on another port (`python tools/serve.py 5174 <copy> --no-reload` with `SITE=http://localhost:5174`; copy
`resume/`, `terminal/`, `simulation/` and `intro/` too for `mainframe.py` and `takeover.py`). "Group" and "Task"
numbers in the headers are from `docs/superpowers/plans/2026-10-05-remaining-work.md` and the Mobil Ave plans.

## Helpers

| File    | What it is                                                                                                                                                                     |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `pw.py` | Shared helpers: a Chrome page on the local server with the live-reload ping blocked, the Sentinel and the Matrix's events held off, errors collected; `check`, `shot`, `done`. |

## The site

| File                | What it is                                                                                                                                      |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `quick.py`          | Group 1's quick fixes: the name, the footer, the intro's look, the packet, effects not waiting on each other, the nav's links.                  |
| `notfound.py`       | The 404 is Mobil Ave's platform, unlocks Mobil Ave, and its trolley's open door takes you back to the site.                                     |
| `features.py`       | The DRAM's picture and painted cells (with `face-test.png` as a stand-in photo), the Sentinel hints.                                            |
| `room.py`           | The Architect's room in the White Room look, the shared wall (a stand-in table at wall.test), and the room at the top of the White Room's page. |
| `enter.py`          | Every world's entrance ends with the page showing and nothing left over; leaving is a short fade.                                               |
| `worlds.py`         | Every world loads with no errors, and Sentinels hunt only where they should.                                                                    |
| `sound.py`          | The site's sound: silent and fetching nothing until the speaker turns it on, remembered, and what plays where.                                  |
| `takeover.py`       | Smith's takeover: root, the tunnels corrupted to 80%, the call to the Last City, which worlds are infected, the cure.                           |
| `lastcity_siege.py` | The siege called in by the Last City after root: won, lost, skipped without WebGL, and nothing before root.                                     |
| `mainframe.py`      | The mainframe on the résumé: the tear, the port, the tag, the Deus Ex Machina, and on to the fight.                                             |
| `mobil_scene.py`    | Mobil Ave's station scene behind the page.                                                                                                      |
| `mobil_trolley.py`  | The Green Line trolley in the scene.                                                                                                            |
| `mobil_rail.py`     | Walking the platform sideways (`rail.js`).                                                                                                      |
| `mobil_effects.py`  | The Matrix effects stay with what they cover while the platform is walked.                                                                      |
| `mobil_fit.py`      | On a wide screen every bay fits one screen, scaled no smaller than 0.6.                                                                         |
| `mobil_limbo.py`    | The station repeating while you walk sideways (`limbo.js`).                                                                                     |

## The siege and the fight

| File        | What it is                                                                                                                                                                  |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `siege.py`  | The siege: taking the helm, Sentinels pouring in and shot down, the HUD's one line, the chase camera, the load following the frame rate, winning, losing, phones, no WebGL. |
| `moves.py`  | The baked motion capture and the move library: every track bound, no NaN, travel taken out of the clips, throws, tags, the block picker.                                    |
| `models.py` | The fight's two figures on the shared skeleton: every bone, one skeleton, his height, no stretched triangles when posed hard, your coat swinging.                           |
| `combat.py` | The combat engine on its own, with stand-in fighters and moves, stepped by hand.                                                                                            |
| `motion.py` | Every move played through and switched into another at 120 fps: no hand or foot ever snaps (`motion.html`).                                                                 |
| `blocks.py` | Every block, seen from your own eyes, well in view and unlike the others (`blocks.html`).                                                                                   |
| `arena.py`  | You in first person against a Smith who stands, driven by real keys and clicks: the categories, the pause, the view locked on his face (`arena.html`).                      |
| `brawl.py`  | The brawl: Smiths stepping out of the crowd and lying where they fall, aiming, the brawl's view, their gait (`brawl.html`).                                                 |
| `street.py` | The fight's street: the wet road with no glitches, the storm and its thunder, the code in the rain, the crowd's size and frame rate (`street.html`).                        |
| `sets.py`   | The building's walls breaking, the sky, the crater, a torn-out lamp post, at 45 fps or better on integrated graphics (`sets.html`).                                         |
| `fight.py`  | The fight on the main page in Smith's world: before and after the mainframe, the end, giving up, after he's beaten, the HUD's look, no WebGL.                               |
| `film.py`   | The film part by part: Smith's AI, the cinematic shots, and the chapters one by one.                                                                                        |

## Harness pages

| File                                       | What it is                                                                                                          |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| `blank.html`                               | three.js's import map and nothing else, for tests that import modules and check them directly.                      |
| `arena.html`                               | You and Smith on the street with the controls live, no chapters and no AI (`window.ARENA`).                         |
| `brawl.html`                               | You, the crowd, and `brawl.js` bringing Smiths out of it (`window.BRAWL`).                                          |
| `blocks.html`                              | A contact sheet of your automatic blocks, from his side, your side or your own eyes.                                |
| `motion.html`                              | The animator stepped at a fixed rate, with no page or fight timing in the way.                                      |
| `street.html`                              | The fight's street alone, the view shaking a little (`?q`, `&shake`, `&post`, `&crowd`).                            |
| `sets.html`                                | The building, the sky and the crater on the street, with Rapier and the fight's effects (`window.SETS`).            |
| `post.html`                                | The fight's post chain over the street, the same picture every time (for looking, no script uses it).               |
| `figure.html`                              | One of the fight's figures posed by hand, or a move at several moments, side by side (for looking).                 |
| `clipcurve.html`                           | A move's clip sampled finely: each hand's and foot's speed, and the bones that turn most (for looking).             |
| `models.html`                              | Models from `main/models/` side by side, each 1.8 m tall (`?k=`; for looking).                                      |
| `head.html`                                | The Deus Ex Machina's head scan with markers in its own space (for looking).                                        |
| `deus.html`                                | The Deus Ex Machina on its own (for looking).                                                                       |
| `neb.html`, `nebpads.html`, `nebview.html` | The Nebuchadnezzar: the raw model in plain grey, its hover pads measured, and as the siege builds it (for looking). |
| `cockpit.html`, `pit.html`                 | The Sketchfab cockpit model, and the siege's own helm (`siege/cockpit.js`) (for looking).                           |

## The rest

| File            | What it is                                                                 |
| --------------- | -------------------------------------------------------------------------- |
| `face-test.png` | A stand-in photo for the DRAM's picture (`features.py`).                   |
| `tmp-o3d/`      | Git-ignored scratch: the open3dmodel Agent Smith OBJ and its DDS textures. |
