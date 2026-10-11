/* THE FIGHT, the pole (Reloaded's, B2 1:13): a lamp post torn out of the road, its concrete footing still on the end,
   held in both hands and swung. It lies along the line from your right hand through your left, gripped a fifth of
   the way up, the footing out beyond your left hand.
     makePole(THREE, scene, {length}) -> {group, held, hold(body), drop(), update(), ends(a, b), tip(out)}
   hold(body): in that body's hands (body.js's); update(): each frame after the body's posed; ends(a, b): its striking
   length, from just past your right hand to the footing (combat.js's blows along a weapon); tip(out): the footing. */
export function makePole(THREE, scene, { length = 2.8 } = {}) {
  const group = new THREE.Group();
  group.visible = false;
  scene.add(group);
  const metal = new THREE.MeshStandardMaterial({
    color: 0x151816,
    roughness: 0.4,
    metalness: 0.8,
  });
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.044, length, 10),
    metal,
  );
  shaft.rotation.x = Math.PI / 2;
  shaft.position.z = length / 2;
  group.add(shaft);
  const foot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.17, 0.22, 0.34, 9),
    new THREE.MeshStandardMaterial({ color: 0x6f6c66, roughness: 0.95 }),
  );
  foot.rotation.x = Math.PI / 2;
  foot.position.z = length + 0.12;
  group.add(foot); // (the footing, broken out of the road with it)
  [shaft, foot].forEach((m) => {
    m.castShadow = true;
  });
  const hR = new THREE.Vector3(),
    hL = new THREE.Vector3(),
    d = new THREE.Vector3(0, 0, 1),
    was = new THREE.Vector3(0, 0, 1),
    at = new THREE.Vector3();
  let body = null;
  return {
    group,
    get held() {
      return !!body;
    },
    hold(b) {
      body = b;
      group.visible = true;
    },
    drop() {
      body = null;
      group.visible = false;
    },
    update() {
      if (!body) return;
      body.hand("R", hR);
      body.hand("L", hL);
      d.subVectors(hL, hR);
      if (d.lengthSq() < 0.004) d.copy(was);
      else was.copy(d.normalize()); // (hands together: it keeps the way it was)
      group.position.copy(hR).addScaledVector(d, -length * 0.2);
      group.lookAt(at.copy(group.position).add(d)); // (its +z down the line)
    },
    ends(a, b) {
      a.copy(group.position).addScaledVector(d, length * 0.25);
      b.copy(group.position).addScaledVector(d, length + 0.25);
      return true;
    },
    tip(out) {
      return out.copy(group.position).addScaledVector(d, length + 0.12);
    },
  };
}
