/* THE FIGHT, the film's first three chapters, in the street (film.js runs them; ctx is its world):
     1 the walk     down the middle of the street between the rows of him; a bolt lights a group of them; he steps out
                    into the road; face to face; his welcome, by your name; your coat opens and you're in your stance
     2 the squall   the first exchange, lightning strobing, water off every blow: a fight of your own, till you've taken
                    all of his health (chapters/health.js); then he steps back among the crowd and the pavements empty into the road: the brawl, in third
                    person (crowd()); then he walks out through the bodies, your view gliding back into your eyes, and
                    the matched punch: both of you at once, time stops, both thrown back down the street; your back
                    flip, and his landing buckles the road
     3 the launch   he crouches and fires himself up through the rain; you jump to meet him; click as you meet: the
                    collision clears the rain in a sphere and blows in the towers' glass
   Each: {name, setup(ctx), play(ctx) -> Promise}. setup puts you both where the chapter starts (it's a checkpoint). */
import { CROWD } from "../brawl.js";
import { markOf } from "./health.js";
const turnTo = (f, p) => Math.atan2(p.x - f.pos.x, p.z - f.pos.z);
const flat = (a, b) => Math.hypot(a.pos.x - b.pos.x, a.pos.z - b.pos.z);
// the collision's wide shot (the films': the shell of shocked rain seen from far down the street): the camera off to the
// side, how high, how far back (m), how long (s), its lens, the fight's pace through it
export const WIDE = {
  side: 8,
  up: 1.5,
  back: 30,
  dur: 1.8,
  fov: 55,
  pace: 0.5,
};

export const walk = {
  name: "the walk",
  setup(c) {
    const { you, him, V, Z0, combat } = c;
    c.free = false;
    c.bars(false);
    c.ai.stop();
    you.at(V(0, 0, Z0 + 15), Math.PI);
    you.pitch = 0;
    him.at(V(-8.5, 0, Z0 - 0.4), Math.PI / 2);
    combat.start(you.fighter, "walk");
    combat.start(him.fighter, "idle");
    c.ST.storm.level(0.35);
  },
  async play(c) {
    const { you, him, V, Z0, combat, moves } = c,
      yf = you.fighter,
      hf = him.fighter;
    let walking = true,
      stepping = false;
    const pace = moves.def("walk").pace || 1.4; // as fast as the walk's feet step, so they don't slide
    // you walk to a few steps short of where he'll stand; he walks out into the middle of the road
    c.tick(() => {
      if (walking) {
        if (yf.pos.z > Z0 + 3.2) yf.vel.set(0, 0, -pace);
        else {
          walking = false;
          yf.vel.set(0, 0, 0);
          combat.start(yf, "stance");
        }
      }
      if (stepping) {
        const d = Math.hypot(hf.pos.x, hf.pos.z - Z0);
        if (d > 0.12) {
          hf.yaw = Math.atan2(-hf.pos.x, Z0 - hf.pos.z);
          hf.vel.set(Math.sin(hf.yaw) * pace, 0, Math.cos(hf.yaw) * pace);
        } else {
          stepping = false;
          hf.vel.set(0, 0, 0);
          combat.start(hf, "idle");
        }
      } else if (!walking) {
        let k = turnTo(hf, yf.pos) - hf.yaw;
        k = Math.atan2(Math.sin(k), Math.cos(k));
        hf.yaw += k * 0.08;
      }
    });
    c.mark("walk");
    const behind = c.shot("walk", { you: yf, dur: 4.5 });
    await c.wait(2.2);
    c.bolt({ at: V(-15.5, 0, Z0 + 3), power: 1.3 });
    c.mark("bolt"); // it lights a group of them on the pavement
    await behind;
    combat.start(hf, "walk");
    stepping = true;
    c.mark("step");
    await c.until(() => !walking && !stepping, { timeout: 12 });
    hf.yaw = turnTo(hf, yf.pos);
    // face to face, the film's exchange (R1 0:40 to 1:05, paraphrased)
    const face = c.shot("face", { a: yf, b: hf, dur: 6.4 });
    c.mark("face");
    await c.wait(0.5);
    c.mark("welcome");
    await c.say(`${c.name}. Welcome back. We missed you.`, { ms: 1000 });
    await c.say("How do you like what I've made of the place?", { ms: 800 });
    await c.say("It ends tonight.", { you: true, ms: 700 });
    await face;
    // your coat opens, and you're in your stance, as he says how it ends
    combat.start(yf, "coat_open");
    combat.start(hf, "stance");
    const over = c.shot("over", { him: hf, you: yf, dur: 3.4 });
    await c.say(
      "I know it does. I've seen it. That's why the rest of me came to watch.",
      { ms: 700 },
    );
    await over;
    combat.start(yf, "stance");
    c.mark("stance");
    await c.wait(0.3);
  },
};

// the copy attempt (B1 2:37): one comes in close and drives his hand into your chest; the black spreads over you; you
// strain (press), or it gives after a while, and it falls away; an open palm into him, and he's one of the first three
async function copyAttempt(c) {
  const { you, V, combat } = c,
    yf = you.fighter,
    B = c.brawl,
    tmp = V(),
    I = you.body.burn;
  const [cp] = B.enter(1, yf.pos);
  if (!cp) return;
  const cpAI = B.aiOf(cp);
  if (cpAI) cpAI.stop();
  const front = () =>
    V(Math.sin(you.yaw), 0, Math.cos(you.yaw)).multiplyScalar(0.75).add(yf.pos);
  const come = c.tick(() => {
    tmp.subVectors(front(), cp.pos).setY(0);
    cp.yaw = turnTo(cp, yf.pos);
    const L = tmp.length();
    if (L > 0.15)
      cp.vel.copy(tmp.normalize().multiplyScalar(Math.min(3, L * 4 + 1)));
    else cp.vel.set(0, 0, 0);
  });
  await c.until(() => flat(cp, yf) < 0.95, { timeout: 6 });
  come();
  cp.vel.set(0, 0, 0);
  cp.yaw = turnTo(cp, yf.pos);
  c.free = false;
  combat.start(cp, "copy_in");
  combat.start(yf, "copied");
  c.mark("copy");
  let t = 0,
    strain = 0;
  const spread = c.tick((dt) => {
    t += dt;
    I.uInk.value = Math.min(0.7, I.uInk.value + dt * 0.14);
    you.body.chest(I.uInkC.value);
  }); // (up to the jaw, as in the film)
  // (a strain is a press, one at most every 0.18 s, once it's begun to spread; five, and you're free)
  let last = -1;
  while (strain < 5 && t < 7) {
    if (
      (await c.input(["punch", "kick", "drive", "turn", "lift", "floor"], {
        timeout: 0.5,
      })) &&
      t > 1.5 &&
      t - last > 0.18
    ) {
      strain++;
      last = t;
      c.shake(0.35);
    }
  }
  spread();
  yf.hp = Math.max(yf.hp, 1);
  c.mark("free"); // (free of it, the group fight starts you whole)
  const fall = c.tick((dt) => {
    I.uInk.value = Math.max(0, I.uInk.value - dt * 1.5);
  });
  combat.start(yf, "palm");
  await c.wait(0.22);
  combat.start(cp, "stumble");
  cp.vel.copy(
    tmp.subVectors(cp.pos, yf.pos).setY(0).normalize().multiplyScalar(4),
  );
  c.shake(0.5);
  await c.wait(0.8);
  fall();
  I.uInk.value = 0;
  if (cpAI) {
    cpAI.profile("brawl");
    cpAI.go();
  }
  c.free = true;
}

// the kick straight up (B1 3:55): once, in the ring of six, when two are down your next blow sends the one it lands on
// straight up past the facades, spinning; he comes back down where he was, and the road cracks under him
async function skyward(c) {
  const { you, V, FX, combat } = c,
    yf = you.fighter,
    B = c.brawl,
    standing = B.standing.length;
  await c.until(() => B.standing.length <= standing - 2);
  yf.skyward = true;
  let who = null;
  c.on("skyward", (e) => {
    who = e.f;
    c.mark("skyward");
    c.shake(0.5);
  });
  c.on("landed", (e) => {
    if (e.f !== who) return;
    const f = combat.fighters.find((g) => g.id === who);
    if (!f) return;
    const p = f.pos.clone();
    FX.dust(V(p.x, 0.1, p.z));
    FX.ring(V(p.x, 0.04, p.z), { flat: true, size: 2.4 });
    FX.gouge(p.clone().add(V(-0.7, 0, 0)), p.clone().add(V(0.7, 0, 0)));
    FX.sparks(V(p.x, 0.1, p.z), V(0, 1, 0), 30);
    c.shake(0.8);
    c.mark("landed");
  });
}

// a lamp post there or gone: its meshes, and its light turned down (never taken out of the scene: a change in how many
// lights there are recompiles every material, a long stall)
const shown = (l, on) => {
  l.group.children.forEach((o) => {
    if (!o.isLight) o.visible = on;
  });
  l.light.intensity = on ? l.base : 0;
};

// the throw, and the pole (B2 1:04 to 1:15): one of them hurls you into the nearest lamp post (our street's wall: the
// towers stand back behind the crowd); the concrete round its foot cracks; you get up, grab it low, wrench that lamp
// out of the road, all of it, and fight on with it (pole.js)
async function wallAndPole(c) {
  const { you, V, combat, FX, ST } = c,
    yf = you.fighter,
    B = c.brawl;
  const at = (l) => l.group.getWorldPosition(V()),
    lamps = ST.lamps.filter((l) => !l.torn && !l.pulled);
  if (!lamps.length) return;
  const lamp = lamps.reduce((a, b) =>
      at(a).distanceTo(yf.pos) <= at(b).distanceTo(yf.pos) ? a : b,
    ),
    lp = at(lamp),
    s = Math.sign(lp.x) || 1;
  B.director.turns = 0;
  c.free = false;
  if (yf.guard) combat.act(yf, "guard_off");
  // thrown: up and across, backwards into it
  const from = yf.pos.clone(),
    to = V(lp.x - s * 0.45, 0, lp.z),
    T = Math.max(0.6, from.distanceTo(to) / 16);
  you.at(yf.pos, Math.atan2(from.x - to.x, from.z - to.z));
  combat.start(yf, "hammer_thrown");
  c.mark("thrown");
  let u = 0;
  const fly = c.tick((dt) => {
    u = Math.min(1, u + dt / T);
    yf.pos.lerpVectors(from, to, u);
    yf.pos.y = Math.sin(u * Math.PI) * 2.2;
    yf.vel.set(0, 0, 0);
    yf.air = u < 1;
  });
  await c.until(() => u >= 1);
  fly();
  // into it: the footing cracks, dust bursts out of it
  yf.pos.y = 0;
  yf.air = false;
  c.shake(1);
  c.mark("wall");
  FX.dust(V(lp.x, 1, lp.z));
  FX.sparks(V(lp.x, 1.2, lp.z), V(-s, 0.4, 0), 50);
  FX.ring(V(lp.x, 0.04, lp.z), { flat: true, size: 2.2 });
  FX.gouge(V(lp.x - 0.6, 0, lp.z - 0.4), V(lp.x + 0.6, 0, lp.z + 0.4));
  combat.start(yf, "knockdown");
  await c.wait(1.1);
  combat.start(yf, "get_up");
  await c.wait(0.9);
  // grabbed low, wrenched out of the road
  you.at(yf.pos, Math.atan2(lp.x - yf.pos.x, lp.z - yf.pos.z));
  combat.start(yf, "land");
  await c.wait(0.35);
  c.shake(0.8);
  FX.dust(V(lp.x, 0.2, lp.z));
  FX.sparks(V(lp.x, 0.3, lp.z), V(0, 1, 0), 40);
  c.pole.wield(lamp); // (its own post, arm and head, in your hands)
  shown(lamp, false);
  lamp.pulled = true;
  you.hold(c.pole);
  combat.start(yf, c.moves.def("pole_twirl") ? "pole_twirl" : "stance");
  c.mark("pole");
  c.hint("pole", true); // (taken up, you twirl it overhead as they close, as in the film)
  await c.wait(0.5);
  B.director.turns = CROWD.turns;
  c.free = true;
}

// the pile-up and the burst (B2 3:03 to 3:22): the last six rush in and pile onto you, a heap of them, the street going
// dark; then it bursts, every one of them flung up and out past the facades, coming down beaten where he lands
async function pile(c) {
  const { you, V, combat, U } = c,
    yf = you.fighter,
    B = c.brawl,
    tmp = V();
  await c.until(() => !B.bodies, { timeout: 3 });
  B.director.turns = 0;
  c.free = false;
  if (yf.guard) combat.act(yf, "guard_off");
  const them = B.enter(6, yf.pos);
  if (!them.length) {
    c.free = true;
    B.director.turns = CROWD.turns;
    return;
  }
  them.forEach((f) => {
    const ai = B.aiOf(f);
    if (ai) ai.stop();
    f.pile = true;
    combat.start(f, "hold_on");
  });
  combat.start(yf, "held");
  c.mark("pile");
  // in from all round and up onto you
  const slot = them.map((f, i) => ({
    a: (i / them.length) * Math.PI * 2,
    r: 0.45 + (i % 2) * 0.22,
    y: (i % 3) * 0.45,
  }));
  let k = 0;
  const heap = c.tick((dt) => {
    k = Math.min(1, k + dt / 1.6);
    them.forEach((f, i) => {
      const s = slot[i];
      tmp.set(
        yf.pos.x + Math.sin(s.a) * s.r,
        s.y * k,
        yf.pos.z + Math.cos(s.a) * s.r,
      );
      f.pos.lerp(tmp, Math.min(1, dt * 4));
      f.vel.set(0, 0, 0);
      f.yaw = turnTo(f, yf.pos);
      f.air = f.pos.y > 0.05;
    });
    U.uDark.value = 0.3 * k;
  });
  await c.wait(2.6);
  c.shake(0.6);
  await c.wait(0.8);
  heap();
  // the burst
  c.mark("burst");
  c.flash(0.7, 500);
  c.shake(1.4);
  U.uDark.value = 0;
  c.push(V(yf.pos.x, 1, yf.pos.z), { r: 16, k: 3 });
  them.forEach((f) => {
    f.pile = false;
    tmp.subVectors(f.pos, yf.pos).setY(0);
    if (tmp.lengthSq() < 1e-4)
      tmp.set(Math.random() - 0.5, 0, Math.random() - 0.5);
    tmp.normalize();
    combat.start(f, "hammer_thrown");
    f.vel.set(tmp.x * 11, 12 + Math.random() * 5, tmp.z * 11);
    f.air = true;
    f.skyward = true;
    f.stun = 4;
  }); // (as the kick straight up: down beaten where he lands)
  combat.start(yf, "stance");
  await c.until(() => them.every((f) => f.out), { timeout: 6 });
  c.free = true;
  B.director.turns = CROWD.turns;
}

// the crowd (Reloaded's brawl, in our street): three, then a ring of six, then the swarm, refilled as they fall (SWARM
// in all); the beaten stay lying in the rain
const STAGES = [3, 6],
  SWARM = 18; // (the swarm: about 12 round you at once, reinforced as they fall)
async function crowd(c) {
  const { you, him, V, combat } = c,
    yf = you.fighter,
    hf = him.fighter,
    B = c.brawl,
    tmp = V();
  c.ai.stop();
  c.free = false;
  if (yf.guard) combat.act(yf, "guard_off");
  // he backs off to the pavement, and he's one of them again
  const to = V(Math.sign(hf.pos.x || 1) * 12, 0, hf.pos.z - 2);
  const away = c.tick(() => {
    tmp.subVectors(to, hf.pos).setY(0);
    if (tmp.length() > 0.3) hf.vel.copy(tmp.normalize().multiplyScalar(2.6));
    hf.yaw = turnTo(hf, yf.pos);
  });
  await c.until(() => Math.hypot(to.x - hf.pos.x, to.z - hf.pos.z) < 0.6, {
    timeout: 5,
  });
  away();
  him.body.root.visible = false;
  hf.alive = false;
  hf.vel.set(0, 0, 0);
  // the brawl
  c.H.cracks(600); // (the glass cracks are your eyes'; the brawl's seen from behind you)
  c.mark("crowd");
  you.view("over");
  yf.crowd = true;
  yf.pressure = 0;
  c.free = true;
  c.hint("crowd", true); // (your view: on whoever comes at you, brawl.js)
  const widen = c.tick(() => {
    const n = B.standing.length;
    you.over({ back: 3.4 + n * 0.25, up: 1.5 + n * 0.14, fov: 60 + n * 1.2 });
  }); // (the ring grows: the view pulls back)
  await copyAttempt(c);
  for (const [i, n] of STAGES.entries()) {
    if (i) await c.until(() => !B.bodies, { timeout: 3 }); // (each wave whole: the last laid down first)
    B.enter(n - B.standing.length, yf.pos);
    if (n === 6) await skyward(c);
    await c.until(() => !B.standing.length);
  }
  c.mark("swarm");
  let sent = 0,
    down = 0,
    poled = false;
  c.on("finished", (e) => {
    if (/^brawl/.test(e.f)) down++;
  }); // (the swarm's own)
  while (sent < SWARM || B.standing.length) {
    if (sent < SWARM && B.bodies < CROWD.max)
      sent += B.enter(
        Math.min(SWARM - sent, CROWD.max - B.bodies),
        yf.pos,
      ).length;
    if (!poled && down >= 3) {
      poled = true;
      await wallAndPole(c);
    } // (three of the swarm down: the throw, and the pole)
    await c.wait(0.4);
  }
  await pile(c);
  await c.until(() => !B.bodies, { timeout: 4 }); // (the last of them laid down)
  widen();
  yf.crowd = false;
  yf.pressure = 0;
  yf.target = null;
  you.hold(null);
  c.mark("cleared"); // (the pole put down)
  // he walks out through the bodies, and your view glides back into your eyes
  const fw = V(Math.sin(you.yaw), 0, Math.cos(you.yaw)),
    at = V().copy(yf.pos).addScaledVector(fw, 14);
  at.x = Math.max(-10, Math.min(10, at.x));
  hf.alive = true;
  hf.pos.copy(at);
  hf.vel.set(0, 0, 0);
  hf.yaw = turnTo(hf, yf.pos);
  him.body.root.visible = true;
  combat.start(hf, "stance");
  c.free = false;
  you.lock(hf);
  you.over({ back: 2.2, up: 0.45, fov: 64 });
  c.mark("walkout");
  const walkOut = c.tick(() => {
    tmp.subVectors(yf.pos, hf.pos).setY(0);
    hf.yaw = Math.atan2(tmp.x, tmp.z);
    if (tmp.length() > 2.2) hf.vel.copy(tmp.normalize().multiplyScalar(1.6));
  });
  const near = () => Math.hypot(yf.pos.x - hf.pos.x, yf.pos.z - hf.pos.z);
  await c.until(() => near() < 5, { timeout: 10 });
  you.view("fp"); // (he's close: your own eyes again)
  await c.until(() => near() < 2.4, { timeout: 6 });
  walkOut();
  hf.vel.set(0, 0, 0);
}

export const squall = {
  name: "the squall",
  setup(c) {
    const { you, him, V, Z0 } = c;
    you.at(V(0, 0, Z0 + 2.4), Math.PI);
    him.at(V(0, 0, Z0), 0);
    c.crowd.restore(); // (starting again: the crowd back on the pavements, no one lying in the road, the lamp post back)
    c.pole.restore();
    c.ST.lamps.forEach((l) => {
      if (l.pulled) {
        l.pulled = false;
        shown(l, true);
      }
    });
    c.free = true;
    c.bars(true);
    c.ai.profile("squall");
    c.ai.go();
    you.lock(him.fighter);
    c.ST.storm.level(1);
  },
  async play(c) {
    const { you, him, V, combat, FX, rings } = c,
      yf = you.fighter,
      hf = him.fighter;
    let next = 1,
      viewIn = 6;
    c.hint("punch");
    const viewHint = c.tick((dt) => {
      viewIn -= dt;
      if (viewIn <= 0) {
        c.hint("view");
        viewHint();
      }
    }); // (once the punch hint has had its time: V, your own eyes or behind you)
    c.tick((dt) => {
      next -= dt;
      if (next <= 0) {
        next = 1.1 + Math.random() * 1.5;
        c.bolt({ power: 0.7 });
      }
    }); // the strobe
    await c.wear(markOf(2)); // (all of his health: then the brawl)
    if (hf.out) combat.revive(hf);
    await crowd(c);

    // the matched punch: squared up, both of you heavy at once
    c.free = false;
    c.ai.stop();
    if (yf.guard) combat.act(yf, "guard_off");
    await c.until(
      () =>
        !yf.air &&
        !hf.air &&
        yf.down <= 0 &&
        hf.down <= 0 &&
        yf.thrown <= 0 &&
        hf.thrown <= 0,
      { timeout: 4 },
    );
    combat.clock.focus = false;
    combat.clock.focusBy = null;
    c.U.uSlow.value = 0;
    const mid = V().addVectors(yf.pos, hf.pos).multiplyScalar(0.5).setY(0),
      dir = V().subVectors(yf.pos, hf.pos).setY(0).normalize();
    yf.pos.copy(mid).addScaledVector(dir, 0.98);
    hf.pos.copy(mid).addScaledVector(dir, -0.98);
    you.at(yf.pos, turnTo(yf, hf.pos));
    hf.yaw = turnTo(hf, yf.pos);
    yf.vel.set(0, 0, 0);
    hf.vel.set(0, 0, 0);
    combat.start(yf, "heavy_wind");
    combat.start(hf, "heavy_wind");
    const at = V(mid.x, 1.5, mid.z);
    const replay = c.shot("replay", {
      at,
      from: Math.atan2(dir.z, -dir.x),
      dur: 1.8,
    });
    await c.wait(0.4);
    combat.start(yf, "heavy_hit");
    combat.start(hf, "heavy_hit");
    await c.wait(0.09);
    combat.clock.stop = c.reduce ? 0.05 : 0.34; // the fists meet: time stops
    c.mark("matched");
    c.flash(0.8, 600);
    rings.ring(at, { size: 3.4, life: 0.65 });
    FX.shell(at, { size: 9, life: 0.8, opacity: 0.6 });
    FX.spray(at, V(0, 1, 0), c.small ? 140 : 280);
    c.push(at, { r: 18, k: 3 });
    c.shake(1);
    await c.wait(0.04);
    // both thrown back down the street: you flip, he spins
    yf.air = true;
    yf.vel.copy(dir).multiplyScalar(7.5);
    yf.vel.y = 6.8;
    combat.start(yf, "back_flip");
    hf.air = true;
    hf.vel.copy(dir).multiplyScalar(-9);
    hf.vel.y = 3.2;
    combat.start(hf, "spin_away");
    await replay;
    await c.until(() => !hf.air, { timeout: 3 });
    // his landing buckles the road
    const p0 = hf.pos.clone();
    hf.vel.copy(dir).multiplyScalar(-6);
    combat.start(hf, "land");
    FX.dust(V(p0.x, 0.1, p0.z));
    FX.ring(V(p0.x, 0.04, p0.z), { flat: true, size: 3 });
    FX.gouge(p0, p0.clone().addScaledVector(dir, -1.2));
    FX.sparks(V(p0.x, 0.1, p0.z), V(-dir.x, 0.6, -dir.z), 40);
    c.shake(0.7);
    await c.until(() => !yf.air, { timeout: 3 });
    await c.wait(1.1);
  },
};

export const launch = {
  name: "the launch",
  setup(c) {
    const { you, him, V, Z0, combat } = c;
    you.at(V(0, 0, Z0 + 6), Math.PI);
    him.at(V(0, 0, Z0 - 4), 0);
    you.pitch = 0;
    c.free = false;
    c.bars(true);
    c.ai.stop();
    combat.start(him.fighter, "stance");
    c.ST.storm.level(1);
  },
  async play(c) {
    const { you, him, V, combat, FX, rings } = c,
      yf = you.fighter,
      hf = him.fighter;
    // he crouches, and fires himself up through the rain
    combat.start(hf, "crouch_launch");
    const crane = c.shot("crane", {
      at: hf.pos.clone(),
      h0: 1.2,
      h1: 14,
      r: 7,
      from: 0.9,
      dur: 2.6,
    });
    c.mark("launch");
    await c.wait(0.42);
    hf.air = true;
    hf.flying = true;
    hf.vel.set(0, 24, 0);
    FX.spray(V(hf.pos.x, 0.1, hf.pos.z), V(0, 1, 0), c.small ? 120 : 240);
    rings.ring(V(hf.pos.x, 0.2, hf.pos.z), { size: 2.6, life: 0.5 });
    // he hangs there; you look up at him
    c.tick(() => {
      if (hf.pos.y > 11) hf.vel.y *= 0.85;
      hf.yaw = turnTo(hf, yf.pos);
      if (combat.free(hf) && hf.move.name !== "fly_rise" && hf.flying)
        combat.start(hf, "fly_rise");
      const dx = hf.pos.x - yf.pos.x,
        dz = hf.pos.z - yf.pos.z,
        dy = hf.pos.y + 1.5 - (yf.pos.y + 1.6);
      you.yaw = Math.atan2(dx, dz);
      you.pitch +=
        (Math.atan2(dy, Math.max(0.5, Math.hypot(dx, dz))) - you.pitch) * 0.1;
      yf.yaw = you.yaw;
    });
    await crane;
    c.hint("jump", true);
    await c.input(["jump"], { timeout: 14 });
    // you leap to meet him
    combat.start(yf, "crouch_launch");
    await c.wait(0.25);
    yf.air = true;
    yf.flying = true;
    combat.start(yf, "fly");
    c.mark("leap");
    FX.spray(V(yf.pos.x, 0.1, yf.pos.z), V(0, 1, 0), c.small ? 80 : 160);
    const steer = c.tick(() => {
      const d = V().subVectors(hf.pos, yf.pos),
        L = d.length();
      d.normalize();
      yf.vel.copy(d).multiplyScalar(L > 2 ? 17 : 4);
      hf.vel.lerp(d.multiplyScalar(-6), 0.1);
    });
    await c.until(() => yf.pos.distanceTo(hf.pos) < 3.4, { timeout: 6 });
    // the moment you meet: click
    c.mark("contact");
    c.slow(0.12, 8);
    c.hint("meet", true);
    const hit = await c.input(["punch", "punch_hold", "kick"], {
      timeout: c.reduce ? 3 : 2.4,
    });
    c.slow(1, 6);
    steer();
    c.unhint();
    const at = V().addVectors(yf.pos, hf.pos).multiplyScalar(0.5),
      away = V().subVectors(yf.pos, hf.pos).normalize();
    combat.start(yf, "cross");
    combat.start(hf, "cross");
    combat.clock.stop = c.reduce ? 0.05 : 0.3;
    c.flash(0.55, 500);
    c.U.uAb.value = 2;
    c.push(at, { r: 36, k: 4 });
    c.shake(1.2);
    c.shot("fixed", {
      at: V(at.x + WIDE.side, WIDE.up, at.z + WIDE.back),
      look: at,
      up: 0,
      dur: WIDE.dur,
      fov: WIDE.fov,
      scale: WIDE.pace,
    }); // (from the street, up the canyon: the shell grows)
    FX.shell(at, { size: 18, life: 1.3 });
    FX.spray(at, V(0, 0, 1), c.small ? 150 : 300);
    rings.ring(at, { size: 2.6, life: 0.6 }); // (the shell of shocked rain)
    c.towers.forEach((t) => {
      if (Math.abs(t.position.z - at.z) < 24) {
        t.userData.base ??= t.material.emissiveIntensity;
        t.userData.flash = 1;
        const sx = Math.sign(t.position.x),
          face = t.position.x - sx * (t.geometry.parameters.width / 2);
        FX.shards(
          V(
            face,
            7 + Math.random() * 9,
            t.position.z + (Math.random() * 6 - 3),
          ),
          c.small ? 60 : 140,
          V(-sx, 0.2, 0),
        );
      }
    });
    c.mark("collision");
    if (!hit) {
      yf.hp = Math.max(0.2, yf.hp - 0.12);
      c.H.red(0.9, 600);
    }
    await c.wait(0.05);
    // thrown apart: you down to the street, him away up it
    yf.flying = false;
    yf.vel.copy(away).multiplyScalar(6).y = 1.5;
    combat.start(yf, "spin_away");
    hf.flying = false;
    hf.vel.copy(away).multiplyScalar(-8).y = 3;
    await c.until(() => !yf.air, { timeout: 4 });
    combat.start(yf, "land");
    c.shake(0.8);
    FX.dust(V(yf.pos.x, 0.1, yf.pos.z));
    FX.spray(V(yf.pos.x, 0.2, yf.pos.z), V(0, 1, 0), 120);
    await c.until(() => !hf.air, { timeout: 3 });
    await c.wait(1);
  },
};

export const CHAPTERS = [walk, squall, launch];
