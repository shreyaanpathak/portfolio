# Sound effects: the list

Every sound the site uses: what it is, where and when it plays, and the clip that plays it now (the **Now** column), or
what's still missing. The clips are built by `tools/sounds.py` from CC0 recordings (and Pixabay's blows), credited in
`main/sound/CREDITS.txt`.

How it's heard:

- **The site** (every page but the games) plays through `main/shared/sfx.js`: silent until the visitor turns sound on
  with a speaker button (the nav on the main page, the bar on the résumé, a corner of the terminal and the intro, beside
  the way out on the 404), remembered in `sound.v1`, and nothing is fetched before then. Each world's ambience is
  `SKIN.sound` (page/sound.js), with the data's hum under it.
- **The games** (the fight, the siege) play their own (`film.js`, `game.js`), as they always have, unless the visitor
  has turned sound off with the speaker.
- Browsers start audio only after a press: a world's arrival sound is heard only when audio's already allowed (coming
  from another page of the site), and the ambiences start with the first press.

Volume guide: **A** ambience (quiet, looping), **E** effect (one shot), **S** sting (loud, rare). **To make**: nothing
free fits; to be made (or found) later.

## Everywhere (the Matrix layer)

| Sound                         | Kind | Where / when                                                                    | Now                                                                              |
| ----------------------------- | ---- | ------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Digital rain hum              | A    | Behind the code grid on every page, very low                                    | `hum_data` (not in the White Room or the Source)                                 |
| Glyph flicker ticks           | E    | When code columns glitch or a section swaps                                     | `glitch` (a glitch; a swapped section's glimpse), `tick` (a square out of place) |
| Deja vu                       | S    | The bus looping impossibly                                                      | `deja` (a radio sweep)                                                           |
| Crack opening                 | E    | A crack appears in a section                                                    | `crack`                                                                          |
| Ooze leaking from a crack     | E    | Smith's cracks pouring black (the takeover)                                     | `slime`                                                                          |
| White rabbit                  | E    | The rabbit hops across                                                          | `rabbit` (soft steps)                                                            |
| Phone ringing (old landline)  | E    | The phone, with each shake of its handset while it's on screen (4 rings a view) | `ring`                                                                           |
| Phone pick up / hang up       | E    | Answering, the line going dead                                                  | `pickup`, `hangup`                                                               |
| Terminal key clicks           | E    | Typing in the terminal                                                          | `key`                                                                            |
| CRT power on / off            | E    | The terminal's screen switching on and off (Act 1's shut-off too)               | `crt_on`, `crt_off`                                                              |
| Navigation chart transmission | E    | The operator breaking in on the chart; the urgent call louder                   | `transmit`, `static`                                                             |

## The worlds (each arrival plays its entrance)

| Sound                             | Kind | Where / when                                                                                         | Now                                                                          |
| --------------------------------- | ---- | ---------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Tunnels: hatch, drips             | E/A  | Arriving in the tunnels; their ambience                                                              | `hatch`, `amb_depth` (a cave dripping)                                       |
| The Fields: pods, fluid           | A    | The power plant's fields                                                                             | `amb_fields` (bubbling)                                                      |
| The pod awakening                 | S    | Breaking out of the pod: each punch, the tear, the fluid draining                                    | `slime`, `crack`, `drain`; the gasp: **to make**                             |
| Last City: dock gate              | E    | The gate opening on arrival                                                                          | `gate`                                                                       |
| Last City: alarm klaxon           | S    | The siege alarm (lastcity/alarm.js)                                                                  | `klaxon`                                                                     |
| Room 303: corridor                | A    | The corridor and the room                                                                            | `amb_303` (a neon buzz)                                                      |
| The White Room                    | A    | Next to silence: a soft high hiss, no hum                                                            | `amb_white`                                                                  |
| Mobil Ave: station                | A    | The platform (and the 404)                                                                           | `amb_mobil`                                                                  |
| Mobil Ave: the Green Line trolley | E    | Through at speed; or braking in, its doors, the bell, the doors closing, pulling out (and the 404's) | `tram_pass`; `tram_in`, `doors_open`, `tram_bell`, `doors_close`, `tram_out` |
| 01 Machine City: the storm        | A    | Its rain; thunder after each lightning strike and on arrival                                         | `rain`, `thunder`                                                            |
| Agent Smith: rain                 | A    | His downpour behind the page                                                                         | `rain`                                                                       |
| Agent Smith: thunder              | E    | The entrance's lightning                                                                             | `thunder`                                                                    |
| The Source: gold                  | A    | The cured world                                                                                      | **To make**: a warm choir pad                                                |

## The siege (Last City, main/events/siege/)

| Sound                              | Kind | Where / when                           | Now                                   |
| ---------------------------------- | ---- | -------------------------------------- | ------------------------------------- |
| Neb engines                        | A    | The whole game, rising with thrust (W) | `engine`                              |
| Emitter fire                       | E    | Holding the mouse button               | `gun`                                 |
| EMP charge / discharge             | S    | Space, once charged                    | `emp_ready`, `emp`, `boom`, `clatter` |
| Sentinel screech                   | E    | Each one coming through the opening    | `screech`                             |
| Sentinel lunge and hit on the hull | E    | A lunge that lands                     | `hit_metal`                           |
| Sentinel death                     | E    | One goes down (sparks)                 | `explode`                             |
| A Sentinel latching                | E    | Claws gripping the hull                | `clang`                               |
| Latched and cutting                | A    | While any ride the ship                | `weld`                                |
| Shaking one off                    | E    | A hard roll throwing one off           | `tear`                                |
| APU miniguns                       | E    | The dock's defenders firing            | **To find**: a minigun burst          |
| Hull alarm                         | E    | Hull below a third                     | `warning`                             |
| The opening clears                 | S    | "that's the opening. GO."              | `win`                                 |
| Breaking out                       | S    | Flying through the hole into daylight  | `wind`, `engine`, `win`               |

## The mainframe (the résumé, resume/mainframe.js)

| Sound                  | Kind | Where / when                                                  | Now                                                   |
| ---------------------- | ---- | ------------------------------------------------------------- | ----------------------------------------------------- |
| Gold hum               | A    | The résumé during the takeover                                | **To make**: a warm drone                             |
| The card parting       | E    | Clicking the gold name (and closing again)                    | `part`                                                |
| Port filling           | E    | Holding the port, rising as it fills, silent while you let go | `charge`                                              |
| Black drops            | E    | Falling while you hold                                        | `drop`                                                |
| Tag accepted / refused | E    | Typing the anomaly tag; a dark port refuses too               | `accept`, `refuse`                                    |
| The swarm forming      | S    | The Deus Ex Machina pouring together                          | `swarm`                                               |
| Its voice              | E    | "what do you want?" and the rest (many voices at once)        | **To make**: a TTS line run through a chorus, or none |
| Reading                | E    | Lines breaking into glyphs and streaming into its eyes        | `reading`                                             |
| The beam               | S    | It collapses into the gold beam                               | **To make**: a choir swell                            |

## The fight (the Agent Smith world, main/events/fight/)

| Sound                                 | Kind | Where / when                                                               | Now                                                                    |
| ------------------------------------- | ---- | -------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Downpour                              | A    | The whole fight; heavier in the film's heaviest parts; on the roof indoors | `rain`, `rain_heavy`, `rain_roof`                                      |
| Rain on a soaked coat                 | A    | Close to you, under the street's rain                                      | `coat_rain`                                                            |
| Thunder                               | S/E  | Each strike, as late and as loud as it's near                              | `thunder`                                                              |
| Blows                                 | E    | Every blow, yours and his; kicks                                           | `punch`, `punch_heavy`, `hurt`, `kick`                                 |
| Feet in the flood                     | E    | Each step, splashing                                                       | `step`, `splash`                                                       |
| Blocks and parries                    | E    | The flurry; a guard broken                                                 | `block`, `blocked`, `parry`, `deflect`, `guard_break`, `shimmer`       |
| Whooshes                              | E    | Strikes and kicks (the spinning ones lower)                                | `swing`                                                                |
| Bullet time                           | A    | Time all but stopped: a low drone, a warble                                | `slow_in`, `drone`, `warble`                                           |
| Throws and falls                      | E    | Thrown down, tackled, landing                                              | `fall`, `boom`                                                         |
| Flight                                | A    | Flying                                                                     | `wind`                                                                 |
| Midair collisions, the leap, the dive | S    | The sonic booms                                                            | `boom`, `explode`, `wind` together                                     |
| Lamp posts, walls, windows            | E    | The second collision, the building, the towers                             | `tear`, `masonry`, `glass`                                             |
| The crater                            | S    | The street caving in; its broken cables spitting, a pipe hissing           | `boom`; `sparks`, `hiss`                                               |
| The cannonball punch                  | S    | Shattering the rain                                                        | `glass`                                                                |
| He bursts out of the crater           | S    | The wall exploding                                                         | `burst`                                                                |
| The copy-wave                         | S    | Letting him in                                                             | `slime`                                                                |
| The beat                              | E    | Every beat, in the free parts                                              | `heartbeat`                                                            |
| Burning like paper                    | A    | The street burning away                                                    | `fire`                                                                 |
| Silence                               |      | The black (no sound at all, on purpose)                                    |                                                                        |
| Matrix code                           | E    | Code rings off big impacts; copies resolving                               | **To make**: a digital sweep (the site's `glitch` is too small for it) |
| His lines                             | E    | "Why do you persist?" and the rest (text only)                             | (voice acting, or none)                                                |

## The 404 and the intro

| Sound                | Kind | Where / when                                                                                                      | Now                                                                                       |
| -------------------- | ---- | ----------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Red pill / blue pill | E    | The choice (the page waits a moment so it's heard)                                                                | `click`                                                                                   |
| Intro                | E    | Connecting, the plan typed, its packets, the glitches, the cut to black, the steps, the fall, the flash, the door | `transmit`, `key`, `tick`, `glitch`, `crt_on`, `crt_off`, `step`, `deja`, `crack`, `part` |
| Lost in the station  | A    | The 404                                                                                                           | `amb_mobil`, and the trolley's                                                            |
