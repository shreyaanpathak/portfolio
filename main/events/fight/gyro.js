/* THE FIGHT, the gyro: the orbit tumbling through every way up (the air, chapter 4). The fight's own frame (your body and
   his, its effects, your view) is turned round the orbit's centre against the world, round an axis that wanders over
   the whole sphere, so in time every way up comes round: he still faces you, your feet are no longer always to the
   ground, and from your eyes it's the city that wheels round you (you're spinning, not turning on the spot). The fight
   itself (combat.js) stays upright in its own frame, so the blows land as ever. Off, it eases back upright (GYRO.ease).
     makeGyro(THREE, {reduce, rand}) -> {on, update(dt), apply(objects, centre), restore(), reset(), active, q}
   apply(objects, centre): just before the frame's drawn, each object turned round centre (its own place kept);
   restore(): just after, each back where it was. q: the turn now (identity: upright). With reduced motion it never
   turns. */
// rate: rad/s it turns; wander: rad/s its axis drifts (over the sphere); ease: how fast it comes upright again (1/s)
const GYRO = { rate: 1.1, wander: 0.9, ease: 2.2 };

export function makeGyro(THREE, { reduce = false, rand = Math.random } = {}) {
  const q = new THREE.Quaternion(),
    up = new THREE.Quaternion(),
    step = new THREE.Quaternion(),
    axis = new THREE.Vector3(1, 0.3, 0.2).normalize(),
    drift = new THREE.Vector3(),
    tmp = new THREE.Vector3();
  const kept = []; // the objects apply() turned, and where each was
  let on = false;
  return {
    get on() {
      return on;
    },
    set on(v) {
      on = !!v && !reduce;
    },
    get active() {
      return 1 - Math.abs(q.w) > 1e-6;
    },
    q,
    update(dt) {
      if (dt <= 0) return;
      if (on) {
        // its axis drifts a little each frame (a random turn of its own), so over time it points every way
        drift
          .set(rand() - 0.5, rand() - 0.5, rand() - 0.5)
          .cross(axis)
          .normalize();
        if (drift.lengthSq() > 0)
          axis.applyAxisAngle(drift, GYRO.wander * dt).normalize();
        q.premultiply(step.setFromAxisAngle(axis, GYRO.rate * dt)).normalize();
      } else if (this.active) {
        q.slerp(up, 1 - Math.exp(-GYRO.ease * dt));
        if (1 - Math.abs(q.w) < 1e-5) q.identity();
      }
    },
    apply(objects, centre) {
      kept.length = 0;
      if (!this.active) return;
      for (const o of objects) {
        if (!o) continue;
        kept.push([o, o.position.clone(), o.quaternion.clone()]);
        tmp.subVectors(o.position, centre).applyQuaternion(q);
        o.position.copy(centre).add(tmp);
        o.quaternion.premultiply(q);
        o.updateMatrixWorld(true);
      }
    },
    restore() {
      for (const [o, p, r] of kept) {
        o.position.copy(p);
        o.quaternion.copy(r);
        o.updateMatrixWorld(true);
      }
      kept.length = 0;
    },
    reset() {
      on = false;
      q.identity();
    },
  };
}
