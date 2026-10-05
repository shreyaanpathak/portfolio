/* THE SIEGE, the ship you fly: the Nebuchadnezzar, from the pilot's seat. The cockpit (the fetched model, or a frame
   built here) sits round the camera; the mouse steers: the further the pointer is from the middle of the screen, the
   harder the ship turns toward it, banking as it goes. W or Shift for full thrust, S to slow; hold the mouse button
   to fire the twin emitters at whatever is under the crosshair. Space fires the ship's EMP when it's charged.
     buildPilot(THREE, {cockpit}) -> {ship, camera, update(dt, input), guns(out[2]), forward(out), speed, hull}
   input: {mx, my} (the pointer, -1 to 1 from the middle), {boost, slow} (booleans). */
export function buildPilot(THREE, {cockpit = null} = {}){
  const ship = new THREE.Group();
  const camera = new THREE.PerspectiveCamera(70, 1, .05, 2600);
  const head = new THREE.Group(); ship.add(head); head.add(camera);
  head.position.set(0, 0, 0);

  // the cockpit round you
  const pit = new THREE.Group(); camera.add(pit);
  if (cockpit){
    const o = cockpit.scene.clone(true), b = new THREE.Box3().setFromObject(o), s = b.getSize(new THREE.Vector3());
    const k = 1.9 / s.y; o.scale.multiplyScalar(k);
    const b2 = new THREE.Box3().setFromObject(o), c = b2.getCenter(new THREE.Vector3());
    // the seat is at the back (the model's -z), the console and the sloped glass at the front (+z): sit in the seat at
    // eye height, a third of the way in, and turn the model round so its front is the camera's -z
    const eye = new THREE.Vector3(c.x, b2.min.y + (b2.max.y - b2.min.y) * .74, b2.min.z + (b2.max.z - b2.min.z) * .36);
    o.rotation.y = Math.PI; o.position.set(eye.x, -eye.y, eye.z);
    // the dock's lights are huge and a metre from your face: no mirror-smooth surfaces (their highlights would bloom
    // over the whole view), the glass barely there, and the screens the Neb's green CRTs, not blue
    o.traverse(m => {
      if (!m.isMesh) return;
      m.frustumCulled = false; m.renderOrder = 10;
      [].concat(m.material).forEach(x => {
        x.roughness = Math.max(x.roughness ?? 1, .55); if (!/chrome/i.test(x.name)) x.metalness = Math.min(x.metalness ?? 0, .5);
        if (/glass/i.test(x.name)){ x.transparent = true; x.opacity = .08; x.depthWrite = false; x.color.set(0x9fb4c8); }
        if (/emm?issive/i.test(x.name)){ x.emissiveIntensity = .7; if (/blue/i.test(x.name)) x.emissive.set(0x7dffaa); }
        else if (x.color) x.color.multiplyScalar(.7);
      });
    });
    pit.add(o);
  } else {
    // a frame of dark ribbed steel round the glass, and the console below it, lit by its screens
    const steel = new THREE.MeshStandardMaterial({color:0x22262a, metalness:.7, roughness:.45});
    const strut = (x, y, w, h, rz = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, .08), steel); m.position.set(x, y, -1.1); m.rotation.z = rz; pit.add(m); };
    strut(0, .62, 2.6, .12); strut(-.95, 0, .1, 1.5, .18); strut(.95, 0, .1, 1.5, -.18); strut(-.32, .2, .05, 1.0, .05); strut(.32, .2, .05, 1.0, -.05);
    const con = new THREE.Mesh(new THREE.BoxGeometry(2.4, .4, .9), steel); con.position.set(0, -.62, -1.0); con.rotation.x = -.35; pit.add(con);
    [-.6, -.2, .2, .6].forEach((x, i) => { const s = new THREE.Mesh(new THREE.PlaneGeometry(.3, .16), new THREE.MeshBasicMaterial({color:[0x45e07f, 0x9fd0ff, 0x45e07f, 0xff6a50][i], toneMapped:false})); s.position.set(x, -.48, -.78); s.rotation.x = -.6; pit.add(s); });
  }
  // the light in the cockpit: dim and cold, the screens' glow
  const lamp = new THREE.PointLight(0x9fd0ff, .35, 3, 2); lamp.position.set(0, .5, .25); camera.add(lamp);

  const vel = new THREE.Vector3(), fwd = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  let yawV = 0, pitchV = 0, roll = 0, speed = 18;
  const st = {speed:18, hull:1, shake:0};
  const e = new THREE.Euler(0, 0, 0, 'YXZ');
  function update(dt, input){
    // steering: rate toward the pointer, with a small dead zone so a centred pointer flies straight
    const dz = v => Math.abs(v) < .06 ? 0 : (v - Math.sign(v) * .06) / .94;
    const tx = dz(input.mx), ty = dz(input.my);
    yawV += (-tx * 1.15 - yawV) * Math.min(1, dt * 4); pitchV += (-ty * .95 - pitchV) * Math.min(1, dt * 4);
    e.setFromQuaternion(ship.quaternion, 'YXZ');
    e.y += yawV * dt; e.x = Math.max(-1.35, Math.min(1.35, e.x + pitchV * dt));
    roll += (yawV * .45 - roll) * Math.min(1, dt * 3); e.z = roll;
    ship.quaternion.setFromEuler(e);
    const want = input.boost ? 34 : input.slow ? 7 : 18; speed += (want - speed) * Math.min(1, dt * 1.6); st.speed = speed;
    ship.getWorldDirection(fwd).negate();   // the ship looks down its -z
    ship.position.addScaledVector(fwd, speed * dt);
    // a hit shakes the cockpit
    st.shake = Math.max(0, st.shake - dt * 2.2);
    head.position.set((Math.random() - .5) * st.shake * .12, (Math.random() - .5) * st.shake * .12, 0);
    head.rotation.z = (Math.random() - .5) * st.shake * .04;
  }
  // where the emitters fire from: under the glass, either side
  function guns(out){ out[0].set(-.9, -.55, -1.6); out[1].set(.9, -.55, -1.6); camera.localToWorld(out[0]); camera.localToWorld(out[1]); return out; }
  function forward(out){ return ship.getWorldDirection(out).negate(); }
  return {ship, camera, update, guns, forward, st};
}
