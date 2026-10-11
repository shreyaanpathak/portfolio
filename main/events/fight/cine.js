/* THE FIGHT, the cinematic shots: third-person cameras cut in for the set pieces, and a slow replay round a finisher.
   While a shot runs your whole body is drawn (your head too), the fight's clock keeps going (slowed, in a replay), and
   what you press is dropped; when it ends the view cuts back to your eyes, where it was.
     makeCine(THREE, camera, {reduce, you, controls}) -> {shot(kind, opts) -> Promise (resolves when it ends), cut(),
                                                         update(dt), active, kind, scale}
   update(dt): each frame after the bodies are posed (it places the camera). scale: how fast the fight should run now
   (a replay: a quarter); whoever steps the combat multiplies by it.
   Kinds (opts: points are Vector3s, Object3Ds, fighters ({pos}) or functions (out) -> out):
     walk {you}            behind you, walking down the street (4 s)
     face {a, b, dist, up}   the two of you face to face, low, from the side (3 s; dist: metres off, 2.2; up: the
                           camera's height over a's feet, 0.55)
     orbit {at, r, h, from, sweep}   round a point (3 s)
     replay {at, from}     round a finisher's impact, slowly, while time crawls (1.2 s)
     follow {target}       behind a body flying (2.5 s)
     hole {at, out}        from outside the building, looking in at the hole (2.5 s)
     crane {at, h0, h1}    rising up the towers, or dropping into the crater (3 s)
     over {him, you}       over his shoulder, onto you (2.5 s)
     fixed {at, look, up}  a camera put in one place, turning to follow what it looks at (up: metres above that
                           point it looks, 1) (2 s)
   opts.dur: a length of your own; opts.fov: a lens of your own (degrees, tall); opts.input: what you press still counts
   (a shot you fight through); opts.scale: how fast the fight runs through it (a replay's own: a quarter). Reduced motion: a shot is a cut: the camera holds still through it, no zooms. */
const DUR = {
  walk: 4,
  face: 3,
  orbit: 3,
  replay: 1.2,
  follow: 2.5,
  hole: 2.5,
  crane: 3,
  over: 2.5,
  fixed: 2,
};
const SCALE = { replay: 0.25 }; // (how fast the fight runs through a kind of shot, if not at full speed)
const FOV = { face: 38, replay: 42, over: 45 };

export function makeCine(
  THREE,
  camera,
  { reduce = false, you = null, controls = null } = {},
) {
  const V = () => new THREE.Vector3(),
    UP = new THREE.Vector3(0, 1, 0);
  const save = { p: V(), q: new THREE.Quaternion(), fov: camera.fov };
  const pos = V(),
    look = V(),
    a = V(),
    b = V(),
    d = V(),
    side = V(),
    trail = V(),
    prev = V();
  let cur = null;
  const ease = (u) => u * u * (3 - 2 * u);
  const at = (x, out) =>
    typeof x === "function"
      ? x(out)
      : x && x.isVector3
        ? out.copy(x)
        : x && x.isObject3D
          ? x.getWorldPosition(out)
          : x && x.pos
            ? out.copy(x.pos)
            : out.set(0, 0, 0);
  const yawOf = (x) => (x && x.yaw !== undefined ? x.yaw : 0);

  // where the camera is at u (0..1) through each kind of shot, and what it looks at
  const POSE = {
    walk(o, u) {
      at(o.you, a);
      const y = yawOf(o.you);
      d.set(Math.sin(y), 0, Math.cos(y));
      side.set(-d.z, 0, d.x);
      pos
        .copy(a)
        .addScaledVector(d, -(3.4 - 1.4 * u))
        .addScaledVector(side, 0.4)
        .add(UP.clone().multiplyScalar(1.75));
      look.copy(a).addScaledVector(d, 5).y += 1.45;
    },
    face(o, u) {
      at(o.a, a);
      at(o.b, b);
      d.subVectors(b, a).setY(0);
      const len = d.length() || 1;
      d.divideScalar(len);
      side.set(-d.z, 0, d.x);
      look.addVectors(a, b).multiplyScalar(0.5);
      pos
        .copy(look)
        .addScaledVector(side, Math.max(o.dist ?? 2.2, len * 1.3) - 0.5 * u);
      pos.y = a.y + (o.up ?? 0.55);
      look.y += 1.4;
    },
    orbit(o, u) {
      at(o.at, a);
      const r = o.r ?? 3.5,
        ang = (o.from ?? 0) + (o.sweep ?? 1.4) * ease(u);
      pos.set(
        a.x + Math.sin(ang) * r,
        a.y + (o.h ?? 1.6),
        a.z + Math.cos(ang) * r,
      );
      look.copy(a).y += 1.2;
    },
    replay(o, u) {
      at(o.at, a);
      const ang = (o.from ?? 0) + 0.9 * u,
        r = 2.6 - 0.4 * u;
      pos.set(
        a.x + Math.sin(ang) * r,
        a.y + 0.1 + 0.3 * u,
        a.z + Math.cos(ang) * r,
      );
      look.copy(a);
    },
    follow(o, u, dt) {
      at(o.target, a);
      if (u === 0 || !dt) {
        trail.set(0, 0, -1);
        prev.copy(a);
      }
      d.subVectors(a, prev);
      if (d.lengthSq() > 1e-6)
        trail.lerp(d.normalize(), Math.min(1, dt * 3)).normalize();
      prev.copy(a);
      pos.copy(a).addScaledVector(trail, -(o.back ?? 4)).y += o.up ?? 1.2;
      look.copy(a);
    },
    hole(o, u) {
      at(o.at, a);
      d.copy(o.out || V().set(1, 0, 0)).normalize();
      pos.copy(a).addScaledVector(d, 7 + 2 * ease(u));
      pos.y += 0.5;
      look.copy(a);
    },
    crane(o, u) {
      at(o.at, a);
      const h = (o.h0 ?? 1) + ((o.h1 ?? 30) - (o.h0 ?? 1)) * ease(u),
        r = o.r ?? 6,
        ang = o.from ?? 0.6;
      pos.set(a.x + Math.sin(ang) * r, a.y + h, a.z + Math.cos(ang) * r);
      look.copy(o.look ? at(o.look, b) : a);
      look.y += Math.max(1, h * 0.6);
    },
    over(o, u) {
      at(o.him, a);
      at(o.you, b);
      d.subVectors(b, a).setY(0).normalize();
      side.set(-d.z, 0, d.x);
      pos
        .copy(a)
        .addScaledVector(d, -1.35 + 0.2 * u)
        .addScaledVector(side, -0.6);
      pos.y = a.y + 1.9;
      look.copy(b).y += 1.35;
    },
    fixed(o) {
      at(o.at, pos);
      at(o.look, look);
      look.y += o.up ?? 1;
    },
  };

  function place(dt) {
    const u = Math.min(1, cur.t / cur.dur);
    if (reduce) {
      if (!cur.fixed) {
        POSE[cur.kind](cur.opts, 0.5, 0);
        cur.fixed = [pos.clone(), look.clone()];
      }
      pos.copy(cur.fixed[0]);
      look.copy(cur.fixed[1]);
    } else POSE[cur.kind](cur.opts, u, dt);
    camera.position.copy(pos);
    camera.lookAt(look);
  }
  function finish() {
    if (!cur) return;
    const c = cur;
    cur = null;
    camera.fov = save.fov;
    camera.updateProjectionMatrix();
    camera.position.copy(save.p);
    camera.quaternion.copy(save.q);
    if (you) you.view("fp");
    else camera.layers.disable(2);
    if (controls && !c.opts.input) controls.hold(false);
    c.resolve();
  }
  return {
    shot(kind, opts = {}) {
      if (!POSE[kind]) return Promise.reject(new Error("no shot " + kind));
      if (cur) finish();
      else {
        save.p.copy(camera.position);
        save.q.copy(camera.quaternion);
        save.fov = camera.fov;
      }
      return new Promise((resolve) => {
        cur = {
          kind,
          opts,
          t: 0,
          dur: opts.dur ?? DUR[kind],
          resolve,
          fixed: null,
        };
        if (you) you.view("tp");
        else camera.layers.enable(2);
        if (controls && !opts.input) controls.hold(true);
        if ((opts.fov || FOV[kind]) && !reduce) {
          camera.fov = opts.fov || FOV[kind];
          camera.updateProjectionMatrix();
        }
        place(0);
      });
    },
    cut() {
      finish();
    },
    update(dt) {
      if (!cur) return;
      cur.t += dt;
      if (cur.t >= cur.dur) return finish();
      place(dt);
    },
    get active() {
      return !!cur;
    },
    get kind() {
      return cur ? cur.kind : null;
    },
    get scale() {
      return cur ? (cur.opts.scale ?? SCALE[cur.kind] ?? 1) : 1;
    },
  };
}
