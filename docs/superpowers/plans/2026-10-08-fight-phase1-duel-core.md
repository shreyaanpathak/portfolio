# The fight, phase 1: the duel's core. Implementation plan

> Executed inline (Shreyaan asked for the work to be done directly, no subagents). Steps use checkboxes.

**Goal:** the one-on-one plays the new way in the squall (chapter 2): automatic kung fu blocks, his long attacks shown
by the code trace with time slowing, your view kicked by a blow, Snap combos with the automatic Open, then Drive, Turn,
Lift or Floor by your choice with hints, the floor follow-ups, and a knockdown that counts.

**Architecture:** the combat engine (`combat.js`) gains the rules (auto-block, the Open, states and their windows,
categories, finishing); the moves (`moves.js`) carry what each does (`does`, `long`, a long move's path); a new
`blocks.js` picks the block; `film.js` draws (the trace, slowing time, hints); `you.js` kicks the view; `smith-ai.js`
winds up his long attacks; `controls.js` gives the categories; chapter 2 counts Opens.

**Spec:** `docs/superpowers/specs/2026-10-08-fight-control-and-crowd-design.md` (Parts A, B; build order phase 1).

## Global constraints

- Static ES modules, three.js 0.169, no build step; Python Playwright tests in real Chrome against `localhost:5173`.
- No em or en dashes in visible text; sentence case; no keycap pills; never "Neo" or "Mr. Anderson" on screen.
- Reduced motion: the view kick at 30%; the trace's glyphs still; slowing time still happens (it's how you read him).
- Seeded randomness where tests need repeatable results (`rand` passed in, as `smith-ai.js` already takes).
- Testing order (agreed): core tests and UI screenshots while building; edge cases after the backlog.

## Rulings against the spec

- **Lift is C with a right click, not Space:** Space already jumps on key-down. C is "down" only in flight, so on the
  ground it's free, and crouching before a launch reads right. A plain right click does the strong next move (the one
  the hint names), or Drive when there's none.
- **Difficulty:** the fight has no difficulty setting yet; phase 1 uses the spec's normal values (80% blocks, 0.35 s
  wind-up, time to 40%), kept in `RULES` so a setting can change them later.

## Tasks

### Task 1: what each move does

**Files:** `main/events/fight/moves.js`; test `tests/moves.py`.
**Produces:** every def has `does` (one of `snap, open, drive, turn, lift, floor, finish, block, react, move, special`)
and `long` (boolean); `M.path(name, body)` returns `{points (body space, forward +z), from, land, limb}` for a long
move (cached per body kind), from `trace.js`'s `pathOf`, its main blow (the furthest-reaching hit), from
`max(0, land - .55)` to `land`, travel included.

| does   | moves                                                       |
| ------ | ----------------------------------------------------------- |
| snap   | jab, cross, hook_l, hook_r, kick_body, knee                 |
| open   | elbow, palm                                                 |
| drive  | teep, kick_front, kick_side, kick_back                      |
| turn   | kick_round, kick_spin_heel                                  |
| lift   | uppercut, kick_jump_front                                   |
| floor  | sweep, kick_round_low, takedown, takedown_single, hip_throw |
| finish | kick_jump_spin, kick_axe                                    |

Long (his, never auto-blocked): kick_spin_heel, kick_jump_spin, kick_jump_front, kick_axe, sweep, kick_round_low,
takedown, takedown_single, hip_throw, slam, heavy_hit, cannon_hit, ball_slam (and their `_m`).

The ten blocks for this phase (hand-keyed, kind `block`, about 0.45 s, `does: 'block'`, each with `answers` and
`style`): `blk_slap` (wing chun, body punches), `blk_turn` (wing chun, head punches), `blk_low` (wing chun, low blows),
`blk_wing` (crane, hooks), `blk_crane` (crane, low kicks, knee raised), `blk_claw` (tiger, body punches), `blk_hook`
(mantis, punches; opens), `blk_duck` (monkey, hooks and high kicks), `blk_sway` (drunken, head punches and hooks),
`blk_casual` (one-handed, anything ordinary).

- [ ] Test (`moves.py`, part `tags`): every move named above has its `does`; every long move has `long` and a path of
      at least 10 points whose last point is within 5 cm of the limb at `land` when the clip plays; all ten blocks exist,
      play without NaN or a bone changing length.
- [ ] Implement; run `python tests/moves.py`. Expected: all ok.
- [ ] Commit.

### Task 2: the automatic block and the picker

**Files:** create `main/events/fight/blocks.js`; modify `combat.js`; test `tests/arena.py` (part `autoblock`).
**Consumes:** Task 1's `does`, `long`, blocks' `answers`, `style`.
**Produces:** `makeBlocks({rand}) -> {pick(blow, state) -> name}` (blow: `{kind: straight|hook|body|low|kick|flurry,
height, side}`; state: `{hp, crowd, clean}`); a fighter with `f.autoBlock = {chance, pick}` blocks an ordinary blow
`chance` of the time unless mid-strike (a move of his own that hasn't finished its last hit); `on('block', {..., auto:
true, name})`; a block that opens (`blk_hook`, sometimes) leaves the attacker open (`RULES.open`).

Picker: blocks that answer the blow; styles weighted by state (fresh: wing chun, crane, tiger, mantis; hp below a third:
drunken; three or more close: monkey; five clean in a row: `blk_casual`); a style sticks for 3 to 5 blocks; one in
seven a wildcard; never the same block twice running.

- [ ] Test: over 200 of his ordinary blows at you, standing still (seeded), 70% to 90% are auto-blocked; none of 30
      long attacks is; mid-strike, a blow lands; no block twice in a row; at hp 0.25 the drunken style is picked most.
- [ ] Implement; run `python tests/arena.py autoblock` and the whole of `arena.py`. Expected: ok.
- [ ] Commit.

### Task 3: his long attacks, written in code

**Files:** `smith-ai.js`, `film.js`; test `tests/film.py` (part `long`).
**Consumes:** Task 1's `long`, `M.path`; `trace.js`.
**Produces:** `RULES.wind = .35`, `RULES.windSlow = .4`; for a long move his tell lasts `RULES.wind`, emits `tell` with
`long: true`, and he then starts the move at its path's `from` (so his limb leaves from where the trace starts);
`film.js` shows the trace (the path placed at his body, the limb's place now as its first point), slows time to
`RULES.windSlow` through the wind-up, consumes the trace as the blow comes, fades it if the attack is cut short.

- [ ] Test: in the squall, force a long attack (`move:kick_spin_heel` through the AI's plan); a trace is showing at
      least 0.3 s (fight time) before the hit window opens; time runs at 40% (±5%) during the wind-up and back to 1 after;
      no trace is left 1 s after.
- [ ] Implement; run `python tests/film.py long ch2`. Expected: ok.
- [ ] Commit.

### Task 4: the view kicked by a blow

**Files:** `you.js`, `film.js`; test `tests/arena.py` (part `kick`).
**Produces:** `you.kick(dir, force, part)`: a spring on the first-person view (yaw away from the blow's side, pitch down
for the body, a little roll), 6° at force 1 to 15° at force 3 and above, settling in about 0.25 s; 30% with reduced
motion.

- [ ] Test: a jab landing from your left turns the view at least 6° to the right within 0.1 s and back within 0.5 s.
- [ ] Implement; run `python tests/arena.py`. Expected: ok.
- [ ] Commit.

### Task 5: Snap combos and the automatic Open

**Files:** `combat.js`, `film.js` (no heavy for you), `controls.js` (hints); tests `arena.py` (part `open`).
**Produces:** `f.combos` (count of chains of 3 or more Snaps), after 2 your next Snap is an Open strike (elbow close,
palm further); an Open landing or blocked breaks his guard: `g.state = {name:'open', until}` 1.2 s, stagger, `on('open',
{from, to})`, time to 50% for 0.3 s; the hold-to-charge heavy is gone from your side.

- [ ] Test: six Snaps in two chains, then a seventh: it's an Open strike, and `open` fires; holding the left button
      does no heavy blow.
- [ ] Implement; run `python tests/arena.py`. Expected: ok.
- [ ] Commit.

### Task 6: Drive, Turn, Lift, Floor, and the hints

**Files:** `combat.js`, `controls.js`, `film.js`; test `arena.py` (part `cats`).
**Produces:** actions `cat` (right click alone), `cat_W`, `cat_A`, `cat_D`, `cat_C`, `cat_S` (controls emits these in
place of the kicks); combat picks the move in the category by distance (and side for Turn); states on landing: Drive
`off` (pushed 2 to 3 m), Turn `spun` (spin_away), Lift `air` (launched), Floor `ground` (down 1.1 s); windows: the next
move must start within 0.8 s; strong next (open: drive, floor; off: turn, floor; spun: lift, floor; air: finish;
ground: finish, lift as he rises); a move that isn't strong plays but changes no state (and he may block it);
`on('state', {f, name})`; `film.js` shows one quiet line per state, each line at most three times.

- [ ] Test: from `open`, Drive then Turn then Lift each land and set `off`, `spun`, `air`; Lift straight from nothing
      sets no state; a plain right click from `off` gives Turn.
- [ ] Implement; run `python tests/arena.py`. Expected: ok.
- [ ] Commit.

### Task 7: the floor follow-ups and the knockdown that counts

**Files:** `combat.js`, `film.js`; test `arena.py` (part `finish`).
**Produces:** in `ground` (1.1 s), right click: a strike down (`kick_axe`) that finishes him; Lift as he rises (the
first 0.3 s of `get_up`) launches him (`air`); G beckons (focus +0.3, he rises); a finish (from `air` or `ground`), or
his health gone, puts him down for good: `g.out = true`, health stays 0, `on('finished', {f})`, up only when a chapter
sets him up again.

- [ ] Test: Floor, then right click within 1.1 s: `finished`, he stays down 3 s; Floor, wait, Lift as he rises: `air`.
- [ ] Implement; run `python tests/arena.py`. Expected: ok.
- [ ] Commit.

### Task 8: the squall follows the film's script

**Ruling (Shreyaan, during the build):** no goals on screen ("Break his guard: n of 3" goes); the squall follows the
film. `smith-ai.js` gains `script(steps)`: his attacks in the film's order (`{attack: [moves]}`), with the windows where
he defends while you press (`{defend: seconds}`), and `script_done` when it's over. The squall's script, from
`docs/fight-choreography.md` (R1 1:26 to 1:39): they meet with a right each (cross); a fast trade (jab, cross); a swing
you duck, a thrust, his right that lands (hook_r, palm, cross); his long right (heavy_hit, long); two more (hook_l,
jab); a lunge and a high straight right (cross, cross); you press (defend 3 s); his low counter (kick_round_low, long);
you drive into his body (defend 2 s). Then the matched punch, as now.

**Ruling (during the build):** a defend window's seconds only run while you press, and left alone 1.6 s he attacks with
his own combinations (so doing nothing still loses, and the script can't be waited out). A combination cut short is
resumed (the rest of it) once he's ready, so every scripted blow is thrown in order. While a script runs he counters,
trades and grabs nothing. The bot run showed a player punching nonstop stun-locks him (no blow of his ever thrown,
finished in 16 s), so he now covers up (spec, Part B) and a Snap does half damage to him; `film.py ai` checks it (20 s
of nonstop punching: he covers, gets his blows in, isn't finished).

**Files:** `smith-ai.js`, `chapters/street.js`, `tests/film.py` (ch2).

- [x] Test (`film.py ch2`): no goal line shows; his attacks come in the script's order; when it's done the matched
      punch plays; doing nothing at a quarter of your health still loses.
- [x] Implement; run the core suite: `moves.py`, `models.py`, `combat.py`, `arena.py`, `film.py`, `fight.py`.
- [ ] Screenshots: an auto-block, a long attack's trace from your eyes, an Open, each state's hint.
- [ ] Commit and push.
