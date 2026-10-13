/* THE FIGHT, the combat: who does what to whom, and when. No drawing: the fighters' bodies are posed by the caller to
   the move and moment this says (each body: limb(name, out) for a hand or foot, hurt(out) for where blows land), and
   this reads them back to find what connects.
     makeCombat({THREE, moves, on}) -> {add(f), remove(f), act(f, action, c), update(dt, real), resolve(), clock, fighters, other(f),
                                        free(f) (can act now), busy(f) (mid-move), choice(f, action) -> {cat, pick}}
   choice(f, action): what a category press would throw now, decided ahead (a move at random); act(f, action, c) then
   throws that one. f.beatHit = {move, i}: of that move's blows, only blow i lands (his, timed to the beat).
   His punishment (f.unblockable, smith-ai.js): his blows go through every block and guard, and do RULES.punish times
   the damage.
   The heal: once RULES.heal.after of the other side's blows in a row haven't landed on you (blocked for you, met,
   guarded or missed: f.spared counts them), and you're fighting back (f.fought: one of yours has landed since one of
   theirs did), your health comes back at RULES.heal.rate a second, till one lands.
   Yours, one on one, reach him at the middle of their window, a little out of reach or not (within 0.5 m).
   His blow timed to the beat lands on it, in reach or near it (within 0.3 m; his telegraphed one, unanswered, within 0.8 m).
   update(dt) moves every fighter on (their moves, their travel, falling, flying, being thrown); then pose the bodies;
   then resolve() finds the blows that land and what they do. on(type, e) hears about it all: start, hit, block, parry,
   guard_break, perfect_dodge, whiff, throw, thrown, stagger, down, up, lost, launch, focus_on, focus_off.
   One on one (duel.js sets these): f.plain = {speed, damage}, your plain moves' pace and damage (not while f.plainOff,
   bullet time's combo); f.snapDamage, your Snaps' share of damage; g.armor, what g's damage taken is divided by.
   A fighter: {id, side:'you'|'smith', pos, yaw, body, target}   (any number of them: a blow never lands on its own
   side; other(f) is f's target, else the nearest of the other side)
   Pressure and the clears (a fighter with f.crowd, in the brawl): f.pressure rises with the other side close (within
   2 m), those of them mid-swing, and blows taken; falls as you drop them. Past RULES.pressure.at, the next strike is
   the clear the situation needs (CLEARS, checked in order), on('clear', {f, kind}); then it starts again. Each one
   it reaches is put down or thrown off, on('cleared', {f, by, kind}).
   Grabs in the brawl: one who holds (f.holds) grabs and keeps hold (g.heldBy, f.holding; on('grab', {from, to})); held,
   blows aren't blocked for you; your next press gets you free (on('escape', {f})), unless you're past the pressure's
   threshold: then it's the clear (thrown over your shoulder; held by two, the split kick).
   The kick straight up (a chapter sets f.skyward): f's next blow to land sends him straight up, spinning, past the
   facades (on('skyward', {f, by, at})); he comes down where he went up, beaten (on('landed', {f})).
   A weapon (f.weapon, 'pole': WEAPONS): your actions are its moves (Snap its jab and thrust, your choices its thrust,
   sweep, bat and low sweep, the clears its whirl), reaching further; its blows land anywhere along it (f.body.seg). (add fills in the rest: hp, poise, focus, guard, move, t...).
   Actions: punch (Snap), punch_hold, punch_release, kick, drive / turn / lift / floor (the categories), guard_on, guard_off, dodge_l,
   dodge_r, grab, jump, fly_up, fly_down, burst, focus, special_barrage, special_cannon, special_ball, and 'move:<name>'
   (any move by name: his side, and the chapters' set pieces).
   The rules (the spec's): a guard raised within 0.15 s before a blow lands parries it (time slows, the attacker is
   left open 0.6 s and the counter does double); a dodge within 0.2 s of it is a perfect dodge (of his long attack:
   the tai chi roll, blk_taichi, and he stumbles on past you, open; otherwise he misses, and is
   open); punches and kicks chain inside each move's chain window; a held punch, let go, breaks a guard; a grab
   throws whoever is within reach; in bullet time his clock runs at a quarter and yours at a half; what's pressed
   during a hit-stop waits for it (the last press only); bodies never overlap; your health gone loses the chapter
   (unless it has you knocked down on purpose: f.scripted).
   The automatic block: a fighter with f.autoBlock (blocks.js's makeAutoBlock) has his ordinary blows blocked for him
   that often (RULES.autoBlock), unless he's in the middle of a blow of his own; a long attack (moves.js's `long`) never
   is, unless its thrower is f.longGuarded (the duel's Smith: his flashy moves guarded like the rest). The block is picked for the blow (kung fu, blocks.js), and one that opens (the mantis hook, now and then) leaves
   the attacker open.
   Snap and the Open: each punch is a Snap, picked at random (SNAP: jab, cross, hooks, body kick, knee); after a few
   (a random number in f.openSnaps if the fighter has its own, the duel's, else RULES.openSnaps, picked again after each Open, so it never comes like clockwork) the next is an
   Open strike (OPEN: the heavy hit or the axe kick, at random), which breaks the other's guard whether he holds it or
   not and leaves him open: f.state = {name:'open', until} for RULES.openFor seconds, on('open', {from, to}).
   Your choices (a fighter with f.cats): drive, turn, lift, floor, each a category; a plain kick is the strong next one
   for the state he's in (or Drive). The move in the category is picked at random (CATS); a throw among them (Floor's)
   takes hold of him if he's close enough. Landed on him in a state it's strong for (STRONG), it puts him in the next
   state: Drive off balance (pushed back), Turn spun round, Lift in the air, Floor on the ground (down a short while),
   each for RULES.stateFor seconds, on('state', {f, name}). In the air, Floor is a throw: he's brought down out of it.
   Anywhere else it's only a blow (he may block it).
   His loop on you (him with f.cats, as smith-ai.js sets): his long attack landing opens you; he chooses on you as you
   do on him; a dodge breaks you out of open, off balance or spun round (on('breakout', {f})); his finish on you is a
   knockdown, never the end.
   On the ground (down 1.1 s, or as long as a chapter keeps him there): as he gets up he's `rising` for RULES.rising s,
   and Lift then launches him; beckon(f) (the taunt) lets him up and fills your focus. His health gone puts him down for
   good: f.out, his health stays empty, on('finished', {f, by}); revive(f) stands him up again (a chapter's). The
   finishers are the chapters' own. */
export const RULES = {
  parry: 0.15,
  perfectDodge: 0.2,
  open: 0.6,
  counter: 2,
  hold: 0.25,
  reach: 0.18,
  grab: 1.15,
  apart: 0.55,
  apartAir: 0.7,
  heal: { after: 2, rate: 0.2 / 3 },
  stop: { light: 0.05, heavy: 0.11, finisher: 0.2 },
  resume: 0.08,
  bullet: { you: 0.5, smith: 0.25 },
  focusGain: { parry: 0.25, dodge: 0.2, hit: 0.05 },
  focusSpend: 0.12, // (resume: how long time takes to come back up to speed after a hit-stop)
  damage: { you: 0.045, smith: 0.022 },
  punish: 4,
  snapDamage: 0.5,
  gravity: 18,
  jump: 6.8,
  autoBlock: 0.8,
  openSnaps: [3, 6],
  openFor: 1.2,
  stateFor: 1.2,
  rising: 0.35,
  skyward: 25, // (m/s straight up: about 17 m, nearly three seconds there and back, tumbling, nothing steering him)
  revive: 0.5, // (the share of his whole health revive() stands him up with: a part of the film that doesn't finish him goes on, his next blow taken not finishing him again)
  pressure: {
    near: 2,
    rate: 0.15,
    swing: 0.3,
    hit: 0.15,
    grab: 0.3,
    drop: 0.25,
    fall: 0.06,
    at: 0.65,
  },
}; // (at: the clears come sooner, and so more often)
import { travelAt } from "./moves.js"; // how far a move has carried its body
import { reactionFor } from "./reactions.js";
import { STYLE_CATS } from "./styles.js";
import { AS_STATE } from "./openings.js";
// the kinds of move that are blows (a fighter's attackSpeed plays them faster)
const ATTACKS = new Set(["punch", "kick", "special", "combo", "throw"]);
const KICKS = ["kick_front", "kick_round", "kick_spin_heel"];
// your choices: the category each kick action is, the strong next ones for each state he's in, the state each puts him in
const CAT = { drive: "drive", turn: "turn", lift: "lift", floor: "floor" };
export const STRONG = {
  open: ["drive"],
  off: ["turn"],
  spun: ["lift"],
  air: ["floor"],
  rising: ["lift"],
};
// the moves of each, as agreed (picked at random; a mirrored one, _m, as often as not where there is one)
// (and with each, the styles' own: styles.js)
const SNAP = [
    "jab",
    "cross",
    "hook_l",
    "hook_r",
    "kick_body",
    "knee",
    ...STYLE_CATS.snap,
  ],
  OPEN = ["heavy_hit", "elbow", "kick_axe", ...STYLE_CATS.open];
const CATS = {
  drive: [
    "palm",
    "teep",
    "kick_front",
    "kick_side",
    "kick_back",
    ...STYLE_CATS.drive,
  ],
  turn: ["kick_round", "kick_spin_heel", "kick_jump_spin", ...STYLE_CATS.turn],
  lift: ["uppercut", "kick_jump_front", ...STYLE_CATS.lift],
  floor: [
    "sweep",
    "kick_round_low",
    "takedown",
    "takedown_single",
    "hip_throw",
    "slam",
    ...STYLE_CATS.floor,
  ],
};
const THROWS = ["takedown", "takedown_single", "hip_throw", "slam"];
// how the one thrown goes, by the throw: the move he's in while he's held (as), and how he's let go, out from the
// thrower and up (fling, up: m/s). A takedown or a slam takes him down where he stands; anything else swings him
// round like the hammer throw and flings him off
const THROWN = {
    takedown: { as: "taken_down", fling: 1.8, up: 0, landing: 0.6 },
    takedown_single: { as: "taken_down", fling: 1.8, up: 0, landing: 0.6 },
    slam: { as: "taken_down", fling: 0.8, up: 0, landing: 0.6 },
  },
  FLUNG = { as: "hammer_thrown", fling: 6, up: 3, landing: 0 }; // (landing: where in his knockdown he goes on from, s)
// your whole move set by name (a throw only through Floor, which pairs it), and which of them are Snaps: his to use too
export const MOVE_SET = {
  all: [
    ...SNAP,
    ...OPEN,
    ...CATS.drive,
    ...CATS.turn,
    ...CATS.lift,
    ...CATS.floor.filter((n) => !THROWS.includes(n)),
  ],
  snap: SNAP,
};
const NEXT = { drive: "off", turn: "spun", lift: "air", floor: "ground" };
const BREAK = new Set(["open", "off", "spun"]);
// a weapon's moves for your actions, and how far it reaches (where your blow steps you in to)
const WEAPONS = {
  pole: {
    snap: ["pole_jab", "pole_chop"],
    drive: "pole_thrust",
    turn: "pole_sweep",
    lift: "pole_bat",
    floor: "pole_low",
    finish: "pole_bat",
    clear: "pole_vault",
    reach: 2,
    margin: 0.07,
  },
}; // (margin: m past its own surface it counts as touching)
// the clears: the move, when in it they're reached (its own seconds), how far, and how they go (speed off, up)
const CLEARS = {
  throw: { move: "hip_throw", at: 0.6, r: 1.6, speed: 4, up: 2 },
  split: { move: "clr_split", at: 0.25, r: 1.8, speed: 9, up: 2.5 },
  spokes: { move: "clr_spokes", at: 0.35, r: 2.4, speed: 9, up: 2.5 },
  leap: { move: "kick_jump_spin", at: 0.5, r: 3.2, speed: 5, up: 1.5 },
  sweep: { move: "clr_sweep", at: 0.35, r: 1.9, speed: 1.5, up: 0 },
  line: {
    move: "kick_spin_heel",
    at: 0.45,
    r: 3.4,
    speed: 8,
    up: 1.5,
    cone: 0.45,
  },
}; // the states a dodge gets you out of

export function makeCombat({
  THREE,
  moves,
  on = () => {},
  rand = Math.random,
}) {
  const fighters = [],
    clock = {
      t: 0,
      dt: 0,
      stop: 0,
      resume: 0,
      focus: false,
      focusBy: null,
      slow: 1,
    };
  const V = () => new THREE.Vector3(),
    tmp = V(),
    tmp2 = V(),
    fw = V(),
    hurt = [],
    segA = V(),
    segB = V(),
    segD = V();
  // the point on a weapon (segA to segB) nearest p
  // a weapon's blow: the first of the spheres its length touched, now or anywhere between where it was last frame and
  // now (a fast swing passes right through a body between two frames); tmp the point it touched
  const segA0 = V(),
    segB0 = V();
  function swept(f, spheres) {
    const W = WEAPONS[f.weapon] || { margin: 0.07 },
      last = f.lastSeg;
    const A = segA.clone(),
      B = segB.clone();
    for (let k = last ? 4 : 0; k >= 0; k--) {
      if (last) {
        segA.copy(last[0]).lerp(A, 1 - k / 4);
        segB.copy(last[1]).lerp(B, 1 - k / 4);
      } else {
        segA.copy(A);
        segB.copy(B);
      }
      for (const s of spheres) {
        if (!s) continue;
        closest(s.p, tmp);
        if (tmp.distanceTo(s.p) < s.r + W.margin) {
          segA.copy(A);
          segB.copy(B);
          return s.part;
        }
      }
    }
    segA.copy(A);
    segB.copy(B);
    return null;
  }
  function closest(p, out) {
    segD.subVectors(segB, segA);
    const u = Math.max(
      0,
      Math.min(
        1,
        out.subVectors(p, segA).dot(segD) / (segD.lengthSq() || 1e-9),
      ),
    );
    return out.copy(segA).addScaledVector(segD, u);
  }
  // who f's choices, step in and Open go to: its target, else the nearest of the other side still standing (else any)
  const foe = (f, g) => g !== f && g.alive !== false && g.side !== f.side;
  function other(f) {
    if (f.target && foe(f, f.target) && !f.target.out) return f.target;
    let best = null,
      bd = 1e9;
    for (const g of fighters) {
      if (!foe(f, g) || g.out) continue;
      const d = (g.pos.x - f.pos.x) ** 2 + (g.pos.z - f.pos.z) ** 2;
      if (d < bd) {
        bd = d;
        best = g;
      }
    }
    return best || fighters.find((g) => foe(f, g)) || null;
  }
  const def = (n) => moves.def(n);
  const sided = (n) => (def(n + "_m") && rand() < 0.5 ? n + "_m" : n); // (a move or its mirror, at random)

  function start(f, name, { at = 0 } = {}) {
    const d = def(name);
    if (!d) return false;
    if (f.opening && f.opening !== name) f.opening = null; // an Open strike that's over without landing is spent
    f.moveRate = 1;
    f.plainMove = null; // (a plain move's pace and its name: set after, by choose)
    f.lunge = f.lungeNext || 0;
    f.lungeNext = 0; // (the move a long step in was for: held at its start a moment)
    f.move = d;
    f.t = at;
    f.struck = new Set();
    f.lastTravel = travelAt(d, at);
    f.held = 0;
    on("start", { f: f.id, move: name });
    return true;
  }
  const idle = (f) => {
    if (!f.down && f.stun <= 0) start(f, f.air ? "fly_rise" : "stance");
  };
  const busy = (f) =>
    f.move &&
    !f.move.loop &&
    !f.move.hold &&
    f.move.kind !== "move" &&
    f.move.kind !== "block" &&
    f.t < f.move.dur;
  const inChain = (f) =>
    f.move && f.move.chain && f.t >= f.move.chain[0] && f.t <= f.move.chain[1];
  const free = (f) =>
    !f.down &&
    f.stun <= 0 &&
    f.thrown <= 0 &&
    (!busy(f) ||
      inChain(f) ||
      (f.move.kind === "react" && f.t >= f.move.dur * 0.7));
  // in the middle of a blow of his own: an attack that hasn't thrown its last hit yet
  // a strong follow-up of f's under way (the opening taken, the chain's next): it goes through a guard, and a block
  // made for f meanwhile turns the blow aside without cutting it short
  const strongMove = (f) =>
    !!(
      f.cats &&
      f.catDoes &&
      f.catFor &&
      (STRONG[f.catFor] || []).includes(f.catDoes) &&
      f.move &&
      f.move.name === f.catMove
    );
  const striking = (f) => {
    const d = f.move;
    return (
      !!d &&
      d.hits &&
      d.hits.length > 0 &&
      ATTACKS.has(d.kind) &&
      f.t <= d.hits[d.hits.length - 1].t1
    );
  };

  const spared = (g) => {
    if (g && g.side === "you") g.spared = (g.spared || 0) + 1;
  }; // (a blow of theirs that didn't land on you)
  // the block he answers a blow with: one of yours, the kind that fits it (g.blocks: blocks.js's), else his plain one
  const blockFor = (g, f, h) => {
    const n = g.blocks && g.blocks.pick(f.move, h);
    return n && def(n) ? n : def("block_high") ? "block_high" : "stance";
  };

  function act(f, action, c) {
    if (clock.stop > 0) {
      f.queue = action;
      return;
    } // a hit-stop: it waits (only the last press)
    const now = clock.t;
    if (action === "guard_on") {
      if (f.guard) return;
      f.guard = true;
      f.guardT = now;
      if (!busy(f) || inChain(f)) start(f, f.air ? "air_guard" : "block_high");
      return;
    }
    if (action === "guard_off") {
      f.guard = false;
      if (f.move && f.move.kind === "block") idle(f);
      return;
    }
    if (action === "focus") {
      if (clock.focus && clock.focusBy === f) {
        clock.focus = false;
        clock.focusBy = null;
        on("focus_off", { f: f.id });
      } else if (f.focus >= 0.25) {
        clock.focus = true;
        clock.focusBy = f;
        on("focus_on", { f: f.id });
      }
      return;
    }
    if (action === "jump") {
      if (!f.air && free(f)) {
        f.air = true;
        f.vel.y = RULES.jump;
        start(f, def("crouch_launch") ? "crouch_launch" : "stance");
        on("launch", { f: f.id });
      } else if (f.air) f.flying = true;
      return;
    }
    if (action === "fly_up") {
      if (f.air) f.flying = true;
      f.lift = 1;
      return;
    }
    if (action === "fly_down") {
      f.lift = -1;
      return;
    }
    if (action === "burst") {
      f.burst = 0.35;
      return;
    }
    if (
      (f.heldBy || []).length &&
      (action === "punch" ||
        action === "kick" ||
        CAT[action] ||
        action === "dodge_l" ||
        action === "dodge_r" ||
        action === "grab")
    ) {
      if (f.crowd && (f.pressure || 0) >= RULES.pressure.at) {
        const kind = situation(f);
        if (kind && clear(f, kind)) return;
      }
      escape(f);
      return;
    }
    if (
      (action === "dodge_l" || action === "dodge_r") &&
      f.state &&
      BREAK.has(f.state.name) &&
      !f.down &&
      f.thrown <= 0 &&
      !f.air
    ) {
      f.state = null;
      f.stun = 0;
      idle(f);
      on("breakout", { f: f.id });
    }
    if (!free(f)) {
      f.queue = action;
      return;
    }
    if (
      f.crowd &&
      (f.pressure || 0) >= RULES.pressure.at &&
      (action === "punch" || action === "kick" || CAT[action])
    ) {
      const kind = situation(f);
      if (kind && clear(f, kind)) return;
    }
    if (action === "dodge_l" || action === "dodge_r") {
      const s = action === "dodge_l" ? 1 : -1;
      f.dodgeT = now;
      f.iframes = 0.32;
      f.yawRight = s;
      fw.set(Math.cos(f.yaw) * s, 0, -Math.sin(f.yaw) * s);
      f.vel.addScaledVector(fw, 5.2);
      start(f, s > 0 ? "step_l" : "step_r");
      return;
    }
    if (action === "punch" && f.weapon) {
      const W = WEAPONS[f.weapon],
        i = f.move && inChain(f) ? W.snap.indexOf(f.move.name) : -1;
      stepIn(f, W.reach, f.target ? 3.5 : 2.6);
      start(f, W.snap[(i + 1) % W.snap.length]);
      return;
    }
    if (action === "punch") {
      stepIn(f, 0.9, f.target ? 3 : 2.4); // (in the brawl: a lunge to whoever you're looking at)
      // after enough Snaps, this one's the Open, at random of those that can land (the elbow lands with the elbow now)
      const [lo, hi] = f.openSnaps || RULES.openSnaps;
      f.openAt ??= lo + Math.floor(rand() * (hi - lo + 1));
      if ((f.snaps || 0) >= f.openAt) {
        const can = OPEN.filter((n) => def(n) && def(n).hits.length),
          name = can.length ? can[Math.floor(rand() * can.length)] : null;
        if (name) {
          f.snaps = 0;
          f.openAt = lo + Math.floor(rand() * (hi - lo + 1));
          start(f, sided(name));
          f.opening = f.move.name;
          return;
        }
      }
      const can = SNAP.filter((n) => def(n));
      f.snaps = (f.snaps || 0) + 1;
      start(f, sided(can[Math.floor(rand() * can.length)]));
      return;
    }
    if (action === "punch_hold") {
      start(f, "heavy_wind");
      f.held = 0;
      return;
    }
    if (action === "punch_release") {
      const held = f.move && f.move.name === "heavy_wind" ? f.held : 0;
      start(f, held >= RULES.hold ? "heavy_hit" : "jab");
      return;
    }
    if (f.cats && (action === "kick" || CAT[action])) {
      choose(f, action, c);
      return;
    }
    if (action === "kick") {
      const i = f.move && inChain(f) ? KICKS.indexOf(f.move.name) : -1;
      start(f, KICKS[(i + 1) % KICKS.length]);
      return;
    }
    if (action === "grab") {
      const g = other(f),
        d = g ? Math.hypot(g.pos.x - f.pos.x, g.pos.z - f.pos.z) : 99;
      if (
        g &&
        d <= RULES.grab &&
        !g.air &&
        !g.down &&
        g.iframes <= 0 &&
        f.holds
      ) {
        g.heldBy = [...(g.heldBy || []).filter((h) => h !== f), f];
        f.holding = g;
        g.guard = false;
        start(f, def("hold_on") ? "hold_on" : "stance");
        if (def("held")) start(g, "held");
        if (g.crowd) g.pressure = (g.pressure || 0) + RULES.pressure.grab;
        on("grab", { from: f.id, to: g.id });
      } else if (g && d <= RULES.grab && !g.air && !g.down && g.iframes <= 0) {
        start(f, "hip_throw");
        const th = def("hip_throw");
        g.thrown = (th?.release ?? th?.dur ?? 1.2) / (th?.speed || 1);
        g.thrownBy = f;
        g.thrownHow = FLUNG;
        g.guard = false;
        start(g, def(FLUNG.as) ? FLUNG.as : "stagger");
        on("throw", { from: f.id, to: g.id, move: "hip_throw" });
        on("thrown", { f: g.id });
      } else {
        start(f, def("palm") ? "palm" : "jab");
        on("whiff", { f: f.id, move: "grab" });
      }
      return;
    }
    if (action === "special_cannon") {
      start(f, "cannon_wind");
      f.special = "cannon";
      return;
    }
    if (action === "special_ball") {
      start(f, "ball_gather");
      f.special = "ball";
      return;
    }
    if (action === "special_barrage") {
      f.barrage = [
        "kick_round",
        "kick_spin_heel",
        "kick_round_m",
        "kick_jump_spin",
      ];
      start(f, f.barrage.shift());
      return;
    }
    if (action === "special_release") {
      if (f.special === "cannon") start(f, "cannon_hit");
      else if (f.special === "ball") start(f, "ball_slam");
      f.special = null;
      return;
    }
    if (action.startsWith("move:")) {
      start(f, action.slice(5));
      return;
    }
  }

  function knock(f, name, stun) {
    start(f, name);
    f.stun = Math.max(f.stun, stun);
  }
  // a throw: whoever's within reach is taken hold of and thrown (down when he lands; strong: on the ground, its state)
  function throwOn(f, g, name, strong) {
    start(f, name);
    const th = def(name);
    g.thrown = (th?.release ?? th?.dur ?? 1.2) / (th?.speed || 1);
    g.thrownBy = f;
    g.guard = false;
    g.groundAfter = strong;
    const how = THROWN[name.replace(/_m$/, "")] || FLUNG;
    g.thrownHow = how;
    start(g, def(how.as) ? how.as : def(FLUNG.as) ? FLUNG.as : "stagger");
    on("throw", { from: f.id, to: g.id, move: name });
    on("thrown", { f: g.id });
  }
  // the state he's in, or the one his opening (g.exposed, the duel's) counts as (openings.js: a category taking it lands strong)
  const stateOf = (g) => {
    if (!g) return null;
    const o =
      g.exposed && (g.exposed.taking || clock.t < g.exposed.until)
        ? AS_STATE[g.exposed.cat]
        : null;
    return g.openingsOnly ? o : g.state ? g.state.name : o;
  }; // (the duel: only an opening shown counts)
  // your choice: the category (a plain one: the strong next for his state, or Drive), and a move in it at random (with
  // him in the air, Floor is a throw: he's taken out of it and brought down)
  function choice(f, action) {
    const g = other(f),
      st = stateOf(g);
    const cat = CAT[action] || (st && STRONG[st] ? STRONG[st][0] : "drive");
    const W = f.weapon && WEAPONS[f.weapon];
    const list = W
      ? [W[cat]]
      : (cat === "floor" && g && g.air ? THROWS : CATS[cat]).filter((n) =>
          def(n),
        );
    return {
      cat,
      pick: !list.length
        ? null
        : W
          ? list[0]
          : sided(list[Math.floor(rand() * list.length)]),
    }; // (pick null: nothing in it to throw)
  }
  function choose(f, action, { cat, pick, at = 0 } = choice(f, action)) {
    // (at: where in the move to start, seconds: a long one from its swing's start)
    if (!pick) return;
    const g = other(f),
      st = stateOf(g),
      d = g ? Math.hypot(g.pos.x - f.pos.x, g.pos.z - f.pos.z) : 9;
    const W = f.weapon && WEAPONS[f.weapon],
      base = pick.replace(/_m$/, "");
    stepIn(
      f,
      W
        ? W.reach
        : THROWS.includes(base)
          ? 0.8
          : base === "uppercut"
            ? 0.85
            : 1,
      st ? 4.5 : W ? 2.6 : 2.4,
    ); // (following him up: a dash in, if it has to be)
    const strong = !!st && (STRONG[st] || []).includes(cat);
    if (
      !W &&
      THROWS.includes(base) &&
      g &&
      d <= RULES.grab + 1.4 &&
      !g.down &&
      g.iframes <= 0
    ) {
      throwOn(f, g, pick, strong);
      if (g.air) {
        g.vel.set(0, -8, 0);
      }
      f.catFor = null;
      return;
    }
    start(f, pick, { at });
    f.catFor = st || null;
    f.catDoes = cat;
    f.catMove = f.move.name;
    if (f.plain && !strong && !f.plainOff) {
      f.moveRate = f.plain.speed;
      f.plainMove = f.move.name;
    } // (a plain move, one on one: slower, harder: duel.js)   // (whether it's strong is the state he was in when you chose; catMove: the move it threw)
  }
  // a choice that lands strong: him into its next state
  function into(g, f, does, dir) {
    const name = NEXT[does];
    if (!name) return false;
    if (name === "off") {
      knock(g, "stagger", RULES.stateFor);
      g.vel.addScaledVector(dir, 3.5);
    } else if (name === "spun") {
      knock(g, def("spin_away") ? "spin_away" : "stagger", RULES.stateFor);
    } else if (name === "air") {
      knock(g, "stagger", RULES.stateFor);
      g.vel.y = 7;
      g.air = true;
      on("launch", { f: g.id });
    } else if (name === "ground") {
      down(g);
      g.down = 1.1;
    }
    g.guard = false;
    g.state = { name, until: clock.t + RULES.stateFor };
    on("state", { f: g.id, name, from: f.id });
    return true;
  }
  // down for good: his health empty, he stays down (until a chapter stands him up)
  // the brawl: those of the other side standing round f, and what the press of them calls for
  const standing = (f) =>
    fighters.filter(
      (g) => foe(f, g) && !g.out && g.down <= 0 && g.thrown <= 0 && !g.skyward,
    ); // (one kicked up into the sky isn't round you)
  const dist = (a, b) => Math.hypot(b.pos.x - a.pos.x, b.pos.z - a.pos.z);
  function situation(f) {
    const held = f.heldBy || [],
      foes = standing(f),
      within = (r) => foes.filter((g) => dist(f, g) <= r);
    if (held.length >= 2) return "split";
    if (held.length === 1) return "throw";
    const swing = within(2.2).filter(striking);
    if (swing.length >= 3) {
      let x = 0,
        z = 0;
      swing.forEach((g) => {
        const d = dist(f, g) || 1;
        x += (g.pos.x - f.pos.x) / d;
        z += (g.pos.z - f.pos.z) / d;
      });
      if (Math.hypot(x, z) < swing.length * 0.6) return "spokes";
    } // (from all round)
    if (within(2.6).length >= 10) return "leap";
    if (within(1.6).length >= 4) return "sweep";
    if (ahead(f, foes, CLEARS.line).length >= 3) return "line";
    return within(2.2).length >= 2 ? "spokes" : null;
  }
  function ahead(f, foes, c) {
    const fx = Math.sin(f.yaw),
      fz = Math.cos(f.yaw);
    return foes.filter((g) => {
      const d = dist(f, g) || 1e-6;
      return (
        d <= c.r &&
        Math.acos(
          Math.max(
            -1,
            Math.min(
              1,
              ((g.pos.x - f.pos.x) * fx + (g.pos.z - f.pos.z) * fz) / d,
            ),
          ),
        ) <= c.cone
      );
    });
  }
  function clear(f, kind) {
    const c = CLEARS[kind],
      W = f.weapon && WEAPONS[f.weapon],
      move = W && kind !== "throw" && kind !== "split" ? W.clear : c.move; // (with a weapon: its whirl)
    if (!def(move)) return false;
    start(f, move);
    f.clearing = { kind, move, done: false, far: W ? 1.25 : 1 };
    f.pressure = 0;
    f.iframes = Math.max(f.iframes, c.at + 0.15); // (nothing lands on you till it's done its work)
    on("clear", { f: f.id, kind });
    return true;
  }
  // the clear reaching them: down, or thrown off (and a little hurt; an ordinary Smith may not get up)
  function cleared(f) {
    const k = f.clearing,
      c = CLEARS[k.kind],
      foes =
        k.kind === "line"
          ? ahead(f, standing(f), c)
          : k.kind === "throw" || k.kind === "split"
            ? f.heldBy || []
            : standing(f).filter((g) => dist(f, g) <= c.r * k.far);
    k.done = true;
    f.heldBy = null;
    for (const g of foes) {
      const d = dist(f, g) || 1;
      g.guard = false;
      g.holding = null;
      g.vel.set(
        ((g.pos.x - f.pos.x) / d) * c.speed,
        c.up,
        ((g.pos.z - f.pos.z) / d) * c.speed,
      );
      if (c.up > 0) g.air = true;
      on("cleared", { f: g.id, by: f.id, kind: k.kind });
      g.hp -= 0.1;
      if (g.hp <= 0 && g.side !== "you") finish(g, f);
      else down(g);
    }
  }
  // let go: those holding f, staggered off
  function letGo(h) {
    const g = h.holding;
    h.holding = null;
    if (g && g.heldBy) {
      g.heldBy = g.heldBy.filter((x) => x !== h);
      if (!g.heldBy.length) {
        g.heldBy = null;
        if (g.move && g.move.name === "held") idle(g);
      }
    }
  }
  function escape(f) {
    for (const h of [...(f.heldBy || [])]) {
      letGo(h);
      knock(h, "stagger", 0.5);
      const d = dist(f, h) || 1;
      h.vel.x += ((h.pos.x - f.pos.x) / d) * 3;
      h.vel.z += ((h.pos.z - f.pos.z) / d) * 3;
    }
    f.heldBy = null;
    idle(f);
    on("escape", { f: f.id });
  }
  function finish(g, by) {
    if (by && by.crowd)
      by.pressure = Math.max(0, (by.pressure || 0) - RULES.pressure.drop);
    g.hp = 0;
    g.state = null;
    g.guard = false;
    down(g);
    g.down = 1e9;
    g.out = true;
    on("finished", { f: g.id, by: by ? by.id : null });
  }
  function revive(g) {
    g.out = false;
    g.down = 0;
    g.state = null;
    g.hp = Math.max(g.hp, RULES.revive * (g.maxHp ?? 1));
    start(g, "get_up");
    g.stun = 0.9;
  }
  // the beckon: he's let up at once, and you're the stronger for it
  function beckon(f) {
    const g = other(f);
    if (g && g.state && g.state.name === "ground") {
      g.down = Math.min(g.down, 0.05);
      g.state = null;
      f.focus = Math.min(1, f.focus + 0.3);
    }
    if (free(f)) start(f, "beckon");
  }
  // freeflow: your blow steps you in to where it reaches him (a fighter with f.stepIn; within `max`), a quick lunge
  function stepIn(f, at, max = 2.4) {
    const g = other(f);
    if (!f.stepIn || !g || f.air || g.air) return;
    const dx = g.pos.x - f.pos.x,
      dz = g.pos.z - f.pos.z,
      d = Math.hypot(dx, dz);
    if (d <= at + 0.05 || d > max) return;
    const k = ((d - at) * 8) / d;
    f.vel.x += dx * k;
    f.vel.z += dz * k; // (the ground's friction takes 8/s: it covers d - at)
    if (d - at > 0.25) f.lungeNext = Math.min(0.22, (d - at) * 0.35); // a way off: the blow waits till you're nearly there (from his 1.4 m, a fifth of a second)
  }
  // his guard broken, and him open: staggered, and anything goes for a moment
  function open(g, by, how = "stagger") {
    g.guard = false;
    knock(g, def(how) ? how : "stagger", RULES.openFor);
    g.state = { name: "open", until: clock.t + RULES.openFor };
    on("open", { from: by.id, to: g.id });
    on("state", { f: g.id, name: "open", from: by.id });
  }
  function down(f, at = 0) {
    f.down = 2.2;
    f.guard = false;
    start(f, "knockdown", { at });
    on("down", { f: f.id });
  } // (at: from where in the knockdown, s)

  // real: the real seconds of this frame (a hit-stop and the ease back out of it run on them, so a slow-mo never
  // stretches the freeze: it held Smith mid-stagger half a second and more)
  function update(dt, real = dt) {
    clock.dt = 0; // (the time this update really moved the fight on: none in a hit-stop, less as it comes back; posing follows it)
    if (clock.stop > 0) {
      clock.stop -= real;
      if (clock.stop <= 0) {
        clock.stop = 0;
        clock.resume = RULES.resume;
        fighters.forEach((f) => {
          if (f.queue) {
            const a = f.queue;
            f.queue = null;
            act(f, a);
          }
        });
      }
      return;
    }
    // out of a hit-stop, time eases back up to speed (no limb snaps from frozen to full speed in one frame)
    if (clock.resume > 0) {
      clock.resume = Math.max(0, clock.resume - real);
      const u = 1 - clock.resume / RULES.resume;
      dt *= u * u * (3 - 2 * u);
    }
    clock.t += dt;
    clock.dt = dt;
    // bullet time: whoever's in it runs at a half, everyone else at a quarter; it costs focus
    if (clock.focus) {
      const by = clock.focusBy;
      by.focus -= RULES.focusSpend * dt;
      if (by.focus <= 0) {
        by.focus = 0;
        clock.focus = false;
        clock.focusBy = null;
        on("focus_off", { f: by.id });
      }
    }
    for (const f of fighters) {
      const k = clock.focus
          ? f === clock.focusBy
            ? RULES.bullet.you
            : RULES.bullet.smith
          : 1,
        fdt = dt * k * (f.scale ?? 1);
      if (f.state && clock.t > f.state.until) f.state = null;
      f.stun = Math.max(0, f.stun - fdt);
      f.iframes = Math.max(0, f.iframes - fdt);
      f.counter = Math.max(0, f.counter - fdt);
      f.burst = Math.max(0, (f.burst || 0) - fdt);
      if (
        f.side === "you" &&
        !f.out &&
        f.hp > 0 &&
        f.hp < 1 &&
        (f.spared || 0) >= RULES.heal.after &&
        f.fought
      )
        f.hp = Math.min(1, f.hp + RULES.heal.rate * fdt); // (the heal)
      if (f.crowd) {
        const P = RULES.pressure,
          near = standing(f).filter((g) => dist(f, g) <= P.near);
        f.pressure = Math.max(
          0,
          (f.pressure || 0) +
            fdt *
              (near.length * P.rate +
                near.filter(striking).length * P.swing -
                P.fall),
        );
      }
      if (f.holding) {
        if (
          f.down > 0 ||
          f.thrown > 0 ||
          f.out ||
          !f.move ||
          f.move.name !== "hold_on"
        )
          letGo(f);
        else {
          f.vel.set(0, 0, 0);
          f.holding.vel.set(0, 0, 0);
        }
      } // (knocked out of it: he's let go)
      if (f.clearing) {
        if (!f.move || f.move.name !== f.clearing.move) f.clearing = null;
        else if (!f.clearing.done && f.t >= CLEARS[f.clearing.kind].at)
          cleared(f);
      } // (over when its move is)
      if (f.thrown > 0) {
        f.thrown -= fdt;
        if (f.thrown <= 0) {
          f.thrown = 0;
          const by = f.thrownBy;
          tmp.set(f.pos.x - by.pos.x, 0, f.pos.z - by.pos.z).normalize();
          const how = f.thrownHow || FLUNG;
          f.vel.addScaledVector(tmp, how.fling).y = how.up;
          f.air = how.up > 0;
          down(f, how.landing);
          if (f.groundAfter) {
            f.groundAfter = false;
            f.down = 1.1;
            f.state = { name: "ground", until: clock.t + RULES.stateFor };
            on("state", { f: f.id, name: "ground", from: by.id });
          }
        }
      } // (a strong throw: on the ground, its state)
      if (f.down > 0 && !f.out) {
        f.down -= fdt;
        if (f.down <= 0) {
          f.down = 0;
          start(f, "get_up");
          f.stun = 0.9;
          f.poise = 1;
          if (f.state && f.state.name === "ground")
            f.state = { name: "rising", until: clock.t + RULES.rising };
          on("up", { f: f.id });
        }
      }
      // the move
      if (f.move) {
        const d = f.move;
        if (f.lunge > 0) f.lunge -= fdt;
        else
          f.t +=
            fdt *
            (d.speed || 1) *
            (ATTACKS.has(d.kind) ? f.attackSpeed || 1 : 1) *
            (f.moveRate || 1); // (f.attackSpeed: his blows, faster)
        if (d.name === "heavy_wind" || d.name === "cannon_wind") f.held += fdt;
        if (d.loop && f.t > d.dur) f.t %= d.dur;
        if (d.hold && f.t > d.dur) f.t = d.dur;
        const now = travelAt(d, Math.min(f.t, d.dur)),
          dx = now[0] - f.lastTravel[0],
          dz = now[1] - f.lastTravel[1];
        f.lastTravel = now;
        const c = Math.cos(f.yaw),
          s = Math.sin(f.yaw);
        f.pos.x += dx * c + dz * s;
        f.pos.z += -dx * s + dz * c;
        if (f.queue && inChain(f)) {
          const a = f.queue;
          f.queue = null;
          act(f, a);
        } else if (!d.loop && !d.hold && f.t >= d.dur) {
          if (f.barrage && f.barrage.length) start(f, f.barrage.shift());
          else if (f.queue) {
            const a = f.queue;
            f.queue = null;
            f.move = null;
            act(f, a);
          } else if (f.down <= 0 && f.thrown <= 0) {
            f.barrage = null;
            if (f.guard) start(f, f.air ? "air_guard" : "block_high");
            else idle(f);
          }
        }
      } else idle(f);
      // moving, falling, flying
      if (f.air) {
        if (f.flying) {
          f.vel.y += (f.lift || 0) * 14 * fdt;
          f.vel.multiplyScalar(Math.exp(-(f.burst > 0 ? 0.5 : 2.2) * fdt));
        } else f.vel.y -= RULES.gravity * fdt;
        const floor = f.floor ? f.floor(f.pos) : 0;
        f.pos.addScaledVector(f.vel, fdt);
        if (!f.flying && f.pos.y <= floor) {
          f.pos.y = floor;
          f.vel.y = 0;
          f.air = false;
          if (f.move && (f.move.air || f.move.name === "crouch_launch"))
            start(f, def("land") ? "land" : "stance");
          if (f.skyward) {
            f.skyward = false;
            on("landed", { f: f.id });
            finish(f, null);
          }
        }
      } else {
        f.pos.addScaledVector(f.vel, fdt);
        f.vel.multiplyScalar(Math.exp(-8 * fdt));
        f.vel.y = 0;
      }
      f.lift = 0;
    }
    // bodies never overlap
    for (let i = 0; i < fighters.length; i++)
      for (let j = i + 1; j < fighters.length; j++) {
        const a = fighters[i],
          b = fighters[j],
          m = a.air || b.air ? RULES.apartAir : RULES.apart;
        if (a.pile || b.pile) continue; // (a heap of them, piled on: a chapter places them)
        tmp.subVectors(b.pos, a.pos);
        if (!a.air && !b.air) tmp.y = 0;
        let d = tmp.length();
        if (d >= m) continue;
        if (d < 1e-4) {
          tmp.set(
            Math.sin(a.yaw + Math.PI / 2),
            0,
            Math.cos(a.yaw + Math.PI / 2),
          );
          d = 0;
        } else tmp.divideScalar(d);
        const push = (m - d) / 2;
        a.pos.addScaledVector(tmp, -push);
        b.pos.addScaledVector(tmp, push);
      }
  }

  // the blows: during each hit window, the striking hand or foot against the other's hurt spheres
  function resolve() {
    if (clock.stop > 0) return;
    for (const f of fighters)
      if (f.body && f.body.seg) {
        if (f.body.seg("pole", segA0, segB0)) {
          f.segNow = [segA0.clone(), segB0.clone()];
        } else f.segNow = null;
      }
    for (const f of fighters) {
      const d = f.move;
      if (!d || !d.hits || !d.hits.length || !f.body || f.clearing) continue; // (a clear reaches them itself)
      for (let hi = 0; hi < d.hits.length; hi++) {
        if (f.beatHit && f.beatHit.move === d.name && f.beatHit.i !== hi)
          continue; // (his, on the beat: only that blow)
        const h = d.hits[hi],
          key = "w" + hi;
        if (f.t >= h.t0 && !f.struck.has(key)) {
          f.struck.add(key);
          f.winAt = clock.t;
        }
        // the window shut and nothing was struck: a miss (a perfect dodge, if the one it was meant for dodged just before)
        if (f.t > h.t1 && !f.struck.has(key + "x")) {
          f.struck.add(key + "x");
          if (![...f.struck].some((x) => x.startsWith(hi + ":"))) {
            const g = other(f);
            if (g && g.side !== f.side) spared(g);
            if (
              g &&
              g.dodgeT >= (f.winAt ?? clock.t) - RULES.perfectDodge &&
              g.dodgeT <= clock.t
            )
              perfect(f, g);
            on("whiff", { f: f.id, move: d.name });
          }
        }
        if (f.t < h.t0 || f.t > h.t1) continue;
        const mid = f.t >= (h.t0 + h.t1) / 2,
          onBeat =
            !!f.beatHit &&
            f.beatHit.move === d.name &&
            f.beatHit.i === hi &&
            mid; // (his blow timed to the beat, at its beat)
        const yours = f.side === "you" && !f.crowd && mid; // (yours, one on one: it reaches him)
        for (const g of fighters) {
          if (
            g === f ||
            g.side === f.side ||
            f.struck.has(hi + ":" + g.id) ||
            !g.body
          )
            continue; // (never on its own side)
          const along = f.body.seg && f.body.seg(h.limb, segA, segB); // (a weapon: anywhere along it, and anywhere it swept through since the last frame)
          if (!along) f.body.limb(h.limb, tmp);
          const spheres = g.body.hurt(hurt);
          let part = null;
          if (along) {
            part = swept(f, spheres);
          } else
            for (const s of spheres) {
              if (!s) continue;
              if (tmp.distanceTo(s.p) < s.r + RULES.reach) {
                part = s.part;
                break;
              }
            }
          if (!part) {
            // (on its beat, in reach or near it, it lands then: a telegraphed one from further)
            if (
              !(onBeat || yours) ||
              g !== other(f) ||
              Math.hypot(g.pos.x - f.pos.x, g.pos.z - f.pos.z) >
                (h.reach ?? 1) + (yours ? 0.5 : 0.3)
            )
              continue;
            part = "body";
            tmp.copy(g.body.hurt(hurt)[1].p);
          }
          f.struck.add(hi + ":" + g.id);
          strike(f, g, h, part, tmp.clone());
        }
      }
    }
    for (const f of fighters) f.lastSeg = f.segNow || null; // (where each weapon was: the next frame's swing is tested from it)
  }

  // a perfect dodge: he's left open; of his long attack, it's the tai chi roll (you follow it on past you, the way you
  // dodged, and he stumbles on, open)
  function perfect(f, g) {
    g.focus = Math.min(1, g.focus + RULES.focusGain.dodge);
    on("perfect_dodge", { f: g.id, from: f.id });
    if (f.move && f.move.long && g.side === "you" && def("blk_taichi")) {
      start(g, (g.yawRight ?? 1) > 0 ? "blk_taichi" : "blk_taichi_m");
      g.iframes = Math.max(g.iframes, 0.3);
      f.vel.x += Math.sin(f.yaw) * 3;
      f.vel.z += Math.cos(f.yaw) * 3;
      open(f, g, "stumble");
      return;
    }
    f.stun = RULES.open;
  }
  function strike(f, g, h, part, point) {
    const now = clock.t,
      dir = tmp2
        .set(g.pos.x - f.pos.x, 0, g.pos.z - f.pos.z)
        .normalize()
        .clone();
    // dodged
    if (g.iframes > 0) {
      const name = f.move.name;
      f.struck.add(f.move.hits.indexOf(h) + ":" + g.id);
      if (now - g.dodgeT <= RULES.perfectDodge) perfect(f, g);
      on("whiff", { f: f.id, move: name });
      return;
    }
    // blocked for him: an ordinary blow, most of the time, when he isn't mid-blow himself
    const A = g.autoBlock;
    if (
      A &&
      !g.guard &&
      !h.unblockable &&
      !f.unblockable &&
      !f.rage &&
      !(f.move.long && !f.longGuarded) &&
      (!striking(g) || A.every) &&
      g.down <= 0 &&
      g.thrown <= 0 &&
      !(g.heldBy && g.heldBy.length) &&
      A.roll(f.id)
    ) {
      const name = A.pick(f.move, h, f, g);
      if (name && def(name)) {
        if (!strongMove(g)) start(g, name); // (your strong follow-up under way: turned aside, and it goes on)
        g.stun = 0;
        g.poise -= (h.force || 1) * 0.02;
        g.vel.addScaledVector(dir, 0.5 + (h.force || 1) * 0.2);
        stop({ force: 0.5 });
        const opens = !!def(name).opens && A.rand() < def(name).opens;
        if (opens) open(f, g);
        spared(g);
        on("block", {
          from: f.id,
          to: g.id,
          move: f.move.name,
          point,
          auto: true,
          name,
          opens,
        });
        return;
      }
    }
    // an Open: through a guard or not, he's open (and it lands, if he wasn't guarding)
    const opening = f.opening && f.opening === f.move.name;
    if (opening) f.opening = null;
    if (opening && g.guard) {
      stop(h);
      open(g, f, def("stagger_back") ? "stagger_back" : "stagger");
      on("block", { from: f.id, to: g.id, broken: true, point });
      return;
    }
    // guarded (not against a strong follow-up: the opening taken, or the chain's next, goes through)
    if (
      g.guard &&
      !strongMove(f) &&
      !h.unblockable &&
      !f.unblockable &&
      !f.rage
    ) {
      // (f.rage: his flurries in the crater go through a guard)
      if (h.guardBreak) {
        g.guard = false;
        knock(g, def("stagger_back") ? "stagger_back" : "stagger", 0.5);
        g.vel.addScaledVector(dir, 1); // (the stagger back carries him back itself)
        stop(h);
        on("guard_break", { from: f.id, to: g.id, move: f.move.name, point });
        on("block", { from: f.id, to: g.id, broken: true, point });
        return;
      }
      if (now - g.guardT <= RULES.parry) {
        f.stun = RULES.open;
        g.counter = RULES.open;
        g.focus = Math.min(1, g.focus + RULES.focusGain.parry);
        start(g, h.limb === "hL" || h.limb === "fL" ? "parry_r" : "parry_l");
        if (def(f.move.name)) start(f, "stagger");
        f.stun = RULES.open;
        on("parry", { f: g.id, from: f.id, point, slow: true });
        return;
      }
      g.poise -= (h.force || 1) * 0.04;
      g.vel.addScaledVector(dir, 0.8 + (h.force || 1) * 0.3);
      stop({ force: 0.5 });
      spared(g);
      if (g.blocks) start(g, blockFor(g, f, h));
      on("block", { from: f.id, to: g.id, move: f.move.name, point });
      return;
    }
    // it lands

    const dmg =
      ((h.force || 1) *
        RULES.damage[g.side === "you" ? "you" : "smith"] *
        (f.counter > 0 ? RULES.counter : 1) *
        (clock.focusBy === f ? 1.2 : 1) *
        (g.side !== "you" && f.move.does === "snap"
          ? (f.snapDamage ?? RULES.snapDamage)
          : 1) *
        (f.plain && f.plainMove === f.move.name ? f.plain.damage : 1) *
        (f.unblockable && g.side === "you" ? RULES.punish : 1)) /
      (g.armor || 1); // (one on one, duel.js: your plain moves harder, his health double)   // (your snaps are the setting up: the Open and your choices hurt him)
    g.hp -= dmg;
    g.spared = 0;
    g.fought = false;
    if (f.side === "you") f.fought = true;
    g.poise -= (h.force || 1) * 0.11;
    g.guard = false;
    f.focus = Math.min(1, f.focus + RULES.focusGain.hit);
    g.vel.addScaledVector(dir, (h.force || 1) * 0.7);
    if (h.launch) {
      g.vel.y += h.launch * 4;
      g.air = true;
      on("launch", { f: g.id });
    }
    stop(h);
    if (g.crowd) g.pressure = (g.pressure || 0) + RULES.pressure.hit;
    if (f.skyward && g.side !== "you") {
      f.skyward = false;
      g.state = null;
      g.guard = false;
      g.holding = null;
      start(g, def("hammer_thrown") ? "hammer_thrown" : "stagger");
      g.vel.set(0, RULES.skyward, 0);
      g.air = true;
      g.skyward = true;
      g.stun = (2 * RULES.skyward) / RULES.gravity + 0.5;
      on("skyward", { f: g.id, by: f.id, at: [g.pos.x, g.pos.z] });
      on("hit", {
        from: f.id,
        to: g.id,
        move: f.move.name,
        part,
        point,
        dir,
        force: h.force || 1,
        damage: dmg,
      });
      return;
    }
    on("hit", {
      from: f.id,
      to: g.id,
      move: f.move.name,
      part,
      point,
      dir,
      force: h.force || 1,
      counter: f.counter > 0,
      damage: dmg,
    });
    if (g.hp <= 0) {
      g.hp = 0;
      if (g.side === "you" && !g.scripted) {
        down(g);
        on("lost", { f: g.id });
        return;
      }
      if (g.side !== "you") {
        finish(g, f);
        return;
      } // (his health gone: the knockdown that counts)
      down(g);
      return;
    }
    if (g.unblockable && striking(g)) return; // (his punishment, smith-ai.js: your blow hurts him but doesn't knock him out of it)
    if (opening) {
      open(g, f);
      return;
    }
    if (
      f.cats &&
      f.catDoes &&
      f.catFor &&
      (STRONG[f.catFor] || []).includes(f.catDoes) &&
      into(g, f, f.catDoes, dir)
    ) {
      f.catFor = null;
      return;
    } // (a strong follow-up first: its state, not a fresh open)
    if (
      f.cats &&
      f.side !== "you" &&
      g.side === "you" &&
      f.move.long &&
      f.move.does !== "floor"
    ) {
      open(g, f);
      return;
    } // (his loop on you)
    if (g.poise <= 0) {
      g.poise = 1;
      knock(g, "stagger", 0.9);
      on("stagger", { f: g.id });
      return;
    }
    const r = reactionFor(f.move.name, h.limb); // (his own way of taking this blow; else the plain ones)
    if (def(r)) knock(g, r, Math.min(0.6, def(r).dur * 0.45));
    else
      knock(
        g,
        part === "head"
          ? h.limb.endsWith("L")
            ? "hit_head_r"
            : "hit_head_l"
          : "hit_body",
        0.28,
      );
  }
  function stop(h) {
    const k =
      (h.force || 1) >= 5
        ? "finisher"
        : (h.force || 1) >= 2
          ? "heavy"
          : "light";
    clock.stop = Math.max(clock.stop, RULES.stop[k]);
  }

  return {
    clock,
    fighters,
    other,
    rules: RULES,
    travelAt,
    add(f) {
      Object.assign(f, {
        vel: f.vel || V(),
        hp: f.hp ?? 1,
        maxHp: f.hp ?? 1,
        poise: 1,
        focus: f.focus ?? 0,
        guard: false,
        guardT: -9,
        dodgeT: -9,
        move: null,
        t: 0,
        stun: 0,
        down: 0,
        iframes: 0,
        thrown: 0,
        counter: 0,
        queue: null,
        air: false,
        flying: false,
        scale: 1,
        struck: new Set(),
        lastTravel: [0, 0],
        held: 0,
      });
      fighters.push(f);
      start(f, "stance");
      return f;
    },
    remove(f) {
      const i = fighters.indexOf(f);
      if (i >= 0) fighters.splice(i, 1);
    },
    act,
    choice,
    update,
    resolve,
    cut: (f) => {
      f.move = null;
      f.queue = null;
      f.lunge = 0;
    },
    start: (f, n, o) => start(f, n, o),
    down,
    free,
    busy,
    finish,
    revive,
    beckon,
  };
}
