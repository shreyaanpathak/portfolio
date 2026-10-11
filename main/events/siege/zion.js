/* THE SIEGE, the place: the dock of the Last City (Zion), after the references. A dome carved out of the rock, its
   wall braced by ribs that climb to the opening at the top and webbed with industry: pipe runs climbing the wall,
   girders braced between the tiers, the tiers' balconies on their columns with arches and windows lit warm, cranes
   reaching out over the floor, cables hanging from the vault, searchlights sweeping; a tower in the middle throws a
   beam of white light up and out through the opening; walkways run out like spokes to the docking pads. The
   Sentinels come in through the opening at the top, which is also the only way out.
   It's designed at a 200 m radius and built at K of that (130 m), so it's busy round a 22 m ship; lights, docks,
   tiers and collisions are given in the world's metres.
     buildZion(THREE, {reduce}) -> {group, R, HOLE, K, top, tiers:[y], docks:[{pos, a}], vents, update(dt, t), collide(pos, r)}
   The floor is y = 0 and the dome's centre is at the origin. */
import { steelMaterial } from "./neb.js";

export const K = 0.65,
  R = 200 * K,
  HOLE = 24 * K;
const RD = 200,
  HD = 24; // the design's radius and opening

export function buildZion(THREE, { reduce = false } = {}) {
  const outer = new THREE.Group(),
    group = new THREE.Group();
  group.scale.setScalar(K);
  outer.add(group);
  const loader = new THREE.TextureLoader(),
    base = new URL("./tex/", import.meta.url).href;
  const T = (n, rep = [1, 1], srgb) => {
    const t = loader.load(base + n);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...rep);
    t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const mat = (name, rep, o = {}) =>
    new THREE.MeshStandardMaterial(
      Object.assign(
        {
          map: T(name + "_c.jpg", rep, true),
          normalMap: T(name + "_n.jpg", rep),
          roughnessMap: T(name + "_r.jpg", rep),
        },
        o,
      ),
    );
  let s = 1999;
  const rnd = () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
  const wallAt = (y) => Math.sqrt(Math.max(0, RD * RD - y * y)); // the dome's radius at a height
  const m4 = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    sc = new THREE.Vector3(1, 1, 1),
    at = new THREE.Vector3(),
    up = new THREE.Vector3(0, 1, 0);

  /* ---------- the dome: rock mapped from three sides (no stretching toward the top), with a little light of its own ---------- */
  const th0 = Math.asin(HD / RD);
  const domeG = new THREE.SphereGeometry(
    RD,
    192,
    96,
    0,
    Math.PI * 2,
    th0,
    Math.PI / 2 - th0,
  );
  const p = domeG.attributes.position,
    v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const k = 1 - v.y / RD;
    const n =
      Math.sin(v.x * 0.07 + v.y * 0.05) * Math.cos(v.z * 0.06 - v.y * 0.04) +
      0.5 * Math.sin(v.x * 0.19 - v.z * 0.17);
    v.multiplyScalar(1 + n * 0.012 * (0.4 + k));
    p.setXYZ(i, v.x, v.y, v.z);
  }
  domeG.computeVertexNormals();
  const rockTex = {
    c: T("rock_c.jpg", [1, 1], true),
    n: T("rock_n.jpg"),
    r: T("rock_r.jpg"),
  };
  const dome = new THREE.Mesh(
    domeG,
    steelMaterial(THREE, rockTex, {
      scale: 1 / 18,
      color: 0x9a978f,
      metalness: 0.05,
      roughness: 0.95,
      key: "zion-rock",
      glow: 0x4a4c50,
      side: THREE.BackSide,
      grey: 0.55,
      normalK: 1.2,
    }),
  );
  group.add(dome);
  // the opening's lip, and the cold daylight of the surface showing through it
  const lip = new THREE.Mesh(
    new THREE.TorusGeometry(HD + 1.5, 3.2, 16, 96),
    mat("plates", [24, 1], { color: 0x7a7f84, metalness: 0.6, roughness: 0.5 }),
  );
  lip.rotation.x = Math.PI / 2;
  lip.position.y = Math.sqrt(RD * RD - HD * HD) - 0.5;
  group.add(lip);
  const sky = new THREE.Mesh(
    new THREE.CircleGeometry(HD * 1.2, 48),
    new THREE.MeshBasicMaterial({ color: 0xcfe4ff, fog: false }),
  );
  sky.rotation.x = Math.PI / 2;
  sky.position.y = lip.position.y + 40;
  group.add(sky);
  const topD = lip.position.y;

  /* ---------- the ribs, and the rings that tie them ---------- */
  const steel = mat("plates", [1, 12], {
    color: 0x6c7177,
    metalness: 0.55,
    roughness: 0.55,
  });
  const meridian = (rad, t0 = th0 + 0.04, t1 = Math.PI / 2, n = 40) => {
    const pts = [];
    for (let j = 0; j <= n; j++) {
      const t = t0 + ((t1 - t0) * j) / n;
      pts.push(new THREE.Vector3(Math.sin(t) * rad, Math.cos(t) * rad, 0));
    }
    return new THREE.CatmullRomCurve3(pts);
  };
  // one rib bent along the wall, set round the dome 24 times (instanced: one draw for all of them)
  const ribBig = new THREE.TubeGeometry(meridian(RD - 3), 80, 3.4, 8),
    ribSm = new THREE.TubeGeometry(meridian(RD - 3), 80, 2.2, 8);
  const ribA = new THREE.InstancedMesh(ribBig, steel, 8),
    ribB = new THREE.InstancedMesh(ribSm, steel, 16);
  for (let k = 0, a1 = 0, a2 = 0; k < 24; k++) {
    q.setFromAxisAngle(up, (k / 24) * Math.PI * 2);
    m4.compose(at.set(0, 0, 0), q, sc);
    if (k % 3) ribB.setMatrixAt(a2++, m4);
    else ribA.setMatrixAt(a1++, m4);
  }
  group.add(ribA, ribB);
  [32, 70, 108, 146].forEach((y) => {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(wallAt(y) - 4, 1.6, 10, 160),
      steel,
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = y;
    group.add(ring);
  });

  /* ---------- industry on the wall ---------- */
  const pipeM = new THREE.MeshStandardMaterial({
    color: 0x4a4f52,
    metalness: 0.75,
    roughness: 0.45,
  });
  const rustM = new THREE.MeshStandardMaterial({
    color: 0x5a4434,
    metalness: 0.6,
    roughness: 0.65,
  });
  // pipe runs climbing the wall between the ribs, three to a run, up to where the vault closes in
  {
    const runs = [
      [-1.4, 1.2, pipeM],
      [0, 0.8, rustM],
      [1.4, 1.2, pipeM],
    ];
    runs.forEach(([off, r, m], j) => {
      const g = new THREE.TubeGeometry(
        meridian(RD - 5.5 - j * 0.4, Math.PI / 2 - 1.05, Math.PI / 2, 30),
        50,
        r,
        8,
      );
      const im = new THREE.InstancedMesh(g, m, 24);
      for (let k = 0; k < 24; k++) {
        q.setFromAxisAngle(up, ((k + 0.5) / 24) * Math.PI * 2 + off / (RD - 5));
        m4.compose(at.set(0, 0, 0), q, sc);
        im.setMatrixAt(k, m4);
      }
      group.add(im);
    });
  }
  // girders braced in an X between the rings, bay by bay
  {
    const g = new THREE.BoxGeometry(1.1, 1, 1.1),
      im = new THREE.InstancedMesh(g, steel, 24 * 3 * 2),
      a3 = new THREE.Vector3(),
      b3 = new THREE.Vector3(),
      mid = new THREE.Vector3(),
      dir = new THREE.Vector3();
    let n = 0;
    [
      [32, 70],
      [70, 108],
      [108, 146],
    ].forEach(([y0, y1]) => {
      for (let k = 0; k < 24; k++) {
        const aa = (k / 24) * Math.PI * 2,
          ab = ((k + 1) / 24) * Math.PI * 2;
        [
          [aa, y0, ab, y1],
          [aa, y1, ab, y0],
        ].forEach(([u0, h0, u1, h1]) => {
          const r0 = wallAt(h0) - 4.5,
            r1 = wallAt(h1) - 4.5;
          a3.set(Math.cos(u0) * r0, h0, Math.sin(u0) * r0);
          b3.set(Math.cos(u1) * r1, h1, Math.sin(u1) * r1);
          mid.addVectors(a3, b3).multiplyScalar(0.5);
          dir.subVectors(b3, a3);
          const L = dir.length();
          q.setFromUnitVectors(up, dir.normalize());
          m4.compose(mid, q, at.set(1, L, 1));
          im.setMatrixAt(n++, m4);
        });
      }
    });
    im.count = n;
    group.add(im);
  }

  /* ---------- the tiers: balconies on their columns, arches lit warm, windows in rows ---------- */
  const TIERS = [18, 44, 70, 96, 122];
  const tread = mat("tread", [40, 2], {
    color: 0x8a8f94,
    metalness: 0.7,
    roughness: 0.45,
  });
  const archMat = new THREE.MeshStandardMaterial({
    color: 0x1a1612,
    roughness: 0.8,
  });
  const glowMat = new THREE.MeshBasicMaterial({
    color: 0xffb366,
    toneMapped: false,
    side: THREE.DoubleSide,
  });
  const colG = new THREE.CylinderGeometry(0.7, 0.8, 1, 10),
    cols = new THREE.InstancedMesh(colG, steel, TIERS.length * 36);
  let cn = 0;
  TIERS.forEach((y, tier) => {
    const r0 = wallAt(y) - 4,
      r1 = r0 - 9 + tier * 0.8;
    const deck = new THREE.Mesh(new THREE.RingGeometry(r1, r0, 160, 1), tread);
    deck.rotation.x = -Math.PI / 2;
    deck.position.y = y;
    group.add(deck);
    const edge = new THREE.Mesh(
      new THREE.CylinderGeometry(r1, r1, 1.4, 160, 1, true),
      steel,
    );
    edge.position.y = y - 0.7;
    group.add(edge);
    const rail = new THREE.Mesh(
      new THREE.TorusGeometry(r1 + 0.3, 0.12, 6, 200),
      steel,
    );
    rail.rotation.x = Math.PI / 2;
    rail.position.y = y + 1.1;
    group.add(rail);
    // columns under the deck's edge, down to the tier below (or the floor)
    const below = tier ? TIERS[tier - 1] : 0;
    for (let i = 0; i < 36; i++) {
      const a = ((i + 0.5) / 36) * Math.PI * 2,
        rr = r1 + 1.2;
      m4.compose(
        at.set(Math.cos(a) * rr, (y + below) / 2, Math.sin(a) * rr),
        q.identity(),
        sc.set(1, y - below, 1),
      );
      cols.setMatrixAt(cn++, m4);
    }
    sc.set(1, 1, 1);
    // arches into the rock, each with its light inside
    const n = 64 - tier * 8,
      archG = new THREE.BoxGeometry(5, 7, 0.6),
      lightG = new THREE.PlaneGeometry(3.6, 5.6);
    const arches = new THREE.InstancedMesh(archG, archMat, n),
      lights = new THREE.InstancedMesh(lightG, glowMat, n);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2,
        rr0 = r0 + 1.2;
      at.set(Math.cos(a) * rr0, y + 3.6, Math.sin(a) * rr0);
      q.setFromEuler(new THREE.Euler(0, -a + Math.PI / 2, 0));
      m4.compose(at, q, sc);
      arches.setMatrixAt(i, m4);
      at.set(Math.cos(a) * (rr0 - 0.35), y + 3.6, Math.sin(a) * (rr0 - 0.35));
      sc.set(1, rnd() < 0.25 ? 0.001 : 1, 1);
      m4.compose(at, q, sc);
      lights.setMatrixAt(i, m4);
      sc.set(1, 1, 1);
    }
    group.add(arches, lights);
  });
  cols.count = cn;
  group.add(cols);
  // windows: in rows along the wall between the tiers, and pricking the rock further up
  {
    const N = reduce ? 1400 : 4200,
      g = new THREE.PlaneGeometry(1.1, 1.6),
      w = new THREE.InstancedMesh(g, glowMat, N);
    for (let i = 0; i < N; i++) {
      const banded = i < N * 0.7,
        tier = (rnd() * (TIERS.length - 1)) | 0;
      const y = banded
        ? TIERS[tier] + 8 + ((rnd() * 4) | 0) * 3.2
        : 30 + Math.pow(rnd(), 1.3) * (topD - 60);
      const a = banded
          ? (((rnd() * 180) | 0) / 180) * Math.PI * 2
          : rnd() * Math.PI * 2,
        r = wallAt(y) - 1.4;
      at.set(Math.cos(a) * r, y, Math.sin(a) * r);
      q.setFromEuler(new THREE.Euler(0, -a + Math.PI / 2, 0));
      const kk = banded ? 1 : 0.6 + rnd() * 0.9;
      sc.set(kk, kk * (rnd() < 0.3 ? 2.2 : 1), 1);
      m4.compose(at, q, sc);
      w.setMatrixAt(i, m4);
      w.setColorAt(
        i,
        new THREE.Color().setHSL(
          0.07 + rnd() * 0.05,
          0.85,
          rnd() < 0.1 ? 0.15 : 0.45 + rnd() * 0.35,
        ),
      );
    }
    sc.set(1, 1, 1);
    group.add(w);
  }
  // cranes reaching out over the floor from the fourth tier, a cable and a hook block hanging from each
  {
    const parts = [];
    const bx = (w, h, d, x, y, z, rz = 0) => {
      const g = new THREE.BoxGeometry(w, h, d);
      g.rotateZ(rz);
      g.translate(x, y, z);
      parts.push(g);
    };
    const L = 46;
    bx(L, 0.6, 0.6, -L / 2, 0, 1.4);
    bx(L, 0.6, 0.6, -L / 2, 0, -1.4);
    bx(L, 0.6, 0.6, -L / 2, 2.6, 0); // the truss's three chords
    for (let i = 0; i < 16; i++) {
      const x = (-i * L) / 16;
      bx(0.35, 3.1, 0.35, x, 1.3, 1.1, 0.5);
      bx(0.35, 3.1, 0.35, x - 1.4, 1.3, -1.1, -0.5);
      bx(0.3, 0.3, 2.8, x, 0, 0);
    }
    bx(3, 6, 3, 0, -1.5, 0); // where it's mounted
    const cableG = new THREE.CylinderGeometry(0.12, 0.12, 1, 6);
    cableG.translate(0, -0.5, 0);
    const crane = new THREE.InstancedMesh(mergeAll(THREE, parts), steel, 6),
      cable = new THREE.InstancedMesh(cableG, pipeM, 6),
      hook = new THREE.InstancedMesh(
        new THREE.BoxGeometry(2.4, 3, 2.4),
        rustM,
        6,
      );
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + 0.3,
        y = TIERS[3] + 4,
        r = wallAt(y) - 6,
        swing = -0.35 + (k % 3) * 0.3;
      q.setFromEuler(new THREE.Euler(0, -a + Math.PI + swing, 0));
      m4.compose(at.set(Math.cos(a) * r, y, Math.sin(a) * r), q, sc);
      crane.setMatrixAt(k, m4);
      const tip = new THREE.Vector3(-L + 2, 0, 0).applyQuaternion(q).add(at),
        drop = 22 + (k % 3) * 12;
      m4.compose(tip, q.identity(), new THREE.Vector3(1, drop, 1));
      cable.setMatrixAt(k, m4);
      m4.compose(tip.clone().add(new THREE.Vector3(0, -drop - 1.5, 0)), q, sc);
      hook.setMatrixAt(k, m4);
    }
    group.add(crane, cable, hook);
  }
  // cables hanging in loops from the vault, between the ribs
  {
    const g = new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(
        [
          [0, 1],
          [0.3, -0.55],
          [0.6, -0.75],
          [1, 0],
        ].map(([u, d]) =>
          new THREE.Vector3(
            Math.sin(th0 + 0.35) * (RD - 6),
            Math.cos(th0 + 0.35) * (RD - 6) + d * 26,
            0,
          ).applyAxisAngle(up, (u * Math.PI * 2) / 24),
        ),
      ),
      40,
      0.35,
      6,
    );
    const im = new THREE.InstancedMesh(
      g,
      new THREE.MeshStandardMaterial({ color: 0x101112, roughness: 0.7 }),
      48,
    );
    for (let k = 0; k < 48; k++) {
      q.setFromAxisAngle(up, (k / 48) * Math.PI * 2);
      m4.compose(at.set(0, -(k % 3) * 9, 0), q, sc.set(1, 1, 1));
      im.setMatrixAt(k, m4);
    }
    group.add(im);
  }

  /* ---------- the floor, the tower, the beam ---------- */
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(RD, 128),
    mat("floor", [40, 40], { color: 0x5c5e60, roughness: 0.9 }),
  );
  floor.rotation.x = -Math.PI / 2;
  group.add(floor);
  const hub = new THREE.Group();
  group.add(hub);
  const plates = mat("plates", [8, 3], {
    color: 0x787d82,
    metalness: 0.55,
    roughness: 0.5,
  });
  [
    [26, 26, 10, 0],
    [20, 22, 16, 10],
    [14, 16, 12, 26],
    [9, 10, 8, 38],
  ].forEach(([rt, rb, h, y]) => {
    const c = new THREE.Mesh(
      new THREE.CylinderGeometry(rt, rb, h, 64, 1),
      plates,
    );
    c.position.y = y + h / 2;
    hub.add(c);
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(rt + 0.4, 0.5, 8, 96),
      new THREE.MeshStandardMaterial({
        color: 0x222,
        emissive: 0x9fd0ff,
        emissiveIntensity: 0.6,
      }),
    );
    band.rotation.x = Math.PI / 2;
    band.position.y = y + h;
    hub.add(band);
  });
  {
    const im = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.7, 0.7, 26, 10),
      steel,
      18,
    );
    for (let k = 0; k < 18; k++) {
      const a = (k / 18) * Math.PI * 2;
      m4.compose(
        at.set(Math.cos(a) * 21.5, 23, Math.sin(a) * 21.5),
        q.identity(),
        sc.set(1, 1, 1),
      );
      im.setMatrixAt(k, m4);
    }
    hub.add(im);
  }
  const beamH = topD + 40 - 46,
    beamG = new THREE.Group();
  beamG.position.y = 46 + beamH / 2;
  group.add(beamG);
  beamG.add(
    new THREE.Mesh(
      new THREE.CylinderGeometry(1.1, 1.6, beamH, 24, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xf4f9ff,
        toneMapped: false,
        transparent: true,
        opacity: 0.95,
      }),
    ),
  );
  const glowB = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: { uK: { value: 0.5 } },
    vertexShader:
      "varying float vF; void main(){ vec3 n = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vF = abs(dot(n, normalize(-mv.xyz))); gl_Position = projectionMatrix * mv; }",
    fragmentShader:
      "uniform float uK; varying float vF; void main(){ float a = uK * pow(vF, 3.0); gl_FragColor = vec4(vec3(.75, .86, 1.0) * a, a); }",
  });
  beamG.add(
    new THREE.Mesh(new THREE.CylinderGeometry(7, 9, beamH, 32, 1, true), glowB),
  );
  const beamLight = new THREE.PointLight(0xdfeaff, 2400, 160, 2);
  beamLight.position.y = 60;
  group.add(beamLight);
  // searchlights on the tiers, sweeping the air
  const cone = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: { uC: { value: new THREE.Color(0xe8f0ff) } },
    vertexShader:
      "varying float vY; varying float vF; void main(){ vY = uv.y; vec3 n = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vF = abs(dot(n, normalize(-mv.xyz))); gl_Position = projectionMatrix * mv; }",
    fragmentShader:
      "uniform vec3 uC; varying float vY; varying float vF; void main(){ float a = .16 * pow(vY, 2.) * pow(vF, 1.5); gl_FragColor = vec4(uC * a, a); }",
  });
  const searches = [];
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2 + 0.2,
      y = TIERS[k % 2 ? 1 : 2] + 2,
      r = wallAt(y) - 12,
      g = new THREE.Group();
    g.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
    group.add(g);
    const cg = new THREE.ConeGeometry(9, 120, 24, 1, true);
    cg.translate(0, -60, 0);
    cg.rotateX(-Math.PI / 2); // its point at the lamp, opening along +z
    const c = new THREE.Mesh(cg, cone),
      arm = new THREE.Group();
    arm.add(c);
    g.add(arm);
    arm.lookAt(0, 0, 0);
    searches.push({ arm, a, ph: k * 1.3 });
  }

  /* ---------- the spokes and the docks ---------- */
  const dockR = 132,
    docks = [];
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2 + Math.PI / 8,
      len = dockR - 26,
      mid = 26 + len / 2;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(len, 1.2, 7), tread);
    deck.position.set(Math.cos(a) * mid, 9, Math.sin(a) * mid);
    deck.rotation.y = -a;
    group.add(deck);
    [-1, 1].forEach((sd) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.2, 0.2), steel);
      rail.position
        .copy(deck.position)
        .add(
          new THREE.Vector3(
            -Math.sin(a) * sd * 3.4,
            1.4,
            Math.cos(a) * sd * 3.4,
          ),
        );
      rail.rotation.y = -a;
      group.add(rail);
    });
    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(16, 17, 2, 48),
      plates,
    );
    pad.position.set(
      Math.cos(a) * (dockR + 12),
      8.5,
      Math.sin(a) * (dockR + 12),
    );
    group.add(pad);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(14, 0.45, 8, 96),
      new THREE.MeshBasicMaterial({ color: 0x9fd6ff, toneMapped: false }),
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.copy(pad.position).add(new THREE.Vector3(0, 1.1, 0));
    group.add(ring);
    docks.push({ pos: pad.position.clone().multiplyScalar(K), a });
  }

  /* ---------- light and air ---------- */
  const hemi = new THREE.HemisphereLight(0xb4c8dc, 0x2a2420, 1.4);
  group.add(hemi);
  group.add(new THREE.AmbientLight(0x56606c, 0.9));
  const sun = new THREE.DirectionalLight(0xe4eeff, 2.4);
  sun.position.set(30, 320, 60);
  group.add(sun, sun.target);
  [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ].forEach(([x, z]) => {
    const L = new THREE.PointLight(0xcfdcec, 2600, 260, 2);
    L.position.set(x * 90, 30, z * 90);
    group.add(L);
  });
  const warm = [];
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2,
      y = TIERS[(k % 4) + 1],
      r = wallAt(y) - 14,
      L = new THREE.PointLight(0xff9a4a, 2200, 120, 1.7);
    L.position.set(Math.cos(a) * r, y + 6, Math.sin(a) * r);
    group.add(L);
    warm.push(L);
  }
  // the lights were placed in the design; the world is K of it: shorter reach, and the same light where it lands
  group.traverse((o) => {
    if (o.isPointLight) {
      o.distance *= K;
      o.intensity *= Math.pow(K, o.decay);
      o.userData.base = o.intensity;
    }
  });
  const vents = Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * Math.PI * 2 + 0.3,
      r = (40 + rnd() * 70) * K;
    return { pos: new THREE.Vector3(Math.cos(a) * r, 1, Math.sin(a) * r) };
  });

  // the dome keeps you in: a position r metres from anything solid is pushed back (and says how hard it hit), in the
  // world's metres (worked out in the design's)
  const pd = new THREE.Vector3();
  function collide(pos, r = 6) {
    pd.copy(pos).divideScalar(K);
    const rd = r / K;
    let hit = 0;
    const d = pd.length(),
      hr = Math.hypot(pd.x, pd.z);
    if (d > RD - rd - 4 && pd.y < topD - 4 && hr > HD - rd) {
      const k = d - (RD - rd - 4);
      pd.multiplyScalar((RD - rd - 4) / d);
      hit = Math.max(hit, k);
    }
    if (pd.y < rd + 1) {
      hit = Math.max(hit, rd + 1 - pd.y);
      pd.y = rd + 1;
    }
    const towerTop =
      pd.y < 46 ? (pd.y < 10 ? 27 : pd.y < 26 ? 23 : pd.y < 38 ? 17 : 11) : 0;
    if (towerTop && hr < towerTop + rd) {
      const k = (towerTop + rd) / Math.max(0.01, hr);
      pd.x *= k;
      pd.z *= k;
      hit = Math.max(hit, towerTop + rd - hr);
    }
    pos.copy(pd).multiplyScalar(K);
    return hit * K;
  }
  function update(dt, t) {
    glowB.uniforms.uK.value = 0.45 + 0.08 * Math.sin(t * 1.7);
    warm.forEach((L, i) => {
      L.intensity =
        L.userData.base * (Math.sin(t * 23 + i * 7) > 0.992 ? 0.5 : 1);
    });
    // the searchlights sweep slowly across the air
    searches.forEach((light) => {
      light.arm.lookAt(
        Math.sin(t * 0.23 + light.ph) * 60,
        40 + Math.sin(t * 0.31 + light.ph) * 50,
        Math.cos(t * 0.19 + light.ph) * 60,
      );
    });
  }
  return {
    group: outer,
    R,
    HOLE,
    K,
    top: new THREE.Vector3(0, topD * K, 0),
    tiers: TIERS.map((y) => y * K),
    docks,
    vents,
    update,
    collide,
    sun,
    hemi,
  };
}

// a handful of boxes into one geometry (the crane's truss)
function mergeAll(THREE, parts) {
  const n = parts.reduce((s, g) => s + g.attributes.position.count, 0),
    idx = parts.reduce((s, g) => s + g.index.count, 0);
  const pos = new Float32Array(n * 3),
    nor = new Float32Array(n * 3),
    uv = new Float32Array(n * 2),
    ind = new Uint32Array(idx);
  let o = 0,
    io = 0;
  parts.forEach((g) => {
    pos.set(g.attributes.position.array, o * 3);
    nor.set(g.attributes.normal.array, o * 3);
    uv.set(g.attributes.uv.array, o * 2);
    for (let i = 0; i < g.index.count; i++) ind[io + i] = g.index.array[i] + o;
    o += g.attributes.position.count;
    io += g.index.count;
    g.dispose();
  });
  const m = new THREE.BufferGeometry();
  m.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  m.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  m.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  m.setIndex(new THREE.BufferAttribute(ind, 1));
  return m;
}
