/* THE FIGHT, you: your own body (main/models/you.glb, in its long black coat), seen from your own eyes. Its head is hidden
   from your camera (layer 2), so you see your fists come up when you guard, your forearms when you block, your foot when
   you kick high, your coat when you spin. The view rides your head as it moves (a flip carries it round, softened);
   with reduced motion it stays level.
     makeYou(THREE, scene, gltf, moves, combat, {camera, controls, reduce, floor, bounds}) -> {fighter, body, update(dt, real),
        pose(), view(mode), switchView(), lock(target), at(pos, yaw), yaw, pitch, eye(out)}
   update(dt): turns you to whoever your view is locked on (nothing you press moves you), before combat.update.
   pose(): poses your body to your fighter's move and moment (after combat.update), swings the coat, places the camera.
   lock(target): the fighter your view stays on, his face in the middle of it (the mouse never moves it; with no one,
   the view's where a chapter puts it); view('fp' | 'tp' | 'over') whose eyes:
   yours, the film's (cine.js places the camera), or the brawl's (behind and above you, looking where you look; pulled
   back and widened by over({back, up, fov}), eased). switchView() (V): your eyes or behind and above you, your
   choice; while it's behind and above, a chapter's view('fp') keeps to it.
   hold(weapon): the pole (pole.js) in your hands, or nothing (null).
   kick(point, force, part): a blow that's landed on you knocks your view: away from the side it hit (point: where), up
   for the head and down for the body, a little roll; 6 degrees at force 1 to 15 at 3 and more, at once, settling in about
   a third of a second; with reduced motion, 30% of that. */
import { makeBody, LIMB_BONES } from "./body.js";
import { makeAnimator } from "./animator.js";
import { makeCoat } from "./coat.js";
import { smoothstep01 } from "./geom.js";
import { mainHit } from "./moves.js";

const EYE = { up: 0.07, fwd: 0.1 };

export function makeYou(
  THREE,
  scene,
  gltf,
  moves,
  combat,
  { camera, reduce = false, floor = null, bounds = null } = {},
) {
  const body = makeBody(THREE, gltf, { kind: "you", near: true });
  scene.add(body.root);
  body.headMeshes().forEach((m) => m.layers.set(2)); // your own head: not drawn for your own eyes
  body.burn.uNear.value = 0.24; // (and what swings within 24 cm of them dissolves: body.js)
  const anim = makeAnimator(THREE, body, moves),
    coat = makeCoat(THREE, body.root);
  const LIMB = LIMB_BONES;
  let weapon = null; // (the pole, in the brawl: pole.js)
  const fighter = combat.add({
    id: "you",
    side: "you",
    pos: new THREE.Vector3(),
    yaw: 0,
    floor,
    body: {
      limb: (n, out) =>
        n === "pole"
          ? weapon
            ? weapon.tip(out)
            : body.bones.hand_r.getWorldPosition(out)
          : body.bones[LIMB[n]].getWorldPosition(out),
      seg: (n, a, b) => n === "pole" && !!weapon && weapon.ends(a, b),
      hurt: (out) => body.hurt(out),
    },
  });
  let yaw = 0,
    pitch = 0,
    target = null,
    mode = "fp",
    chosen = "fp",
    speed = 0; // (chosen: the view you picked with V)   // speed: over the ground (m/s, smoothed), for the walk
  const last = new THREE.Vector3();
  const eyeP = new THREE.Vector3(),
    eyeW = new THREE.Vector3(),
    headQ = new THREE.Quaternion(),
    tmp = new THREE.Vector3(),
    camQ = new THREE.Quaternion(),
    e = new THREE.Euler(0, 0, 0, "YXZ");
  const FOV = 90;
  // the glance: during a kick, a knee or a throw of yours, your eyes go to the striking foot (or hand), keeping it
  // GLANCE.keep radians below the middle of the view and within GLANCE.side of it across (at most GLANCE.most down, and
  // GLANCE.across to the side), from GLANCE.before seconds ahead of its blow (as the leg comes up, not while it's still on
  // the ground) until GLANCE.after past it, then back to his face (only from your own eyes; seconds of the move's own
  // time). glanceGoal() -> {pitch, yaw}: how far to turn the eyes now (radians)
  const GLANCE = {
      keep: 0.55,
      side: 0.42,
      most: 1.2,
      across: 0.8,
      rate: 10,
      before: 0.35,
      after: 0.25,
      limb: { fL: "foot_l", fR: "foot_r", hL: "hand_l", hR: "hand_r" },
    },
    limbW = new THREE.Vector3();
  const glance = { pitch: 0, yaw: 0 },
    NONE = { pitch: 0, yaw: 0 };
  const OWN = new Set(["punch", "kick", "throw", "block", "combo", "special"]); // (your own blows and blocks: the view stays on him)
  let carry = 1; // (how much a flip's turn carries the view: eased, so it never jumps)
  function glanceGoal() {
    const m = fighter.move;
    if (mode !== "fp" || !m || (m.kind !== "kick" && m.kind !== "throw"))
      return NONE;
    const mh = mainHit(m),
      h = mh && mh.h,
      at = h ? h.t0 : (m.release ?? m.dur * 0.6),
      end = h ? h.t1 : at; // (its main blow: the one that reaches furthest)
    const w =
      smoothstep01((fighter.t - (at - GLANCE.before)) / (GLANCE.before * 0.6)) *
      (1 - smoothstep01((fighter.t - end) / GLANCE.after));
    if (w <= 0) return NONE;
    const ln = h ? h.limb : "hR";
    body.bones[GLANCE.limb[ln] || LIMB_BONES[ln] || "hand_r"].getWorldPosition(
      limbW,
    ); // (a knee or an elbow: its own bone)
    const dx = limbW.x - eyeP.x,
      dz = limbW.z - eyeP.z,
      down = Math.atan2(limbW.y - eyeP.y, Math.max(0.2, Math.hypot(dx, dz))); // (the limb's angle from level: below is negative)
    let off = Math.atan2(dx, dz) - yaw;
    off = Math.atan2(Math.sin(off), Math.cos(off)); // (and across, from where you face)
    const across =
      Math.abs(off) > GLANCE.side ? off - Math.sign(off) * GLANCE.side : 0;
    return {
      pitch:
        w * Math.max(-GLANCE.most, Math.min(0, down + GLANCE.keep - pitch)),
      yaw: w * Math.max(-GLANCE.across, Math.min(GLANCE.across, across)),
    };
  }
  const over = { back: 3.6, up: 1.6, fov: 62, tilt: 0.3 },
    overGoal = { ...over }; // the brawl's view (and where it's easing to)
  // the blows knocking your view: each a direction and a size, rising at once and dying away
  const knocks = [],
    knock = { yaw: 0, pitch: 0, roll: 0 };
  function stepKnocks(dt) {
    knock.yaw = knock.pitch = knock.roll = 0;
    for (let i = knocks.length - 1; i >= 0; i--) {
      const k = knocks[i];
      k.t += dt;
      const env = k.t < 0.05 ? k.t / 0.05 : Math.exp(-(k.t - 0.05) / 0.08);
      if (k.t > 0.6) {
        knocks.splice(i, 1);
        continue;
      }
      knock.yaw += k.yaw * env;
      knock.pitch += k.pitch * env;
      knock.roll += k.roll * env;
    }
  }
  camera.near = 0.05;
  camera.updateProjectionMatrix();
  camera.layers.disable(2);
  // the head's own frame at rest, in the body's space: what it turns from
  body.rest();
  const headRest = body.bones.head.getWorldQuaternion(new THREE.Quaternion()),
    turnQ = new THREE.Quaternion(),
    yawQ = new THREE.Quaternion(),
    UP = new THREE.Vector3(0, 1, 0);

  function update(dt, real = dt) {
    // your view: on his face, always (the mouse doesn't move it)
    if (target) {
      const at =
        target.body && target.body.headPos
          ? target.body.headPos(tmp)
          : tmp.set(target.pos.x, target.pos.y + 1.6, target.pos.z);
      let k = Math.atan2(at.x - fighter.pos.x, at.z - fighter.pos.z) - yaw;
      k = Math.atan2(Math.sin(k), Math.cos(k));
      yaw += k * Math.min(1, real * 12);
      const hy = at.y - (fighter.pos.y + 1.62),
        hd = Math.hypot(at.x - fighter.pos.x, at.z - fighter.pos.z);
      pitch +=
        (Math.atan2(hy, Math.max(0.4, hd)) - pitch) * Math.min(1, real * 10);
    }
    fighter.yaw = yaw;
    // (no moving of your own, on foot or in the air: the game moves you, the orbit in the air, the chapters)
  }

  // which clip shows while the move is just standing: a step the way you're going, or flight
  function shown() {
    const m = fighter.move;
    if (!m) return null;
    if (fighter.flying)
      return m.kind === "move" || m.name === "stance" || m.name === "fly_rise"
        ? fighter.vel.length() > 4
          ? "fly"
          : "fly_rise"
        : null;
    if (m.name !== "stance") return null;
    const v = fighter.vel,
      f = v.x * Math.sin(yaw) + v.z * Math.cos(yaw),
      r = -v.x * Math.cos(yaw) + v.z * Math.sin(yaw);
    if (Math.hypot(f, r) < 0.6) return null;
    return Math.abs(f) > Math.abs(r)
      ? f > 0
        ? "step_f"
        : "step_b"
      : r > 0
        ? "step_r"
        : "step_l";
  }
  // the clip standing in for the stance (a step, a run) is kept at least 0.3 s, so a body moving on a diagonal doesn't
  // flip between two steps every frame
  let asNow = null,
    asFor = 9;
  const steady = (c) => {
    if (fighter.move?.name !== "stance" || fighter.flying) {
      asNow = c;
      asFor = 9;
      return c;
    }
    if (c !== asNow && asFor >= 0.3) {
      asNow = c;
      asFor = 0;
    }
    return asNow;
  };
  function pose(dt = 1 / 60) {
    if (bounds) bounds(fighter);
    body.root.position.copy(fighter.pos);
    body.root.rotation.set(0, fighter.yaw, 0);
    const moved = Math.hypot(fighter.pos.x - last.x, fighter.pos.z - last.z);
    last.copy(fighter.pos);
    if (dt > 0 && moved < 1)
      speed += (moved / dt - speed) * Math.min(1, dt * 8); // (a jump to a new place isn't speed)
    asFor += dt;
    if (fighter.move)
      anim.sync(fighter.move.name, fighter.t, { as: steady(shown()), speed });
    anim.look(target && target.body.headPos ? target.body.headPos(tmp) : null);
    anim.update(dt);
    coat.update(dt);
    if (weapon) weapon.update();
    // the camera at your eyes, riding your head (softened, or level with reduced motion)
    body.bones.head.getWorldPosition(eyeP);
    body.bones.head.getWorldQuaternion(headQ);
    stepKnocks(dt);
    const gg = glanceGoal(),
      gk = Math.min(1, dt * GLANCE.rate);
    glance.pitch += (gg.pitch - glance.pitch) * gk;
    glance.yaw += (gg.yaw - glance.yaw) * gk;
    e.set(
      pitch + glance.pitch + knock.pitch,
      yaw + glance.yaw + knock.yaw + Math.PI,
      knock.roll,
    );
    camQ.setFromEuler(e); // a camera looks down its own -z; you face +z
    tmp.set(0, EYE.up, -EYE.fwd).applyQuaternion(camQ);
    eyeW.copy(eyeP).add(tmp); // your eyes, whoever's camera is looking
    body.burn.uEye.value.copy(eyeW);
    if (mode === "fp") {
      camera.position.copy(eyeW);
      if (!reduce) {
        // a flip or a spin you're put through (a back flip, being thrown): how far the head has turned from where it
        // rests on the body, in the world; past a little, half of that turn carries the view with it. Not in a blow or
        // a block of your own: then your eyes stay on him, and a spinning leg sweeps through the view instead
        const own = !!fighter.move && OWN.has(fighter.move.kind);
        carry += ((own ? 0 : 1) - carry) * Math.min(1, dt * 8);
        yawQ.setFromAxisAngle(UP, fighter.yaw);
        turnQ.copy(yawQ).multiply(headRest).invert().premultiply(headQ);
        const ang = 2 * Math.acos(Math.min(1, Math.abs(turnQ.w)));
        if (ang > 0.6 && carry > 1e-3) {
          yawQ
            .identity()
            .slerp(turnQ, carry * 0.5 * Math.min(1, (ang - 0.6) * 1.2));
          camQ.premultiply(yawQ);
        }
      }
      camera.quaternion.copy(camQ);
    } else if (mode === "over") {
      for (const k of ["back", "up", "fov"])
        over[k] += (overGoal[k] - over[k]) * Math.min(1, dt * 2);
      tmp.set(0, over.up, -over.back).applyAxisAngle(UP, yaw);
      camera.position.copy(eyeP).add(tmp);
      e.set(
        pitch - over.tilt + knock.pitch * 0.5,
        yaw + Math.PI + knock.yaw * 0.5,
        knock.roll * 0.5,
      );
      camera.quaternion.setFromEuler(e);
      if (Math.abs(camera.fov - over.fov) > 0.01) {
        camera.fov = over.fov;
        camera.updateProjectionMatrix();
      }
    }
  }
  return {
    fighter,
    body,
    anim,
    coat,
    update,
    pose,
    // a weapon in your hands (pole.js), or none: your actions become its moves (combat.js's WEAPONS)
    hold(w) {
      if (weapon && weapon !== w) weapon.drop();
      weapon = w || null;
      fighter.weapon = w ? "pole" : null;
      if (w) w.hold(body);
    },
    get weapon() {
      return weapon;
    },
    view(m) {
      mode = m === "fp" ? chosen : m;
      if (mode === "fp") {
        camera.layers.disable(2);
        camera.fov = FOV;
        camera.updateProjectionMatrix();
      } else camera.layers.enable(2);
    },
    get mode() {
      return mode;
    },
    switchView() {
      chosen = chosen === "fp" ? "over" : "fp";
      if (mode === "fp" || mode === "over") this.view(chosen);
    },
    over(o) {
      Object.assign(overGoal, o);
    },
    lock(f) {
      target = f;
    },
    get knocked() {
      return (Math.hypot(knock.yaw, knock.pitch) * 180) / Math.PI;
    }, // how far a blow has your view now (degrees)
    kick(point, force = 1, part = "head") {
      const deg =
          (6 + (Math.min(3, Math.max(1, force)) - 1) * 4.5) *
          (reduce ? 0.3 : 1),
        a = (deg * Math.PI) / 180;
      // which side it hit: along your right (facing +z, your right is -x)
      const side = point
        ? Math.max(
            -1,
            Math.min(
              1,
              ((point.x - fighter.pos.x) * -Math.cos(yaw) +
                (point.z - fighter.pos.z) * Math.sin(yaw)) /
                0.15,
            ),
          )
        : 0;
      // the whole of it, split between sideways (away from the side it hit: turning right is the yaw going down, so a
      // blow on your left, side < 0, turns you right) and up (the head) or down (the body)
      const up = part === "head" ? 0.55 : -0.85,
        n = Math.hypot(side, up) || 1;
      knocks.push({
        t: 0,
        yaw: (side / n) * a,
        pitch: (up / n) * a,
        roll: side * a * 0.3,
      });
    },
    at(p, y = yaw) {
      fighter.pos.copy(p);
      yaw = y;
      fighter.yaw = y;
    },
    get yaw() {
      return yaw;
    },
    set yaw(v) {
      yaw = v;
    },
    get pitch() {
      return pitch;
    },
    set pitch(v) {
      pitch = v;
    },
    eye(out = new THREE.Vector3()) {
      return out.copy(eyeW);
    },
    dispose() {
      scene.remove(body.root);
      body.dispose();
    },
  };
}
