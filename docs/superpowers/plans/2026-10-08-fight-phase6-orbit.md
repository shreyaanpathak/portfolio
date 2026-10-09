# Fight phase 6: the air and the fall (the orbit)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** an exchange in the air locks you both into an orbit round a shared centre, revolving by itself, your
controls the same; your choices there throw him out of it and back; the fall down the tower face is the same orbit,
falling.

**Architecture:** `orbit.js` holds the two fighters at fighting distance either side of their centre, turning the pair
round it, and hears combat's states to give your choices their air versions. Chapters switch it on (`ctx.orbit`):
the air (section 6) and the sky (section 9). Your view stays locked on his face, so it turns with the orbit.

**Tech stack:** static ES modules, three.js 0.169, Python Playwright tests against localhost:5173.

**Spec:** `docs/superpowers/specs/2026-10-08-fight-control-and-crowd-design.md` (Part D; build order, phase 6).

## Global constraints

- No em or en dashes; sentence case; never "Neo" or "Mr. Anderson" on screen.
- The view never moves with the mouse: it's locked on his face.
- Core suite green after each task.

## Rulings

- The orbit turns at 0.6 rad/s (a full turn in about ten seconds), the two of you 1.1 m apart (within his reach, so he
  fights in it).
- Drive: he's out of the orbit for a second (the blow's push carries him), then pulled back. Turn: he tumbles end over
  end, staying in it. Lift: he's thrown up (9 m/s) and the orbit's centre rises about 4 m after him (you follow). Floor: he's
  spiked down (12 m/s) and out of it for 1.2 s, then pulled back up.
- The fall: the orbit's centre falls at a set speed (the chapter's), the two of you fighting as it carries you.

---

### Task 1: the orbit

`orbit.js`: `makeOrbit({a, b, speed, gap})` -> `{update(dt), hear(type, e), on, fall, angle, centre}`.
Tests (`combat.py`, `orbit` cases): two flying fighters: over 5 s the line between them turns more than 2 rad and
they stay 1.0 to 1.8 m apart; Drive's state: he's more than 3 m off within 0.6 s and back within 1.8 m within 2.5 s;
Floor's: he drops more than 3 m, then is back within 3 s; Lift's: he rises more than 3 m and you more than 2;
falling at 8 m/s, both come down about that fast.

### Task 2: in the chapters

The air (ch4) and the sky (ch7) switch the orbit on for their fought parts; the fall (phase 7's fix of ch4) uses it
falling.
Tests (`film.py ch4`, `ch7`): during the fought part the pair turns round its centre (more than 1.5 rad over the
part) and stays within 2.5 m.
