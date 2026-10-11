/* THE FIGHT, what flies and falls: Rapier (@dimforge/rapier3d-compat 0.21, Apache-2.0, its WebAssembly inlined), loaded
   once when the fight needs it. Blocks knocked out of walls, chunks of road, a torn-out lamp post: each a rigid body
   with a box (or capsule) collider, stepped at a fixed 60 Hz and copied back to its mesh, or to one instance of an
   instanced mesh. Bodies go to sleep where they come to rest, and cost nothing there.
     makePhysics(THREE) -> Promise<{R, world, ground(y), fixed(at, half, quat), box(target, {half, mass, vel, spin,
                                    friction, bounce}), step(dt), remove(b), count}>
   target: an Object3D (its position and rotation follow the body), or {mesh, index} (an instance of an InstancedMesh). */
const RAPIER =
  "https://cdn.jsdelivr.net/npm/@dimforge/rapier3d-compat@0.21.0/dist/rapier.mjs";
let ready = null;

export async function makePhysics(THREE) {
  ready ??= import(RAPIER).then(async (m) => {
    const R = m.default || m;
    await R.init();
    return R;
  });
  const R = await ready;
  const world = new R.World({ x: 0, y: -9.81, z: 0 });
  const live = [],
    M = new THREE.Matrix4(),
    p = new THREE.Vector3(),
    q = new THREE.Quaternion(),
    s = new THREE.Vector3(1, 1, 1);
  let acc = 0;
  const api = {
    R,
    world,
    get count() {
      return live.length;
    },
    // the ground: a wide slab whose top is at y
    ground(y = 0) {
      world.createCollider(
        R.ColliderDesc.cuboid(400, 0.5, 400)
          .setTranslation(0, y - 0.5, 0)
          .setFriction(0.9),
      );
    },
    // something that doesn't move (a pillar, a wall still standing)
    fixed(at, half, quat = null) {
      const d = R.ColliderDesc.cuboid(half[0], half[1], half[2])
        .setTranslation(at.x, at.y, at.z)
        .setFriction(0.8);
      if (quat) d.setRotation(quat);
      return world.createCollider(d);
    },
    box(
      target,
      {
        half = [0.25, 0.25, 0.25],
        mass = 2,
        vel = null,
        spin = null,
        friction = 0.7,
        bounce = 0.15,
        at = null,
        quat = null,
      } = {},
    ) {
      const o = target.isObject3D ? target : null;
      if (o) {
        o.updateWorldMatrix(true, false);
        o.matrixWorld.decompose(p, q, s);
      } else {
        p.copy(at);
        q.copy(quat || new THREE.Quaternion());
      }
      const body = world.createRigidBody(
        R.RigidBodyDesc.dynamic()
          .setTranslation(p.x, p.y, p.z)
          .setRotation({ x: q.x, y: q.y, z: q.z, w: q.w })
          .setLinearDamping(0.05)
          .setAngularDamping(0.15)
          .setCcdEnabled(true),
      );
      world.createCollider(
        R.ColliderDesc.cuboid(...half)
          .setMass(mass)
          .setFriction(friction)
          .setRestitution(bounce),
        body,
      );
      if (vel) body.setLinvel({ x: vel.x, y: vel.y, z: vel.z }, true);
      if (spin) body.setAngvel({ x: spin.x, y: spin.y, z: spin.z }, true);
      const b = { body, target, scale: s.clone() };
      live.push(b);
      return b;
    },
    remove(b) {
      const i = live.indexOf(b);
      if (i >= 0) live.splice(i, 1);
      world.removeRigidBody(b.body);
    },
    step(dt) {
      acc = Math.min(acc + dt, 3 / 60);
      while (acc >= 1 / 60) {
        world.step();
        acc -= 1 / 60;
      }
      for (const b of live) {
        if (b.body.isSleeping()) continue;
        const t = b.body.translation(),
          r = b.body.rotation();
        if (b.target.isObject3D) {
          const o = b.target;
          o.position.set(t.x, t.y, t.z);
          o.quaternion.set(r.x, r.y, r.z, r.w);
          if (o.parent && o.parent.type !== "Scene") {
            o.parent.updateWorldMatrix(true, false);
            M.copy(o.parent.matrixWorld).invert();
            o.position.applyMatrix4(M);
          }
        } else {
          const { mesh, index } = b.target;
          M.compose(p.set(t.x, t.y, t.z), q.set(r.x, r.y, r.z, r.w), b.scale);
          mesh.setMatrixAt(index, M);
          mesh.instanceMatrix.needsUpdate = true;
        }
      }
    },
  };
  return api;
}
