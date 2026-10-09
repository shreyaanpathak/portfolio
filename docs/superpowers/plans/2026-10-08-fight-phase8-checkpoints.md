# Fight phase 8: checkpoints across visits, and skipping on replay

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** each chapter a checkpoint, remembered across visits; coming back you can carry on; anything you've won
before can be skipped.

**Architecture:** `film.js` keeps `fight.v1` in browser storage (guarded: it may be unavailable): the furthest chapter
begun, and the chapters won. Started without a chapter (the site's `call.js`, `play.html` with no `?chapter`), it
offers to carry on from that checkpoint or start again. A chapter won before shows a skip button and a hint; K (or
the button) skips it.

**Spec:** `docs/superpowers/specs/2026-10-08-fight-control-and-crowd-design.md` (Part F; build order, phase 8).

## Rulings

- Chapters, not the sections within them, are the checkpoints (the brawl lives inside chapter 2, so losing in it
  starts the squall again).
- Once the whole fight's won, the next visit starts at the beginning (no carry-on), with every chapter skippable.
- K skips even while a shot holds the controls (a story beat is what you'd most want to skip); not while paused.
- With no storage at all it simply starts at the beginning, and never fails for it.

### Task 1: checkpoints and skipping

Test (`film.py replay`): a first visit starts at the walk, and finishing it is kept; coming back, you're offered to
carry on from the squall, and you do; from the start, the walk you've won is skipped with K; with no storage it starts
at the walk, without errors.
