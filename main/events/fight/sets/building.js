/* THE FIGHT, the building (the script: Smith hurls you into the side of a building; inside, he drives you through walls
   of concrete, brick and steel, until a last kick blasts him back out through the hole into the rain).
     makeBuilding(THREE, scene, physics, {tower, at, HQ}) -> {group, floorY, hole, inside(pos), smash(point, dir, force),
       collide(pos, r) -> pushed pos, update(dt, t), light(on), dispose()}
   An office floor 12 m up inside one of the towers on the street's left: concrete floor and ceiling, pillars, steel
   beams, strip lights (two of them flicker), and brick walls built of blocks (one instanced mesh) that break loose
   when someone is smashed into them (Rapier takes them from there). The tower's facade gets a real hole where you
   come in (its material cuts it out), ragged at the edge. From inside, the tower's own box is invisible (its faces
   point outward), so the room is what you see. */

function concrete(THREE, seed, dark = 0.5) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const x = c.getContext("2d");
  let s = seed;
  const r = () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
  x.fillStyle = `rgb(${84 * dark},${88 * dark},${84 * dark})`;
  x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) {
    const v = (r() - 0.5) * 40 * dark;
    x.fillStyle = `rgba(${120 + v},${124 + v},${118 + v},${0.06 + r() * 0.1})`;
    x.fillRect(r() * 256, r() * 256, 1 + r() * 4, 1 + r() * 4);
  }
  for (let i = 0; i < 9; i++) {
    x.strokeStyle = `rgba(20,22,20,${0.15 + r() * 0.2})`;
    x.lineWidth = 0.6;
    x.beginPath();
    let px = r() * 256,
      py = r() * 256;
    x.moveTo(px, py);
    for (let k = 0; k < 7; k++) {
      px += (r() - 0.5) * 40;
      py += (r() - 0.5) * 40;
      x.lineTo(px, py);
    }
    x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// the room's height (m: high, as the films' is); its blocks' colours (mortar, face); the windows' frosted glass (its
// glow, the street's light through it, and how much of it shows)
const ROOM_H = 3.9,
  BLOCK = { mortar: "#3c423e", face: "#5b625c" },
  WINDOW = { glow: 0x9db7ab, opacity: 0.32 };

export function makeBuilding(THREE, scene, physics, { tower, HQ = true } = {}) {
  const group = new THREE.Group();
  scene.add(group);
  const p = tower.geometry.parameters,
    s = Math.sign(tower.position.x); // s: which side of the street (-1 left)
  // the room: across (away from the street), along the street, floor to ceiling, inside the tower's own walls
  const ROOM = {
    w: Math.min(13, p.width - 1.2),
    d: Math.min(24, p.depth - 1),
    h: ROOM_H,
  };
  const faceX = tower.position.x - (s * p.width) / 2,
    floorY = 12,
    zc = tower.position.z;
  const inX = faceX + s * 0.25,
    outX = faceX + s * (ROOM.w + 0.25); // the room's street-side wall, and its back wall
  const zA = zc - ROOM.d / 2,
    zB = zc + ROOM.d / 2;
  const hole = { at: new THREE.Vector3(faceX, floorY + 1.5, zc), r: 2.1 };

  // the hole in the facade: cut out of the tower's own material, a ragged rim round it
  const tm = tower.material,
    holeU = {
      uHoleB: { value: new THREE.Vector4(hole.at.x, hole.at.y, hole.at.z, 0) },
    };
  const prev = tm.onBeforeCompile;
  tm.onBeforeCompile = (sh, r) => {
    prev?.(sh, r);
    Object.assign(sh.uniforms, holeU);
    sh.vertexShader =
      "varying vec3 vWorldB;\n" +
      sh.vertexShader.replace(
        "#include <project_vertex>",
        "#include <project_vertex>\n  vWorldB = (modelMatrix * vec4(transformed, 1.0)).xyz;",
      );
    sh.fragmentShader =
      "uniform vec4 uHoleB; varying vec3 vWorldB;\n" +
      sh.fragmentShader.replace(
        "#include <clipping_planes_fragment>",
        `#include <clipping_planes_fragment>
      if (uHoleB.w > 0. && abs(vWorldB.x - uHoleB.x) < .6 && length((vWorldB - uHoleB.xyz).yz * vec2(1., .8)) < uHoleB.w * (.85 + .15 * sin(atan(vWorldB.y - uHoleB.y, vWorldB.z - uHoleB.z) * 7.))) discard;`,
      );
  };
  tm.customProgramCacheKey = () => "tower-hole";
  tm.needsUpdate = true;
  const rimGeo = new THREE.RingGeometry(hole.r * 0.82, hole.r * 1.25, 28, 2);
  {
    const a = rimGeo.attributes.position;
    for (let i = 0; i < a.count; i++) {
      const x = a.getX(i),
        y = a.getY(i),
        k = 1 + (Math.random() - 0.5) * 0.35;
      a.setXY(i, x * k, y * k);
    }
  }
  const rim = new THREE.Mesh(
    rimGeo,
    new THREE.MeshStandardMaterial({
      color: 0x2a2c29,
      roughness: 0.95,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
    }),
  );
  rim.position.copy(hole.at).add(new THREE.Vector3(-s * 0.05, 0, 0));
  rim.rotation.y = Math.PI / 2;
  group.add(rim);

  // the room
  const conc = concrete(THREE, 5),
    concD = concrete(THREE, 9, 0.35);
  const mat = (map, rep, o = {}) => {
    const m = new THREE.MeshStandardMaterial({
      map: map.clone(),
      roughness: 0.9,
      metalness: 0,
      ...o,
    });
    m.map.repeat.set(...rep);
    m.map.needsUpdate = true;
    return m;
  };
  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(ROOM.w, 0.4, ROOM.d),
    mat(conc, [3, 6], { color: 0x8a8e88 }),
  );
  floor.position.set((inX + outX) / 2, floorY - 0.2, zc);
  floor.receiveShadow = true;
  group.add(floor);
  const ceil = new THREE.Mesh(
    new THREE.BoxGeometry(ROOM.w, 0.3, ROOM.d),
    mat(concD, [3, 6], { color: 0x6a6e68 }),
  );
  ceil.position.set((inX + outX) / 2, floorY + ROOM.h + 0.15, zc);
  group.add(ceil);
  // the outer walls (the street side has windows, and the hole)
  const wallM = mat(conc, [4, 1], { color: 0x6f736d });
  const back = new THREE.Mesh(
    new THREE.BoxGeometry(0.3, ROOM.h, ROOM.d),
    wallM,
  );
  back.position.set(outX, floorY + ROOM.h / 2, zc);
  group.add(back);
  [zA, zB].forEach((z) => {
    const e = new THREE.Mesh(new THREE.BoxGeometry(ROOM.w, ROOM.h, 0.3), wallM);
    e.position.set((inX + outX) / 2, floorY + ROOM.h / 2, z);
    group.add(e);
  });
  // the street side: piers between tall windows (the dark street and the rain beyond), nothing where the hole is
  const pierM = mat(concD, [1, 1], { color: 0x50544e });
  for (let z = zA + 1; z < zB; z += 3) {
    if (Math.abs(z - zc) < hole.r + 0.4) continue;
    const pier = new THREE.Mesh(
      new THREE.BoxGeometry(0.35, ROOM.h, 1.1),
      pierM,
    );
    pier.position.set(inX, floorY + ROOM.h / 2, z);
    group.add(pier);
  }
  // the windows' glass: frosted, lit by the street (the fighters dark against it, as the film has them)
  const glass = new THREE.MeshBasicMaterial({
    color: WINDOW.glow,
    transparent: true,
    opacity: WINDOW.opacity,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  for (let z = zA + 1; z < zB - 1.5; z += 3) {
    const mid = z + 1.5;
    if (Math.abs(mid - zc) < hole.r + 1.4) continue;
    const pane = new THREE.Mesh(
      new THREE.PlaneGeometry(1.9, ROOM.h - 1.6),
      glass,
    );
    pane.position.set(inX + s * 0.05, floorY + 0.9 + (ROOM.h - 1.6) / 2, mid);
    pane.rotation.y = Math.PI / 2;
    group.add(pane);
  }
  const sill = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.9, ROOM.d), pierM);
  sill.position.set(inX, floorY + 0.45, zc);
  group.add(sill);
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.7, ROOM.d), pierM);
  lintel.position.set(inX, floorY + ROOM.h - 0.35, zc);
  group.add(lintel);
  // pillars, and steel beams under the ceiling
  const pillars = [];
  const pilM = mat(conc, [1, 3], { color: 0x7d817b });
  for (let i = 1; i <= 2; i++)
    for (let k = -1; k <= 1; k++) {
      const x = inX + (s * ROOM.w * i) / 3,
        z = zc + (k * ROOM.d) / 3.3;
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.6, ROOM.h, 0.6), pilM);
      m.position.set(x, floorY + ROOM.h / 2, z);
      m.castShadow = HQ;
      group.add(m);
      pillars.push(new THREE.Vector2(x, z));
      physics?.fixed(new THREE.Vector3(x, floorY + ROOM.h / 2, z), [
        0.3,
        ROOM.h / 2,
        0.3,
      ]);
    }
  const steel = new THREE.MeshStandardMaterial({
    color: 0x34383a,
    roughness: 0.45,
    metalness: 0.85,
  });
  for (let z = zA + 2; z < zB; z += 4) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(ROOM.w, 0.32, 0.18), steel);
    b.position.set((inX + outX) / 2, floorY + ROOM.h - 0.16, z);
    group.add(b);
  }
  // strip lights (emissive tubes, two of them flickering), and two lights kept in the scene from the start (adding a
  // light later would rebuild every material)
  const tubeM = new THREE.MeshBasicMaterial({ color: 0xdfeee0 }),
    tubes = [];
  for (let z = zA + 3; z < zB - 1; z += 5)
    for (const f of [0.3, 0.7]) {
      const t = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.05, 1.6),
        tubeM.clone(),
      );
      t.position.set(inX + s * ROOM.w * f, floorY + ROOM.h - 0.05, z);
      group.add(t);
      tubes.push(t);
    }
  const lights = [0, 1].map((i) => {
    const l = new THREE.PointLight(0xd8ecd8, 0, 16, 1.6);
    l.position.set(
      inX + s * ROOM.w * (0.3 + 0.4 * i),
      floorY + ROOM.h - 0.4,
      zc + (i ? 5 : -5),
    );
    group.add(l);
    return l;
  });

  // the walls across the room, three of them, in blocks (grey-green cinder block, as the films' warehouse is)
  const BW = 0.5,
    BH = 0.3,
    BD = 0.24,
    walls = [];
  const brickC = document.createElement("canvas");
  brickC.width = 64;
  brickC.height = 32;
  {
    const x = brickC.getContext("2d");
    x.fillStyle = BLOCK.mortar;
    x.fillRect(0, 0, 64, 32);
    x.fillStyle = BLOCK.face;
    x.fillRect(2, 2, 60, 28);
    x.fillStyle = "rgba(0,0,0,.25)";
    for (let i = 0; i < 60; i++)
      x.fillRect(Math.random() * 64, Math.random() * 32, 2, 2);
  }
  const brickT = new THREE.CanvasTexture(brickC);
  brickT.colorSpace = THREE.SRGBColorSpace;
  const defs = [
    { x: inX + s * ROOM.w * 0.5, z0: zc - 3.5, z1: zc + 6.5 },
    { x: inX + s * ROOM.w * 0.78, z0: zc - 8, z1: zc + 2 },
    { x: inX + s * ROOM.w * 0.28, z0: zc + 4, z1: zc + 10 },
  ];
  const blocks = [];
  defs.forEach((w, wi) => {
    for (let y = 0; y < Math.floor(ROOM.h / BH); y++)
      for (
        let z = w.z0 + (y % 2 ? BW / 2 : 0);
        z < w.z1 - BW / 2 + 0.01;
        z += BW
      )
        blocks.push({
          w: wi,
          at: new THREE.Vector3(w.x, floorY + BH / 2 + y * BH, z + BW / 2),
          free: false,
        });
    walls.push({ ...w, smashed: [] });
  }); // a running bond: every other course half a brick over
  const brickMesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(BD, BH * 0.96, BW * 0.96),
    new THREE.MeshStandardMaterial({ map: brickT, roughness: 0.85 }),
    blocks.length,
  );
  const M = new THREE.Matrix4();
  blocks.forEach((b, i) => {
    M.makeTranslation(b.at.x, b.at.y, b.at.z);
    brickMesh.setMatrixAt(i, M);
  });
  brickMesh.castShadow = HQ;
  brickMesh.receiveShadow = true;
  brickMesh.frustumCulled = false;
  group.add(brickMesh);
  if (physics) {
    // the floor, the ceiling, and the room's walls (the windows' glass too): what knocked-out bricks bounce off
    const mx = (inX + outX) / 2,
      cy = floorY + ROOM.h / 2;
    physics.fixed(new THREE.Vector3(mx, floorY - 0.2, zc), [
      ROOM.w / 2,
      0.2,
      ROOM.d / 2,
    ]);
    physics.fixed(new THREE.Vector3(mx, floorY + ROOM.h + 0.15, zc), [
      ROOM.w / 2,
      0.15,
      ROOM.d / 2,
    ]);
    physics.fixed(new THREE.Vector3(outX, cy, zc), [
      0.15,
      ROOM.h / 2,
      ROOM.d / 2,
    ]);
    physics.fixed(new THREE.Vector3(inX - s * 0.1, cy, zc), [
      0.2,
      ROOM.h / 2,
      ROOM.d / 2,
    ]);
    [zA, zB].forEach((z) =>
      physics.fixed(new THREE.Vector3(mx, cy, z), [
        ROOM.w / 2,
        ROOM.h / 2,
        0.15,
      ]),
    );
  }

  const tmp = new THREE.Vector3(),
    up = new THREE.Vector3(0, 1, 0);
  const api = {
    group,
    floorY,
    hole,
    room: { inX, outX, zA, zB, s },
    bricks: brickMesh,
    blocks,
    inside(pos) {
      return (
        pos.y > floorY - 0.5 &&
        pos.y < floorY + ROOM.h + 0.5 &&
        (pos.x - inX) * s > -0.3 &&
        (pos.x - outX) * s < 0 &&
        pos.z > zA &&
        pos.z < zB
      );
    },
    // the hole opens (the moment you come through it)
    open() {
      holeU.uHoleB.value.w = hole.r;
      rim.material.opacity = 1;
    },
    // someone driven into a wall: the blocks round the point break loose and fly
    smash(point, dir, force = 8) {
      let n = 0;
      blocks.forEach((b, i) => {
        if (b.free) return;
        const d = b.at.distanceTo(point);
        if (d > 0.7 + force * 0.07) return;
        b.free = true;
        n++;
        walls[b.w].smashed.push(point.clone());
        if (physics) {
          const v = tmp
            .copy(dir)
            .normalize()
            .multiplyScalar(force * (0.6 + Math.random() * 0.6))
            .addScaledVector(up, 1 + Math.random() * 2);
          physics.box(
            { mesh: brickMesh, index: i },
            {
              at: b.at,
              half: [BD / 2, (BH / 2) * 0.96, (BW / 2) * 0.96],
              mass: 3,
              vel: v.clone(),
              spin: new THREE.Vector3(
                (Math.random() - 0.5) * 8,
                (Math.random() - 0.5) * 8,
                (Math.random() - 0.5) * 8,
              ),
            },
          );
        } else {
          M.makeScale(0, 0, 0);
          brickMesh.setMatrixAt(i, M);
          brickMesh.instanceMatrix.needsUpdate = true;
        }
      });
      return n;
    },
    // a body kept in the room (out through the hole only, on the street side: the back wall across from it is whole),
    // off the pillars, and off the walls still standing
    collide(pos, r = 0.35) {
      const out = pos.clone();
      const throughHole =
        (out.x - inX) * s < ROOM.w / 2 &&
        Math.abs(out.y - hole.at.y) < hole.r &&
        Math.abs(out.z - hole.at.z) < hole.r &&
        holeU.uHoleB.value.w > 0;
      if (!throughHole) {
        const lo = Math.min(inX, outX) + r + 0.2,
          hi = Math.max(inX, outX) - r - 0.2;
        out.x = Math.max(lo, Math.min(hi, out.x));
      }
      out.z = Math.max(zA + r + 0.2, Math.min(zB - r - 0.2, out.z));
      pillars.forEach((c) => {
        const dx = out.x - c.x,
          dz = out.z - c.y,
          d = Math.hypot(dx, dz),
          m = 0.3 + r;
        if (d < m && d > 1e-4) {
          out.x = c.x + (dx / d) * m;
          out.z = c.y + (dz / d) * m;
        }
      });
      walls.forEach((w) => {
        if (out.z < w.z0 - r || out.z > w.z1 + r) return;
        const dx = out.x - w.x;
        if (Math.abs(dx) >= r + BD / 2) return;
        if (
          w.smashed.some(
            (sp) => Math.hypot(sp.z - out.z, sp.y - (out.y + 1)) < 1.3,
          )
        )
          return; // through the gap a body made
        out.x = w.x + Math.sign(dx || 1) * (r + BD / 2);
      });
      return out;
    },
    light(on) {
      lights.forEach((l) => {
        l.intensity = on ? 6 : 0;
      });
    },
    update(dt, t) {
      tubes.forEach((m, i) => {
        const f =
          i % 5 === 2
            ? Math.sin(t * 31 + i) > 0.6
              ? 0.15
              : 1
            : i % 7 === 4
              ? Math.sin(t * 13) > 0.9
                ? 0.3
                : 1
              : 1;
        m.material.color.setScalar(0.85 * f);
      });
    },
    dispose() {
      scene.remove(group);
      tm.onBeforeCompile = prev || (() => {});
      tm.needsUpdate = true;
      group.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          o.material.map?.dispose();
          o.material.dispose();
        }
      });
    },
  };
  return api;
}
