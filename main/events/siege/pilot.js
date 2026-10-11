/* THE SIEGE, flying the Nebuchadnezzar. The mouse is your eyes and the ship follows them: move it and the Neb turns
   (the pointer is locked, the crosshair stays in the middle); W and S speed up and slow down, A and D slide sideways;
   V switches between the helm (first person, cockpit.js) and a camera chasing the ship (third person, neb.js).
     buildPilot(THREE, {tex, neb, reduce}) -> {ship, camera, view, setView(v), toggleView(), hardRoll(side), look(dx, dy), update(dt, input),
                                              guns(out[2]), forward(out), st:{speed, shake, yawRate, pitchRate}, cockpit, radius}
   input: {throttle (-1 slow .. 1 fast), strafe (-1 left .. 1 right), still (on the pad: it doesn't move)}. The ship looks down its -z. */
import { buildCockpit } from "./cockpit.js";

export const LENGTH = 22; // the Neb, nose to tail, as it flies here

export function buildPilot(THREE, { tex, neb = null, reduce = false } = {}) {
  const ship = new THREE.Group();
  const camera = new THREE.PerspectiveCamera(72, 1, 0.04, 2600);
  // the outside of the ship (third person), scaled from its 34 m model
  const k = LENGTH / 34;
  // (the ship's own point, where it flies from and what collides, is the middle of its hull)
  if (neb) {
    neb.group.scale.setScalar(k);
    neb.group.position.set(0, -5 * k, 0);
    ship.add(neb.group);
    neb.light.position.set(0, -6 * k, 0);
    ship.add(neb.light);
  }
  // the helm, round the pilot's eyes at the nose
  const eye = new THREE.Vector3(0, 1.6 * k, -14.2 * k); // behind the windows at the nose
  const pit = buildCockpit(THREE, { tex, reduce });
  const head = new THREE.Group();
  head.position.copy(eye);
  ship.add(head);
  head.add(pit.group);

  const st = { speed: 16, shake: 0, yawRate: 0, pitchRate: 0 };
  let yaw = 0,
    pitch = 0,
    tyaw = 0,
    tpitch = 0,
    roll = 0,
    spinT = 0,
    spinDir = 1; // spin: a hard roll, all the way round
  let view = "fp";
  const tpOff = new THREE.Vector3(0, 6.5, 21),
    tpLook = new THREE.Vector3(0, 2.2, -24);
  const camPos = new THREE.Vector3(),
    camGoal = new THREE.Vector3(),
    lookGoal = new THREE.Vector3(),
    lookAt = new THREE.Vector3(),
    e = new THREE.Euler(0, 0, 0, "YXZ");
  const fwd = new THREE.Vector3(),
    right = new THREE.Vector3(),
    up = new THREE.Vector3();

  function setView(v) {
    view = v;
    if (v === "fp") {
      head.add(camera);
      camera.position.set(0, 0, 0);
      camera.rotation.set(0, 0, 0);
      pit.group.visible = true;
      if (neb) neb.group.visible = false;
    } else {
      if (ship.parent) ship.parent.add(camera);
      pit.group.visible = false;
      if (neb) neb.group.visible = true;
      camPos.copy(ship.localToWorld(camGoal.copy(tpOff)));
      camera.position.copy(camPos);
    }
  }
  // the ship takes its heading from where you're looking: set it to face a point (at the start)
  function face(at) {
    const d = at.clone().sub(ship.position).normalize();
    tyaw = yaw = Math.atan2(-d.x, -d.z);
    tpitch = pitch = Math.asin(Math.max(-1, Math.min(1, d.y)));
    apply();
  }
  function apply() {
    const u = spinT > 0 ? 1 - spinT / 0.6 : 0,
      s = spinT > 0 ? spinDir * Math.PI * 2 * u * u * (3 - 2 * u) : 0;
    e.set(pitch, yaw, roll + s, "YXZ");
    ship.quaternion.setFromEuler(e);
  }
  // the mouse: pixels moved, turned into where you want to look
  const SENS = 0.0022;
  function look(dx, dy) {
    tyaw -= dx * SENS;
    tpitch = Math.max(-1.25, Math.min(1.25, tpitch - dy * SENS));
  }

  function update(dt, input = {}) {
    // the ship swings after your eyes, quick but not instant; it banks into the turn
    const a = 1 - Math.exp(-dt * 9);
    const dy = (tyaw - yaw) * a,
      dp = (tpitch - pitch) * a;
    yaw += dy;
    pitch += dp;
    st.yawRate = dy / Math.max(dt, 1e-4);
    st.pitchRate = dp / Math.max(dt, 1e-4);
    roll +=
      ((view === "tp" ? -st.yawRate * 0.35 : -st.yawRate * 0.04) - roll) *
      Math.min(1, dt * 4);
    roll = Math.max(-0.6, Math.min(0.6, roll));
    spinT = Math.max(0, spinT - dt);
    apply();
    // thrust and the slide sideways
    const want = input.still
      ? 0
      : 16 +
        (input.throttle > 0
          ? 14 * input.throttle
          : input.throttle < 0
            ? 11 * input.throttle
            : 0);
    st.speed = input.still
      ? 0
      : st.speed + (want - st.speed) * Math.min(1, dt * 1.8); // (still: on the pad)
    ship.getWorldDirection(fwd).negate();
    right.set(1, 0, 0).applyQuaternion(ship.quaternion);
    up.set(0, 1, 0);
    if (!input.still)
      ship.position
        .addScaledVector(fwd, st.speed * dt)
        .addScaledVector(right, (input.strafe || 0) * 11 * dt);
    st.shake = Math.max(0, st.shake - dt * 2.2);
    const sh = reduce ? 0 : st.shake;
    if (view === "fp") {
      camera.position.set(
        (Math.random() - 0.5) * sh * 0.1,
        (Math.random() - 0.5) * sh * 0.1,
        0,
      );
      camera.rotation.set(0, 0, (Math.random() - 0.5) * sh * 0.03);
    } else {
      // the chase camera: behind and above, easing after the ship, looking ahead of it
      ship.updateMatrixWorld(true);
      camGoal.copy(tpOff);
      ship.localToWorld(camGoal);
      lookGoal.copy(tpLook);
      ship.localToWorld(lookGoal);
      camPos.lerp(camGoal, 1 - Math.exp(-dt * 7));
      lookAt.lerp(lookGoal, 1 - Math.exp(-dt * 10));
      camera.position
        .copy(camPos)
        .add(
          new THREE.Vector3(
            (Math.random() - 0.5) * sh * 0.3,
            (Math.random() - 0.5) * sh * 0.3,
            0,
          ),
        );
      camera.up.set(0, 1, 0);
      camera.lookAt(lookAt);
    }
    if (neb)
      neb.update(
        performance.now() / 1000,
        Math.max(0, (st.speed - 5) / 25),
        view === "tp",
      );
  }
  // where the shots come from: under the windscreen (first person) or the guns at the nose (third)
  function guns(out) {
    if (view === "fp") {
      out[0].set(-0.9, -0.55, -1.6);
      out[1].set(0.9, -0.55, -1.6);
      camera.localToWorld(out[0]);
      camera.localToWorld(out[1]);
    } else {
      out[0].set(-2.4 * k, -1.6 * k, -15 * k);
      out[1].set(2.4 * k, -1.6 * k, -15 * k);
      ship.localToWorld(out[0]);
      ship.localToWorld(out[1]);
    }
    return out;
  }
  const forward = (out) => ship.getWorldDirection(out).negate();
  setView("fp");
  // a hard roll to one side (reduced motion: a quick lurch instead of the whole turn)
  function hardRoll(side) {
    spinDir = side === "left" ? 1 : -1;
    spinT = reduce ? 0 : 0.6;
    if (reduce) roll += spinDir * 0.5;
    st.shake = Math.max(st.shake, 0.4);
  }
  return {
    ship,
    camera,
    get view() {
      return view;
    },
    setView,
    hardRoll,
    toggleView() {
      setView(view === "fp" ? "tp" : "fp");
      return view;
    },
    face,
    look,
    update,
    guns,
    forward,
    st,
    cockpit: pit,
    radius: 6,
  };
}
