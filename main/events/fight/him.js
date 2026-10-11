/* THE FIGHT, him: Agent Smith's body (main/models/smith.glb) as a fighter in the combat (combat.js), posed each frame
   to the move and moment the combat says, his head on your eyes, a step the way he's going when he walks.
     makeHim(THREE, scene, gltf, moves, combat, {look, id}) -> {fighter, body, anim, pose(dt), at(pos, yaw), dispose()}
     gaitFor(fighter) -> the clip his feet show for how he's moving (a walk, a step, a run, flight), or null
   id: the fighter's ('smith', the real one, unless it's one of the brawl's)
   look(): where his eyes go (your eyes); pose(dt): after combat.update. */
import { makeBody, LIMB_BONES } from "./body.js";
import { makeAnimator } from "./animator.js";

const LIMB = LIMB_BONES;
// the speeds over the ground (m/s, forward) from which his feet walk (the walk clip, played to his pace: a fighting
// shuffle at a walk's speed slides along the road), jog and run; under GAIT.walk, a fighting step
const GAIT = { still: 0.5, walk: 1.4, jog: 3.2, run: 7 };

// standing and moving: the step a fighter's feet would take (a clip standing in for his stance), flight, or null (the
// move he's in, as it is)
export function gaitFor(fighter) {
  const m = fighter.move;
  if (!m) return null;
  if (fighter.flying)
    return m.kind === "move" || m.name === "stance"
      ? fighter.vel.length() > 4
        ? "fly"
        : "fly_rise"
      : null;
  if (m.name !== "stance") return null;
  const v = fighter.vel,
    y = fighter.yaw,
    f = v.x * Math.sin(y) + v.z * Math.cos(y),
    r = -v.x * Math.cos(y) + v.z * Math.sin(y);
  if (Math.hypot(f, r) < GAIT.still) return null;
  if (Math.abs(f) > Math.abs(r))
    return f > 0
      ? f > GAIT.run
        ? "run"
        : f > GAIT.jog
          ? "jog"
          : f > GAIT.walk
            ? "walk"
            : "step_f"
      : "step_b";
  return r > 0 ? "step_r" : "step_l";
}

export function makeHim(
  THREE,
  scene,
  gltf,
  moves,
  combat,
  { look = null, id = "smith" } = {},
) {
  const body = makeBody(THREE, gltf, { kind: "smith", near: true });
  scene.add(body.root);
  const anim = makeAnimator(THREE, body, moves),
    tmp = new THREE.Vector3(),
    last = new THREE.Vector3();
  let speed = 0; // how fast he's going over the ground (m/s, smoothed): what his walk or run is played to
  const fighter = combat.add({
    id,
    side: "smith",
    pos: new THREE.Vector3(),
    yaw: 0,
    body: {
      limb: (n, out) => body.bones[LIMB[n]].getWorldPosition(out),
      hurt: (out) => body.hurt(out),
      headPos: (out) => body.headPos(out),
    },
  });
  const shown = () => gaitFor(fighter);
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
  return {
    fighter,
    body,
    anim,
    pose(dt) {
      body.root.position.copy(fighter.pos);
      body.root.rotation.set(0, fighter.yaw, 0);
      const moved = Math.hypot(fighter.pos.x - last.x, fighter.pos.z - last.z);
      last.copy(fighter.pos);
      if (dt > 0 && moved < 1)
        speed += (moved / dt - speed) * Math.min(1, dt * 8); // (a jump to a new place isn't speed)
      asFor += dt;
      if (fighter.move)
        anim.sync(fighter.move.name, fighter.t, { as: steady(shown()), speed });
      anim.look(look ? look(tmp) : null);
      anim.update(dt);
    },
    at(p, yaw = fighter.yaw) {
      fighter.pos.copy(p);
      fighter.yaw = yaw;
    },
    dispose() {
      scene.remove(body.root);
      body.dispose();
    },
  };
}
