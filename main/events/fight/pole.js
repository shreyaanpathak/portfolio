/* THE FIGHT, the pole (Reloaded's, B2 1:13): a lamp post torn out of the road and swung two-handed. Thrown into one
   of the street's lamps, you tear out that very one (wield): held near its foot, its concrete footing still on it, the
   post running out past your left hand to the lamp head at the far end. Without a lamp to hand, a bare post.
     makePole(THREE, scene, {length}) -> {group, held, lamp, length, wield(lamp), hold(body), drop(), restore(),
       update(), ends(a, b), tip(out)}
   wield(lamp): the street's lamp (themes/smith/street.js) becomes the pole, its own meshes in your hands; hold(body):
   in that body's hands (body.js's); drop(): let go: a lamp lies in the road where it fell, a bare post goes;
   restore(): the lamp back where it stood (a chapter starting again); update(): each frame after the body's posed;
   ends(a, b): its striking length, from just past your right hand to the far end (combat.js's blows along a weapon);
   tip(out): the far end. */
const GRIP = 0.5; // (m up from its foot to your right hand)

export function makePole(THREE, scene, { length = 2.8 } = {}) {
  const group = new THREE.Group();
  group.visible = false;
  scene.add(group);
  // a bare post, for when there's no lamp to hand: its +z runs from the foot
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.044, 0.036, length, 10),
    new THREE.MeshStandardMaterial({
      color: 0x151816,
      roughness: 0.4,
      metalness: 0.8,
    }),
  );
  shaft.rotation.x = Math.PI / 2;
  shaft.position.z = length / 2;
  group.add(shaft);
  const foot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.17, 0.34, 9),
    new THREE.MeshStandardMaterial({ color: 0x6f6c66, roughness: 0.95 }),
  );
  foot.rotation.x = Math.PI / 2;
  foot.position.z = -0.12;
  group.add(foot); // (the footing, broken out of the road with it)
  [shaft, foot].forEach((m) => {
    m.castShadow = true;
  });
  // a lamp's meshes ride in here: its up along the pole
  const carry = new THREE.Group();
  carry.rotation.x = Math.PI / 2;
  group.add(carry);
  const hR = new THREE.Vector3(),
    hL = new THREE.Vector3(),
    d = new THREE.Vector3(0, 0, 1),
    was = new THREE.Vector3(0, 0, 1),
    at = new THREE.Vector3();
  let body = null,
    lamp = null,
    len = length,
    kept = []; // (where each of the lamp's meshes stood, to put it back)
  return {
    group,
    get held() {
      return !!body;
    },
    get lamp() {
      return lamp;
    },
    get length() {
      return len;
    },
    wield(l) {
      lamp = l;
      len = l.h;
      kept = l.built.map((o) => ({
        o,
        parent: o.parent,
        pos: o.position.clone(),
        quat: o.quaternion.clone(),
        scale: o.scale.clone(),
      }));
      l.built.forEach((o) => carry.add(o)); // (their places in the lamp's own group are the same in here)
      shaft.visible = false;
    },
    hold(b) {
      body = b;
      group.visible = true;
    },
    drop() {
      body = null;
      if (!lamp) {
        group.visible = false;
        return;
      }
      // a lamp lies in the road where it fell, along the way it was swung
      at.set(d.x, 0, d.z);
      if (at.lengthSq() < 1e-4) at.set(0, 0, 1);
      group.position.y = 0.2;
      group.lookAt(at.normalize().add(group.position));
    },
    restore() {
      kept.forEach(({ o, parent, pos, quat, scale }) => {
        parent.add(o);
        o.position.copy(pos);
        o.quaternion.copy(quat);
        o.scale.copy(scale);
      });
      kept = [];
      lamp = null;
      len = length;
      body = null;
      shaft.visible = true;
      group.visible = false;
    },
    update() {
      if (!body) return;
      body.hand("R", hR);
      body.hand("L", hL);
      d.subVectors(hL, hR);
      if (d.lengthSq() < 0.004) d.copy(was);
      else was.copy(d.normalize()); // (hands together: it keeps the way it was)
      group.position.copy(hR).addScaledVector(d, -GRIP);
      group.lookAt(at.copy(group.position).add(d)); // (its +z down the line)
    },
    ends(a, b) {
      a.copy(group.position).addScaledVector(d, GRIP + 0.3);
      b.copy(group.position).addScaledVector(d, len);
      return true;
    },
    tip(out) {
      return out.copy(group.position).addScaledVector(d, len);
    },
  };
}
