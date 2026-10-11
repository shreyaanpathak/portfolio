/* THE SIEGE, the swarm: the river of Sentinels from the film, hundreds of them pouring in through the opening and
   coiling round the dome. They're scenery (the ones that hunt you are siege-foes.js's); cheap enough to have a lot of:
   one light model (main/models/sentinel-swarm.glb), instanced, and a red glow for each one's eyes.
     buildSwarm(THREE, gltf, {top, R, max}) -> {group, set(n), count, update(dt, t)} */
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export function buildSwarm(THREE, gltf, { top, R, max = 600 } = {}) {
  const group = new THREE.Group();
  // one geometry from the model's parts, about four metres long, nose toward +z
  const parts = [];
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse((o) => {
    if (!o.isMesh) return;
    const g = o.geometry.clone().applyMatrix4(o.matrixWorld);
    for (const k of Object.keys(g.attributes))
      if (k !== "position") g.deleteAttribute(k);
    parts.push(g.index ? g.toNonIndexed() : g);
  });
  const geo = mergeGeometries(parts);
  parts.forEach((g) => g.dispose());
  geo.computeBoundingBox();
  const bb = geo.boundingBox,
    c = bb.getCenter(new THREE.Vector3()),
    s = 8 / Math.max(bb.max.z - bb.min.z, 1e-3);
  geo.translate(-c.x, -c.y, -c.z);
  geo.scale(s, s, s);
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({
    color: 0x14100e,
    metalness: 0.85,
    roughness: 0.4,
    envMapIntensity: 1.4,
  });
  const mesh = new THREE.InstancedMesh(geo, mat, max);
  mesh.frustumCulled = false;
  mesh.count = 0;
  group.add(mesh);
  // their eyes: a red point of light at the front of each
  const eyePos = new Float32Array(max * 3),
    eg = new THREE.BufferGeometry();
  eg.setAttribute("position", new THREE.BufferAttribute(eyePos, 3));
  eg.setDrawRange(0, 0);
  const eyes = new THREE.Points(
    eg,
    new THREE.PointsMaterial({
      color: new THREE.Color(3, 0.35, 0.25),
      size: 1.8,
      sizeAttenuation: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    }),
  );
  eyes.frustumCulled = false;
  group.add(eyes);
  // each one's place in the river: where along it, how far out, how high, how fast
  const B = Array.from({ length: max }, (_, i) => ({
    u: Math.random(),
    r: 0.55 + Math.random() * 0.38,
    h: Math.random(),
    w: 0.018 + Math.random() * 0.03,
    ph: Math.random() * 6.28,
    lane: i % 3,
  }));
  const m4 = new THREE.Matrix4(),
    p = new THREE.Vector3(),
    n = new THREE.Vector3(),
    q = new THREE.Quaternion(),
    one = new THREE.Vector3(1, 1, 1),
    Z = new THREE.Vector3(0, 0, 1);
  let count = 0;
  // the path: down through the opening, a long coil round the dome's wall, and back up to the top to go round again
  function at(b, u, out) {
    const down = u < 0.14,
      k = down ? u / 0.14 : (u - 0.14) / 0.86;
    if (down) {
      const a = b.ph + k * 1.2;
      return out.set(
        Math.cos(a) * 9 * k * b.r,
        top + 30 - k * 46,
        Math.sin(a) * 9 * k * b.r,
      );
    }
    const turns = 2.2 + b.lane * 0.4,
      a = b.ph + 1.2 + k * Math.PI * 2 * turns,
      y = top - 16 - Math.sin(k * Math.PI) * (top * 0.55) * (0.6 + 0.4 * b.h);
    const rr =
      R *
      b.r *
      Math.min(1, 0.3 + k * 3) *
      (1 - 0.25 * Math.max(0, k - 0.8) * 5);
    return out.set(Math.cos(a) * rr, y, Math.sin(a) * rr);
  }
  return {
    group,
    get count() {
      return count;
    },
    set(total) {
      count = Math.max(0, Math.min(max, total | 0));
      mesh.count = count;
      eg.setDrawRange(0, count);
    },
    update(dt, t) {
      for (let i = 0; i < count; i++) {
        const b = B[i];
        b.u = (b.u + b.w * dt) % 1;
        at(b, b.u, p);
        at(b, (b.u + 0.004) % 1, n);
        n.sub(p);
        p.x += Math.sin(t * 1.3 + b.ph) * 1.2;
        p.y += Math.sin(t * 1.7 + b.ph * 2) * 0.9;
        q.setFromUnitVectors(Z, n.normalize());
        m4.compose(p, q, one);
        mesh.setMatrixAt(i, m4);
        eyePos[i * 3] = p.x + n.x * 4;
        eyePos[i * 3 + 1] = p.y + n.y * 4;
        eyePos[i * 3 + 2] = p.z + n.z * 4;
      }
      mesh.instanceMatrix.needsUpdate = true;
      eg.attributes.position.needsUpdate = true;
    },
  };
}
