/* THE FIGHT, your coat: the chains of bones in its skirt (round you from the waist down; made by tools/rig_onto.js)
   swung by springs, so it trails when you move, swings when you turn, flares out when you spin
   or fly, and stays off your thighs when you kick.
     makeCoat(THREE, root) -> {update(dt), tips(out), reset()}   root: your figure (main/models/you.glb)
   Each bone's tail is a weight on a string (Verlet: it keeps its momentum, gravity pulls it down, a weak spring keeps
   the coat's shape, the air slows it a little), held at the bone's length and pushed out of the legs; the bone is
   turned to point at it. Spun, the weights swing out like a conical pendulum's, and the coat flares. */
const G = 9.8,
  K = 10,
  DRAG = 1.5,
  THIGH = 0.12;

export function makeCoat(THREE, root) {
  const bones = {};
  root.traverse((o) => {
    if (o.isBone) bones[o.name] = o;
  });
  // every chain the figure has (coat_<chain>_<n>, from the waist down), whatever their number and length
  const names = [
    ...new Set(
      Object.keys(bones)
        .map((n) => (/^coat_([a-z]+)_\d+$/.exec(n) || [])[1])
        .filter(Boolean),
    ),
  ];
  const chains = names
    .map((c) =>
      [1, 2, 3, 4, 5, 6].map((i) => bones[`coat_${c}_${i}`]).filter(Boolean),
    )
    .filter((ch) => ch.length);
  const legs = ["l", "r"]
    .map((s) => [bones[`thigh_${s}`], bones[`calf_${s}`], bones[`foot_${s}`]])
    .filter((l) => l.every(Boolean));
  const V = () => new THREE.Vector3(),
    Q = () => new THREE.Quaternion();
  // each bone: its rest rotation and the line to its tail (the next bone; the last one's hem as far again)
  const S = [];
  chains.forEach((ch) =>
    ch.forEach((b, i) => {
      const off = (ch[i + 1] ? ch[i + 1].position : ch[i].position).clone();
      S.push({
        b,
        q0: b.quaternion.clone(),
        off,
        len: off.length(),
        p: V(),
        prev: V(),
        live: false,
      });
    }),
  );
  const head = V(),
    tail = V(),
    d0 = V(),
    d1 = V(),
    pq = Q(),
    rq = Q(),
    tq = Q(),
    a = V(),
    c = V(),
    ab = V(),
    ws = V();
  // a point pushed out of the capsule round a thigh and a shin
  function clear(p) {
    for (const [t, k, f] of legs) {
      for (const [x, y] of [
        [t, k],
        [k, f],
      ]) {
        x.getWorldPosition(a);
        y.getWorldPosition(c);
        ab.subVectors(c, a);
        const u = Math.max(
            0,
            Math.min(1, d0.subVectors(p, a).dot(ab) / ab.lengthSq()),
          ),
          near = a.addScaledVector(ab, u);
        const dd = d1.subVectors(p, near),
          l = dd.length();
        if (l < THIGH && l > 1e-6) p.copy(near).addScaledVector(dd, THIGH / l);
      }
    }
  }
  function step(s, dt) {
    const b = s.b;
    b.parent.updateWorldMatrix(true, false);
    b.parent.getWorldQuaternion(pq);
    rq.copy(pq).multiply(s.q0);
    b.getWorldPosition(head);
    b.parent.getWorldScale(ws);
    tail.copy(s.off).multiplyScalar(ws.x).applyQuaternion(rq).add(head); // where the tail hangs at rest
    if (!s.live) {
      s.p.copy(tail);
      s.prev.copy(tail);
      s.live = true;
    }
    // its momentum (less the air's), gravity, and a weak pull back to where it hangs at rest
    d0.subVectors(s.p, s.prev).multiplyScalar(Math.max(0, 1 - DRAG * dt));
    s.prev.copy(s.p);
    d1.subVectors(tail, s.p).multiplyScalar(K);
    d1.y -= G;
    s.p.add(d0).addScaledVector(d1, dt * dt);
    const L = s.len * ws.x;
    d1.subVectors(s.p, head);
    s.p.copy(head).addScaledVector(d1.normalize(), L);
    clear(s.p);
    // the bone turned to point at it
    d0.subVectors(tail, head).normalize();
    d1.subVectors(s.p, head).normalize();
    tq.setFromUnitVectors(d0, d1).multiply(rq);
    b.quaternion.copy(pq.invert().multiply(tq));
    b.updateMatrixWorld(true);
  }
  return {
    update(dt) {
      dt = Math.min(dt, 1 / 30);
      if (dt <= 0) return;
      S.forEach((s) => step(s, dt));
    },
    tips(out = []) {
      chains.forEach((ch, i) => {
        const s = S.find((x) => x.b === ch[ch.length - 1]);
        out[i] = (out[i] || V()).copy(s.p);
      });
      return out;
    },
    reset() {
      S.forEach((s) => {
        s.live = false;
        s.b.quaternion.copy(s.q0);
      });
    },
  };
}
