# Fight phase 4: the crowd

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** the Burly Brawl in the street, after the squall's one on one and before the real one walks out: many Smiths,
a director giving them turns, aiming by look in third person, pressure and the automatic clears, grabs, the beaten
ones lying in the rain.

**Architecture:** combat.js already holds any number of fighters; it gains sides and targets. Each brawling Smith is a
full body (`him.js`, by id) with its own `smith-ai.js` on a `brawl` profile, held or let go by `director.js`. The
beaten become lying instances in `crowd.js`, freeing their bodies for the next to step out of the crowd. Pressure and
the clears live in combat.js (the clears are moves, `does: 'clear'`).

**Tech stack:** static ES modules, three.js 0.169, Python Playwright tests against localhost:5173.

**Spec:** `docs/superpowers/specs/2026-10-08-fight-control-and-crowd-design.md` (Part C; build order, phase 4).

## Global constraints

- No em or en dashes; sentence case; never "Neo" or "Mr. Anderson" on screen.
- Four to six full bodies at once; the rest are the instanced crowd.
- Seeded randomness where a test needs it; core suite green after each task.

## Rulings

- The squall stays the one on one with the real one; when his part is done he steps back into the crowd and the
  pavements empty into the road. The matched punch moves to after the brawl, when he walks out through the bodies.
- An ordinary brawling Smith has a third of the real one's health: a counter and a blow or two finish him.
- The set pieces (the copy attempt, the kick straight up, the wall and the pole, the pile-up and the burst) are
  phase 5; here the brawl ends when the swarm's last Smith is down.
- (During the build) The brawl lives inside chapter 2 (the squall, the crowd, the real one, the matched punch), so the
  chapters after it keep their numbers; losing in the brawl starts the squall again until phase 8's checkpoints.
- (During the build) An ordinary Smith's health is 0.05 of the real one's scale (a counter and a blow or two, at the
  current damage), not a third.
- (During the build) A long step in (more than half a metre) holds the blow at its start until you've nearly arrived
  (up to 0.22 s): without it, aiming at one 2 m off, the jab was over before you got there.
- (During the build) A clear makes you untouchable until it reaches them; a clear whose move is missing falls through
  to the ordinary blow.
- (During the build) The screen's glass cracks are for your own eyes only: none in the brawl's view, and those left
  from the squall are cleared when it starts.
- (After the build, Shreyaan) No looking round with the mouse, anywhere: the view's always locked on Smith's face; in
  the brawl, on whoever's coming at you (else the nearest), and that's who your blows go to. Task 4's aiming by look is
  replaced by it.
- (During the build) With at most six full bodies, the leap (a dozen packed round you) can't come up yet; phase 5's
  pile-up is where it will.

---

### Task 1: many fighters

combat.js: `f.side` decides who can hit whom (a blow never lands on its own side); `f.target` is who `other(f)` is
(your choices, the step in, the Open), falling back to the nearest of the other side.
Test (`combat.py many`): you and three Smiths; a Smith's blow passes through another Smith; your target's the one
your Drive reaches though another is nearer; `other(smith)` is you.

### Task 2: the brawl's bodies, and the beaten lying in the rain

`him.js` by id (`makeHim(..., {id})`); `crowd.js` `lie(pos, yaw)`: a lying copy, instanced; a beaten Smith becomes
one and his body is free for the next.
Test (`film.py` brawl harness): five Smiths beaten in turn leave five lying copies where they fell, and never more
than six full bodies.

### Task 3: the director

`director.js`: two attack turns at a time (easy: two, then one; hard: three); the rest circle at 3 to 5 m; a turn
passes on when its holder is dropped or thrown; the crowd swells: three, a ring of six, then the swarm.
Test (`film.py ai`, `director`): over 30 s, never more than two attacking at once, the rest between 3 and 5 m.

### Task 4: aiming by look, third person

Your target: the Smith nearest the middle of your view within about 3 m (your step in reaches him), else the nearest.
The brawl's camera behind and above you, widening as the ring grows.
Test (`arena.py`): two Smiths, look at the further one: your punch goes to him.

### Task 5: pressure and the clears

Pressure from Smiths within 2 m, attackers mid-swing, grabs and hits taken; falls as you drop them. Past its
threshold, your next strike is the clear the situation needs (the spec's table, in order), then it resets. New keyed
moves: the split kick, the spokes, the full-circle sweep (the throw, the leap and the spinning kick reuse moves).
Tests (`combat.py`): each situation gives its clear; a clear drops time for a beat.

### Task 6: grabs

A brawling Smith's grab holds you; your next press escapes; held, the others land free hits; held by one past the
threshold: thrown over your shoulder.
Test (`combat.py grab`): held, the next press escapes; while held, another's blow isn't blocked.

### Task 7: the chapter

`chapters/street.js`: the squall, then the brawl (the pavements empty into the road), then the real one walking out
through the bodies, the camera gliding back into your eyes, the matched punch.
Tests (`film.py ch2`): the brawl plays through with the bot; the bodies stay down; the real one walks out; the matched
punch plays.
