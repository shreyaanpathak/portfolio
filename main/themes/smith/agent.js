/* AGENT SMITH, the figure (three.js). A man in a dark suit, white shirt and dark tie, hair cut short, rectangular
   sunglasses and an earpiece with its coil down his collar, built from smooth shapes so he holds up close in the fight
   and reads as a silhouette far off in the rain. Every part is a joint in a rig, so the fight can pose him:
     agent(THREE, {wet}) -> {root, joints:{hips, chest, neck, head, armL, foreL, armR, foreR, legL, shinL, legR, shinR},
                             pose(name, k), update(t, dt), lenses}
   Poses: 'idle' (breathing, the head turning a little), 'guard', 'stagger' (hit), 'punch', 'down'. Units are metres;
   he stands 1.86 m tall with his feet at y = 0. */
export function agent(THREE, { wet = 1, seed = 1 } = {}) {
  const M = (o) => new THREE.MeshStandardMaterial(o);
  const suit = M({
    color: 0x0b0d0c,
    roughness: 0.62 - 0.25 * wet,
    metalness: 0.05,
  });
  const shirt = M({ color: 0xd8dcd6, roughness: 0.55 });
  const tie = M({ color: 0x0d100e, roughness: 0.4, metalness: 0.1 });
  const skin = new THREE.MeshPhysicalMaterial({
    color: 0xbfae9e,
    roughness: 0.48,
    sheen: 0.4,
    sheenColor: new THREE.Color(0x553a30),
    clearcoat: 0.25 * wet,
    clearcoatRoughness: 0.4,
  });
  const hair = M({ color: 0x15110e, roughness: 0.7 });
  const shoe = M({ color: 0x050505, roughness: 0.25, metalness: 0.2 });
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0x020202,
    roughness: 0.04,
    metalness: 0.6,
    clearcoat: 1,
    clearcoatRoughness: 0.02,
    envMapIntensity: 2,
  });
  const wire = M({ color: 0xc9d3cc, roughness: 0.4 });
  const mesh = (g, m, cast = true) => {
    const o = new THREE.Mesh(g, m);
    o.castShadow = cast;
    o.receiveShadow = true;
    return o;
  };
  const lathe = (pts, seg = 28) =>
    new THREE.LatheGeometry(
      pts.map(([r, y]) => new THREE.Vector2(r, y)),
      seg,
    );
  const joint = (parent, x, y, z) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    parent.add(g);
    return g;
  };

  const root = new THREE.Group(),
    J = {};
  J.hips = joint(root, 0, 0.98, 0);
  // the trousers: two tapered legs with a crease's suggestion (a slightly faceted lathe)
  const leg = (side) => {
    const thigh = joint(J.hips, side * 0.1, 0, 0);
    thigh.add(
      mesh(
        lathe(
          [
            [0.0, 0],
            [0.085, -0.02],
            [0.083, -0.2],
            [0.07, -0.46],
            [0.0, -0.47],
          ],
          14,
        ),
        suit,
      ),
    );
    const shin = joint(thigh, 0, -0.46, 0);
    shin.add(
      mesh(
        lathe(
          [
            [0.0, 0],
            [0.068, -0.01],
            [0.062, -0.25],
            [0.058, -0.44],
            [0.0, -0.45],
          ],
          14,
        ),
        suit,
      ),
    );
    const foot = joint(shin, 0, -0.45, 0.03);
    const sg = new THREE.CapsuleGeometry(0.05, 0.16, 6, 12);
    sg.rotateX(Math.PI / 2);
    sg.scale(1, 0.7, 1);
    const s = mesh(sg, shoe);
    s.position.set(0, -0.035, 0.04);
    foot.add(s);
    return [thigh, shin];
  };
  [J.legL, J.shinL] = leg(-1);
  [J.legR, J.shinR] = leg(1);
  // the torso: the jacket's body, shaped by a lathe and flattened front to back; the shirt and tie show at the opening
  J.chest = joint(J.hips, 0, 0.02, 0);
  const jacketG = lathe(
    [
      [0.0, -0.02],
      [0.17, -0.02],
      [0.165, 0.12],
      [0.155, 0.3],
      [0.19, 0.5],
      [0.2, 0.58],
      [0.13, 0.64],
      [0.0, 0.66],
    ],
    32,
  );
  jacketG.scale(1, 1, 0.62);
  J.chest.add(mesh(jacketG, suit));
  // the opening at the front: the shirt in a narrowing V, the tie down its middle
  const vShape = new THREE.Shape();
  vShape.moveTo(-0.075, 0.63);
  vShape.lineTo(0.075, 0.63);
  vShape.lineTo(0.0, 0.3);
  vShape.lineTo(-0.075, 0.63);
  const v = mesh(new THREE.ShapeGeometry(vShape), shirt, false);
  v.position.z = 0.112;
  J.chest.add(v);
  const tShape = new THREE.Shape();
  tShape.moveTo(-0.017, 0.6);
  tShape.lineTo(0.017, 0.6);
  tShape.lineTo(0.026, 0.38);
  tShape.lineTo(0, 0.33);
  tShape.lineTo(-0.026, 0.38);
  tShape.lineTo(-0.017, 0.6);
  const ti = mesh(
    new THREE.ExtrudeGeometry(tShape, { depth: 0.008, bevelEnabled: false }),
    tie,
    false,
  );
  ti.position.z = 0.113;
  J.chest.add(ti);
  // the lapels, folded back over the jacket
  [-1, 1].forEach((side) => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.lineTo(side * 0.1, 0.02);
    s.lineTo(side * 0.085, 0.21);
    s.lineTo(side * 0.02, 0.27);
    s.lineTo(0, 0);
    const l = mesh(
      new THREE.ExtrudeGeometry(s, {
        depth: 0.012,
        bevelEnabled: true,
        bevelSize: 0.004,
        bevelThickness: 0.004,
        bevelSegments: 1,
      }),
      suit,
    );
    l.position.set(side * 0.01, 0.36, 0.108);
    l.rotation.y = side * -0.18;
    J.chest.add(l);
  });
  // the shoulders' set and the collar at the back of the neck
  const sh = mesh(new THREE.CapsuleGeometry(0.07, 0.34, 6, 16), suit);
  sh.rotation.z = Math.PI / 2;
  sh.position.y = 0.56;
  sh.scale.set(1, 1, 0.9);
  J.chest.add(sh);
  const collar = mesh(
    new THREE.TorusGeometry(0.065, 0.018, 8, 20, Math.PI * 1.3),
    shirt,
  );
  collar.rotation.set(Math.PI / 2, 0, Math.PI * 0.85);
  collar.position.y = 0.64;
  J.chest.add(collar);
  // arms: upper and fore, the cuff showing, a hand
  const arm = (side) => {
    const up = joint(J.chest, side * 0.2, 0.55, 0);
    const ug = new THREE.CapsuleGeometry(0.055, 0.24, 6, 14);
    ug.translate(0, -0.17, 0);
    up.add(mesh(ug, suit));
    const fore = joint(up, 0, -0.33, 0);
    const fg = new THREE.CapsuleGeometry(0.048, 0.22, 6, 14);
    fg.translate(0, -0.15, 0);
    fore.add(mesh(fg, suit));
    const cuff = mesh(
      new THREE.CylinderGeometry(0.041, 0.041, 0.025, 14),
      shirt,
    );
    cuff.position.y = -0.29;
    fore.add(cuff);
    const hg = new THREE.SphereGeometry(0.045, 16, 12);
    hg.scale(0.8, 1.25, 0.45);
    hg.translate(0, -0.34, 0);
    fore.add(mesh(hg, skin));
    return [up, fore];
  };
  [J.armL, J.foreL] = arm(-1);
  [J.armR, J.foreR] = arm(1);
  // the neck and the head: a long skull, a square jaw, the hair close-cut, ears, the glasses, the earpiece
  J.neck = joint(J.chest, 0, 0.64, 0);
  J.neck.add(mesh(new THREE.CylinderGeometry(0.052, 0.058, 0.1, 16), skin));
  J.head = joint(J.neck, 0, 0.08, 0.0);
  const hg = new THREE.SphereGeometry(0.105, 40, 30),
    p = hg.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    y *= 1.22;
    if (y < 0) {
      const k = Math.min(1, -y / 0.1);
      x *= 1 - 0.18 * k;
      z *= 1 - 0.08 * k;
      if (y < -0.07) y = -0.07 - (y + 0.07) * 0.55;
    } // the jaw: square and set
    if (z > 0.06 && y > -0.02 && y < 0.04) z -= 0.006; // the brow over the glasses
    z *= 0.93;
    p.setXYZ(i, x, y + 0.1, z);
  }
  hg.computeVertexNormals();
  J.head.add(mesh(hg, skin));
  const hairG = new THREE.SphereGeometry(
    0.109,
    32,
    16,
    0,
    Math.PI * 2,
    0,
    Math.PI * 0.46,
  );
  hairG.scale(1, 1.15, 0.96);
  hairG.translate(0, 0.125, -0.006);
  J.head.add(mesh(hairG, hair));
  [-1, 1].forEach((s) => {
    const e = mesh(new THREE.SphereGeometry(0.02, 10, 8), skin);
    e.scale.set(0.5, 1.1, 0.9);
    e.position.set(s * 0.1, 0.1, -0.005);
    J.head.add(e);
  });
  const nose = mesh(new THREE.ConeGeometry(0.016, 0.045, 10), skin);
  nose.rotation.x = Math.PI / 2 + 0.3;
  nose.position.set(0, 0.085, 0.1);
  J.head.add(nose);
  // the sunglasses: two dark lenses, the bridge, the arms back to his ears
  const lenses = [];
  [-1, 1].forEach((s) => {
    const shp = new THREE.Shape(),
      w = 0.042,
      h = 0.022,
      r = 0.007;
    shp.moveTo(-w + r, -h);
    shp.lineTo(w - r, -h);
    shp.quadraticCurveTo(w, -h, w, -h + r);
    shp.lineTo(w, h - r);
    shp.quadraticCurveTo(w, h, w - r, h);
    shp.lineTo(-w + r, h);
    shp.quadraticCurveTo(-w, h, -w, h - r);
    shp.lineTo(-w, -h + r);
    shp.quadraticCurveTo(-w, -h, -w + r, -h);
    const L = mesh(
      new THREE.ExtrudeGeometry(shp, {
        depth: 0.006,
        bevelEnabled: true,
        bevelSize: 0.002,
        bevelThickness: 0.002,
        bevelSegments: 2,
      }),
      glass,
      false,
    );
    L.position.set(s * 0.045, 0.12, 0.095);
    L.rotation.y = s * 0.12;
    J.head.add(L);
    lenses.push(L);
    const armG = new THREE.BoxGeometry(0.003, 0.004, 0.1);
    const a = mesh(armG, glass, false);
    a.position.set(s * 0.088, 0.122, 0.045);
    J.head.add(a);
  });
  const bridge = mesh(new THREE.BoxGeometry(0.012, 0.004, 0.004), glass, false);
  bridge.position.set(0, 0.126, 0.099);
  J.head.add(bridge);
  // the earpiece and its coil, down behind the right ear into the collar
  const coilPts = [];
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    coilPts.push(
      new THREE.Vector3(
        0.1 + Math.cos(t * 30) * 0.006,
        0.09 - t * 0.16,
        -0.03 + Math.sin(t * 30) * 0.006,
      ),
    );
  }
  J.head.add(
    mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(coilPts),
        120,
        0.0018,
        5,
      ),
      wire,
      false,
    ),
  );

  /* ---------- poses ---------- */
  const POSES = {
    idle: {
      hips: [0, 0, 0],
      chest: [0, 0, 0],
      neck: [0, 0, 0],
      head: [0, 0, 0],
      armL: [0, 0, 0.06],
      foreL: [-0.08, 0, 0],
      armR: [0, 0, -0.06],
      foreR: [-0.08, 0, 0],
      legL: [0, 0, 0.02],
      shinL: [0, 0, 0],
      legR: [0, 0, -0.02],
      shinR: [0, 0, 0],
    },
    guard: {
      hips: [0, 0.25, 0],
      chest: [0.08, -0.15, 0],
      neck: [-0.05, 0.1, 0],
      head: [0, 0.05, 0],
      armL: [-1.1, 0.2, 0.25],
      foreL: [-1.5, 0, 0],
      armR: [-0.9, -0.25, -0.25],
      foreR: [-1.6, 0, 0],
      legL: [-0.2, 0, 0.06],
      shinL: [0.25, 0, 0],
      legR: [0.15, 0, -0.06],
      shinR: [0.15, 0, 0],
    },
    stagger: {
      hips: [0.0, -0.15, 0],
      chest: [-0.35, 0.2, 0.08],
      neck: [-0.25, -0.2, 0],
      head: [-0.2, 0.25, 0.1],
      armL: [-0.3, 0, 0.7],
      foreL: [-0.4, 0, 0],
      armR: [-0.2, 0, -0.6],
      foreR: [-0.5, 0, 0],
      legL: [0.25, 0, 0.06],
      shinL: [0.15, 0, 0],
      legR: [-0.2, 0, -0.08],
      shinR: [0.35, 0, 0],
    },
    punch: {
      hips: [0, -0.35, 0],
      chest: [0.15, -0.35, 0],
      neck: [0, 0.25, 0],
      head: [0, 0.1, 0],
      armL: [-1.0, 0.3, 0.3],
      foreL: [-1.6, 0, 0],
      armR: [-1.55, -0.15, -0.05],
      foreR: [-0.05, 0, 0],
      legL: [-0.35, 0, 0.05],
      shinL: [0.35, 0, 0],
      legR: [0.2, 0, -0.05],
      shinR: [0.1, 0, 0],
    },
    down: {
      hips: [-1.45, 0, 0],
      chest: [-0.1, 0, 0],
      neck: [-0.2, 0, 0],
      head: [-0.2, 0.4, 0],
      armL: [-0.3, 0, 1.2],
      foreL: [-0.2, 0, 0],
      armR: [-0.4, 0, -1.3],
      foreR: [-0.1, 0, 0],
      legL: [1.4, 0, 0.1],
      shinL: [0, 0, 0],
      legR: [1.3, 0, -0.15],
      shinR: [0.3, 0, 0],
    },
  };
  let from = POSES.idle,
    to = POSES.idle,
    k = 1,
    dur = 0.2;
  const lerp = (a, b, u) => a + (b - a) * u;
  function pose(name, seconds = 0.25) {
    from = current();
    to = POSES[name] || POSES.idle;
    k = 0;
    dur = Math.max(0.01, seconds);
  }
  const cur = {};
  Object.keys(POSES.idle).forEach((n) => (cur[n] = POSES.idle[n].slice()));
  function current() {
    const o = {};
    Object.keys(cur).forEach((n) => (o[n] = cur[n].slice()));
    return o;
  }
  const phase = (seed * 1.7) % 6.28;
  function update(t, dt) {
    k = Math.min(1, k + dt / dur);
    const u = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
    Object.keys(cur).forEach((n) => {
      for (let i = 0; i < 3; i++) cur[n][i] = lerp(from[n][i], to[n][i], u);
      J[n].rotation.set(cur[n][0], cur[n][1], cur[n][2]);
    });
    // breathing, and the head's slow, deliberate turn
    if (to === POSES.idle) {
      J.chest.scale.set(1, 1 + Math.sin(t * 1.6 + phase) * 0.006, 1);
      J.head.rotation.y += Math.sin(t * 0.35 + phase) * 0.18;
    }
    if (to === POSES.down) J.hips.position.y = lerp(0.98, 0.25, u);
    else J.hips.position.y = 0.98;
  }
  return { root, joints: J, pose, update, lenses };
}
