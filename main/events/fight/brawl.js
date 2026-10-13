/* THE FIGHT, the brawl's Smiths: brought out of the crowd along the pavements as full bodies to fight you, at most
   `max` of them at once; beaten (finished, f.out), each lies in the road where he fell (a lying copy, crowd.js) once
   he's been down a moment, and his body is free for the next.
     makeBrawl(THREE, scene, smithGltf, moves, combat, crowd, {max, look, hp, you, ai, rand, turns}) ->
        {enter(n, at) -> [fighter], think(dt), update(dt), hear(type, e), aiOf(f), himOf(f), clear(), fighters, standing,
        bodies, director}
   Only the one you're on answers your swings (a miss of yours countered, a wind up cut short, a blow guarded): the
   rest wait their turns. A plate on him (duel.js) keeps you on him while it shows.
   enter(n, at): the n of the crowd nearest `at` step out (as many as there are bodies free). think(dt): before
   combat.update: who you're aiming at, the director's turns, their AIs. update(dt): after it, posing them, and laying
   the beaten down. hear: every combat event, for their AIs. clear(): all of them gone (a chapter starting again).
   fighters: those in the road, beaten or not yet lying; standing: those still fighting; bodies: how many full bodies
   are in use. hp: an ordinary Smith's health (a counter and a blow or two). you (you.js): your view's locked on one of
   them, and he's who your blows go to (your target): whoever's coming at you, else the nearest; it stays on him till
   he's down, or another comes at you while he isn't, or another's much nearer. ai(f):
   makes a fighter's AI (smith-ai.js); director.js gives them their turns (`turns` at a time). */
import { makeHim } from "./him.js";
// the crowd at its fullest: full bodies round you at once, and how many of them come at you at once
export const CROWD = { max: 12, turns: 4 };
import { makeDirector } from "./director.js";

const LIE_AFTER = 1.6; // seconds down before a beaten one becomes a lying copy (his fall played out)

export function makeBrawl(
  THREE,
  scene,
  gltf,
  moves,
  combat,
  crowd,
  {
    max = 6,
    look = null,
    hp = 1 / 3,
    you = null,
    ai = null,
    rand = Math.random,
    turns = 2,
  } = {},
) {
  const pool = [],
    live = []; // every body made; those in the road now
  const director = you ? makeDirector({ you: you.fighter, rand, turns }) : null;
  // a free body (made the first time it's needed)
  function free() {
    let h = pool.find((him) => !him.inUse);
    if (!h && pool.length < max) {
      h = makeHim(THREE, scene, gltf, moves, combat, {
        look,
        id: "brawl" + pool.length,
      });
      combat.remove(h.fighter);
      h.body.root.visible = false;
      if (ai) {
        h.ai = ai(h.fighter);
        h.ai.stop();
      }
      pool.push(h);
    }
    return h || null;
  }
  // who you're on: whoever's coming at you (his AI's begun, or he's mid-blow), else the nearest; kept till he's down,
  // or another comes at you while he isn't, or another's much nearer
  let on = null;
  const near = (f) =>
    Math.hypot(f.pos.x - you.fighter.pos.x, f.pos.z - you.fighter.pos.z);
  const coming = (f) => {
    const h = live.find((him) => him.fighter === f);
    return (
      !!(h && h.ai && h.ai.plan) ||
      !!(f.move && f.move.hits && f.move.hits.length && f.t < f.move.dur)
    );
  };
  const plated = (f) =>
    !!(f.exposed && (f.exposed.taking || combat.clock.t < f.exposed.until));
  function aim() {
    const up = live
      .map((h) => h.fighter)
      .filter((f) => !f.out && !f.skyward && f.down <= 0);
    if (!up.length) return (on = null);
    if (on && up.includes(on) && plated(on)) return on; // (his plate showing: you stay on him)
    const attackers = up.filter(coming),
      best = (attackers.length ? attackers : up).reduce((a, b) =>
        near(a) <= near(b) ? a : b,
      );
    if (
      !on ||
      !up.includes(on) ||
      (!coming(on) && coming(best)) ||
      near(best) < near(on) * 0.6
    )
      on = best;
    return on;
  }
  function gone(h, i) {
    combat.remove(h.fighter);
    h.body.root.visible = false;
    h.inUse = false;
    if (h.ai) h.ai.stop();
    live.splice(i, 1);
  }
  return {
    director,
    enter(n, at) {
      const out = [],
        spots = crowd.stepOut(Math.max(0, Math.min(n, max - live.length)), at);
      for (const s of spots) {
        const h = free();
        if (!h) break;
        const f = h.fighter;
        h.inUse = true;
        h.downFor = 0;
        Object.assign(f, {
          hp,
          out: false,
          state: null,
          target: null,
          snaps: 0,
          openAt: null,
          holds: true,
          holding: null,
        });
        combat.add(f); // (they grab and hold on)
        h.at(s.pos, s.yaw);
        h.body.root.visible = true;
        live.push(h);
        out.push(f);
        if (h.ai) {
          h.ai.profile("brawl");
          h.ai.go();
        }
      }
      return out;
    },
    think(dt) {
      if (!you || !live.length) return; // (no one out: your view's the chapter's)
      you.fighter.target = aim();
      you.lock(you.fighter.target);
      if (!director) return;
      const them = live
        .filter((h) => h.ai && !h.fighter.out)
        .map((h) => ({ f: h.fighter, ai: h.ai }));
      director.update(dt, them);
      them.forEach((x) => x.ai.update(dt));
    },
    update(dt) {
      for (let i = live.length - 1; i >= 0; i--) {
        const h = live[i],
          f = h.fighter;
        h.pose(dt);
        if (!f.out) continue;
        h.downFor += dt;
        if (h.downFor < LIE_AFTER) continue;
        crowd.lie(f.pos, f.yaw);
        gone(h, i);
      }
    },
    aiOf(f) {
      const h = live.find((him) => him.fighter === f);
      return h ? h.ai : null;
    },
    // the whole of one of them (his fighter, body and AI: him.js), or null
    himOf(f) {
      return live.find((him) => him.fighter === f) || null;
    },
    hear(type, e) {
      const swing =
        !!you &&
        e.f === you.fighter.id &&
        (type === "start" || type === "whiff"); // (yours: for the one you're on)
      live.forEach((h) => {
        if (h.ai && (!swing || h.fighter === on)) h.ai.hear(type, e);
      });
    },
    clear() {
      for (let i = live.length - 1; i >= 0; i--) gone(live[i], i);
      on = null;
      if (you) you.fighter.target = null;
    },
    get fighters() {
      return live.map((h) => h.fighter);
    },
    get standing() {
      return live.filter((h) => !h.fighter.out).map((h) => h.fighter);
    },
    get bodies() {
      return live.length;
    },
  };
}
