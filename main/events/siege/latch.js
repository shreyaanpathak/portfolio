/* THE SIEGE, the ones that get hold of you: a Sentinel that reaches the Neb hits its hull (it never passes through),
   grips where it hit, claws closed, and rides the ship. Each one shakes it (the view and the hull), cuts sparks out of
   it and drains the hull. Up to four at once; another one that comes at you then is knocked off. Shooting one frees it
   (it falls away); the EMP frees them all; a hard roll (A or D twice, quickly) flings off the one on that side.
     makeLatch(THREE, ship, {max, size}) -> {try(f, at) -> bool, near(f) -> bool, list, update(dt), shake, drain, free(f),
                                            freeAll(), roll(side), glass(on)}
   The hull is an ellipsoid round the ship's middle (its half sizes `size`, in the ship's own space, -z forward).
   f: a foe (siege-foes.js) with pos, rig, grip and state; while latched its state is 'latched' and this places it.
   glass(on): first person: the first one to grab you is moved onto the cockpit's windows, eye glowing in. */
export function makeLatch(
  THREE,
  ship,
  { max = 4, size = [5, 3.6, 11.5], sparks = null } = {},
) {
  const list = [],
    V = () => new THREE.Vector3(),
    S = new THREE.Vector3(...size);
  const tmp = V(),
    loc = V(),
    inv = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    m4 = new THREE.Matrix4(),
    up = new THREE.Vector3(0, 1, 0);
  let onGlass = false;
  // a point in the ship's own space, pushed out onto the hull's surface (and how far inside it was: < 1 is inside)
  const surface = (p, out) => {
    const k = Math.hypot(p.x / S.x, p.y / S.y, p.z / S.z) || 1;
    out.copy(p).divideScalar(k);
    return k;
  };
  const toShip = (w, out) => {
    ship.updateMatrixWorld();
    inv.copy(ship.matrixWorld).invert();
    return out.copy(w).applyMatrix4(inv);
  };
  const GLASS = new THREE.Vector3(0, 1.05, -10); // in front of the windows at the nose, at the pilot's eyes (pushed out onto the hull)

  function place(L) {
    // where it grips, on the hull, and its body standing off the hull along the surface's normal
    tmp.copy(L.at);
    ship.localToWorld(tmp);
    const n = V()
      .set(L.at.x / (S.x * S.x), L.at.y / (S.y * S.y), L.at.z / (S.z * S.z))
      .normalize()
      .transformDirection(ship.matrixWorld);
    L.f.pos.copy(tmp).addScaledVector(n, L.off);
    L.f.rig.position.copy(L.f.pos);
    // facing in, at the hull, shaking a little as it tears at it
    m4.lookAt(tmp, L.f.pos, up);
    q.setFromRotationMatrix(m4);
    L.f.rig.quaternion.slerp(q, 0.35); // (+z, its face, toward the hull)
    const j = L.jit;
    L.f.rig.position.add(
      V().set(
        (Math.random() - 0.5) * j,
        (Math.random() - 0.5) * j,
        (Math.random() - 0.5) * j,
      ),
    );
    L.f.rig.updateMatrixWorld(true);
  }
  const api = {
    list,
    get shake() {
      return Math.min(1, list.length * 0.35);
    },
    get drain() {
      return 0.03 * list.length;
    },
    // is this one at the hull (its head inside the hull's shell)?
    near(f) {
      return surface(toShip(f.head(tmp), loc), V()) < 1.08;
    },
    try(f, at = null) {
      if (list.some((L) => L.f === f)) return true;
      const w = at || f.head(V());
      if (list.length >= max) {
        if (f.vel)
          f.vel.addScaledVector(
            V().subVectors(f.pos, ship.position).normalize(),
            6,
          );
        if (f.state === "lunge") f.state = "recover";
        return false;
      }
      const p = toShip(w, V());
      surface(p, p);
      const glass = onGlass && !list.some((L) => L.glass);
      if (glass) surface(GLASS, p);
      // (it's huge: its body stands off the hull so that its face, not its middle, is what touches)
      const face = f.head(V()).distanceTo(f.rig.getWorldPosition(V()));
      const L = {
        f,
        at: p,
        off: face + (glass ? 1.1 : 0.5),
        jit: 0.06,
        glass,
        t: 0,
      };
      list.push(L);
      f.state = "latched";
      f.furyTo = 1;
      f.grip.amp = 1.4;
      f.grip.speed = 7;
      place(L);
      return true;
    },
    free(f) {
      const i = list.findIndex((L) => L.f === f);
      if (i < 0) return false;
      const L = list.splice(i, 1)[0];
      L.f.state = "drop";
      L.f.fallV = V()
        .subVectors(L.f.pos, ship.position)
        .normalize()
        .multiplyScalar(8)
        .add(V().set(0, -2, 0));
      L.f.eyeLevel = 0;
      L.f.furyTo = 0;
      L.f.grip.amp = 0.1;
      return true;
    },
    freeAll() {
      list.slice().forEach((L) => api.free(L.f));
    },
    // a hard roll: the one on that side (the ship's own left or right) is flung off
    roll(side) {
      const s = side === "left" ? -1 : 1;
      let n = 0;
      list.slice().forEach((L) => {
        if (Math.sign(L.at.x || 1) === s || Math.abs(L.at.x) < 0.4) {
          api.free(L.f);
          n++;
        }
      });
      return n;
    },
    glass(on) {
      onGlass = on;
    },
    update(dt) {
      for (const L of list) {
        L.t += dt;
        place(L);
        if (sparks && Math.random() < dt * 9) {
          tmp.copy(L.at);
          ship.localToWorld(tmp);
          sparks.emit(
            tmp.clone(),
            V().subVectors(tmp, ship.position).normalize(),
            6,
            { speed: 6, spread: 1.2, life: 0.5, kind: 0 },
          );
        }
      }
    },
  };
  return api;
}
