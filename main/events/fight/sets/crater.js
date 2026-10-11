/* THE FIGHT, the crater (the script: the concussive blast craters the street; inside the bowl of earth, the exposed
   viscera of the metropolis, broken pipes, sparking cables and rent sewers; the Smiths gather along its edge; later its
   wall explodes like an exit wound as Smith bursts out of it).
     makeCrater(THREE, scene, road, physics, {at, r, fx}) -> {group, open(), rim(n) -> [Vector3], wall(dir) -> Vector3,
                                                             floor(at) -> y, bury(at), burst(at), update(dt, t)}
   The road is cut away round it (road.hole), the bowl torn and ragged, slabs of asphalt tipped up round the rim,
   pipes and cables broken off in its walls (the cables spit sparks), water pouring in from a burst pipe and pooling
   at the bottom. bury(at) heaps rubble over a point in the wall; burst(at) blows it out (Rapier takes the chunks). */
const DEPTH = 3.2;
// its look: the mud's tiling (round the bowl, down it), its roughness (times its map's), how much of the sky it mirrors
// (shine: wet, but not a mirror), its tint; a cool light
// down into the bowl (colour, brightness, how high over it, m), so its floor isn't black
const LOOK = {
  mud: [10, 3],
  wet: 1,
  shine: 0.3,
  mudTint: 0xc2b8a8,
  light: [0xbfd8d0, 9, 3],
};
const TEX = new URL("./tex/", import.meta.url).href; // (the crater's maps: ambientCG's Ground054 and Concrete039, CC0)

export function makeCrater(
  THREE,
  scene,
  road,
  physics,
  { at = new THREE.Vector3(), r = 7, fx = null } = {},
) {
  const group = new THREE.Group();
  group.position.copy(at);
  group.visible = false;
  scene.add(group);
  const loader = new THREE.TextureLoader();
  const tex = (n, rep = [1, 1], srgb = false) => {
    const t = loader.load(TEX + n);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...rep);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  {
    const [c, k, h] = LOOK.light,
      l = new THREE.PointLight(c, k, r * 3, 1.4);
    l.position.set(0, h, 0);
    group.add(l);
  } // (the bowl's light)
  const rnd = (a, b) => a + Math.random() * (b - a);
  // the bowl: a turned profile, torn up with noise
  const prof = [];
  for (let i = 0; i <= 14; i++) {
    const u = i / 14;
    prof.push(
      new THREE.Vector2(
        r * (1 - 0.85 * Math.pow(u, 1.6)) + 0.01,
        -DEPTH * Math.sin((u * Math.PI) / 2) * (1 - 0.1 * u),
      ),
    );
  }
  const bowl = new THREE.LatheGeometry(prof, 64);
  {
    const a = bowl.attributes.position;
    for (let i = 0; i < a.count; i++) {
      const x = a.getX(i),
        y = a.getY(i),
        z = a.getZ(i),
        ang = Math.atan2(z, x),
        k =
          1 +
          0.12 * Math.sin(ang * 5 + y * 2) +
          0.08 * Math.sin(ang * 13) +
          (Math.random() - 0.5) * 0.06;
      a.setXYZ(
        i,
        x * k,
        y + (Math.random() - 0.5) * 0.18 * (1 + y / DEPTH),
        z * k,
      );
    }
    bowl.computeVertexNormals();
  }
  const bowlM = new THREE.Mesh(
    bowl,
    new THREE.MeshStandardMaterial({
      map: tex("mud_c.jpg", LOOK.mud, true),
      normalMap: tex("mud_n.jpg", LOOK.mud),
      roughnessMap: tex("mud_r.jpg", LOOK.mud),
      roughness: LOOK.wet,
      envMapIntensity: LOOK.shine,
      side: THREE.DoubleSide,
      color: LOOK.mudTint,
    }),
  ); // (both sides: from inside the bowl its back faces were away, and it didn't draw)   // (wet mud: the films' crater floor)
  bowlM.receiveShadow = true;
  group.add(bowlM);
  // slabs of asphalt tipped up round the rim
  const asphalt = (n) => {
    const t = road.mesh.material[n];
    if (!t) return null;
    const c = t.clone();
    c.repeat.set(0.5, 0.5);
    c.needsUpdate = true;
    return c;
  }; // (the road's own, a piece of it each)
  const NS = 34,
    slabs = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1, 0.22, 1),
      new THREE.MeshStandardMaterial({
        map: asphalt("map"),
        normalMap: asphalt("normalMap"),
        roughnessMap: asphalt("roughnessMap"),
        color: 0x5a625c,
        roughness: 0.6,
        metalness: 0,
      }),
      NS,
    );
  const M = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    e = new THREE.Euler(),
    v = new THREE.Vector3(),
    sc = new THREE.Vector3();
  for (let i = 0; i < NS; i++) {
    const a = (i / NS) * Math.PI * 2 + rnd(-0.08, 0.08),
      d = r * rnd(0.92, 1.12);
    M.compose(
      v.set(Math.cos(a) * d, rnd(0.05, 0.5), Math.sin(a) * d),
      q.setFromEuler(
        e.set(
          rnd(-0.4, 0.4),
          -a,
          rnd(0.3, 0.9) * (Math.random() < 0.5 ? -1 : 1),
        ),
      ),
      sc.set(rnd(1, 2.4), 1, rnd(0.8, 1.8)),
    );
    slabs.setMatrixAt(i, M);
  }
  slabs.castShadow = true;
  group.add(slabs);
  // pipes and cables broken off in the walls
  const pipeM = new THREE.MeshStandardMaterial({
      color: 0x3e3a34,
      roughness: 0.5,
      metalness: 0.7,
    }),
    cableM = new THREE.MeshStandardMaterial({
      color: 0x111111,
      roughness: 0.6,
    });
  const ends = [];
  for (let i = 0; i < 5; i++) {
    const a = rnd(0, Math.PI * 2),
      y = -rnd(0.8, 2.2),
      d = r * (1 - 0.85 * Math.pow(-y / DEPTH, 1.6)) - 0.1;
    const base = new THREE.Vector3(
        Math.cos(a) * (d + 1.5),
        y,
        Math.sin(a) * (d + 1.5),
      ),
      tip = new THREE.Vector3(
        Math.cos(a) * (d - rnd(0.3, 1.4)),
        y + rnd(-0.3, 0.4),
        Math.sin(a) * (d - rnd(0.3, 1.4)),
      );
    const pipe = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.LineCurve3(base, tip),
        2,
        i < 2 ? 0.22 : 0.07,
        10,
        false,
      ),
      i < 2 ? pipeM : cableM,
    );
    group.add(pipe);
    ends.push({ tip, pipe: i < 2 });
  }
  // water, pooling at the bottom and pouring in from a burst pipe
  const pool = new THREE.Mesh(
    new THREE.CircleGeometry(r * 0.4, 40),
    new THREE.MeshStandardMaterial({
      color: 0x0b1410,
      roughness: 0.04,
      metalness: 0.2,
      envMapIntensity: 2,
    }),
  );
  pool.rotation.x = -Math.PI / 2;
  pool.position.y = -DEPTH + 0.1;
  group.add(pool);
  const pour = ends.find((x) => x.pipe);
  // the rim, where the Smiths stand; the rubble that buries someone in the wall
  const rubble = new THREE.InstancedMesh(
    new THREE.DodecahedronGeometry(0.45, 0),
    new THREE.MeshStandardMaterial({
      map: tex("rubble_c.jpg", [1, 1], true),
      normalMap: tex("rubble_n.jpg"),
      roughnessMap: tex("rubble_r.jpg"),
      color: 0x9a9a94,
    }),
    40,
  );
  rubble.count = 0;
  group.add(rubble); // (broken concrete)
  let sparkT = 0,
    level = 0,
    opened = false;
  const api = {
    group,
    r,
    depth: DEPTH,
    open() {
      group.visible = true;
      opened = true;
      road.hole(at.x, at.z, r * 1.05);
    },
    rim(n) {
      return Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2;
        return new THREE.Vector3(
          at.x + Math.cos(a) * (r + 0.9),
          0.02,
          at.z + Math.sin(a) * (r + 0.9),
        );
      });
    },
    // where the wall is, that way from the middle (half way down)
    wall(dir) {
      const a = Math.atan2(dir.z, dir.x),
        y = -DEPTH * 0.45,
        d = r * (1 - 0.85 * Math.pow(0.45, 1.6));
      return new THREE.Vector3(
        at.x + Math.cos(a) * d,
        y,
        at.z + Math.sin(a) * d,
      );
    },
    // the ground's height in it (for whoever's standing or lying in the bowl)
    floor(p) {
      const d = Math.hypot(p.x - at.x, p.z - at.z);
      if (d >= r) return 0;
      const u = Math.min(1, Math.pow(Math.max(0, 1 - d / r) / 0.85, 1 / 1.6));
      return -DEPTH * Math.sin((u * Math.PI) / 2) * (1 - 0.1 * u);
    },
    bury(p) {
      rubble.count = 0;
      for (let i = 0; i < 28; i++) {
        M.compose(
          v
            .copy(p)
            .sub(at)
            .add(
              new THREE.Vector3(rnd(-1.2, 1.2), rnd(-0.6, 1), rnd(-1.2, 1.2)),
            ),
          q.setFromEuler(e.set(rnd(0, 6), rnd(0, 6), 0)),
          sc.setScalar(rnd(0.6, 1.6)),
        );
        rubble.setMatrixAt(rubble.count++, M);
      }
      rubble.instanceMatrix.needsUpdate = true;
    },
    burst(p) {
      rubble.count = 0;
      fx?.dust?.(p.clone()); // (dust and rock: no ring)
      if (physics)
        for (let i = 0; i < 26; i++) {
          const m = new THREE.Mesh(rubble.geometry, rubble.material);
          m.position
            .copy(p)
            .add(new THREE.Vector3(rnd(-1, 1), rnd(-0.5, 1), rnd(-1, 1)));
          m.scale.setScalar(rnd(0.5, 1.4));
          scene.add(m);
          const out = new THREE.Vector3(p.x - at.x, 0, p.z - at.z)
            .normalize()
            .multiplyScalar(-rnd(6, 14));
          out.y = rnd(4, 11);
          physics.box(m, {
            half: [0.35 * m.scale.x, 0.35 * m.scale.x, 0.35 * m.scale.x],
            mass: 6,
            vel: out,
            spin: new THREE.Vector3(rnd(-6, 6), rnd(-6, 6), rnd(-6, 6)),
          });
        }
    },
    update(dt) {
      if (!opened) return;
      level = Math.min(0.6, level + dt * 0.02);
      pool.position.y = -DEPTH + 0.1 + level;
      pool.scale.setScalar(1 + level * 0.9);
      sparkT -= dt;
      if (sparkT <= 0 && fx) {
        sparkT = rnd(0.15, 0.9);
        const c = ends.filter((x) => !x.pipe)[Math.floor(Math.random() * 3)];
        if (c)
          fx.sparks(
            c.tip.clone().add(at),
            new THREE.Vector3(rnd(-1, 1), rnd(0, 1), rnd(-1, 1)),
            10,
          );
      }
      if (pour && fx && Math.random() < 0.5)
        fx.spray(
          pour.tip.clone().add(at),
          new THREE.Vector3(
            (at.x - (pour.tip.x + at.x)) * 0.1,
            -0.3,
            (at.z - (pour.tip.z + at.z)) * 0.1,
          ),
          6,
        );
    },
  };
  return api;
}
