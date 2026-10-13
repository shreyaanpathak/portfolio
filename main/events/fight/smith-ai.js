/* THE FIGHT, his side: Smith fighting you. He tells every blow before he throws it (which hand or foot, high or low: a
   short loading pose, and a 'tell' the film draws as the rain pushing back from that hand), then chains his blows into
   combinations. He reads you: a miss of yours is punished, a guard held too long is grabbed, a heavy blow being wound
   up is cut short, and distance is closed with a walk, a lunge or (in the air) a dash. He blocks more as the fight goes
   on, parries now and then, mirrors you in the first squall, and later feints. Two or three of your blows landing
   running and he covers up: he guards while you keep pressing, then parries one and comes back at you (you can't
   simply bury him in punches; the Open breaks the cover).
     makeSmithAI({combat, him, you, moves, on, rand}) -> {update(dt), hear(type, e), profile(name), bolt(), stop(), go(),
                                                          busy, plan, name, punish(why), interrupt()}
   punish(why): your Snapping on with a plate up, or the wrong key on it, answered (duel.js; why: 'snaps' or 'plate'):
   at once, mostly one of his flashy moves (PUNISH_FLASHY), unblockable (him.unblockable while it's thrown); heard
   as 'punish' {f, move, why}.
   update(dt): each frame, before combat.update. hear(type, e): every combat event (whoever owns combat's `on` passes
   them on). profile(name): how he fights in each part of the film (PROFILES). bolt(): lightning has struck; in the
   crater it sets off a raging flurry that goes through a guard. stop() / go(): a chapter takes him over for a set piece,
   then hands him back. on(type, e) hears 'tell' {f, move, limb, height, dur, feint, long}; him.tell is the tell showing
   now. A long attack (moves.js's `long`, his flashy moves: spinning and jumping kicks, sweeps, takedowns, throws, the
   heavy blows) is wound up quickly (WIND), started late enough that its blow lands on a beat, then thrown from where
   its swing starts (its wind-up left out). attack(names): he throws these next, in order (a chapter's script, or a test).
   script(steps): his part of a scene, in the film's order. {attack:[moves], gap}: a combination (cut short, the rest
   of it once he's ready again); {defend:seconds}: he guards while you press, and the seconds only run while you do
   (left alone, he comes at you with his own combinations until you press). on('scripted', {f, move}) as each of the
   script's blows is thrown, on('script_done') at the end. While a script runs he counters, trades and grabs nothing
   (and a bolt doesn't set off his flurry).
   His loop on you: he chooses as you do (him.cats): when his long attack has opened you, or his choice has left you
   off balance, spun round or in the air, he follows at once with the strong next (Drive, Turn, Lift, Floor),
   unless you dodge out of it.
   rate (each profile's: one on one, him.quick set by the duel): how many times as often as his first (the squall's,
   1) his attacks come, each blow at its own speed: slow at the start, quicker stage by stage. Quickened, a blow no
   longer waits for its beat: what the beat would have had him hold, he holds that much shorter (never less than
   MIN_TOLD before its window).
   hold (set by the brawl's director): he's waiting his turn: no attack of his own, kept 3 to 5 m off, circling (he
   still guards, and finishes a combination he's begun). */
import { RULES, MOVE_SET } from "./combat.js";
import { makeAutoBlock } from "./blocks.js";
import { mainHit } from "./moves.js";
import { beatAfter } from "./beat.js";

const COVER = [2, 3],
  COVER_FOR = [0.7, 1.2]; // blows landing running before he covers up; how long before he parries out of it
const SPEED = 1; // his blows play at this much their own speed (the film's: combat.js's attackSpeed)
// his rate: about four attacks a second, one on every beat (beat.js: every 0.25 s). An ordinary blow waits for nothing but
// the next beat it can land on, and a combination's end leads straight into the next
const WIND = 0.35; // seconds: a long attack's wind-up
const WIDE = 0.5,
  LONG_WEIGHT = 2,
  VARY = 0.5; // his picks: the share from your whole move set, how much more often a long (flashy) one; his scripts: the share of quick blows varied
const PUNISH_FLASHY = 0.8; // the share of his punishments that are flashy moves
const SCRIPT_PATIENCE = 4; // seconds (his): a scripted attack he's kept from that long counts as thrown (timeHeld)
const MIN_TOLD = 0.12; // seconds: the least between his tell showing and its blow's window (at four a second)
const SPACE = 1.4; // metres: how far off he stands to begin an attack (his tell settles him in to his reach)
// his choices on you: a plan's step by name, the action that makes it (combat.js picks the move), and the move its
// tell is read from; and which he follows each of your states with
const CHOICE = {
  drive: { act: "drive", as: "teep" },
  turn: { act: "turn", as: "kick_round" },
  lift: { act: "lift", as: "uppercut" },
  floor: { act: "floor", as: "sweep" },
};
const FOLLOW = { open: "drive", off: "turn", spun: "lift", air: "floor" };

// rate: how many times as often as his first his attacks come, one on one (the squall 1, then quicker stage by stage);
// tell: seconds he holds the tell before the move starts (the move's own wind-up comes on top); block: his chance to
// guard a blow, at the start of the fight and at its end; heavy: to guard a heavy blow; interrupt: to cut your wind-up short; combo: blows in a combination; gap: seconds between them;
// range: how close he gets before a punch (kicks reach a little further; his blows on the beat land from up to 0.3 m
// past their reach, so he stands off: never hugging); walk, lunge, dash: m/s
export const PROFILES = {
  squall: {
    rate: 1,
    tell: 0.16,
    block: [0.3, 0.4],
    heavy: 0.65,
    interrupt: 0.3,
    parry: 0.08,
    counter: 0.75,
    mirror: 0.35,
    feint: 0,
    combo: [2, 4],
    gap: [0.45, 1],
    grabAfter: 0.7,
    grab: 0.6,
    range: 1.2,
    walk: 2.4,
    lunge: 7,
    dash: 0,
    dive: false,
    rage: false,
    moves: {
      jab: 3,
      cross: 3,
      hook_l: 2,
      hook_r: 2,
      uppercut: 1,
      elbow: 1,
      kick_round: 1,
      kick_front: 1,
      knee: 0.6,
      kick_spin_heel: 0.5,
      sweep: 0.3,
    },
  },
  air: {
    rate: 1.15,
    tell: 0.14,
    block: [0.5, 0.6],
    heavy: 0.6,
    interrupt: 0.6,
    parry: 0.12,
    counter: 0.8,
    mirror: 0.12,
    feint: 0.12,
    combo: [3, 5],
    gap: [0.25, 0.6],
    grabAfter: 0.6,
    grab: 0.7,
    range: 1.25,
    walk: 3,
    lunge: 8,
    dash: 13,
    dive: false,
    rage: false,
    moves: {
      jab: 2,
      cross: 3,
      hook_l: 2,
      hook_r: 2,
      uppercut: 2,
      palm: 1,
      kick_round: 2,
      kick_jump_spin: 1,
      knee: 1,
    },
  },
  building: {
    rate: 1.3,
    tell: 0.18,
    block: [0.4, 0.55],
    heavy: 0.55,
    interrupt: 0.6,
    parry: 0.1,
    counter: 0.75,
    mirror: 0.08,
    feint: 0.15,
    combo: [3, 6],
    gap: [0.35, 0.8],
    grabAfter: 0.5,
    grab: 0.8,
    range: 1.2,
    walk: 2.6,
    lunge: 8,
    dash: 0,
    dive: false,
    rage: false,
    moves: {
      hook_l: 3,
      hook_r: 3,
      cross: 2,
      elbow: 2,
      knee: 2,
      palm: 2,
      heavy_hit: 1,
      kick_body: 2,
      kick_spin_heel: 1,
    },
  },
  sky: {
    rate: 1.45,
    tell: 0.15,
    block: [0.45, 0.6],
    heavy: 0.55,
    interrupt: 0.6,
    parry: 0.14,
    counter: 0.8,
    mirror: 0,
    feint: 0.2,
    combo: [2, 4],
    gap: [0.3, 0.7],
    grabAfter: 0.6,
    grab: 0.6,
    range: 1.25,
    walk: 3,
    lunge: 8,
    dash: 15,
    dive: true,
    rage: false,
    moves: {
      uppercut: 3,
      palm: 3,
      heavy_hit: 2,
      hook_r: 2,
      cross: 2,
      kick_jump_spin: 1,
      kick_round: 1,
      kick_axe: 0.5,
    },
  },
  // the brawl's Smiths: ordinary ones, quick to come in, slow to guard
  brawl: {
    rate: 1,
    tell: 0.16,
    block: [0.15, 0.25],
    heavy: 0.4,
    interrupt: 0.2,
    parry: 0.03,
    counter: 0.5,
    mirror: 0,
    feint: 0,
    combo: [1, 3],
    gap: [0.5, 1.2],
    grabAfter: 0.9,
    grab: 0.4,
    range: 1.2,
    walk: 2.6,
    lunge: 7,
    dash: 0,
    dive: false,
    rage: false,
    moves: {
      jab: 3,
      cross: 3,
      hook_l: 2,
      hook_r: 2,
      kick_front: 1,
      knee: 1,
      elbow: 1,
      kick_round: 0.5,
    },
  },
  crater: {
    rate: 1.6,
    tell: 0.06,
    block: [0.2, 0.3],
    heavy: 0.3,
    interrupt: 0.7,
    parry: 0.05,
    counter: 0.85,
    mirror: 0,
    feint: 0.1,
    combo: [4, 7],
    gap: [0.2, 0.5],
    grabAfter: 0.5,
    grab: 0.5,
    range: 1.2,
    walk: 3.2,
    lunge: 9,
    dash: 0,
    dive: false,
    rage: true,
    moves: {
      jab: 2,
      cross: 3,
      hook_l: 3,
      hook_r: 3,
      uppercut: 2,
      palm: 2,
      elbow: 2,
      knee: 2,
      kick_round: 1,
      kick_spin_heel: 0.6,
    },
  },
};
const OPP = { hL: "hR", hR: "hL", fL: "fR", fR: "fL" };

export function makeSmithAI({
  combat,
  him,
  you,
  moves,
  on = () => {},
  rand = Math.random,
}) {
  const def = (n) => moves.def(CHOICE[n] ? CHOICE[n].as : n),
    first = (d) => d && d.hits && d.hits[0];
  const between = ([a, b]) => a + (b - a) * rand(),
    count = ([a, b]) => a + Math.floor(rand() * (b - a + 1));
  let P = PROFILES.squall,
    name = "squall",
    t = 0,
    age = 0,
    plan = null,
    gap = 0.6,
    guardFor = 0,
    grabAt = 0,
    guard = null,
    off = false;
  him.attackSpeed = SPEED;
  let circle = 1,
    circleT = 0,
    lungeCD = 0,
    last = null,
    script = null,
    pressAt = -1e9;
  let streak = 0,
    lastHitAt = -9,
    coverAt = COVER[0],
    coverDue = false,
    held = false;
  const dir = { x: 0, y: 0, z: 0 };
  him.cats = true;
  him.stepIn = true; // (he chooses as you do, his choices stepping him in: his loop on you)

  // where you are from him: the distance (in the air, through the air) and the way
  function toYou() {
    const air = him.flying && you.air,
      dx = you.pos.x - him.pos.x,
      dy = air ? you.pos.y - him.pos.y : 0,
      dz = you.pos.z - him.pos.z;
    const d = Math.hypot(dx, dy, dz) || 1e-6;
    dir.x = dx / d;
    dir.y = dy / d;
    dir.z = dz / d;
    return d;
  }
  function face(rate) {
    let k = Math.atan2(you.pos.x - him.pos.x, you.pos.z - him.pos.z) - him.yaw;
    k = Math.atan2(Math.sin(k), Math.cos(k));
    him.yaw += Math.sign(k) * Math.min(Math.abs(k), rate);
  }
  function go(speed) {
    if (him.flying) {
      him.vel.x = dir.x * speed;
      him.vel.y = dir.y * speed;
      him.vel.z = dir.z * speed;
    } else {
      him.vel.x = dir.x * speed;
      him.vel.z = dir.z * speed;
    }
  }
  const reach = (n) =>
    n === "grab"
      ? RULES.grab - 0.25
      : P.range + (def(n)?.kind === "kick" ? 0.25 : 0);
  // a blow from his profile's mix, by weight (only the ones he has, and not the same one twice running)
  him.blocks = makeAutoBlock({ moves, rand }); // (his blocks: yours, kung fu, the kind that fits the blow)
  const wide = () => {
    const ms = MOVE_SET.all.filter((n) => first(def(n))),
      w = ms.map((n) => (def(n).long ? LONG_WEIGHT : 1));
    let r = rand() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < ms.length; i++) {
      r -= w[i];
      if (r <= 0) return ms[i];
    }
    return ms[0];
  };
  // a step of his film's script, as the film has it, or (a quick blow, now and then) another quick blow: the outline stays
  const vary = (n) => {
    if (!MOVE_SET.snap.includes(n) || rand() >= VARY) return n;
    const q = MOVE_SET.snap.filter((m) => first(def(m)));
    return q[Math.floor(rand() * q.length)] || n;
  };
  function pick() {
    if (rand() < WIDE) return wide(); // (half the time anything of yours, the long ones more often)
    const ms = Object.entries(P.moves).filter(
      ([n]) => first(def(n)) && n !== last,
    );
    let r = rand() * ms.reduce((s, [, w]) => s + w, 0);
    for (const [n, w] of ms) {
      r -= w;
      if (r <= 0) return n;
    }
    return ms.length ? ms[ms.length - 1][0] : "jab";
  }
  const picks = (n) => {
    const out = [];
    for (let i = 0; i < n; i++) {
      const m = pick();
      out.push(m);
      last = m;
    }
    return out;
  };
  const blockChance = () =>
    P.block[0] + (P.block[1] - P.block[0]) * Math.min(1, age / 120);
  const rate = () => (him.quick ? P.rate || 1 : 1); // (his stage's, one on one: the duel quickens him)
  const can = () =>
    !off &&
    him.down <= 0 &&
    him.thrown <= 0 &&
    him.stun <= 0 &&
    you.down <= 0 &&
    you.thrown <= 0;
  // what he punishes you with: one of his flashy moves (moves.js's `long`), PUNISH_FLASHY of the time; else any blow of
  // his that isn't a Snap
  const punishments = () => {
    const ms = MOVE_SET.all.filter(
        (n) => !MOVE_SET.snap.includes(n) && first(def(n)),
      ),
      flashy = ms.filter((n) => def(n).long);
    return flashy.length && rand() < PUNISH_FLASHY ? flashy : ms;
  };
  const punishing = () => !!plan && plan.kind === "punish"; // (his punishment under way: nothing you do stops it short of a dodge)

  // a plan: what he's about to do. approach -> tell -> strike, then the next blow's tell, and so on
  function begin(kind, steps, { tell: tellFor = P.tell, feint = false } = {}) {
    plan = {
      kind,
      steps,
      i: 0,
      phase: "approach",
      at: t,
      dur: tellFor,
      feint,
      since: t,
    };
  }
  // his move stopped short (your blow, or the duel's): a long blow stopped in its telling is spent, so a script
  // goes on past it (runScript)
  function stopShort(next) {
    plan.stopped = plan.phase === "tell" && !!(plan.told && plan.told.long);
    end(next);
  }
  function end(next = 0) {
    plan = null;
    him.tell = null;
    him.unblockable = false;
    gap = next;
    if (him.rage) {
      him.rage = false;
    }
  }
  function tell(limbOverride = null) {
    const n = plan.steps[plan.i];
    plan.choice =
      CHOICE[n] && !limbOverride ? combat.choice(him, CHOICE[n].act) : null; // (a category: its move picked now, so its blow can be put on the beat)
    const pd = plan.choice && plan.choice.pick && moves.def(plan.choice.pick),
      d = pd && pd.hits && pd.hits.length ? pd : def(n),
      m = mainHit(d),
      h = m ? m.h : first(d),
      long =
        !limbOverride &&
        plan.kind !== "punish" &&
        (n === "grab" || !!(d && d.long)); // (his punishment: no wind-up)   // (a throw picked has no blow to time: its tell is the category's own)
    const limb = limbOverride || (n === "grab" ? "hR" : h.limb),
      height = n === "grab" ? "mid" : h.height;
    plan.phase = "tell";
    plan.at = t;
    const least = long ? WIND : limbOverride ? P.tell + 0.1 : 0.001; // (ordinary: the next beat it can land on)
    // its blow lands on a beat (beat.js): the tell lasts at least `least`, then to the strike that puts the blow on the next one
    if (long && plan.choice && pd === d) plan.choice.at = m.from; // (a long one picked plays from its swing's start too)
    plan.lead =
      m && d
        ? (m.land - (long ? m.from : 0)) /
          ((d.speed || 1) * (him.attackSpeed || 1))
        : 0; // (fight seconds from the strike to its blow; a long one plays from its swing's start)
    const opens =
      m && d
        ? (m.h.t0 - (long ? m.from : 0)) /
          ((d.speed || 1) * (him.attackSpeed || 1))
        : 0; // (fight seconds from the strike to its blow's window opening)
    const told = long ? least : Math.max(least, MIN_TOLD - opens); // (every blow told at least MIN_TOLD before its window opens)
    plan.strikeAt = beatAfter(combat.clock.t, told + plan.lead) - plan.lead;
    const k = rate();
    if (k > 1) {
      // quickened: off the beat, the whole of it (held, then thrown to its last blow) 1/k as long, held at least `told`
      const waited = plan.strikeAt - combat.clock.t,
        last = d && d.hits && d.hits.length ? d.hits[d.hits.length - 1].t1 : 0,
        thrown =
          (last - (long && m ? m.from : 0)) /
          ((d && d.speed ? d.speed : 1) * (him.attackSpeed || 1));
      plan.strikeAt =
        combat.clock.t + Math.max(told, (waited + thrown) / k - thrown);
    }
    plan.dur = plan.strikeAt - combat.clock.t;
    plan.beatHit = m && d ? { move: d.name, i: d.hits.indexOf(m.h) } : null; // (of a move with more than one blow, the one on the beat)
    // the tell: what the beat leaves over, he holds (squared up, settling in) before the strike
    plan.told = {
      move: limbOverride ? null : (plan.choice && plan.choice.pick) || n,
      limb: n === "grab" && !limbOverride ? "both" : limb,
      height,
      feint: !!limbOverride,
      long,
      first: plan.i === 0 || !!limbOverride,
    };
    plan.tellAt = combat.clock.t;
    him.tell = null;
    if (combat.clock.t >= plan.tellAt - 0.01) announce();
  }
  // the tell shown: him.tell, heard as 'tell', and read off his whole body if it's the first of a combination (the
  // shoulders turning, the weight going back)
  function announce() {
    const o = plan.told;
    plan.tellAt = null;
    plan.dur = plan.strikeAt - combat.clock.t;
    him.tell = {
      move: o.move,
      limb: o.limb,
      height: o.height,
      at: t,
      dur: plan.dur,
      feint: o.feint,
      long: o.long,
    };
    on("tell", {
      f: him.id,
      move: o.move,
      limb: o.limb,
      height: o.height,
      dur: plan.dur,
      feint: o.feint,
      long: o.long,
    });
    if (o.first && combat.free(him) && def("tell_" + o.limb) && !him.flying)
      combat.start(him, "tell_" + o.limb);
  }
  function strike() {
    const n = plan.steps[plan.i],
      d = def(n);
    if (CHOICE[n]) combat.act(him, CHOICE[n].act, plan.choice);
    else if (n === "grab") combat.act(him, "grab");
    else if (plan.kind === "punish")
      combat.start(him, n); // (out of whatever he's in, from its start: no wind-up)
    else if (d && d.long && combat.free(him))
      combat.start(him, n, { at: mainHit(d).from }); // from where its swing starts (past its wind-up)
    else combat.act(him, "move:" + n);
    plan.phase = "strike";
    plan.move = him.move;
    him.tell = null;
    him.unblockable = plan.kind === "punish";
    him.lunge = 0;
    him.beatHit = plan.beatHit; // (his blow keeps to the beat: no waiting on the step in, and only the blow on it lands)
    if (him.move && plan.beatHit && him.move.name === plan.beatHit.move)
      him.t +=
        Math.max(0, combat.clock.t - plan.strikeAt) *
        (him.move.speed || 1) *
        (him.attackSpeed || 1); // (a frame late: made up)
    if (plan.script) on("scripted", { f: him.id, move: n });
  }
  function holdGuard(d, parry) {
    guard = { d, parry, since: t };
    if (!parry) combat.act(him, "guard_on");
  }
  function dropGuard() {
    if (!guard) return;
    if (guard.cover) gap = Math.min(gap, 0.25);
    guard = null;
    if (him.guard) combat.act(him, "guard_off");
  } // (out of a cover-up he comes at you)
  function cover() {
    coverDue = false;
    if (plan) end(0);
    dropGuard();
    him.stun = 0;
    combat.act(him, "guard_on");
    combat.start(him, him.air ? "air_guard" : "block_high");
    guard = { cover: true, since: t, for: between(COVER_FOR) };
  }

  function update(dt) {
    if (combat.clock.stop > 0) return;
    const k =
        (combat.clock.focus
          ? combat.clock.focusBy === him
            ? RULES.bullet.you
            : RULES.bullet.smith
          : 1) * (him.scale ?? 1),
      sdt = dt * k;
    t += sdt;
    age += sdt;
    lungeCD -= sdt;
    if (off) return;
    timeDefence(sdt); // (every frame: your pressing counts whatever he's in, a punishment, a stagger, down)
    timeHeld(sdt); // (every frame: a scripted step he's kept from, its patience running out)
    if (him.holding) return; // (he's got you: he holds on while the others hit)
    if (him.down > 0 || him.thrown > 0) {
      if (plan) end(0.4);
      dropGuard();
      coverDue = false;
      return;
    }
    if (coverDue && !him.state && !punishing()) cover(); // (not while he's open, or in a state your choices put him in, or punishing you)
    if (him.stun > 0 && !punishing()) {
      if (plan) end(0.3);
      return;
    } // (his punishment goes through whatever you land)
    const d = toYou();
    face((plan && plan.phase === "strike" ? 4 : 10) * sdt);
    // flying when you fly (in the parts of the film he can)
    if ((P.dash || P.dive) && you.air && you.flying && !him.flying) {
      him.air = true;
      him.flying = true;
      him.vel.y += 3;
    }
    if (him.flying && !you.air && !P.dive) him.flying = false;

    // his guard: held while your blow lasts (a parry: raised just before it lands)
    // covering up: held while you press; a while of it and he parries your next blow (stop, and he lets it down)
    if (guard && guard.cover) {
      const m = you.move,
        h = first(m);
      if (t - pressAt > 0.45 || t - guard.since > 3) dropGuard();
      else if (
        t - guard.since > guard.for &&
        h &&
        you.t < h.t0 - 0.1 * (m.speed || 1)
      ) {
        guard = null;
        if (him.guard) combat.act(him, "guard_off");
        holdGuard(m, true);
      }
    } else if (guard) {
      const gd = guard.d,
        h = first(gd);
      if (
        guard.parry &&
        !him.guard &&
        you.move === gd &&
        you.t >= h.t0 - 0.1 * (gd.speed || 1)
      )
        combat.act(him, "guard_on");
      // (braced for a heavy blow: through the wind-up and the blow itself)
      const over = guard.wind
        ? !["heavy_wind", "heavy_hit", "cannon_wind", "cannon_hit"].includes(
            you.move?.name,
          ) ||
          (you.move === gd && you.t > gd.hits[gd.hits.length - 1].t1 + 0.05)
        : you.move !== gd || you.t > gd.hits[gd.hits.length - 1].t1 + 0.05;
      if (over || t - guard.since > (guard.wind ? 2.5 : 1.5)) dropGuard();
    }
    // how long you've been hiding behind your guard
    if (you.guard) {
      guardFor += sdt;
    } else {
      guardFor = 0;
      grabAt = P.grabAfter;
    }

    if (plan) {
      const n = plan.steps[plan.i];
      if (plan.phase === "approach") {
        if (d > Math.max(reach(n), SPACE) && plan.kind !== "chase") {
          // (following you up, his choice steps him in itself; otherwise he comes to SPACE, and his wind-up takes him in)
          if (t - plan.since > 2.5) return end(0.3);
          const dash =
            P.dash && (him.flying || d > 2.5)
              ? P.dash * (plan.kind === "dive" ? 1.2 : 1)
              : 0;
          if (dash) {
            go(dash, sdt);
            if (
              plan.kind === "dive" &&
              combat.free(him) &&
              him.move?.name !== "fly_dive" &&
              def("fly_dive")
            )
              combat.start(him, "fly_dive");
          } else if (!him.air && d > reach(n) + 0.8 && d < 4 && lungeCD <= 0) {
            go(P.lunge, sdt);
            lungeCD = 1;
          } else if (!him.air && combat.free(him))
            go(Math.max(him.vel.length(), P.walk), sdt);
          return;
        }
        if (him.flying) him.vel.multiplyScalar(0.3);
        if (plan.feint) tell(OPP[first(def(n))?.limb] || "hL");
        else tell();
        return;
      }
      if (plan.phase === "tell") {
        if (d > reach(n) + 0.6 && !plan.chained && plan.kind !== "chase") {
          plan.phase = "approach";
          plan.since = t;
          him.tell = null;
          return;
        }
        // his own blows carry him in: he settles back to where the next one reaches (but not while winding up a long one: he holds there)
        if (!him.air && n !== "grab" && !(him.tell && him.tell.long)) {
          const s = Math.max(-2.5, Math.min(2.5, (d - (reach(n) - 0.05)) * 6));
          him.vel.x = dir.x * s;
          him.vel.z = dir.z * s;
        }
        if (plan.tellAt != null) {
          if (combat.clock.t >= plan.tellAt) announce();
          return;
        }
        if (
          combat.clock.t < plan.strikeAt ||
          (!combat.free(him) && !punishing())
        )
          return; // (his punishment: at once, whatever your blows have him in)
        if (combat.clock.t > plan.strikeAt + 0.03 && rate() <= 1) {
          plan.strikeAt = beatAfter(combat.clock.t, plan.lead) - plan.lead;
          return;
        } // (held up past it: the beat after; quickened, no beat to wait for: thrown now)
        if (him.tell && him.tell.feint) {
          plan.feint = false;
          plan.dur = P.tell;
          tell();
          return;
        } // the feint: the other hand's the real one
        strike();
        return;
      }
      // strike: when this blow is spent, tell the next (or the combination's over)
      if (him.move !== plan.move) return end(0.3); // knocked out of it
      const md = plan.move,
        lastHit =
          md && md.hits && md.hits.length ? md.hits[md.hits.length - 1].t1 : 0;
      if (him.t <= lastHit && combat.busy(him)) return;
      if (held && plan.kind !== "chase") return end(0.6); // (his turn's over)
      if (
        plan.i + 1 >= plan.steps.length ||
        d > reach(plan.steps[plan.i + 1]) + 0.5
      )
        return end();
      plan.i++;
      plan.chained = true;
      plan.dur = P.tell;
      tell();
      return;
    }

    // between combinations: keep your distance, circle, read you
    if (held) {
      // (waiting his turn: 3 to 5 m off, circling, whatever you're doing)
      if (!combat.free(him) || guard) return;
      circleT -= sdt;
      if (circleT <= 0) {
        circle = rand() < 0.5 ? -1 : 1;
        circleT = 1.5 + rand() * 1.5;
      }
      if (d > 4.8) go(P.walk, sdt);
      else if (d < 3.2) go(-2.2, sdt);
      else if (!him.air) {
        him.vel.x = dir.z * 1.1 * circle;
        him.vel.z = -dir.x * 1.1 * circle;
      }
      return;
    }
    if (you.down > 0 || you.thrown > 0) {
      if (!him.air && combat.free(him) && d > 2) go(P.walk * 0.5, sdt);
      return;
    }
    if (script && runScript(sdt)) return;
    if (!script && !held && you.guard && guardFor >= grabAt && can()) {
      grabAt = guardFor + 1.2;
      if (rand() < P.grab) {
        begin("grab", ["grab"], { tell: Math.max(0.2, P.tell) });
        return;
      }
    }
    gap -= sdt;
    if (!script && !held && gap <= 0 && can()) {
      if (P.dive && him.flying && him.pos.y > you.pos.y + 2.5)
        begin("dive", picks(1), { tell: P.tell });
      else
        begin("combo", picks(count(P.combo)), {
          tell: P.tell,
          feint: rand() < P.feint,
        });
      return;
    }
    if (!combat.free(him) || guard) return;
    circleT -= sdt;
    if (circleT <= 0) {
      circle = rand() < 0.5 ? -1 : 1;
      circleT = 1.5 + rand() * 1.5;
    }
    if (d > 1.65)
      go(P.walk, sdt); // (between attacks, about 1.4 m off: he steps in to strike, and back out)
    else if (d < 1.25) go(-1.6, sdt);
    else if (!him.air) {
      him.vel.x = dir.z * 0.9 * circle;
      him.vel.z = -dir.x * 0.9 * circle;
    }
  }

  // a defending step of the script: its seconds run while you press, whatever he's doing (it's your pressing that's
  // timed, not his idling); how long you've left him alone
  function timeDefence(sdt) {
    const st = script && script.steps[script.i];
    if (!st || !st.defend) return;
    const pressing = t - pressAt < 0.8;
    st.left = (st.left ?? st.defend) - (pressing ? sdt : 0);
    st.idle = pressing ? 0 : (st.idle || 0) + sdt;
  }
  // the scene's script, between his combinations: true when he's begun one
  // a scripted attack he's kept from throwing (staggered, thrown, down, again and again: you pressing him well), for
  // SCRIPT_PATIENCE seconds in all: counted as thrown and the script goes on (heard as 'scripted', skipped), so the
  // film's part moves on however well you fight
  function timeHeld(sdt) {
    const st = script && script.steps[script.i];
    if (!st || !st.attack) return;
    // (his combination for it telling or striking: not held; still closing in on you, or one you've stopped, gone
    // till runScript clears it once he's free: held all that time)
    if (st.plan ? st.plan === plan && plan.phase !== "approach" : can()) return;
    st.held = (st.held || 0) + sdt;
    if (st.held < SCRIPT_PATIENCE) return;
    if (st.plan) settle(st); // (what of its combination he did throw, counted once)
    st.attack.forEach((move) =>
      on("scripted", { f: him.id, move, skipped: true }),
    );
    script.i++;
    gap = st.gap ?? 0.35;
    if (!script.steps[script.i]) {
      script = null;
      on("script_done", { f: him.id });
    } // (its last: done now, whatever he's in)
  }
  // a combination of the script's over (thrown, or stopped): its step keeps only the blows still to come (a long
  // blow you stopped is spent: heard as 'scripted', stopped)
  function settle(st) {
    const p = st.plan,
      n = p.i + (p.phase === "strike" || p.stopped ? 1 : 0);
    st.plan = null;
    st.attack = st.attack.slice(n);
    if (p.stopped)
      on("scripted", { f: him.id, move: p.steps[p.i], stopped: true });
  }
  function runScript(sdt) {
    const st = script.steps[script.i];
    if (!st) {
      script = null;
      on("script_done", { f: him.id });
      return false;
    }
    if (st.attack) {
      if (st.plan) {
        // (the combination's over: all of it thrown, or the rest of it next)
        settle(st);
        if (!st.attack.length) {
          script.i++;
          gap = st.gap ?? 0.35;
        } else gap = 0.4;
        return false;
      }
      if ((gap -= sdt) > 0 || !can()) return false;
      begin("combo", st.attack.map(vary));
      plan.script = true;
      st.plan = plan;
      return true;
    }
    // defending (its seconds counted by timeDefence()): spent, the next step; left alone a while, he comes at you
    if (st.left <= 0) {
      script.i++;
      gap = 0.3;
      return false;
    }
    if (st.idle > 1.6 && can()) {
      st.idle = 0;
      begin("combo", picks(count(P.combo)), { tell: P.tell });
      return true;
    }
    return false;
  }

  function hear(type, e) {
    if (off) return;
    if (type === "start" && e.f === you.id) {
      const d = def(e.move);
      if (e.move === "heavy_wind" || e.move === "cannon_wind") {
        // winding up: cut it short, or brace for it
        if (plan && (plan.phase === "strike" || punishing())) return;
        if (can() && !held && rand() < P.interrupt) {
          dropGuard();
          if (plan) end(0);
          begin("counter", picks(1));
        } else if (rand() < P.heavy) {
          if (plan) end(0.4);
          guard = { d: def("heavy_hit"), wind: true, since: t };
          combat.act(him, "guard_on");
        } else if (!plan) {
          toYou();
          go(-3.5, 0);
        }
        return;
      }
      if (!first(d)) return;
      pressAt = t;
      if (
        plan &&
        plan.phase === "tell" &&
        !plan.chained &&
        !(plan.told && plan.told.long) &&
        !punishing() &&
        rand() < blockChance() * 0.5
      ) {
        end(0.2);
      } // (a long one he sees through: only a blow that lands stops it)
      if (plan || guard || him.stun > 0 || him.down > 0) return;
      const r = rand(),
        defending =
          script && script.steps[script.i] && script.steps[script.i].defend,
        block = defending ? 0.85 : blockChance();
      if (r < P.parry) holdGuard(d, true);
      else if (
        r <
        P.parry + (e.move === "heavy_hit" ? Math.max(P.heavy, block) : block)
      )
        holdGuard(d, false); // (a heavy blow coming: he'd rather guard it)
      else if (!script && !held && rand() < P.mirror && can()) {
        const same =
          first(def(e.move)) && P.moves[e.move] !== undefined ? e.move : pick();
        begin("trade", [same, pick()]);
      }
      return;
    }
    if (type === "whiff" && e.f === you.id) {
      if (
        script ||
        held ||
        him.stun > 0 ||
        him.down > 0 ||
        (plan && plan.phase === "strike") ||
        punishing()
      )
        return;
      if (rand() < P.counter) {
        dropGuard();
        if (plan) end(0);
        begin("counter", picks(rand() < 0.5 ? 1 : 2));
      }
      return;
    }
    // his loop on you: a state of yours he's put you in, and he follows it
    if (type === "state" && e.f === you.id && e.from === him.id) {
      const next = FOLLOW[e.name];
      if (next && !held) {
        if (plan) end(0);
        dropGuard();
        begin("chase", [next], { tell: Math.min(P.tell, 0.12) });
      }
      return;
    }
    if (type === "parry" && e.f === him.id) {
      dropGuard();
      if (plan) end(0);
      if (script) gap = 0;
      else if (!held)
        begin("counter", picks(2), { tell: Math.min(P.tell, 0.14) });
      return;
    }
    if (
      (type === "hit" || type === "guard_break" || type === "open") &&
      e.to === him.id
    ) {
      if (plan && !punishing()) stopShort(0.35);
      dropGuard();
      if (type !== "hit") {
        streak = 0;
        coverDue = false;
        return;
      }
      streak = t - lastHitAt < 1.2 ? streak + 1 : 1;
      lastHitAt = t;
      if (streak >= coverAt) {
        streak = 0;
        coverAt = count(COVER);
        coverDue = true;
      }
      return;
    }
    if (
      (type === "perfect_dodge" && e.f === you.id) ||
      ((type === "thrown" || type === "down") && e.f === him.id)
    ) {
      if (plan) end(0.5);
      dropGuard();
    }
  }

  return {
    update,
    hear,
    profile(n) {
      if (!PROFILES[n]) return;
      P = PROFILES[n];
      name = n;
      if (plan) end(0.4);
      dropGuard();
    },
    attack(names) {
      if (off || !names.length) return;
      if (plan) end(0);
      dropGuard();
      begin("combo", names.slice());
    },
    script(steps) {
      script = {
        steps: steps.map((s) => ({
          ...s,
          attack: s.attack && s.attack.slice(),
        })),
        i: 0,
      };
      if (plan) end(0.4);
      dropGuard();
      gap = 0.4;
    },
    get scripted() {
      return !!script;
    },
    interrupt() {
      if (off) return;
      if (plan) stopShort(0.6);
      dropGuard();
    }, // (his move stopped short: your counter, duel.js)
    punish(why = "snaps") {
      if (off) return;
      const ms = punishments();
      if (!ms.length) return;
      if (plan) end(0);
      dropGuard();
      him.stun = 0;
      const m = ms[Math.floor(rand() * ms.length)];
      begin("punish", [m], { tell: 0.1 });
      on("punish", { f: him.id, move: m, why });
    },
    set hold(v) {
      held = !!v;
      if (held && plan && plan.phase !== "strike" && plan.kind !== "chase")
        end(0.6);
    },
    get hold() {
      return held;
    },
    bolt() {
      if (script) return;
      if (!P.rage || !can()) return;
      if (plan) end(0);
      dropGuard();
      begin("flurry", picks(count([4, 6])), { tell: P.tell });
      him.rage = true;
    },
    stop() {
      off = true;
      script = null;
      if (plan) end();
      dropGuard();
      him.tell = null;
    },
    go() {
      off = false;
      gap = 0.5;
    },
    get busy() {
      return !!plan || !!guard;
    },
    get plan() {
      return plan;
    },
    get name() {
      return name;
    },
  };
}
