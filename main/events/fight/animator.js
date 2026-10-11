/* THE FIGHT, a body in motion: plays the moves (moves.js) on one body (body.js), one at a time, crossfading, and lays
   over them what a fighter does whatever the move: the head and neck tracking the other one, a flinch when hit.
     makeAnimator(THREE, body, moves) -> {play(name, {fade, speed, at}), sync(name, t, {fade, as, speed}), current, def, t, progress,
                                          done, update(dt) -> travel, look(at), flinch(part, side), scale}
   sync(name, t): the body posed to a move at a moment someone else keeps (combat.js's clock): crossfading in when the move
   changes, then held to that moment each frame (as: a clip to draw in its place, e.g. a step while the move is the stance;
   speed: how fast the body is going over the ground, m/s, which a walk or a run (a clip with a pace) is played to).
   update(dt) advances the move by dt * its speed * scale (scale: bullet time) and returns how far the move carried
   the body since the last update, in its own space ([dx, dz]: forward is +z), for whoever moves the body to apply.
   No pose ever jumps: whenever the move changes, starts again or skips in time, the difference between where the body
   was and where the new pose puts it is carried over and eased away over EASE seconds (inertialization: no lag added
   to the motion itself); and every bone follows its pose with a lag of FOLLOW seconds, too short to see as a delay,
   long enough that no bone ever jerks or doubles back from one frame to the next. */
const LOOKS = { react: 0.25, special: 0.6 },
  EASE = 0.18,
  FOLLOW = 0.02;

export function makeAnimator(THREE, body, moves) {
  const mixer = new THREE.AnimationMixer(body.root),
    actions = {};
  let cur = null,
    curDef = null,
    lookAt = null,
    flinchT = 0,
    flinchPart = null,
    flinchSide = 1,
    lastTravel = [0, 0];
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  // the carried-over difference: for every animated bone (the coat swings by itself), its last pose and the offset
  const B = Object.values(body.bones).filter((b) => !/^coat_/.test(b.name)),
    lastQ = B.map((b) => b.quaternion.clone()),
    offQ = B.map(() => new THREE.Quaternion());
  const pelvis = body.bones.pelvis,
    lastP = pelvis.position.clone(),
    offP = V(0, 0, 0),
    qI = new THREE.Quaternion(),
    qa = new THREE.Quaternion();
  const outQ = B.map((b) => b.quaternion.clone()),
    outP = pelvis.position.clone();
  // each bone's clean pose (the clip's, before anything is laid over it): every frame starts from it, so a bone the
  // clip doesn't drive (a motion capture without the fingers, say) never collects what's laid over it frame on frame
  const rawQ = B.map((b) => b.quaternion.clone()),
    rawP = pelvis.position.clone();
  let jump = false,
    easeT = EASE,
    fresh = true;
  const action = (name) => {
    if (actions[name]) return actions[name];
    const c = moves.clip(name, body),
      d = moves.def(name);
    if (!c || !d) return null;
    const a = mixer.clipAction(c);
    a.setLoop(d.loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity);
    a.clampWhenFinished = !d.loop;
    return (actions[name] = a);
  };
  // how far a move has carried the body by clip time t: its own curve (motion capture, scaled) or its distance, eased
  function travel(d, t) {
    if (!d) return [0, 0];
    if (d.root) {
      const r = d.root;
      let i = 0;
      while (i < r.length - 2 && r[i + 1][0] <= t) i++;
      const [t0, x0, z0] = r[i],
        [t1, x1, z1] = r[Math.min(i + 1, r.length - 1)],
        u = t1 > t0 ? Math.min(1, Math.max(0, (t - t0) / (t1 - t0))) : 1;
      return [(x0 + (x1 - x0) * u) * d.travel, (z0 + (z1 - z0) * u) * d.travel];
    }
    if (!d.travel) return [0, 0];
    const u = Math.min(1, t / d.dur);
    return [0, d.travel * u * u * (3 - 2 * u)];
  }
  const api = {
    scale: 1,
    play(name, { speed = null, at = 0 } = {}) {
      const a = action(name);
      if (!a) return null;
      const d = moves.def(name);
      a.reset();
      a.time = at;
      a.timeScale = speed ?? d.speed;
      a.setEffectiveWeight(1);
      a.play();
      if (cur && cur !== a) cur.stop(); // (no crossfade: the jump is eased away instead)
      jump = !!cur; // (the very first move has nothing before it to ease away from)
      cur = a;
      curDef = d;
      lastTravel = travel(d, at);
      return a;
    },
    sync(name, t, { fade = 0.08, as = null, speed = null } = {}) {
      const shown = as || name;
      if (!curDef || curDef.name !== shown)
        api.play(shown, { fade, at: as ? 0 : t });
      // a walk or a run goes at the body's own speed over the ground, so its feet don't slide
      if (cur && curDef.pace && speed !== null)
        cur.timeScale = Math.min(3, Math.max(0.3, speed / curDef.pace));
      else if (cur && !as) {
        const was = cur.time;
        cur.time = curDef.loop ? t % curDef.dur : Math.min(t, curDef.dur);
        cur.timeScale = 0; // held to the given moment
        if (
          (cur.time < was - 1e-3 && !curDef.loop) ||
          Math.abs(cur.time - was) > 0.12
        )
          jump = true;
      } // (started again, or skipped)
      else if (cur) cur.timeScale = curDef.speed || 1; // a stand-in runs on its own
    },
    get current() {
      return curDef ? curDef.name : null;
    },
    get blending() {
      return easeT < EASE ? +(1 - easeT / EASE).toFixed(2) : 0;
    }, // (how much of a jump is still being eased away)
    get def() {
      return curDef;
    },
    get t() {
      return cur ? cur.time : 0;
    },
    get progress() {
      return cur && curDef ? cur.time / curDef.dur : 0;
    },
    get done() {
      return !cur || (!curDef.loop && cur.time >= curDef.dur - 1e-3);
    },
    look(at) {
      lookAt = at ? (lookAt || V()).copy(at) : null;
    },
    flinch(part = "head", side = 1) {
      flinchT = 0.28;
      flinchPart = part;
      flinchSide = side;
    },
    update(dt) {
      B.forEach((b, i) => b.quaternion.copy(rawQ[i]));
      pelvis.position.copy(rawP);
      mixer.update(dt * api.scale);
      B.forEach((b, i) => rawQ[i].copy(b.quaternion));
      rawP.copy(pelvis.position);
      // the pose's jump, carried over and eased away
      if (jump) {
        jump = false;
        easeT = 0;
        B.forEach((b, i) =>
          offQ[i].copy(lastQ[i]).multiply(qa.copy(b.quaternion).invert()),
        );
        offP.subVectors(lastP, pelvis.position);
      }
      if (easeT < EASE) {
        easeT = Math.min(EASE, easeT + dt * api.scale);
        const u = easeT / EASE,
          w = 1 - u * u * (3 - 2 * u);
        B.forEach((b, i) =>
          b.quaternion.premultiply(qa.copy(qI).slerp(offQ[i], w)),
        );
        pelvis.position.addScaledVector(offP, w);
      }
      B.forEach((b, i) => lastQ[i].copy(b.quaternion));
      lastP.copy(pelvis.position);
      // the follow: each bone a little behind its pose (none the first time, and none with no time passing)
      const f =
        fresh || !FOLLOW
          ? 1
          : dt > 0
            ? 1 - Math.exp((-dt * api.scale) / FOLLOW)
            : 0;
      fresh = false;
      B.forEach((b, i) => {
        outQ[i].slerp(b.quaternion, f);
        b.quaternion.copy(outQ[i]);
      });
      outP.lerp(pelvis.position, f);
      pelvis.position.copy(outP);
      body.root.updateMatrixWorld(true);
      const now = travel(curDef, cur ? cur.time : 0),
        out = [now[0] - lastTravel[0], now[1] - lastTravel[1]];
      lastTravel = now;
      // the head keeps on him, less while being hit or mid-spin
      if (lookAt) body.aimHead(lookAt, LOOKS[curDef?.kind] ?? 0.85);
      // a blow's flinch, laid over the move
      if (flinchT > 0) {
        flinchT = Math.max(0, flinchT - dt * api.scale);
        const j = Math.sin((flinchT / 0.28) * Math.PI);
        const q = new THREE.Quaternion().setFromEuler(
          new THREE.Euler(
            flinchPart === "head" ? -0.45 * j : 0.35 * j,
            0.35 * j * flinchSide,
            0,
          ),
        );
        const b = flinchPart === "head" ? body.bones.head : body.bones.spine_02;
        b.quaternion.multiply(q);
        b.updateMatrixWorld(true);
      }
      body.chest(body.burn.uCore.value); // the burn starts in the chest
      return out;
    },
  };
  return api;
}
