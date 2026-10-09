# Fight phase 5: the crowd's set pieces

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** the Burly Brawl's beats, in our street: the copy attempt that opens it, the kick straight up, the throw into
the wall and the lamp post torn out of the road and fought with, the pile-up and the burst.

**Architecture:** the beats are the chapter's (`chapters/street.js`'s `crowd()`), each placed in the brawl's waves;
the pole is a prop held in your right hand (`pole.js`) with its own keyed moves in `moves.js` (`pole_*`), which your
actions map to while you hold it (combat.js, `f.weapon`).

**Tech stack:** static ES modules, three.js 0.169, Python Playwright tests against localhost:5173.

**Spec:** `docs/superpowers/specs/2026-10-08-fight-control-and-crowd-design.md` (Part C, the pole and the beats);
`docs/fight-choreography.md` (Fight 2, sections 2, 3, 4, 5, 6).

## Global constraints

- No em or en dashes; sentence case; never "Neo" or "Mr. Anderson" on screen.
- Four to six full bodies at once; the rest are the instanced crowd.
- Core suite green after each task.

## Rulings

- The copy attempt: the black spreading over your coat is your body's burn shader run dark (its glow off), from the
  chest out; you strain free by pressing (any strike) a few times, or it frees itself after a while (it never loses
  you the fight).
- The kick straight up comes as a beat: once, in the ring of six, your next strike on the one in front is it; he
  comes down on a car-sized slab of the road (no cars in our street yet), cracking it.
- The wall: once, in the swarm, you're thrown into the nearer tower's base; the bricks burst; you pull the nearest
  lamp post out of the road (its concrete footing on the end) and fight with it till the swarm's done.
- (During the build) The wall is the nearest lamp post: the towers stand 19 m back behind the crowd, too far to be
  thrown into. You're hurled into the post, its footing cracks, and you wrench that same post out (a 2.8 m length of
  it, the footing still on the end). Its light is turned down, never taken out of the scene: a change in the number
  of lights recompiles every material, a stall of half a minute on a throttled machine.
- (During the build) The strain against the black counts a press at most every 0.18 s, from 1.5 s in, five to get free
  (or it gives after 7 s); it spreads up to the jaw (0.9 m from the chest at most), glossy, as a liquid.
- The pile-up: the swarm's last wave piles onto you (the bodies converge and the crowd's instanced copies with them),
  then the burst throws every one of them outward, up past the facades; the beaten lie where they land.
- (During the build) The black isn't the burn (that dissolves the body): it's its own ink in the body shader, dark and
  glossy, spreading from a point. The pile is six full bodies; the crowd's instanced copies don't join it yet. The kick
  straight up comes down on the road (it cracks), there being no cars or benches in our street.

---

### Task 1: the copy attempt

`crowd()` opens with one stepping in and driving his hand into your chest; your body darkens from the chest out; press
to strain; free, an open palm into his chest.
Test (`film.py ch2`): the copy mark, then the darkening on you (its burn above zero), then free (its burn back to 0).

### Task 2: the kick straight up

In the ring of six, once: your strike on the one in front kicks him straight up past the facade; he comes back down
and the road cracks where he lands.
Test (`combat.py` or `film.py ch2`): the 'skyward' event, his height above 15 m, then down where he started.

### Task 3: the wall and the pole

`pole.js`: a lamp post as a prop in your hand. In the swarm, once: you're thrown into the tower; you tear out the
nearest lamp post; while you hold it, Snap is thrusts and jabs; Drive the thrust; Turn the full sweep; Lift batting
one into the sky; Floor the sweep at ankle height; the clears are the pole's whirl and swinging round it planted.
Tests (`combat.py pole`: with the pole each action is its pole move and reaches further; `film.py ch2`: the wall, the
pole in your hand, the pole moves landing).

### Task 4: the pile-up and the burst

The swarm's last wave piles onto you; then the burst: every one round you flung up and out.
Test (`film.py ch2`): the pile, then the burst: every standing Smith airborne and further than 4 m within a second.
