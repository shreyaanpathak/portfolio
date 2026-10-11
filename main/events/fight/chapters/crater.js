/* THE FIGHT, the film's eighth to tenth chapters, at the crater (film.js runs them; ctx is its world):
     8 the crater    the impact craters the street; the Smiths gather along its rim; you come to on your back; his
                     question, by your name; you get up (Space, three tries: the first two you fall back); "Because I choose to."
     9 the counter   his rush (guard it, or dodge it); the exchange, a fight of your own till you've taken half of
                     what he has left (chapters/health.js); the cannonball punch
                     in bullet time (held, let go), the rain shattering in its path and his face knocked loose; back to
                     speed, one ordinary punch knocks him off his feet into the crater's wall
     10 his rage     the ground rumbles; the wall bursts and he's out, hanging in the air, raging; the battering (RAGE,
                     a bolt with every flurry; block what you can); he hauls you up by the lapels, screaming up at you;
                     the uppercut throws you up and back across the crater into the mud */
import { markOf } from "./health.js";
const turnTo = (f, p) => Math.atan2(p.x - f.pos.x, p.z - f.pos.z);
// the crater's shots: how far off he stands over you as you come to (m); "This is my world": the camera back from you,
// off to your side (clear of you) and how low (m), how long (s), its lens (degrees), the twin bolts (m across from him, m behind him); the lapels: the
// camera off to the side, how high (m), its lens
// the cannonball: the camera off to the side of you both and how high (m), how long (s), its lens, the fight's pace
const CANNON_SHOT = { side: 1.8, up: 1.45, dur: 2.4, fov: 28, pace: 0.15 };
const STANDS_OVER = 2.2,
  RAGE_SHOT = {
    back: 1.2,
    side: 1.6,
    low: 0.45,
    dur: 2.8,
    fov: 32,
    bolts: [4, 12],
  },
  LAPELS_SHOT = { side: 2.4, up: 1.5, fov: 40 };

// the crater's broken cables spitting and a burst pipe hissing, now and then (s apart, and how loud)
const CRATER_NOISE = { every: [1.2, 4], vol: 0.25, sparks: 0.75 };

// the crater open, the two of you on its floor (or the street round it), its cables and pipes heard
async function inCrater(c) {
  const cr = await c.crater();
  cr.open();
  let next = 0;
  c.tick((dt) => {
    next -= dt;
    if (next > 0) return;
    next =
      CRATER_NOISE.every[0] +
      Math.random() * (CRATER_NOISE.every[1] - CRATER_NOISE.every[0]);
    c.sound.play(Math.random() < CRATER_NOISE.sparks ? "sparks" : "hiss", {
      vol: CRATER_NOISE.vol,
    });
  });
  if (c.sets.sky) c.sets.sky.show(0);
  const f = (p) => cr.floor(p);
  c.you.fighter.floor = f;
  c.him.fighter.floor = f;
  c.bounds = (x) => {
    c.streetBounds(x);
    if (!x.air) x.pos.y = cr.floor(x.pos);
  };
  return cr;
}

export const fallen = {
  name: "the crater",
  async setup(c) {
    const { you, him, V, Z0, combat } = c,
      yf = you.fighter,
      hf = him.fighter;
    const cr = await inCrater(c);
    you.at(V(0, 0, Z0), Math.PI);
    yf.pos.y = cr.floor(yf.pos);
    combat.start(yf, "down");
    you.pitch = 1.1;
    him.at(V(0.3, 0, Z0 - STANDS_OVER), 0);
    hf.pos.y = cr.floor(hf.pos);
    combat.start(hf, "idle"); // (standing over you, at your feet)
    c.free = false;
    c.bars(true);
    c.ai.stop();
    you.lock(null);
    c.rim = c.crowd.gather(cr.rim(18), V(0, 0, Z0));
    c.ST.storm.level(0.6);
  },
  async play(c) {
    const { you, him, combat } = c,
      yf = you.fighter,
      hf = him.fighter;
    // coming to, on your back, the Smiths looking down at you from the rim
    c.U.uDark.value = 1;
    c.mark("crater");
    c.tick((dt) => {
      c.U.uDark.value = Math.max(0, c.U.uDark.value - dt * 0.45);
    });
    await c.wait(2.4);
    c.mark("rim");
    hf.yaw = turnTo(hf, yf.pos);
    // your eyes on him from the mud, past your own feet, the rim behind him, through his speech and your tries to get
    // up (lying on your back your own view would be carried up into the sky): a camera at your eyes, a little toward him
    const pov = (out) => {
      you.eye(out);
      const k = Math.hypot(hf.pos.x - out.x, hf.pos.z - out.z) || 1;
      return out.set(
        out.x + ((hf.pos.x - out.x) / k) * 0.3,
        out.y + 0.12,
        out.z + ((hf.pos.z - out.z) / k) * 0.3,
      );
    };
    c.shot("fixed", {
      at: pov,
      look: hf,
      up: 1.6,
      dur: 60,
      fov: 60,
      input: true,
    });
    await c.say(`Why, ${c.name}? Why get up? Why keep fighting?`, { ms: 1400 });
    c.mark("why");
    // getting up: three tries, his speech going on over them (R2 2:30 to 3:30, paraphrased), each fall a line of it
    c.hint("getup", true);
    const falls = [
      "Do you think you fight for something more? Freedom? Truth? Peace? Love?",
      `Illusions, ${c.name}. Only a human mind could dream up something as empty as love.`,
    ];
    for (let i = 0; i < 3; i++) {
      await c.input(["jump"], { timeout: 10 });
      combat.start(yf, "get_up");
      if (i < 2) {
        await c.wait(0.55);
        combat.start(yf, "knockdown");
        c.shake(0.3);
        c.say(falls[i], { ms: 1800 });
        await c.wait(0.9);
        combat.start(yf, "down");
      } else await c.wait(1.05);
    }
    c.cut();
    you.pitch = 0;
    you.at(yf.pos, turnTo(yf, hf.pos));
    combat.start(yf, "stance");
    c.mark("up");
    await c.say("You must know you can't win. Why do you persist?", {
      ms: 1400,
    });
    await c.say("Because I choose to.", { you: true, ms: 1300 });
    c.mark("choose");
  },
};

// his rage (R3 0:31 to 0:40): the battering, flurry after flurry with the lightning
const RAGE = [
  { attack: ["hook_r", "cross", "hook_l"] },
  { attack: ["uppercut"] },
  { attack: ["cross", "hook_r", "cross"] },
  { attack: ["heavy_hit"] },
  { attack: ["hook_l", "cross", "uppercut"] },
];
export const counter = {
  name: "the counterattack",
  async setup(c) {
    const { you, him, V, Z0 } = c,
      yf = you.fighter,
      hf = him.fighter;
    const cr = await inCrater(c);
    c.crowd.gather(cr.rim(18), V(0, 0, Z0));
    you.at(V(0, 0, Z0 + 0.5), Math.PI);
    yf.pos.y = cr.floor(yf.pos);
    him.at(V(0, 0, Z0 - 6), 0);
    hf.pos.y = cr.floor(hf.pos);
    c.free = true;
    c.bars(true);
    c.ai.stop();
    you.lock(hf);
  },
  async play(c) {
    const { you, him, V, combat, FX } = c,
      yf = you.fighter,
      hf = him.fighter,
      tmp = V();
    const cr = await c.crater();
    // his rush: guard it, or dodge it
    let met = null;
    c.on("parry", () => {
      met = "parry";
    });
    c.on("perfect_dodge", () => {
      met = "dodge";
    });
    c.on("block", (e) => {
      if (e.to === yf.id) met = met || "block";
    });
    c.on("hit", (e) => {
      if (e.to === yf.id) met = met || "hit";
    });
    combat.start(hf, "run");
    const rush = c.tick(() => {
      const d = tmp.subVectors(yf.pos, hf.pos).setY(0),
        L = d.length();
      hf.yaw = turnTo(hf, yf.pos);
      if (L > 1.25) hf.vel.copy(d.normalize().multiplyScalar(9));
    });
    await c.until(
      () => Math.hypot(yf.pos.x - hf.pos.x, yf.pos.z - hf.pos.z) < 1.3,
      { timeout: 4 },
    );
    rush();
    hf.vel.set(0, 0, 0);
    combat.act(hf, "move:heavy_hit");
    await c.until(() => met, { timeout: 2.5 });
    c.mark("rush");
    // the exchange: a fight of your own, till you've taken half of what he has left (chapters/health.js)
    c.ai.profile("crater");
    c.ai.go();
    await c.wear(markOf(9));
    c.ai.stop();
    hf.state = null;
    c.mark("counter");
    // the cannonball: bullet time, held, let go
    c.free = true;
    yf.focus = 1;
    const square = () => {
      const d = tmp.subVectors(hf.pos, yf.pos).setY(0);
      if (d.length() > 1.3 || d.length() < 1) {
        hf.pos.copy(yf.pos).addScaledVector(d.normalize(), 1.15);
        hf.pos.y = cr.floor(hf.pos);
      }
      hf.air = false;
      hf.flying = false;
      hf.vel.set(0, 0, 0);
      hf.yaw = turnTo(hf, yf.pos);
      you.at(yf.pos, turnTo(yf, hf.pos));
      hf.stun = Math.max(hf.stun, 1.2);
    };
    square();
    if (!combat.clock.focus) combat.act(yf, "focus"); // (bullet time: the film's, not a key of yours)
    c.hint("cannon", true);
    const keep = c.tick(square); // (he stays squared up in front of you while you gather it)
    if (
      !(await c.input(["punch_hold"], { timeout: 12 })) ||
      yf.special !== "cannon"
    )
      combat.act(yf, "special_cannon");
    square();
    if (!(await c.input(["punch_release"], { timeout: 6 })) || yf.special) {
      square();
      combat.act(yf, "special_release");
    }
    keep();
    c.push(you.body.hand("R", V()), { r: 14, k: 3 });
    c.mark("cannon");
    // the film's shot of it: in profile at your fists' height, close, time all but stopped (CANNON_SHOT)
    {
      const across = V(
          -(hf.pos.z - yf.pos.z),
          0,
          hf.pos.x - yf.pos.x,
        ).normalize(),
        mid = V().addVectors(yf.pos, hf.pos).multiplyScalar(0.5),
        S = CANNON_SHOT;
      c.shot("fixed", {
        at: mid.addScaledVector(across, S.side).add(V(0, S.up, 0)),
        look: hf,
        up: 1.55,
        dur: S.dur,
        fov: S.fov,
        scale: S.pace,
      });
    }
    // his face knocked loose: a ripple through it
    const ripple = him.body.burn;
    c.on("hit", (e) => {
      if (e.from === yf.id && e.move === "cannon_hit") {
        ripple.uRipple.value.set(...him.body.headPos(V()).toArray(), 1);
        c.mark("ripple");
      }
    });
    c.tick((dt) => {
      ripple.uRippleT.value += dt;
      ripple.uRipple.value.w = Math.max(0, ripple.uRipple.value.w - dt * 0.8);
      if (ripple.uRipple.value.w > 0 && him.body.headPos(tmp))
        ripple.uRipple.value.set(tmp.x, tmp.y, tmp.z, ripple.uRipple.value.w);
    });
    await c.until(
      () =>
        !yf.move || yf.move.name !== "cannon_hit" || yf.t > yf.move.dur * 0.9,
      { timeout: 3 },
    );
    // back to speed: he's dazed, head hanging, then looks up snarling; you step in, calm, and one punch (R2 4:02 to 4:09)
    combat.clock.focus = false;
    combat.clock.focusBy = null;
    c.U.uSlow.value = 0;
    await c.wait(1.4);
    square();
    c.free = false;
    combat.start(yf, "cross");
    c.mark("punched");
    await c.wait(0.13);
    // it knocks him off his feet into the crater's wall
    c.free = false;
    combat.clock.focus = false;
    combat.clock.focusBy = null;
    c.U.uSlow.value = 0;
    const away = V().subVectors(hf.pos, yf.pos).setY(0).normalize(),
      wall = cr.wall(away);
    hf.air = true;
    hf.flying = true;
    combat.start(hf, "spin_away");
    c.bounds = (x) => x === yf && c.streetBounds(x);
    const fly = c.tick(() => {
      hf.vel.copy(tmp.subVectors(wall, hf.pos).normalize().multiplyScalar(22));
    });
    c.shot("replay", { at: hf.pos.clone().add(V(0, 1.2, 0)), dur: 1.2 });
    await c.until(() => hf.pos.distanceTo(wall) < 1, { timeout: 3 });
    fly();
    hf.vel.set(0, 0, 0);
    hf.flying = false;
    cr.bury(wall);
    him.body.root.visible = false;
    c.shake(1);
    FX.dust(wall.clone());
    c.buriedAt = wall.clone();
    c.mark("buried");
    await c.wait(1.2);
  },
};

export const rage = {
  name: "his rage",
  async setup(c) {
    const { you, him, V, Z0, combat } = c,
      yf = you.fighter,
      hf = him.fighter;
    const cr = await inCrater(c);
    c.crowd.gather(cr.rim(18), V(0, 0, Z0));
    you.at(V(0, 0, Z0 + 0.5), 0);
    yf.pos.y = cr.floor(yf.pos);
    combat.start(yf, "stance");
    const wall = c.buriedAt || cr.wall(V(0, 0, -1));
    him.at(wall.clone(), Math.PI);
    him.body.root.visible = false;
    combat.start(hf, "stance");
    c.wallAt = wall;
    c.free = false;
    c.bars(true);
    c.ai.stop();
    you.lock(hf);
  },
  async play(c) {
    const { you, him, V, combat, FX } = c,
      yf = you.fighter,
      hf = him.fighter;
    const cr = await c.crater(),
      wall = c.wallAt;
    // the ground rumbles; the wall bursts
    c.shake(0.4);
    await c.wait(0.5);
    c.shake(0.6);
    FX.dust(wall.clone());
    await c.wait(0.6);
    c.shake(0.9);
    cr.burst(wall);
    him.body.root.visible = true;
    hf.pos.copy(wall).add(V(0, 3, 0));
    hf.air = true;
    hf.flying = true;
    combat.start(hf, "fly_rise");
    c.flash(0.6, 500);
    c.mark("burst");
    you.at(yf.pos, turnTo(yf, hf.pos));
    // (the film's shot: low and wide, looking up at him hanging there, twin bolts behind him: RAGE_SHOT)
    const toHim = V().subVectors(hf.pos, yf.pos).setY(0).normalize(),
      R = RAGE_SHOT,
      beside = V(-toHim.z, 0, toHim.x);
    c.shot("fixed", {
      at: yf.pos
        .clone()
        .addScaledVector(toHim, -R.back)
        .addScaledVector(beside, R.side)
        .add(V(0, R.low, 0)),
      look: hf,
      up: 1.2,
      dur: R.dur,
      fov: R.fov,
    });
    for (const s of [-1, 1])
      c.bolt({
        at: V(
          hf.pos.x + toHim.x * R.bolts[1] - toHim.z * s * R.bolts[0],
          0,
          hf.pos.z + toHim.z * R.bolts[1] + toHim.x * s * R.bolts[0],
        ),
        power: 1.4,
      });
    await c.say(`This is my world, ${c.name}. My world.`, { ms: 1200 });
    c.mark("raging");
    // the battering: a bolt with every flurry; block what you can
    hf.flying = false;
    yf.scripted = true;
    c.free = true;
    c.ai.profile("crater");
    c.ai.go();
    let done = false;
    c.on("script_done", () => {
      done = true;
    });
    c.ai.script(RAGE);
    let next = 0.4;
    c.tick((dt) => {
      next -= dt;
      if (next <= 0) {
        next = 1.3 + Math.random() * 0.6;
        c.bolt({
          at: V(
            hf.pos.x + (Math.random() - 0.5) * 8,
            0,
            hf.pos.z + (Math.random() - 0.5) * 8,
          ),
          power: 1.3,
        });
      }
    });
    await c.until(() => done);
    c.mark("battering");
    // he hauls you up by the coat, both fists twisted in your lapels, screaming up at you (R3 0:40 to 0:44)
    c.free = false;
    c.ai.stop();
    if (yf.guard) combat.act(yf, "guard_off");
    await c.until(
      () => yf.down <= 0 && yf.thrown <= 0 && hf.down <= 0 && hf.thrown <= 0,
      { timeout: 4 },
    );
    yf.down = 0;
    yf.stun = 0;
    hf.air = false;
    hf.flying = false;
    hf.pos.y = cr.floor(hf.pos);
    const d = V().subVectors(yf.pos, hf.pos).setY(0).normalize();
    hf.yaw = turnTo(hf, yf.pos);
    combat.start(hf, "lapels");
    combat.start(yf, "held_by_lapels");
    const lift = c.tick(() => {
      yf.pos.copy(hf.pos).addScaledVector(d, 0.62);
      yf.pos.y = hf.pos.y + 0.22;
      yf.vel.set(0, 0, 0);
      yf.yaw = turnTo(yf, hf.pos);
    }); // (just off your feet)
    const across = V(-d.z, 0, d.x),
      L = LAPELS_SHOT;
    await c.shot("fixed", {
      at: hf.pos
        .clone()
        .addScaledVector(d, 0.3)
        .addScaledVector(across, L.side)
        .add(V(0, L.up, 0)),
      look: (out) => out.copy(hf.pos).addScaledVector(d, 0.31),
      up: 1.75,
      dur: 2.4,
      fov: L.fov,
    });
    c.mark("lapels");
    // the uppercut: up and back across the crater, into the mud (R3 0:44 to 0:49)
    lift();
    combat.start(hf, "uppercut");
    await c.wait(0.2);
    c.mark("uppercut");
    combat.start(yf, "hammer_thrown");
    c.flash(0.5, 400);
    c.shake(1.5);
    c.H.red(0.9, 700);
    yf.hp = Math.max(0.2, yf.hp - 0.15);
    const from = yf.pos.clone(),
      to = V().copy(from).addScaledVector(d, 11);
    to.y = cr.floor(to);
    let u = 0;
    const fly = c.tick((dt) => {
      u = Math.min(1, u + dt / 1.3);
      yf.pos.lerpVectors(from, to, u);
      yf.pos.y += Math.sin(u * Math.PI) * 5;
      yf.vel.set(0, 0, 0);
      yf.air = u < 1;
    });
    await c.until(() => u >= 1);
    fly();
    // skidding in the mud, a wave of brown water, and still: spread-eagled among the rocks
    yf.air = false;
    combat.start(yf, "knockdown");
    c.shake(1);
    FX.spray(V(yf.pos.x, 0.2, yf.pos.z), V(d.x, 0.8, d.z), c.small ? 160 : 320);
    FX.dust(V(yf.pos.x, 0.2, yf.pos.z));
    let skid = 2.4;
    const slide = c.tick((dt) => {
      const sp = skid * 3;
      yf.pos.addScaledVector(d, sp * dt);
      yf.pos.y = cr.floor(yf.pos);
      skid = Math.max(0, skid - dt * 3);
    });
    c.mark("mud");
    await c.wait(0.9);
    slide();
    combat.start(yf, "down");
    yf.scripted = false;
    await c.wait(1);
  },
};

export const CHAPTERS = [fallen, counter, rage];
