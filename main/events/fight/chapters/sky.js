/* THE FIGHT, the film's seventh chapter (film.js runs it; ctx is its world):
     7 the sky   above the towers, in the lightning, the city a pattern of light below: a fight of your own till you've
                 taken two fifths of his health (chapters/health.js). Then his savage blows; you slip down, twisting; above you he hangs with twin bolts behind him,
                 the thunder; he dives and tackles you, and the two of you come down past the towers like a comet
                 (punch and kick as fast as you can to fight him on the way down) */
import { markOf } from "./health.js";
const turnTo = (f, p) => Math.atan2(p.x - f.pos.x, p.z - f.pos.z);
const H0 = 110; // how high (m): above the towers, below the clouds
// the comet's last moments, seen from the street (the film's): from COMET.cut m up, a camera on the road (off: m across,
// up, along from where you'll strike) looking up at you both coming down, its lens, the fight slowed to COMET.pace;
// the water streaming off you (trail: drops a frame); the strike's flash (how bright, ms)
const COMET = {
  cut: 34,
  off: [10, 1.3, 20],
  fov: 40,
  pace: 0.45,
  dur: 3,
  trail: 8,
  flash: [0.75, 500],
};

export const sky = {
  name: "the sky",
  async setup(c) {
    const { you, him, V, Z0, combat } = c,
      yf = you.fighter,
      hf = him.fighter;
    (await c.sky()).show(1);
    you.at(V(0, H0, Z0 + 2.6), Math.PI);
    him.at(V(0, H0 + 0.4, Z0 - 0.4), 0);
    you.pitch = 0;
    for (const f of [yf, hf]) {
      f.air = true;
      f.flying = true;
      combat.start(f, "fly_rise");
    }
    c.bounds = (f) => {
      f.pos.x = Math.max(-60, Math.min(60, f.pos.x));
      f.pos.z = Math.max(Z0 - 80, Math.min(Z0 + 80, f.pos.z));
      if (f.flying) f.pos.y = Math.max(H0 - 40, Math.min(H0 + 60, f.pos.y));
    };
    c.free = true;
    c.bars(true);
    c.ai.profile("sky");
    c.ai.go();
    you.lock(hf);
    c.ST.storm.level(1);
  },
  async play(c) {
    const { you, him, V, combat, FX, Z0 } = c,
      yf = you.fighter,
      hf = him.fighter,
      tmp = V();
    const strike = (at, o = {}) =>
      c.bolt({
        at: V(at.x, 0, at.z),
        from: V(at.x, H0 + 100, at.z),
        power: 1.2,
        ...o,
      });
    let next = 0.6;
    c.orbit.on = true; // (above the city: turning round each other)
    c.tick((dt) => {
      next -= dt;
      if (next <= 0) {
        next = 0.8 + Math.random() * 1.3;
        strike(
          V(
            yf.pos.x + (Math.random() - 0.5) * 70,
            0,
            yf.pos.z + (Math.random() - 0.5) * 70,
          ),
        );
      }
    });
    await c.wear(markOf(7));
    c.orbit.on = false;
    c.free = false;
    c.ai.stop();
    if (yf.guard) combat.act(yf, "guard_off");
    await c.until(
      () => yf.down <= 0 && yf.thrown <= 0 && hf.down <= 0 && hf.thrown <= 0,
      { timeout: 4 },
    );
    combat.clock.focus = false;
    combat.clock.focusBy = null;
    c.U.uSlow.value = 0;
    for (const f of [yf, hf]) {
      f.air = true;
      f.flying = true;
      f.vel.set(0, 0, 0);
    }

    // his savage blows
    const dir = V().subVectors(yf.pos, hf.pos).setY(0).normalize();
    for (const [m, r] of [
      ["hook_r", "hit_head_l"],
      ["uppercut", "hit_head_back"],
      ["heavy_hit", "hit_body"],
    ]) {
      hf.pos.copy(yf.pos).addScaledVector(dir, -1.05);
      hf.yaw = turnTo(hf, yf.pos);
      you.at(yf.pos, turnTo(yf, hf.pos));
      combat.start(hf, m);
      await c.wait(0.16);
      combat.start(yf, r);
      yf.hp = Math.max(0.3, yf.hp - 0.05);
      c.shake(1);
      c.H.red(0.6, 400);
      FX.spray(you.body.bones.head.getWorldPosition(tmp), dir, 100);
      await c.wait(0.3);
    }
    c.mark("savage");
    // you slip down, twisting
    yf.flying = false;
    combat.start(yf, "spin_away");
    await c.wait(0.8);
    yf.flying = true;
    yf.vel.set(0, 0, 0);
    combat.start(yf, "fly_rise");
    c.mark("slip");
    // above you he hangs, twin bolts behind him, and the thunder
    hf.pos.copy(yf.pos).add(V(0, 9, -3));
    hf.vel.set(0, 0, 0);
    combat.start(hf, "fly_rise");
    c.tick(() => {
      const dx = hf.pos.x - yf.pos.x,
        dz = hf.pos.z - yf.pos.z,
        dy = hf.pos.y - yf.pos.y;
      you.yaw = Math.atan2(dx, dz);
      yf.yaw = you.yaw;
      you.pitch +=
        (Math.atan2(dy, Math.max(0.4, Math.hypot(dx, dz))) - you.pitch) * 0.12;
    });
    await c.wait(0.4);
    strike(V(hf.pos.x - 6, 0, hf.pos.z - 9), { twin: true, power: 1.7 });
    c.shake(0.7);
    c.mark("bolts");
    await c.wait(1.1);
    // he dives, and tackles you
    combat.start(hf, "fly_dive");
    const dive = c.tick(() => {
      hf.vel.copy(
        tmp.subVectors(yf.pos, hf.pos).normalize().multiplyScalar(30),
      );
    });
    await c.until(() => hf.pos.distanceTo(yf.pos) < 1.6, { timeout: 3 });
    dive();
    c.mark("tackle");
    c.shake(1.2);
    c.flash(0.3, 200);
    // the comet: down past the towers, him on you; fight him on the way down
    combat.start(hf, "comet");
    combat.start(yf, "hammer_thrown");
    const fall = c.tick(() => {
      yf.vel.set(0, -36, 0).add(V(-yf.pos.x * 0.4, 0, (Z0 - yf.pos.z) * 0.4));
      hf.pos.copy(yf.pos).add(V(0, 0.9, 0.4));
      hf.vel.copy(yf.vel);
      FX.spray(tmp.copy(yf.pos).add(V(0, 1.2, 0)), V(0, 1, 0), COMET.trail);
    }); // (the water streaming off you as you come down)
    c.bounds = null;
    c.shot("follow", { target: yf, back: 6, up: 2.5, dur: 3.2, input: true }); // (till the street's shot takes over)
    c.hint("mash", true);
    let mashed = 0;
    (async () => {
      while (true) {
        const a = await c.input(
          ["punch", "kick", "punch_hold", "drive", "turn", "lift", "floor"],
          { timeout: 4 },
        );
        if (!a) return;
        mashed++;
        FX.spray(yf.pos.clone().add(V(0, 1.4, 0)), V(0, 1, 0), 30);
      }
    })().catch(() => {});
    await c.until(() => yf.pos.y < COMET.cut, { timeout: 6 });
    c.shot("fixed", {
      at: V(yf.pos.x + COMET.off[0], COMET.off[1], Z0 + COMET.off[2]),
      look: yf,
      up: 0.6,
      dur: COMET.dur,
      fov: COMET.fov,
      input: true,
      scale: COMET.pace,
    }); // (from the street, looking up)
    await c.until(() => yf.pos.y < 3, { timeout: 6 });
    fall();
    c.mashed = mashed;
    yf.vel.set(0, 0, 0);
    hf.vel.set(0, 0, 0);
    yf.pos.y = 0;
    c.mark("comet");
    c.flash(...COMET.flash);
    c.shake(1.6);
    FX.dust(V(yf.pos.x, 0.2, yf.pos.z));
    FX.spray(V(yf.pos.x, 0.3, yf.pos.z), V(0, 1, 0), c.small ? 200 : 420);
    FX.ring(V(yf.pos.x, 0.3, yf.pos.z), {
      flat: true,
      size: 18,
      life: 1.3,
      opacity: 0.55,
      thin: true,
    }); // (the wall of water thrown out round it)
    if (mashed < 8) yf.hp = Math.max(0.25, yf.hp - 0.1);
    await c.wait(1);
  },
};

export const CHAPTERS = [sky];
