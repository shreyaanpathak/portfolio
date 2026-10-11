# The score

Don Davis's score for the Matrix films, used with permission (credited in `../CREDITS.txt`): a track under each world
that has one, the siege's, the mainframe's and the fight's, each looping. Built by `tools/sounds.py` (its `MUSIC`
table) from the originals in the git-ignored `tools/.music-raw/`, all at one loudness. The site plays a world's track
through `main/shared/sfx.js` (`music(name)`, from the world's `SKIN.sound.music`; one at a time, waiting while a game
has the sound); the siege and the fight stream theirs through their own sound engines, so the fight's slows and
muffles with it.

The fight's beat locks to its track's beat map (`beat.js`, `lockBeats`); without the map the beat keeps its own tempo.
The map is made with `python tools/beatmap.py SOURCE OUT.json [BPM]`.

| File                       | What it is                                                                   |
| -------------------------- | ---------------------------------------------------------------------------- |
| `trinity_infinity.m4a`     | "Main Title / Trinity Infinity": Room 303.                                   |
| `thats_gotta_hurt.m4a`     | "That's Gotta Hurt": the Fields.                                             |
| `oracle_cookies.m4a`       | "Oracle Cookies": the Last City.                                             |
| `morpheus_moment.m4a`      | "A Morpheus Moment": the Source.                                             |
| `nascent_nauseous_neo.m4a` | "Nascent Nauseous Neo": the Machine City.                                    |
| `threat_mix.m4a`           | "Threat Mix": the siege (`events/siege/game.js`).                            |
| `bow_whisk_orchestra.m4a`  | "Bow Whisk Orchestra": the mainframe, from the résumé's tear on.             |
| `neodammerung.m4a`         | "Neodämmerung" (The Matrix Revolutions): the fight (`events/fight/film.js`). |
| `neodammerung.json`        | Its beat map: `{bpm, dur, beats:[seconds]}` (141 bpm, about 360 s).          |
