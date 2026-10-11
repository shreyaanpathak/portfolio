# The fight you play: control, the crowd, and the film's order: design

Date: 2026-10-08. Superseded where they differ by `2026-10-09-fight-rework-checklist.md` (no difficulty levels, among
much else). For Shreyaan's portfolio (`main/events/fight`). Builds on
`2026-10-05-film-fight-and-siege-design.md` (the film fight as it stands) and `docs/fight-choreography.md` (both
films' fights, move by move, with timecodes).

## What was asked

- "We want the user to have the feel of the real fight but they cannot react that fast and make those decisions right
  now." Not as a rhythm or music game.
- A mix of freeflow (you strike, the game makes it look choreographed) and perception (time slowing so you can see and
  choose). The martial-arts moves sorted by what they do to his body, and those categories given to the player.
- Smith telegraphed better. Getting hit should snap your view.
- Blocks mostly automatic (about 80%), except his long attacks (spinning kicks, big wind-ups). No heavy attacks. After
  every couple of combos an automatic attack breaks his guard and you must take advantage of it. The follow-ups are your
  choice, with hints of what to do when. Kung fu blocks, the hook block, drunken, monkey and the other animal styles,
  chosen by a weighted algorithm.
- The fight follows the film almost exactly; only the generic exchanges (on the ground, revolving in the air, falling)
  are yours to fight.
- The Burly Brawl at the beginning, in the same street, with no cuts: a short one-on-one first, then all of them attack;
  the beaten ones lie on the ground; after the masses, the real one walks out. Third person for the crowd. Big clearing
  moves happen automatically when you're overwhelmed.
- About 21 minutes is fine; travel stays. Fights and story beats can be skipped on a replay.
- The screen cracks only at big moments (done: `fe506b1`).

## The order: one street, no cuts

Yours to fight (Y) or the film's, scripted (F). Never "Neo" or "Mr. Anderson" on screen; he speaks to the visitor by
name, short lines only.

| #   | Section              | What happens                                                                                                                                                                                                                                                                                                                                     |                     |
| --- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------- |
| 1   | The walk             | Down the street between the rows of him; the bolt; he steps out; face to face; his welcome; your coat opens                                                                                                                                                                                                                                      | F                   |
| 2   | The squall           | A short one-on-one in the strobing rain: Snap, the blocks, the automatic Open, a first Drive, Turn, Lift. No goal on screen: his attacks come in the film's order, with the moments he only guards while you press; finishing him ends it early                                                                                                  | Y                   |
| 3   | The crowd            | The pavements empty into the road. The copy attempt opens it (one drives his hand into your chest; you strain and pull it out). Then the brawl, in third person: picking them off, the automatic clears, grabs; thrown into a wall, you tear a lamp post out of the road and fight with it; the pile-up and the burst. The beaten ones stay down | Y, with F beats     |
| 4   | The real one         | He walks out through the bodies lying in the rain; the camera glides back into your eyes; the matched punch; your flip, his landing buckles the road                                                                                                                                                                                             | F                   |
| 5   | The launch           | He fires himself up; you leap; the collision clears the rain in a sphere                                                                                                                                                                                                                                                                         | F, the click as now |
| 6   | The air and the fall | Trading blows in the air; then down the tower face together, still fighting; he punches you into the facade                                                                                                                                                                                                                                      | Y, F at the end     |
| 7   | The building         | He follows and tackles you; wall craters both ways, a roof beam, crates; his taunt, your beckon; the silhouette fight at the windows; your spinning back kick blasts him out through a window                                                                                                                                                    | Y, F beats          |
| 8   | The second collision | As now: the dive, the collision, the lamp posts torn out                                                                                                                                                                                                                                                                                         | F                   |
| 9   | The sky              | Revolving round each other above the towers, trading blows; the twin bolts; the tackle; the comet down past the towers                                                                                                                                                                                                                           | Y, F at the end     |
| 10  | The crater           | As now: the rim of Smiths, his question, three tries to get up, your answer                                                                                                                                                                                                                                                                      | F                   |
| 11  | The counterattack    | His rush, your counter, the exchange, the cannonball in bullet time, then one punch into the crater wall (no energy ball)                                                                                                                                                                                                                        | Y, F at the end     |
| 12  | His rage             | He bursts out of the wall; the battering with lightning; he lifts you by the lapels; an uppercut throws you across the crater into the mud (no throat, no trench)                                                                                                                                                                                | Y, F at the end     |
| 13  | The end              | As now; the burn takes every Smith, those lying in the street included                                                                                                                                                                                                                                                                           | F                   |

Sections 6, 7, 11 and 12 fix the four places the current fight departs from the film (`docs/fight-choreography.md`,
"Where our fight differs").

## Part A: defence

**The automatic block.** An ordinary blow of his (a punch, an ordinary kick) is blocked for you 80% of the time,
whatever you're doing except mid-strike: then he can interrupt you, which is what stops
left-click mashing. The ones that get through land.

**His long attacks are never blocked for you**: spinning and jumping kicks, the axe kick, sweeps and takedowns, throws,
charges, and in the crowd flying tackles and grabs. You dodge them (Q, E). Dodge at the right instant (the existing
perfect dodge) and it becomes a tai chi roll that sends him stumbling past you, open. Shift held at the right instant
is still a parry (as now), and a parry opens him.

**The blocks, chosen by a weighted algorithm.** About twenty hand-keyed blocks, half a second each, in body.js's posing
language, from every style:

| Style      | Blocks (and what each answers)                                                                                                |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Wing chun  | slap-down (body punches), outward turn (head punches), low sweeping arm (low blows)                                           |
| Crane      | crane's wing (hooks), one-leg crane, knee raised (low kicks)                                                                  |
| Tiger      | tiger claw slammed down onto his arm (body punches)                                                                           |
| Snake      | coiling arm that slides in to his throat (straight punches)                                                                   |
| Dragon     | big circular sweep that turns him (body kicks)                                                                                |
| Mantis     | the hook block: hooks his wrist and drags him past you (punches)                                                              |
| Eagle claw | claw grip and twist (grabs)                                                                                                   |
| Drunken    | holding the cup (straight punches), the sway (head punches, hooks), leaning in (close blows), the draped arm (punches, grabs) |
| Monkey     | duck and come up inside (hooks, high kicks), monkey slaps (fast punches), pluck (straight punches), monkey cover (flurries)   |
| Tai chi    | rolling back (his charges, on a perfect dodge)                                                                                |
| Reloaded   | the casual one-handed block, other hand behind your back (anything ordinary, after a run of clean blocks)                     |

The picker: keep the blocks that answer this blow (kind, height, side); weight the styles by your state (fresh: wing
chun, crane, tiger, snake, mantis, dragon; below a third of your health: drunken; three or more Smiths close: monkey;
five clean blocks in a row: the one-handed block); a style sticks for a run of three to five blocks; one in seven is a
wildcard from any style that fits; never the same block twice running; seeded randomness (the fight's `rand`), so a
fight replays exactly. The pluck, draped arm, hook block and tai chi roll sometimes open him, counting toward the Open.

**Seeing it coming.** His long attacks each have a wind-up that shows what's coming (rearing back onto his back foot;
dropping low, front knee bent; crouching with a hand below the hip; a spin starting), lasting 0.35 s, with time easing to
40% during it, and a short sound from its direction. Ordinary
blows keep today's short tell (the auto-block covers them).

**The code trace** (`trace.js`, agreed with Shreyaan from `tests/trace.html`): through the wind-up, the path his hand or
foot is about to take is written in his world's code. The path is sampled from the move itself (its main blow, from
about half a second before it lands), so his limb then sweeps through it. It's a streak, not a tube: a column of
upright, mirrored glyphs in his darker green, flowing toward where the blow lands over only a little glow, so the code
is what you see; its head runs out of his limb and is white-hot and round; its tail fades away behind it, the glyphs
dropping out one by one while the glow fades smoothly; while he holds the wind-up the fading goes on from the limb's
end, so where the blow lands stays brightest; as the blow comes through, the rest fades just ahead of his limb; a few
glyphs drift off it and fall. Polished, never jagged: a smoothed curve, always facing the camera, soft edges, glyphs
padded in their sheet and sampled across their seams so no square or line ever shows. Behind you in first person,
it enters from that edge of the screen. With
reduced motion the glyphs hold still; the trace still shows.

**Being hit.** The view is kicked straight from the blow, apart from the flip rule in `you.js`: away from where it came
from, 6° for a jab up to 15° for a heavy blow, a little roll, springing back in about a quarter second; a body blow
drops the view. With reduced motion, 30% of that. Today it turns 0.4° to 7.6° (measured): too little to feel.

## Part B: offence, one on one

**Snap** (left click): the quick blows (jab, cross, hooks, palm, body kick, knee). Strike when you like; held or
repeated, they chain, the game picking each next blow and stepping you into range. No heavy blow (the hold-to-charge
punch goes).

**The Open, automatically**: after a few Snaps (a random number from 4 to 8, picked again after each Open, so it never
comes like clockwork), your next Snap comes out as an Open strike (elbow, knee, palm) that breaks his guard: he staggers
open for 1.2 s, time easing to 50% for its first 0.3 s.

**He covers up**: two or three of your blows landing running, and he guards while you keep pressing; after 0.7 to 1.2 s
he parries your next blow and comes back at you (stop pressing and he drops it and attacks). You can't bury him in
punches; the Open breaks the cover. A Snap does half damage to him: it's the setting up, and the Open and your choices
are what hurt him.

**Then your choice** (right click, with a direction), each move leaving him in a state that sets up some next moves
better than others:

| You do                                    | Moves                                        | He is         | Strong next                                        |
| ----------------------------------------- | -------------------------------------------- | ------------- | -------------------------------------------------- |
| Open (automatic), a parry, a tai chi roll | elbow, knee, palm                            | guard broken  | Drive, or a floor move                             |
| Drive (W)                                 | teep, front kick, side kick, back kick, palm | off balance   | Turn, or a floor move                              |
| Turn (A or D)                             | roundhouse, spinning heel kick, hook         | spun round    | Lift, or a floor move                              |
| Lift (Space)                              | uppercut, jumping front kick                 | in the air    | the finish: jumping spin kick, or an axe kick down |
| Floor (S)                                 | sweep, low roundhouse, takedowns, hip throw  | on the ground | strike him down; catch him rising; or beckon       |

A move that isn't strong still happens, weaker (a Lift from nothing is blocked). The next move must start within 0.8 s
of the last one landing or he recovers. On the ground he rises after 1.1 s: an axe kick or stomp before then puts him
down for good (the knockdown that counts); a Lift timed to his rising launches him; the beckon (G) gives up the opening
for focus. When he enters a state, one quiet line says the strong move in words ("He's off balance. Turn him."); each
hint fades after it's been used a few times. The game picks the actual move within a category by distance, height and
which foot is forward. In the air the same choices apply (the floor choice spikes him down).

**The knockdown that counts.** The finish (or a strike while he's down) wins a free exchange: he goes down, his bar
stays empty until the next chapter. Today he's reset to full and gets up.

**Symmetric.** Smith runs the same loop on you: his ordinary blows mostly blocked, his long attacks landing open you,
and then he takes his own Drive, Turn, Lift on you unless you break out (a dodge in time).

**Focus** (R, as now) pays for finishers.

## Part C: the crowd (section 3)

**Camera**: third person, behind and above you, widening as the ring grows (the film shoots this high and wide), going
overhead for the spokes; it glides back into your eyes when the real one walks out (no cut).

**Who attacks**: a director gives two Smiths an attack turn at a time; the
rest circle at 3 to 5 m. A turn passes on when its holder is dropped or thrown. The crowd swells with the film's beats:
three, a ring of six, then the swarm. Fighters are full bodies (four to six at once); the onlookers are the instanced
crowd (`crowd.js`, which already hides copies with `stepOut` so a real body can take their place).

**Who you hit**: your view is locked on one of them, his face in the middle of it (Shreyaan, during the build: the
mouse never moves the view, in the brawl or out of it): whoever's coming at you, else the nearest; it stays on him till
he's down, or another comes at you while he isn't, or another's much nearer. Your strikes go to him (a lunge of up to
about 3 m). Block then strike lands as a counter, so block and
strike come out as one beat (as in the film); a counter finishes an ordinary Smith in one or two moves. Beaten ones stay
down, lying in the rain.

**Pressure and the automatic clears.** Pressure rises with Smiths within 2 m, attackers mid-swing, grabs and hits taken,
and falls as you drop them. Past its threshold, your next strike comes out as the clear the situation needs, then
pressure resets: the harder they press, the sooner you clear. Checked in order:

| Situation                                    | The clear                                             | Film    |
| -------------------------------------------- | ----------------------------------------------------- | ------- |
| Grabbed by one                               | thrown over your shoulder                             | B1 3:36 |
| Held from both sides or behind               | the split kick, both legs out at once                 | B1 3:12 |
| Three or more mid-swing from different sides | the spokes: thrown outward all round, seen from above | B1 3:06 |
| About a dozen packed round you               | the leap, spinning over them, kicking                 | B2 0:16 |
| Four or more within reach                    | the low sweep, a full circle                          | B1 3:52 |
| Three in a line in front                     | the spinning kick through them                        | B1 3:43 |

A clear dips time for a beat. Grabbed and not escaping (your next press is the escape), the others land free hits.

**The pole.** Thrown into a wall, you tear a lamp post out of the road (F). Same controls, the pole's moves: Snap is
thrusts and jabs; Drive the thrust that sends one across the street; Turn the full sweep round your body; Lift batting
one into the sky; Floor the sweep at ankle height; the clears are whirling it at waist then head height, and swinging
round it planted, legs scything.

**The beats from Reloaded, in the street**: the copy attempt; the kick straight up (he comes down on a car or a bench);
the throw into the wall; the pole; the pile-up and the burst; the beaten ones lying in the rain; the real one walking
out. Losing: your health gone, as now (retry the crowd).

## Part D: the air and the fall

An air exchange locks you both into an orbit round a shared centre: the revolving is automatic and the camera turns
with it; your controls are the same. Drive knocks him out of the orbit and he swings back; Turn tumbles him end over
end; Lift throws him higher and you follow; the floor choice spikes him downward. The fall down the tower face is the
same, in free fall: you fight and the fall carries you.

## Part E: Smith

Each exchange's attacks come in the film's order (`docs/fight-choreography.md`), then free once the script runs out;
every attack tagged ordinary or long; long ones with their category's wind-up (Part A). `smith-ai.js`'s profiles keep
their timing knobs; their numbers are retuned for the new defence.

## Part F: length and replay

About 21 minutes, travel included. Each section is a checkpoint, remembered across visits (browser storage, guarded:
it may be unavailable). On a replay, story beats, travel and fights already won can be skipped.

## Controls

|                             | Mouse and keys                          | Touch                                                 |
| --------------------------- | --------------------------------------- | ----------------------------------------------------- |
| Snap                        | left click                              | tap                                                   |
| Drive / Turn / Lift / Floor | right click with W / A or D / Space / S | swipe up / sideways / two-finger swipe up / down      |
| Dodge                       | Q, E                                    | swipe sideways with two fingers                       |
| Parry                       | Shift at the right instant              | hold                                                  |
| Grab                        | F                                       | the Grab button (in the crowd: the escape is any tap) |
| Focus, beckon               | R, G                                    | the Slow button                                       |
| Move, jump, fly             | WASD, Space (held in the air: fly)      | as now                                                |

## Building it (files)

- `moves.js`: every move tagged (`does`: snap, open, drive, turn, lift, floor, finish, clear, block; `long`); the new
  hand-keyed moves (the blocks; the clears; the ground strike; the escapes; the pole set; the wind-ups); the heavy blow
  goes from your side.
- `combat.js`: any number of fighters (targets, keeping apart); the states (open, off balance, spun, in the air, on the
  ground) and their windows; the automatic block, the Open, pressure and the clears, grabs, the knockdown that counts.
- `director.js` (new): the crowd's attack turns, the ring.
- `blocks.js` (new): the weighted, sticky block picker.
- `trace.js` (new, built): the code trace; `moves.js` samples each long attack's path (`pathOf`).
- `smith-ai.js`: per-exchange film scripts; long attacks and their wind-ups; the symmetric loop on you.
- `you.js`: the view kick; third person in the crowd; the view locked on his face (never the mouse).
- `cine.js`: the crowd's camera; the overhead cut; the glide back into your eyes.
- `controls.js`: the new mapping and hints.
- `crowd.js`: bodies lying where they fell; swapping fighters in and out.
- `chapters/street.js`: the squall shortened, the crowd, the real one; `air.js`, `building.js`, `crater.js`: the four
  fixes; the orbit for air exchanges.
- `film.js`: checkpoints remembered; skipping on replay.

## Build order

Each phase ends playable and tested.

1. **The duel's core, in the squall**: the automatic block with the picker and the first ten blocks; the view kick; the
   long attacks' wind-ups and slowed time; Snap, the automatic Open, Drive, Turn, Lift, Floor with hints; the floor
   follow-ups; the knockdown that counts. The squall's goal becomes three Opens.
2. **The rest of the blocks** (drunken, monkey, the animals, the one-handed block).
3. **Smith's film scripts** per exchange, and his loop on you.
4. **The crowd**: many fighters, the director, the lock on whoever comes at you, third person, pressure and the clears, grabs, bodies
   staying down, the real one walking out.
5. **The crowd's set pieces**: the copy attempt, the kick straight up, the wall and the pole, the pile-up and the burst.
6. **Air and falling exchanges** (the orbit), for sections 6 and 9.
7. **The four fixes** (sections 6, 7, 11, 12).
8. **Checkpoints across visits and skipping on replay.**

## Testing

Per the agreed order: core tests and UI screenshots while building; edge cases once the backlog is done.

- Per phase: the existing `moves.py`, `film.py`, `fight.py`, `arena.py`, `models.py` stay green; new checks in
  `film.py`/`arena.py`: an ordinary blow is blocked about 80% of the time over many (seeded); a long attack is never
  auto-blocked; the Open comes after two combos; each category leaves its state and the strong next move lands; the
  floor follow-ups; the knockdown keeps his bar empty; the view kick turns the view at least 6° away from a blow; the
  crowd never has more attackers than the director allows; pressure past its threshold turns the next strike into the
  clear the situation calls for; the street's chapters still play through with no input where they're scripted.
- Contact sheets of every new block and clear, and screenshots of each new section.

## Open questions

- The numbers above (80%, 0.35 s, 1.2 s, 0.8 s, pressure's threshold) are starting values, to tune by playing.
- The touch mapping for the categories (swipes) needs trying on a phone.

## Risks

- **Animation volume**: about forty new hand-keyed moves (twenty blocks, six clears, the pole set, the escapes, the
  wind-ups). The posing language makes each one cheap, but they need care to look good; the existing motion capture
  covers most of Drive, Turn, Lift and the finishes.
- **Crowd performance**: four to six full Smiths with physics and post-processing; the load budget (`film.js`) thins
  the crowd and drops the pixels on a slow machine and may need to drop a fighter too.
- **Readability in third person** with many Smiths: the warnings must read from above as well as from your eyes.
- **Scope**: this is the largest change to the fight so far; the build order keeps it playable after every phase.
