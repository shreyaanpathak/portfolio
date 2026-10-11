# Fight phase 2: the rest of the blocks

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** the twenty blocks of the spec's Part A, every style in the picker, and the tai chi roll on a perfect dodge.

**Architecture:** the blocks are hand-keyed moves in `moves.js` (body.js's posing language), each with `style`,
`answers` and sometimes `opens`; `blocks.js` picks among them. A contact sheet (`tests/blocks.html`) shows each one on
you at its held moment, from where Smith stands and from the side.

**Tech stack:** static ES modules, three.js 0.169, Python Playwright tests against localhost:5173.

**Spec:** `docs/superpowers/specs/2026-10-08-fight-control-and-crowd-design.md` (Part A; build order, phase 2).

## Global constraints

- No em or en dashes; sentence case; no all-caps letter-spaced UI.
- Seeded randomness (the fight's `rand`), so a fight replays exactly.
- Core suite green after each task: `moves.py`, `models.py`, `combat.py`, `arena.py`, `film.py`, `fight.py`.

## Rulings

- Grabs are long attacks (never blocked for you, the spec's stronger rule), so no automatic block answers a grab: the
  eagle claw catches a straight punch's wrist and twists it, and the draped arm answers punches.
- A new kind of blow, `close` (the knee and the elbow), for the drunken lean; the wing chun slap, the tiger claw, the
  monkey cover and the one-handed block answer it too, so it isn't always drunken.
- The monkey cover answers flurries as any straight, hook or body blow (the picker sees one blow at a time).
- The tai chi roll isn't in the automatic picker (no `answers`): it plays on a perfect dodge of a long attack, and he
  stumbles past you, open.

---

### Task 1: the ten new blocks

**Files:** `main/events/fight/moves.js` (HAND, the mirrors), `main/events/fight/blocks.js` (COVERS, `close`),
`tests/moves.py` (tags, picker), `tests/blocks.html` (the contact sheet).

New: `blk_snake` (snake: straight), `blk_dragon` (dragon: body), `blk_eagle` (eagle: straight), `blk_cup` (drunken:
straight), `blk_lean` (drunken: close, body), `blk_drape` (drunken: straight, hook; opens .3), `blk_slaps` (monkey:
straight, hook), `blk_pluck` (monkey: straight; opens .35), `blk_cover` (monkey: straight, hook, body, close),
`blk_taichi` (tai chi, no answers). Each with its mirror.

- [ ] Test (`moves.py tags`): all twenty there, each a block with its style, playing cleanly, the nineteen automatic
      ones with what they answer. (`moves.py picker`): `close` among the kinds; over 600 fresh picks every fresh style
      comes up (wing chun, crane, tiger, snake, dragon, mantis, eagle); the knee is a `close` blow.
- [ ] Implement; the contact sheet, checked by eye: each reads as its style, nothing through the body.
- [ ] Core suite; commit and push.

### Task 2: the tai chi roll

**Files:** `main/events/fight/combat.js` (the perfect dodge), `tests/combat.py`.

- [ ] Test (`combat.py taichi`): dodging his long attack at the right instant plays `blk_taichi` on you and leaves him
      open (`state` 'open', the `open` event), carried on past you.
- [ ] Implement; core suite; commit and push.
