/* THE SIEGE, the Nebuchadnezzar from outside (third person, V): "Matrix Nebuchadnezzar" by 863jsarts (Thingiverse
   3291500, CC BY), converted from the STL for the web (main/models/neb.glb: welded, simplified, creased normals).
   It came without UVs or materials, so the hull is worn, riveted steel mapped from three sides in the ship's own space
   (the panels stay put as it flies), grimed in the creases; the hover pads' rings glow cyan, and it carries red
   running lights. 34 metres long, nose toward -z, its belly at y = 0.
     buildNeb(THREE, gltf, {tex}) -> {group, length, pads:[{pos, axis}], update(t, thrust)} */
const LENGTH = 34;

// the pads, measured on the model at 34 m (x is mirrored): where each disc is, which way it faces, its ring's size
const PADS = [
  // the front pair and the rear four: double discs, one above the other, facing up and down
  ...[
    [4.3, -14.9],
    [2.7, 12.3],
    [2.7, 15.6],
  ].flatMap(([x, z]) => [
    [x, 7.6 + (z > 0 ? -0.5 : 0), z, "up", 0.92],
    [x, 3.6, z, "down", 0.92],
  ]),
  // under the middle, facing down; and the big discs on its flanks, facing out
  [3.74, 0.62, -8.0, "down", 0.95],
  [3.74, 0.62, -2.5, "down", 0.95],
  [5.75, 3.5, -8.0, "out", 1.05],
  [5.75, 3.5, -2.4, "out", 1.05],
];

// worn riveted steel mapped from three sides in the mesh's own space (no UVs needed); used for the cockpit's panels too
// glow: an emissive colour that follows the texture (the dome's rock carries some light of its own); seen from inside
// (side: BackSide) the normals turn round with the faces
export function steelMaterial(
  THREE,
  tex,
  {
    scale = 1 / 1.6,
    color = 0xffffff,
    metalness = 0.72,
    roughness = 0.5,
    key = "neb-hull",
    glow = null,
    side = THREE.FrontSide,
    grey = 0.3,
    normalK = 0.9,
  } = {},
) {
  const m = new THREE.MeshStandardMaterial({
    color,
    metalness,
    roughness,
    envMapIntensity: 0.9,
    side,
  });
  if (glow) m.emissive = new THREE.Color(glow);
  const U = {
    tC: { value: tex.c },
    tN: { value: tex.n },
    tR: { value: tex.r },
    uScale: { value: scale },
  };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader =
      "varying vec3 vOP; varying vec3 vON; varying vec3 vAx; varying vec3 vAy; varying vec3 vAz;\n" +
      sh.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
      vOP = position; vON = normal; vAx = normalMatrix * vec3(1., 0., 0.); vAy = normalMatrix * vec3(0., 1., 0.); vAz = normalMatrix * vec3(0., 0., 1.);`,
      );
    sh.fragmentShader =
      `uniform sampler2D tC, tN, tR; uniform float uScale; varying vec3 vOP; varying vec3 vON; varying vec3 vAx; varying vec3 vAy; varying vec3 vAz;
      vec3 tri3(sampler2D t, vec3 p, vec3 w){ return texture2D(t, p.zy).rgb * w.x + texture2D(t, p.xz).rgb * w.y + texture2D(t, p.xy).rgb * w.z; }
      float hsh(vec3 p){ return fract(sin(dot(p, vec3(12.99, 78.23, 37.71))) * 43758.55); }
      float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
        return mix(mix(mix(hsh(i), hsh(i + vec3(1, 0, 0)), f.x), mix(hsh(i + vec3(0, 1, 0)), hsh(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(hsh(i + vec3(0, 0, 1)), hsh(i + vec3(1, 0, 1)), f.x), mix(hsh(i + vec3(0, 1, 1)), hsh(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
      ` +
      sh.fragmentShader
        .replace(
          "#include <map_fragment>",
          `
        vec3 tw = pow(abs(normalize(vON)), vec3(4.)); tw /= tw.x + tw.y + tw.z;
        vec3 tp = vOP * uScale;
        vec3 alb = tri3(tC, tp, tw) * .55 + tri3(tC, tp * .37 + .5, tw) * .45;
        // grime: darker in broad blotches, a cold blue-grey steel
        float grime = vn(vOP * .6) * .6 + vn(vOP * 2.3) * .4;
        alb = mix(vec3(dot(alb, vec3(.3, .59, .11))), alb, ${grey.toFixed(2)});   // gunmetal, not rust
        alb *= mix(vec3(.46, .49, .53), vec3(.92, .95, 1.), grime);
        diffuseColor.rgb *= alb; totalEmissiveRadiance *= alb * 2.2;`,
        )
        .replace(
          "#include <roughnessmap_fragment>",
          `float roughnessFactor = roughness * (.7 + .6 * tri3(tR, tp, tw).g) * mix(1.15, .8, grime);`,
        )
        .replace(
          "#include <normal_fragment_maps>",
          `
        vec3 n0 = normalize(vON), sn = sign(n0);
        vec3 tx = texture2D(tN, tp.zy).xyz * 2. - 1., ty = texture2D(tN, tp.xz).xyz * 2. - 1., tz = texture2D(tN, tp.xy).xyz * 2. - 1.;
        tx = vec3(tx.xy * ${normalK.toFixed(2)} + n0.zy, abs(tx.z) * n0.x); ty = vec3(ty.xy * ${normalK.toFixed(2)} + n0.xz, abs(ty.z) * n0.y); tz = vec3(tz.xy * ${normalK.toFixed(2)} + n0.xy, abs(tz.z) * n0.z);
        vec3 on = normalize(tx.zyx * tw.x + ty.xzy * tw.y + tz.xyz * tw.z);
        normal = normalize(on.x * vAx + on.y * vAy + on.z * vAz) * faceDirection;`,
        );
  };
  m.customProgramCacheKey = () => key;
  return m;
}

export function buildNeb(THREE, gltf, { tex } = {}) {
  const group = new THREE.Group();
  let mesh = null;
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse((o) => {
    if (o.isMesh && !mesh) mesh = o;
  });
  // the positions arrive quantized: lift them to floats before moving them
  const fl = (a, n = a.count) => {
    const f = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      f[i * 3] = a.getX(i);
      f[i * 3 + 1] = a.getY(i);
      f[i * 3 + 2] = a.getZ(i);
    }
    return new THREE.BufferAttribute(f, 3);
  };
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", fl(mesh.geometry.attributes.position));
  geo.setAttribute("normal", fl(mesh.geometry.attributes.normal));
  geo.setIndex(mesh.geometry.index);
  geo.applyMatrix4(mesh.matrixWorld);
  // the print's axes (nose -y, up +z) to ours (nose -z, up +y), centred, its belly on the ground, 34 m long
  geo.applyMatrix4(
    new THREE.Matrix4().makeBasis(
      new THREE.Vector3(-1, 0, 0),
      new THREE.Vector3(0, 0, 1),
      new THREE.Vector3(0, 1, 0),
    ),
  );
  geo.computeBoundingBox();
  const bb = geo.boundingBox,
    c = bb.getCenter(new THREE.Vector3()),
    k = LENGTH / (bb.max.z - bb.min.z);
  geo.translate(-c.x, -bb.min.y, -c.z);
  geo.scale(k, k, k);
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  const hull = new THREE.Mesh(geo, steelMaterial(THREE, tex));
  hull.castShadow = hull.receiveShadow = true;
  group.add(hull);

  // the pads' rings: a bright core and a soft halo, on the face of each disc
  const core = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0.35, 1.9, 2.4),
    toneMapped: false,
  });
  const halo = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0.1, 0.55, 0.7),
    toneMapped: false,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const pads = [];
  PADS.forEach(([x, y, z, face, r]) =>
    [-1, 1].forEach((s) => {
      const g = new THREE.Group(),
        px = s * x;
      const ring = new THREE.Mesh(
          new THREE.TorusGeometry(r * 0.8, 0.07, 10, 64),
          core,
        ),
        glow = new THREE.Mesh(
          new THREE.RingGeometry(r * 0.62, r * 0.98, 64),
          halo,
        );
      g.add(ring, glow);
      if (face === "up") {
        g.rotation.x = -Math.PI / 2;
        g.position.set(px, y + 0.32, z);
      } else if (face === "down") {
        g.rotation.x = Math.PI / 2;
        g.position.set(px, y - 0.3, z);
      } else {
        g.rotation.y = (Math.PI / 2) * s;
        g.position.set(px + s * 0.32, y, z);
      }
      group.add(g);
      pads.push({
        pos: g.position.clone(),
        axis: new THREE.Vector3(0, 0, 1).applyQuaternion(g.quaternion),
        mats: [core, halo],
      });
    }),
  );
  // red running lights on the antennae and the stern
  const red = new THREE.MeshBasicMaterial({
    color: new THREE.Color(3, 0.25, 0.2),
    toneMapped: false,
  });
  [
    [0, 10.6, -1.5],
    [2.2, 9.3, 5],
    [-2.2, 9.3, 5],
    [0, 6.6, 16.8],
    [5.9, 5.2, -12],
    [-5.9, 5.2, -12],
    [1.2, 7.4, 9],
    [-1.2, 7.4, 9],
  ].forEach((p) => {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), red);
    b.position.set(...p);
    group.add(b);
  });
  // the glow the pads throw on what's below. (It's handed to whoever flies the ship, to keep in the scene always: a
  // light that comes and goes changes how many there are, and every material in the dock would be rebuilt)
  const under = new THREE.PointLight(0x55d8ff, 0, 18, 2);
  under.position.set(0, -0.5, 0);

  function update(t, thrust = 0.5, lit = true) {
    const p =
      0.85 + 0.15 * Math.sin(t * 7.3) * Math.sin(t * 2.1) + thrust * 0.35;
    core.color.setRGB(0.35 * p, 1.9 * p, 2.4 * p);
    halo.opacity = 0.45 + 0.2 * thrust;
    under.intensity = lit ? 40 + 60 * thrust : 0;
  }
  return { group, hull, length: LENGTH, pads, update, light: under };
}
