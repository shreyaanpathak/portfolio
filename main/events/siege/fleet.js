/* THE SIEGE, the defenders: Zion fights back while you get out. APUs (the dock's walking mechs, twin miniguns) stand
   on the floor round the tower and swing to track the Sentinels; gun emplacements on the tiers do the same; gunships
   fly patrol round the dome; dropships wait on the pads. All of them fire tracers: streams of hot rounds that light
   the haze, and now and then bring a Sentinel down. The models are the ones fetched from Sketchfab
   (main/models/manifest.json, see tools/fetch_models.py); one that isn't there is left out.
     buildFleet(THREE, Z, model, {mine, neb}) -> Promise<{group, update(dt, t, targets, hit), tracers, docked, fired}>
     fired: how many rounds the defenders fired in the last update (the siege hears their guns by it)
   targets: [{pos:Vector3, alive}], hit(target): called when a defender's round strikes it.
   The pads: every one has a ship on it but yours (Z.docks[mine]), dropships and hovercraft like yours (neb(): a new
   Nebuchadnezzar, neb.js) in turn; docked: [{group, kind:'dropship' | 'neb', dock}]. */

// fit a loaded model to a size: centred on x/z, its feet at y = 0, scaled so its biggest side is `size` metres
function fit(THREE, scene, size) {
  const o = scene.clone(true),
    b = new THREE.Box3().setFromObject(o),
    s = b.getSize(new THREE.Vector3()),
    k = size / Math.max(s.x, s.y, s.z);
  o.scale.multiplyScalar(k);
  const b2 = new THREE.Box3().setFromObject(o),
    c = b2.getCenter(new THREE.Vector3());
  o.position.x -= c.x;
  o.position.z -= c.z;
  o.position.y -= b2.min.y;
  const g = new THREE.Group();
  g.add(o);
  o.traverse((m) => {
    if (m.isMesh) {
      m.castShadow = false;
      m.receiveShadow = true;
      m.frustumCulled = true;
    }
  });
  return {
    g,
    h: b2.max.y - b2.min.y,
    w: b2.max.x - b2.min.x,
    d: b2.max.z - b2.min.z,
  };
}
// the camouflage paint doesn't belong in Zion: grey it to weathered steel
function steel(o) {
  o.traverse((m) => {
    if (!m.isMesh) return;
    [].concat(m.material).forEach((mat) => {
      mat.metalness = Math.max(mat.metalness || 0, 0.55);
      mat.roughness = Math.min(0.7, Math.max(0.35, mat.roughness ?? 0.5));
      mat.onBeforeCompile = (sh) => {
        sh.fragmentShader = sh.fragmentShader.replace(
          "#include <map_fragment>",
          "#include <map_fragment>\n  diffuseColor.rgb = vec3(dot(diffuseColor.rgb, vec3(.3, .59, .11))) * vec3(.78, .82, .86);",
        );
      };
      mat.needsUpdate = true;
    });
  });
}

export async function buildFleet(
  THREE,
  Z,
  model,
  { mine = 0, neb = null } = {},
) {
  const group = new THREE.Group();
  const [apu, emp, gun, vtol, drop] = await Promise.all(
    ["apu", "emplacement", "gunship", "vtol", "dropship"].map((k) => model(k)),
  );
  const shooters = []; // {obj, muzzle(out), rate, next, range, spread, aim}
  let fired = 0; // (rounds fired in the last update)

  // APUs: on the floor round the tower, facing out at the dome
  if (apu) {
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + 0.2,
        r = (48 + (k % 2) * 16) * (Z.K || 1),
        f = fit(THREE, apu.scene, 7.5);
      f.g.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
      f.g.rotation.y = -a + Math.PI / 2;
      group.add(f.g);
      shooters.push({
        obj: f.g,
        kind: "apu",
        h: f.h,
        guns: [
          [-0.35, 0.62],
          [0.35, 0.62],
        ],
        rate: 0.045,
        next: Math.random(),
        range: 220,
        spread: 0.035,
        yawOnly: true,
      });
    }
  }
  // gun emplacements on the tiers
  if (emp) {
    (Z.tiers ? [Z.tiers[1], Z.tiers[2]] : [24, 62]).forEach((y, tier) => {
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2 + tier * 0.5,
          r = Math.sqrt(Z.R * Z.R - y * y) - 10 * (Z.K || 1),
          f = fit(THREE, emp.scene, 5);
        f.g.position.set(Math.cos(a) * r, y + 0.1, Math.sin(a) * r);
        group.add(f.g);
        shooters.push({
          obj: f.g,
          kind: "emp",
          h: f.h,
          guns: [[0, 0.75]],
          rate: 0.09,
          next: Math.random(),
          range: 200,
          spread: 0.025,
          yawOnly: true,
        });
      }
    });
  }
  // gunships on patrol: round the dome at different heights and speeds, banking into the turn
  const patrols = [];
  const ship = (src, n, size, gray) => {
    if (!src) return;
    for (let k = 0; k < n; k++) {
      const f = fit(THREE, src.scene, size);
      if (gray) steel(f.g);
      group.add(f.g);
      patrols.push({
        g: f.g,
        r: (80 + Math.random() * 50) * (Z.K || 1),
        y: (60 + Math.random() * 80) * (Z.K || 1),
        w: (0.12 + Math.random() * 0.1) * (k % 2 ? 1 : -1),
        ph: Math.random() * 6.28,
      });
      shooters.push({
        obj: f.g,
        kind: "ship",
        h: f.h,
        guns: [[0, 0.3]],
        rate: 0.07,
        next: Math.random(),
        range: 260,
        spread: 0.03,
      });
    }
  };
  ship(gun, 2, 26, true);
  ship(vtol, 2, 22, true);
  // the pads: every one taken but yours, a dropship and a hovercraft in turn; the hovercraft nose in toward the
  // tower as yours does, each a little worn differently, its pads' rings at rest
  const docked = [],
    WEAR = [0xffffff, 0xd8d2c8, 0xc4cbd2, 0xe6ddd0];
  Z.docks.forEach((d, i) => {
    if (i === mine) return;
    const k = (i - mine + Z.docks.length) % Z.docks.length,
      kind = (k % 2 && neb) || !drop ? "neb" : "dropship";
    let g;
    if (kind === "neb") {
      if (!neb) return;
      const s = neb();
      g = s.group;
      s.hull.castShadow = false;
      s.hull.material.color.setHex(WEAR[k % WEAR.length]);
      s.update(k * 1.7, 0, false);
      g.position.copy(d.pos).add(new THREE.Vector3(0, 1.2, 0));
      g.lookAt(0, g.position.y, 0);
      g.rotateY(Math.PI + ((k % 3) - 1) * 0.08);
    } // (its nose is -z)
    else {
      const f = fit(THREE, drop.scene, 18);
      steel(f.g);
      g = f.g;
      g.position.copy(d.pos).add(new THREE.Vector3(0, 1.4, 0));
      g.rotation.y = -d.a + Math.PI / 2;
    }
    group.add(g);
    docked.push({ group: g, kind, dock: i });
  });

  /* ---------- tracers: hot rounds, pooled ---------- */
  const MAX = 700,
    tg = new THREE.BoxGeometry(0.09, 0.09, 3.2),
    tm = new THREE.MeshBasicMaterial({
      color: new THREE.Color(3.2, 2.1, 0.9),
      toneMapped: false,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
  const inst = new THREE.InstancedMesh(tg, tm, MAX);
  inst.frustumCulled = false;
  inst.count = 0;
  group.add(inst);
  const T = []; // {p, v, life, target}
  const m4 = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    one = new THREE.Vector3(1, 1, 1),
    Zf = new THREE.Vector3(0, 0, 1),
    tmp = new THREE.Vector3(),
    aim = new THREE.Vector3(),
    muz = new THREE.Vector3();
  function fire(from, dir, target) {
    if (T.length >= MAX) T.shift();
    T.push({
      p: from.clone(),
      v: dir.clone().multiplyScalar(260),
      life: 1.1,
      target,
    });
  }

  function update(dt, t, targets, hit) {
    patrols.forEach((p) => {
      const a = p.ph + t * p.w,
        x = Math.cos(a) * p.r,
        z = Math.sin(a) * p.r,
        y = p.y + Math.sin(t * 0.3 + p.ph) * 8;
      const nx = Math.cos(a + Math.sign(p.w) * 0.05) * p.r,
        nz = Math.sin(a + Math.sign(p.w) * 0.05) * p.r;
      p.g.position.set(x, y, z);
      p.g.lookAt(nx, y, nz);
      p.g.rotateZ(-Math.sign(p.w) * 0.35);
    });
    // each defender picks the nearest Sentinel in range and swings to it; fires in bursts while it has one
    const live = targets.filter((f) => f.alive);
    fired = 0;
    shooters.forEach((s) => {
      const base = s.obj.position;
      let best = null,
        bd = s.range;
      live.forEach((f) => {
        const d = f.pos.distanceTo(base);
        if (d < bd) {
          bd = d;
          best = f;
        }
      });
      if (!best) return;
      aim.copy(best.pos).sub(base);
      if (s.yawOnly) {
        const want = Math.atan2(aim.x, aim.z);
        let d = want - s.obj.rotation.y;
        d = Math.atan2(Math.sin(d), Math.cos(d));
        s.obj.rotation.y += d * Math.min(1, dt * 2.5);
      }
      s.next -= dt;
      const burst = Math.sin(t * 1.3 + base.x) > -0.2; // bursts, not a steady stream
      if (s.next > 0 || !burst) return;
      s.next = s.rate;
      const g = s.guns[(Math.random() * s.guns.length) | 0];
      muz.set(g[0] * 2, s.h * g[1], 1.2);
      s.obj.localToWorld(muz);
      const dir = best.pos
        .clone()
        .sub(muz)
        .normalize()
        .add(
          tmp.set(
            (Math.random() - 0.5) * s.spread * 2,
            (Math.random() - 0.5) * s.spread * 2,
            (Math.random() - 0.5) * s.spread * 2,
          ),
        )
        .normalize();
      fire(muz, dir, Math.random() < 0.006 ? best : null); // nearly every round misses: the Sentinels are fast, and the fight is yours
      fired++;
    });
    let n = 0;
    for (let i = T.length - 1; i >= 0; i--) {
      const r = T[i];
      r.life -= dt;
      r.p.addScaledVector(r.v, dt);
      if (r.target && r.target.alive && r.p.distanceTo(r.target.pos) < 4) {
        hit(r.target, r.p);
        T.splice(i, 1);
        continue;
      }
      if (r.life <= 0) {
        T.splice(i, 1);
        continue;
      }
    }
    T.forEach((r) => {
      q.setFromUnitVectors(Zf, tmp.copy(r.v).normalize());
      m4.compose(r.p, q, one);
      inst.setMatrixAt(n++, m4);
    });
    inst.count = n;
    inst.instanceMatrix.needsUpdate = true;
  }
  return {
    group,
    update,
    tracers: T,
    docked,
    get fired() {
      return fired;
    },
    counts: {
      apu: !!apu,
      emp: !!emp,
      ships: patrols.length,
      docked: docked.length,
    },
  };
}
