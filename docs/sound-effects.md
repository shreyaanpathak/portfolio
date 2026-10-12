# Sound effects: the list

Every sound the site uses: what it is, where and when it plays, and the clip that plays it now (the **Now** column), or
what's still missing. The clips are built by `tools/sounds.py` from free recordings (CC0 most of them, Mixkit's and
Pixabay's, three CC BY), soundscapes used with permission, and Don Davis's score (used with permission), all credited
in `main/sound/CREDITS.txt`.

How it's heard:

- **The site** (every page but the games) plays through `main/shared/sfx.js`: on unless the visitor turns it off with
  a speaker button (the nav on the main page, the bar on the résumé, a corner of the terminal and the intro, beside the
  way out on the 404), remembered in `sound.v1`, and nothing is fetched while it's off. Each world's ambience and its
  track of the score are `SKIN.sound` (page/sound.js), with the Matrix's ambience under them.
- **The games** (the fight, the siege) play their own (`film.js`, `game.js`), as they always have, unless the visitor
  has turned sound off with the speaker. While one runs, the page's beds and music wait (`SFX.hold`) and come back
  after.
- Browsers start audio only after a press: a world's arrival sound is heard only when audio's already allowed (coming
  from another page of the site), and the ambiences start with the first press.

Volume guide: **A** ambience (quiet, looping), **E** effect (one shot), **S** sting (loud, rare).

## Everywhere (the Matrix layer)

| Sound                         | Kind | Where / when                                                                    | Now                                                                              |
| ----------------------------- | ---- | ------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| The Matrix                    | A    | Under every page, low                                                           | `amb_matrix` (a soundscape; not in the White Room or Mobil Ave)                  |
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

| Sound                             | Kind | Where / when                                                                                          | Now                                                                          |
| --------------------------------- | ---- | ----------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Tunnels: hatch, drips             | E/A  | Arriving in the tunnels; their ambience                                                               | `hatch`, `amb_depth` (a cave dripping)                                       |
| The Fields: pods, fluid           | A    | The power plant's fields                                                                              | `amb_fields` (bubbling)                                                      |
| The pod awakening                 | S    | Breaking out of the pod: your heart from inside, each punch, the fluid washing out, your first breath | `amb_heart`, `punch`, `wash`, `gasp`                                         |
| Last City: dock gate              | E    | The gate opening on arrival                                                                           | `gate`                                                                       |
| Last City: alarm klaxon           | S    | The siege alarm (lastcity/alarm.js)                                                                   | `klaxon`                                                                     |
| Room 303: corridor                | A    | The corridor and the room                                                                             | `amb_303` (a neon buzz)                                                      |
| The White Room                    | A    | Next to silence: a soft high hiss, no hum                                                             | `amb_white`                                                                  |
| Mobil Ave: station                | A    | The platform (and the 404): only a clock and the trains                                               | `amb_clock`                                                                  |
| Mobil Ave: the Green Line trolley | E    | Through at speed; or braking in, its doors, the bell, the doors closing, pulling out (and the 404's)  | `tram_pass`; `tram_in`, `doors_open`, `tram_bell`, `doors_close`, `tram_out` |
| 01 Machine City: the storm        | A    | Its rain; thunder after each lightning strike and on arrival                                          | `rain`, `thunder`                                                            |
| Agent Smith: rain                 | A    | His downpour behind the page                                                                          | `rain`                                                                       |
| Agent Smith: thunder              | E    | The entrance's lightning                                                                              | `thunder`                                                                    |
| The Source: gold                  | A    | The cured world                                                                                       | `amb_source` (a warm choir pad)                                              |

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
| APU miniguns                       | E    | The dock's defenders firing, in bursts | `minigun`                             |
| Hull alarm                         | E    | Hull below a third                     | `warning`                             |
| The opening clears                 | S    | "that's the opening. GO."              | `win`                                 |
| Breaking out                       | S    | Flying through the hole into daylight  | `wind`, `engine`, `win`               |
| The score                          | A    | The whole siege through                | `threat_mix`                          |

## The mainframe (the résumé, resume/mainframe.js)

| Sound                  | Kind | Where / when                                                  | Now                                           |
| ---------------------- | ---- | ------------------------------------------------------------- | --------------------------------------------- |
| Gold hum               | A    | The résumé during the takeover                                | `amb_gold` (a singing bowl)                   |
| The card parting       | E    | Clicking the gold name (and closing again)                    | `part`                                        |
| Port filling           | E    | Holding the port, rising as it fills, silent while you let go | `charge`                                      |
| Black drops            | E    | Falling while you hold                                        | `drop`                                        |
| Tag accepted / refused | E    | Typing the anomaly tag; a dark port refuses too               | `accept`, `refuse`                            |
| The swarm forming      | S    | The Deus Ex Machina pouring together                          | `swarm`                                       |
| Its voice              | E    | "what do you want?" and the rest (many voices at once)        | `amb_deus` (a robotic chorus) under its lines |
| Reading                | E    | Lines breaking into glyphs and streaming into its eyes        | `reading`                                     |
| The beam               | S    | It collapses into the gold beam                               | `beam` (a choir shimmer)                      |
| The score              | A    | From the résumé's tear on                                     | `bow_whisk_orchestra`                         |

## The fight (the Agent Smith world, main/events/fight/)

| Sound                                 | Kind | Where / when                                                               | Now                                                              |
| ------------------------------------- | ---- | -------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Downpour                              | A    | The whole fight; heavier in the film's heaviest parts; on the roof indoors | `rain`, `rain_heavy`, `rain_roof`                                |
| Rain on a soaked coat                 | A    | Close to you, under the street's rain                                      | `coat_rain`                                                      |
| Thunder                               | S/E  | Each strike, as late and as loud as it's near                              | `thunder`                                                        |
| Blows                                 | E    | Every blow, yours and his; kicks                                           | `punch`, `punch_heavy`, `hurt`, `kick`                           |
| Feet in the flood                     | E    | Each step, splashing                                                       | `step`, `splash`                                                 |
| Blocks and parries                    | E    | The flurry; a guard broken                                                 | `block`, `blocked`, `parry`, `deflect`, `guard_break`, `shimmer` |
| Whooshes                              | E    | Strikes and kicks (the spinning ones lower)                                | `swing`                                                          |
| Bullet time                           | A    | Time all but stopped: a low drone, a warble                                | `slow_in`, `drone`, `warble`                                     |
| Throws and falls                      | E    | Thrown down, tackled, landing                                              | `fall`, `boom`                                                   |
| Flight                                | A    | Flying                                                                     | `wind`                                                           |
| Midair collisions, the leap, the dive | S    | The sonic booms                                                            | `boom`, `explode`, `wind` together                               |
| Lamp posts, walls, windows            | E    | The second collision, the building, the towers                             | `tear`, `masonry`, `glass`                                       |
| The crater                            | S    | The street caving in; its broken cables spitting, a pipe hissing           | `boom`; `sparks`, `hiss`                                         |
| The cannonball punch                  | S    | Shattering the rain                                                        | `glass`                                                          |
| He bursts out of the crater           | S    | The wall exploding                                                         | `burst`                                                          |
| The copy-wave                         | S    | Letting him in                                                             | `slime`                                                          |
| The beat                              | E    | Every beat, in the free parts                                              | `heartbeat`                                                      |
| Burning like paper                    | A    | The street burning away                                                    | `fire`                                                           |
| Silence                               |      | The black (no sound at all, on purpose)                                    |                                                                  |
| Matrix code                           | E    | An opening taken: the gold code bursting out                               | `code_sweep`                                                     |
| His lines                             | E    | "Why do you persist?" and the rest (text only)                             | (voice acting, or none)                                          |
| The score                             | A    | The whole film through, its beat locked to it                              | `neodammerung`                                                   |

## The intro, the résumé and the 404

| Sound                | Kind | Where / when                                                                                                                                   | Now                                                                                                                                                                                                       |
| -------------------- | ---- | ---------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The code rain        | A    | Falling behind the connect screen, till the connect                                                                                            | `amb_code_rain`                                                                                                                                                                                           |
| Click to connect     | E    | The box pressed (and a pill taken)                                                                                                             | `press`                                                                                                                                                                                                   |
| The Matrix           | A    | From the connect on                                                                                                                            | `amb_matrix`                                                                                                                                                                                              |
| Typing               | E    | Every couple of letters typed, or taken back (a line erased, the progress label rewritten)                                                     | `typewriter` (a real Hermes typewriter)                                                                                                                                                                   |
| The progress screen  | A    | Under the query                                                                                                                                | `amb_progress`                                                                                                                                                                                            |
| Energy               | E    | Data pulsing along the plan's edges                                                                                                            | `pulse`                                                                                                                                                                                                   |
| Glitches             | E    | The hard glitch; a red line failing; the cut to black after them                                                                               | `screen_glitch`, `fail`, `error_glitch`                                                                                                                                                                   |
| The rabbit           | E    | Each hop                                                                                                                                       | `hop` (8 bit)                                                                                                                                                                                             |
| The fall             | S    | Down the rabbit hole, and every glitch on the way, louder as it builds: each window, piece of the site, tear, burst of noise, banner and flash | `warp`; `glitch` (a window), `fail` (a stack trace, a red flash, the red banner), `static` (a piece of the site, a burst), `screen_glitch` (a tear, a blow out), `error_glitch` (a banner, a white flash) |
| The door             | E    | Rushing in                                                                                                                                     | `whoosh`                                                                                                                                                                                                  |
| The pills            | E    | Each popping up                                                                                                                                | `pop`                                                                                                                                                                                                     |
| Red pill / blue pill | A    | The choice, as it shows                                                                                                                        | `amb_choice`                                                                                                                                                                                              |
| The résumé           | A    | Under it                                                                                                                                       | `amb_code_rain`                                                                                                                                                                                           |
| Lost in the station  | A    | The 404                                                                                                                                        | `amb_clock`, and the trolley's                                                                                                                                                                            |

## The score (main/sound/music/)

Each world's track, looping under it (`SKIN.sound.music`); the intro, the tunnels, the White Room, Mobil Ave and Agent
Smith's street have none.

| World or moment  | Track                         | File                   |
| ---------------- | ----------------------------- | ---------------------- |
| Room 303         | Main Title / Trinity Infinity | `trinity_infinity`     |
| The Fields       | That's Gotta Hurt             | `thats_gotta_hurt`     |
| The Last City    | Oracle Cookies                | `oracle_cookies`       |
| The siege        | Threat Mix                    | `threat_mix`           |
| The Source       | A Morpheus Moment             | `morpheus_moment`      |
| The Machine City | Nascent Nauseous Neo          | `nascent_nauseous_neo` |
| The mainframe on | Bow Whisk Orchestra           | `bow_whisk_orchestra`  |
| The fight        | Neodämmerung                  | `neodammerung`         |
