# Sound effects: the list

No audio is wired yet. This is every sound the site would use: what it is, where and when it plays, and what to
search for (freesound.org, Pixabay sounds and Sonniss GDC bundles are good free sources; check each licence, and
keep CC BY ones credited in the README like the models). Suggested format: `.ogg` (Opus) with an `.mp3` fallback,
mono for effects, stereo for ambiences, peaks around -3 dB, ambiences loopable. Every sound should respect a mute
toggle and be off until the visitor turns it on (browsers block autoplay anyway).

Volume guide: **A** ambience (quiet, looping), **E** effect (one shot), **S** sting (loud, rare).

## Everywhere (the Matrix layer)

| Sound | Kind | Where / when | Search for |
| --- | --- | --- | --- |
| Digital rain hum | A | Behind the code grid on every page, very low | "digital hum", "data center ambience", "electrical hum low" |
| Glyph flicker ticks | E | When code columns glitch or a section swaps | "digital glitch short", "data blip" |
| Deja vu (the cat) | S | The repeated-cat glitch | "glitch whoosh", "tape rewind short" |
| Crack opening | E | A crack appears in a section | "glass crack single", "ice crack" |
| Ooze leaking from a crack | E | Smith's cracks leaking black (Act 4) | "slime drip", "liquid ooze" |
| White rabbit | E | The rabbit hops across | "soft footstep cloth", "paper flutter" |
| Phone ringing (old landline) | E | The phone component; Smith's phone that won't stop | "old telephone ring", "rotary phone ring" |
| Phone pick up / hang up | E | Answering, the line going dead | "phone pickup click", "phone hang up" |
| Terminal key clicks | E | Typing in the terminal | "mechanical keyboard single key", "CRT terminal typing" |
| CRT power on / off | E | The terminal monitor waking; Act 1's screen shutting off | "CRT turn on", "CRT power off" |
| Navigation chart transmission | E | The operator breaking in on the chart; the urgent call | "radio static burst", "radio squelch", "transmission beep" |

## The worlds (each arrival plays its entrance)

| Sound | Kind | Where / when | Search for |
| --- | --- | --- | --- |
| Tunnels: hatch, pipes | E/A | Arriving in the tunnels; their ambience | "sewer ambience", "heavy hatch open", "steam pipe hiss" |
| The Fields: pods, fluid | A | The power plant's fields | "industrial hum large", "bubbling liquid", "machine breathing" |
| The pod awakening | S | Intro cinematic: waking, the fluid draining, the gasp | "underwater gasp", "drain gurgle", "cable unplug" |
| Last City: dock gate | E | The gate opening on arrival | "large metal gate open", "hydraulic door" |
| Last City: alarm klaxon | S | The siege alarm (lastcity/alarm.js) | "klaxon alarm", "submarine alarm" |
| Room 303: corridor | A | The corridor and the room | "fluorescent light buzz", "empty hallway ambience" |
| The White Room | A | Silence with a soft high tone | "room tone", "white noise soft high" |
| Mobil Ave: station | A | The platform | "subway station ambience", "underground platform" |
| Mobil Ave: the Green Line trolley | E | Every 10 s: arriving, brakes, doors, leaving | "tram arrival", "trolley bell", "train brakes squeal", "subway doors chime" |
| 01 Machine City: the storm | A | The storm entrance and its sky | "thunderstorm heavy", "thunder crack close", "electric arc" |
| Agent Smith: rain | A | His street behind the page | "heavy rain city night", "rain on asphalt" |
| Agent Smith: thunder | E | Each lightning flash | "thunder crack", "thunder rumble distant" |
| The Source: gold | A | The cured world | "choir pad soft", "warm drone major" |

## The siege (Last City, main/events/siege/)

| Sound | Kind | Where / when | Search for |
| --- | --- | --- | --- |
| Neb engines | A | The whole game, rising with thrust (W) | "hovercraft engine loop", "spaceship engine hum" |
| Emitter fire | E | Holding the mouse button | "sci fi laser blaster short", "electric zap" |
| EMP charge / discharge | S | Space, once charged | "EMP blast", "electric discharge big", "power down" |
| Sentinel screech | E | Each one coming through the opening | "robot screech", "mechanical insect", "metal servo whine" |
| Sentinel lunge and hit on the hull | E | A lunge that lands | "metal impact heavy", "claw scrape metal" |
| Sentinel death | E | One goes down (sparks) | "electric sparks short circuit", "robot power down" |
| APU miniguns | E | The dock's defenders firing | "minigun burst", "gatling gun" |
| Hull alarm | E | Hull below a third | "warning beep cockpit", "alarm beep fast" |
| The opening clears | S | "that's the opening. GO." | "whoosh big", "success sting" |
| Breaking out | S | Flying through the hole into daylight | "jet flyby", "wind rush" |

## The mainframe (the résumé, resume/mainframe.js)

| Sound | Kind | Where / when | Search for |
| --- | --- | --- | --- |
| Gold hum | A | The résumé during the takeover | "warm drone", "singing bowl sustain" |
| His ooze at the edges | A | Very low under the hum | "slime bubbling", "tar bubbling" |
| The card parting | E | Clicking the gold name | "heavy door slide", "metal doors open sci fi" |
| Port filling | E | Holding the port (rising pitch, 4 s) | "power up rising", "charging hum" |
| Black drops | E | Falling while you hold | "water drop single", "oil drip" |
| Tag accepted / refused | E | Typing the anomaly tag | "access granted beep", "access denied buzz" |
| The swarm forming | S | The Deus Ex Machina pouring together | "insect swarm", "particles whoosh", "sand swirl" |
| Its voice | E | "what do you want?" and the rest (processed, many voices at once) | "robotic choir voice", "vocoder whisper" (or a TTS line run through a chorus) |
| Reading | E | Lines breaking into glyphs and streaming into its eyes | "data stream", "digital transfer", "keyboard rattle fast" |
| The beam | S | It collapses into the gold beam | "angelic choir swell", "light beam sci fi" |

## The fight and the burn (the Agent Smith world, main/events/fight/)

| Sound | Kind | Where / when | Search for |
| --- | --- | --- | --- |
| Downpour, close | A | The whole fight | "heavy rain close", "rain on puddles" |
| Punch impacts | E | Every blow, yours and his | "punch impact heavy", "body hit", "martial arts hit" |
| Water spray off a soaked suit | E | Under each impact | "water splash small", "wet cloth slap" |
| Blocks | E | The flurry | "arm block impact", "kung fu block" |
| Whooshes | E | Strikes and the sign pole swing | "whoosh fast", "swing whoosh" |
| The hooks' hit-stop | S | Both rights landing at once | "impact boom slow motion", "punch slow motion" |
| Skid and gouge | E | Thrown down the street | "body slide gravel", "metal scrape asphalt" |
| Desert Eagle shots | E | The copies firing | "desert eagle shot", "pistol shot 50 ae" |
| Bullet time | A | Time all but stopped: low drone, rain slowed | "slow motion drone", "time stop whoosh" |
| Bullets stopping in the air / dropping | E | Clicking to stop them; they clink on the road | "bullet casing drop", "metal clink small" |
| The midair clash | S | The shockwave | "explosion shockwave", "sonic boom" |
| Windows blown in | E | Glass from the towers | "glass shatter large", "window break" |
| The crater | S | Landing in the road | "heavy impact ground", "earthquake hit" |
| His lines | E | "Why do you persist?" and the rest (text only for now) | (voice acting, or none) |
| The copy-wave | S | Letting him in: black liquid covering the screen | "thick liquid pour", "oil gush" |
| Silence | | The black (no sound at all, on purpose) | |
| Gold cracks | S | Light cracking out of the black | "glass crack slow", "choir swell", "ice crack echo" |
| Burning like paper | E | Each Smith burning away | "paper burning crackle", "fire whoosh soft" |
| Embers and ash | A | Rising through the last of the rain | "fire crackle embers", "sparkle shimmer" |

## The 404 (Mobil Ave) and the intro

| Sound | Kind | Where / when | Search for |
| --- | --- | --- | --- |
| Red pill / blue pill | E | The choice | "pill capsule click", "glass bottle tap" |
| Intro typing | E | The intro's lines | "typewriter single key soft" |
| Lost in the station | A | The 404 | "subway station ambience distant" |
