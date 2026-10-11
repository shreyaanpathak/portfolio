/* THE SIEGE, the Nebuchadnezzar from inside (first person), after the film: no clean sci-fi glass, a cramped steel
   helm. A riveted bulkhead with a three-pane windscreen in heavy frames; under it the console, its green CRTs alive
   (the radar with the Sentinels on it, the hull and the EMP, scrolling code); the yoke in front of you, turning as
   you steer; pipes and cable bundles along the ceiling and down the walls; switches and small lamps everywhere. Built
   round the camera (it looks down -z), in metres; worn steel from neb.js's material.
     buildCockpit(THREE, {tex, reduce}) -> {group, update(dt, t, state)}
   state: {yaw, pitch (steering, -1..1), foes:[{x, z, near}] (in the ship's frame, metres), hull, emp, open, kills, of} */
import { UI_FONT } from "../../shared/fonts.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export function buildCockpit(THREE, { tex, reduce = false } = {}) {
  const group = new THREE.Group();
  // (the panels have UVs of their own, in metres: plain texture mapping is cheaper than neb.js's three-sided kind)
  const tx = (t, rep) => {
    const c = t.clone();
    c.repeat.set(rep, rep);
    c.needsUpdate = true;
    return c;
  };
  const steel = new THREE.MeshStandardMaterial({
    map: tx(tex.c, 1.4),
    normalMap: tx(tex.n, 1.4),
    roughnessMap: tx(tex.r, 1.4),
    color: 0x8d9499,
    metalness: 0.65,
    roughness: 0.6,
    envMapIntensity: 0.6,
  });
  const dark = new THREE.MeshStandardMaterial({
    map: tx(tex.c, 2),
    normalMap: tx(tex.n, 2),
    roughnessMap: tx(tex.r, 2),
    color: 0x4c5156,
    metalness: 0.55,
    roughness: 0.65,
    envMapIntensity: 0.5,
  });
  const pipeM = new THREE.MeshStandardMaterial({
    color: 0x3e423f,
    metalness: 0.7,
    roughness: 0.62,
    envMapIntensity: 0.5,
  }); // (dull: the dock's lights are bright)
  const rubber = new THREE.MeshStandardMaterial({
    color: 0x111214,
    metalness: 0,
    roughness: 0.75,
  });
  const brass = new THREE.MeshStandardMaterial({
    color: 0x5a4c2e,
    metalness: 0.8,
    roughness: 0.55,
    envMapIntensity: 0.5,
  });
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    group.add(m);
    return m;
  };

  /* ---------- the bulkhead and the windscreen ---------- */
  const Z = -1.25; // how far the glass is from your eyes
  const outer = new THREE.Shape();
  outer.moveTo(-3, -2);
  outer.lineTo(3, -2);
  outer.lineTo(3, 2);
  outer.lineTo(-3, 2);
  outer.closePath();
  // the opening: wide at the sill, narrower at the head, the corners cut
  const hole = new THREE.Path(),
    w0 = 1.12,
    w1 = 0.9,
    y0 = -0.13,
    y1 = 0.6,
    ch = 0.1;
  hole.moveTo(-w0 + ch, y0);
  hole.lineTo(w0 - ch, y0);
  hole.lineTo(w0, y0 + ch);
  hole.lineTo(w1, y1 - ch);
  hole.lineTo(w1 - ch, y1);
  hole.lineTo(-w1 + ch, y1);
  hole.lineTo(-w1, y1 - ch);
  hole.lineTo(-w0, y0 + ch);
  hole.closePath();
  outer.holes.push(hole);
  const bulk = new THREE.Mesh(
    new THREE.ExtrudeGeometry(outer, {
      depth: 0.14,
      bevelEnabled: true,
      bevelSize: 0.025,
      bevelThickness: 0.025,
      bevelSegments: 2,
      curveSegments: 4,
    }),
    steel,
  );
  bulk.position.z = Z - 0.14;
  group.add(bulk);
  // two mullions split it into three panes; a heavy frame round the inside of the opening
  [-1, 1].forEach((s) => {
    const m = add(
      new RoundedBoxGeometry(0.07, 0.8, 0.12, 2, 0.015),
      dark,
      s * 0.34,
      (y0 + y1) / 2,
      Z - 0.02,
    );
    m.rotation.z = s * 0.07;
  });
  const rim = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(
        [
          [-w0 + ch, y0],
          [w0 - ch, y0],
          [w0, y0 + ch],
          [w1, y1 - ch],
          [w1 - ch, y1],
          [-w1 + ch, y1],
          [-w1, y1 - ch],
          [-w0, y0 + ch],
        ].map(([x, y]) => new THREE.Vector3(x, y, Z + 0.01)),
        true,
        "catmullrom",
        0.02,
      ),
      120,
      0.028,
      8,
      true,
    ),
    dark,
  );
  group.add(rim);
  // the glass: barely there, a little grime catching the light
  const glass = add(
    new THREE.PlaneGeometry(2.3, 0.8),
    new THREE.MeshPhysicalMaterial({
      color: 0x9fb3a6,
      roughness: 0.15,
      metalness: 0,
      transparent: true,
      opacity: 0.07,
      depthWrite: false,
    }),
    0,
    (y0 + y1) / 2,
    Z - 0.07,
  );
  glass.renderOrder = 2;
  // rivets along the bulkhead round the opening
  const rivG = new THREE.SphereGeometry(0.011, 6, 4),
    rivN = 90,
    riv = new THREE.InstancedMesh(rivG, pipeM, rivN),
    m4 = new THREE.Matrix4();
  for (let i = 0; i < rivN; i++) {
    const u = i / rivN,
      a = u * Math.PI * 2,
      x = Math.cos(a) * 1.26,
      y = 0.24 + Math.sin(a) * 0.52;
    m4.makeTranslation(x, y, Z + 0.02);
    riv.setMatrixAt(i, m4);
  }
  group.add(riv);

  /* ---------- the console under the screen, and its CRTs ---------- */
  // a wedge: from the sill it slopes down toward you, the screens standing on it
  const prof = new THREE.Shape();
  prof.moveTo(-1.24, -0.15);
  prof.lineTo(-0.68, -0.47);
  prof.lineTo(-0.66, -1.1);
  prof.lineTo(-1.24, -1.1);
  prof.closePath();
  const wedge = new THREE.Mesh(
    new THREE.ExtrudeGeometry(prof, {
      depth: 2.5,
      bevelEnabled: true,
      bevelSize: 0.02,
      bevelThickness: 0.02,
      bevelSegments: 2,
    }),
    dark,
  );
  wedge.rotation.y = Math.PI / 2;
  wedge.position.x = 1.25;
  group.add(wedge); // (the profile is drawn in z, y; turned so it runs across)
  const slope = (u) => [-1.24 + 0.56 * u, -0.15 - 0.32 * u]; // a point on the sloping top, u from the sill to you
  const screens = [];
  const crt = (x, u, w, h, ry, kind) => {
    const [z, y] = slope(u);
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = Math.round((256 * h) / w);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    const box = add(
      new RoundedBoxGeometry(w + 0.05, h + 0.05, 0.14, 2, 0.02),
      dark,
      x,
      y + h / 2 - 0.02,
      z - 0.02,
      -0.32,
      ry,
    );
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({
        map: t,
        toneMapped: false,
        color: new THREE.Color(0.9, 1.15, 0.95),
      }),
    );
    face.position.z = 0.072;
    box.add(face);
    screens.push({
      c,
      x: c.getContext("2d"),
      t,
      kind,
      w: c.width,
      h: c.height,
    });
  };
  crt(-0.6, 0.32, 0.32, 0.2, 0.28, "radar");
  crt(0, 0.26, 0.38, 0.21, 0, "code");
  crt(0.6, 0.32, 0.32, 0.2, -0.28, "status");
  // small lamps and switches on the slope, either side of the screens
  const lampG = new RoundedBoxGeometry(0.018, 0.008, 0.018, 1, 0.003),
    LAMP = 48,
    lamps = new THREE.InstancedMesh(
      lampG,
      new THREE.MeshBasicMaterial({ toneMapped: false }),
      LAMP,
    );
  const colors = [
    new THREE.Color(0.15, 0.8, 0.25),
    new THREE.Color(0.9, 0.25, 0.12),
    new THREE.Color(0.8, 0.6, 0.15),
    new THREE.Color(0.1, 0.2, 0.15),
  ];
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.52, 0, 0));
  for (let i = 0; i < LAMP; i++) {
    const side = i < LAMP / 2 ? -1 : 1,
      j = i % (LAMP / 2),
      col = j % 6,
      row = (j / 6) | 0,
      [z, y] = slope(0.62 + row * 0.1);
    m4.compose(
      new THREE.Vector3(side * (0.74 + col * 0.04), y + 0.008, z),
      q,
      new THREE.Vector3(1, 1, 1),
    );
    lamps.setMatrixAt(i, m4);
    lamps.setColorAt(i, colors[(i * 7) % 4]);
  }
  group.add(lamps);
  const toggles = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.005, 0.005, 0.045, 6),
    brass,
    20,
  );
  for (let i = 0; i < 20; i++) {
    const side = i < 10 ? -1 : 1,
      [z, y] = slope(0.9);
    m4.compose(
      new THREE.Vector3(side * (0.3 + (i % 10) * 0.05), y + 0.02, z),
      new THREE.Quaternion().setFromEuler(
        new THREE.Euler(-0.9 + (i % 3) * 0.3, 0, 0),
      ),
      new THREE.Vector3(1, 1, 1),
    );
    toggles.setMatrixAt(i, m4);
  }
  group.add(toggles);

  /* ---------- the yoke ---------- */
  const yoke = new THREE.Group();
  yoke.position.set(0, -0.39, -0.6);
  group.add(yoke);
  const column = add(
    new THREE.CylinderGeometry(0.035, 0.045, 0.5, 14),
    dark,
    0,
    -0.6,
    -0.66,
    -0.35,
  );
  column.castShadow = false;
  const bar = new THREE.Mesh(
    new RoundedBoxGeometry(0.56, 0.045, 0.05, 2, 0.015),
    dark,
  );
  yoke.add(bar);
  [-1, 1].forEach((s) => {
    const grip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028, 0.03, 0.17, 14),
      rubber,
    );
    grip.position.set(s * 0.29, 0.07, 0);
    yoke.add(grip);
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 0.02, 10),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(1.6, 0.25, 0.2),
        toneMapped: false,
      }),
    );
    cap.position.set(s * 0.29, 0.165, 0);
    yoke.add(cap);
  });

  /* ---------- the walls and the ceiling: pipes, cables, panels ---------- */
  const tube = (pts, r, mat, seg = 40) => {
    const g = new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))),
      seg,
      r,
      8,
    );
    const m = new THREE.Mesh(g, mat);
    group.add(m);
    return m;
  };
  // ceiling: a low steel plate with pipes running back from the bulkhead
  add(new RoundedBoxGeometry(3, 0.06, 2.4, 2, 0.02), dark, 0, 0.98, -0.2);
  [
    [-0.7, 0.85, 0.045],
    [-0.52, 0.88, 0.03],
    [-0.18, 0.9, 0.05],
    [0.25, 0.87, 0.035],
    [0.55, 0.9, 0.045],
    [0.78, 0.84, 0.03],
  ].forEach(([x, y, r], i) =>
    tube(
      [
        [x, y - 0.1, Z + 0.02],
        [x, y, Z + 0.3],
        [x + 0.02, y, 0.4],
        [x, y + 0.03, 1.4],
      ],
      r,
      i % 2 ? pipeM : brass,
    ),
  );
  // clamps round them
  const clampG = new THREE.TorusGeometry(0.055, 0.012, 6, 16);
  for (let i = 0; i < 10; i++) {
    const c = new THREE.Mesh(clampG, dark);
    c.position.set([-0.7, -0.18, 0.55][i % 3], 0.87, -0.6 + i * 0.2);
    group.add(c);
  }
  // cable bundles sagging across the top and down the sides
  for (let k = 0; k < 7; k++) {
    const x0 = -1.2 + k * 0.4,
      sag = 0.08 + (k % 3) * 0.04;
    tube(
      [
        [x0, 0.92, -0.95],
        [x0 + 0.1, 0.92 - sag, -0.4],
        [x0 + 0.05, 0.9 - sag * 0.6, 0.1],
        [x0 - 0.05, 0.93, 0.6],
      ],
      0.012 + (k % 2) * 0.006,
      rubber,
      24,
    );
  }
  [-1, 1].forEach((s) => {
    // the side walls, angled in toward the screen, with their own pipes and a small screen
    add(
      new RoundedBoxGeometry(0.08, 1.9, 2.2, 2, 0.02),
      steel,
      s * 1.45,
      0.05,
      -0.2,
      0,
      s * -0.25,
    );
    tube(
      [
        [s * 1.28, -1, Z + 0.05],
        [s * 1.25, -0.2, Z + 0.1],
        [s * 1.18, 0.5, Z + 0.12],
        [s * 1.0, 0.88, Z + 0.2],
      ],
      0.04,
      pipeM,
    );
    tube(
      [
        [s * 1.34, -1, Z + 0.25],
        [s * 1.31, 0.2, Z + 0.3],
        [s * 1.2, 0.86, Z + 0.4],
      ],
      0.028,
      brass,
    );
    for (let c = 0; c < 4; c++)
      tube(
        [
          [s * 1.38, -1, -0.2 + c * 0.06],
          [s * 1.36, 0, -0.25 + c * 0.05],
          [s * 1.25, 0.88, -0.3 + c * 0.07],
        ],
        0.01,
        rubber,
        20,
      );
    // side consoles with a second row of lamps
    add(
      new RoundedBoxGeometry(0.5, 0.3, 0.7, 2, 0.03),
      dark,
      s * 1.05,
      -0.55,
      -0.35,
      -0.2,
      s * -0.35,
    );
  });

  /* ---------- light: the screens' green and a dim lamp overhead ---------- */
  // (no lights of their own: a light here would be paid for by every surface in the dock. The screens' green is a glow
  // in the cockpit's own materials instead)
  [steel, dark, pipeM, brass, rubber].forEach((m, i) => {
    m.emissive = new THREE.Color(0x0b2414).multiplyScalar(i < 2 ? 1 : 0.6);
  });
  group.traverse((o) => {
    if (o.isMesh) {
      o.frustumCulled = false;
      o.castShadow = false;
      o.receiveShadow = false;
    }
  });

  /* ---------- the screens ---------- */
  const GL = "ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄ0123456789";
  const cols = Array.from({ length: 22 }, () => ({
    y: Math.random() * 30,
    v: 4 + Math.random() * 8,
  }));
  let acc = 0,
    sweep = 0;
  let turn = 0;
  function draw(t, st) {
    // one screen a time, in turn: uploading a canvas to the GPU isn't free
    const s = screens[turn++ % screens.length];
    {
      const x = s.x,
        W = s.w,
        H = s.h;
      x.fillStyle = "#020a05";
      x.fillRect(0, 0, W, H);
      x.font = `600 12px ${UI_FONT}`;
      x.fillStyle = "#5bff9a";
      if (s.kind === "radar") {
        const cx = W / 2,
          cy = H * 0.55,
          R = H * 0.42;
        x.strokeStyle = "rgba(91,255,154,.35)";
        x.lineWidth = 1;
        [1, 0.66, 0.33].forEach((k) => {
          x.beginPath();
          x.arc(cx, cy, R * k, 0, 7);
          x.stroke();
        });
        x.beginPath();
        x.moveTo(cx - R, cy);
        x.lineTo(cx + R, cy);
        x.moveTo(cx, cy - R);
        x.lineTo(cx, cy + R);
        x.stroke();
        sweep = (t * 1.6) % (Math.PI * 2);
        const g = x.createConicGradient
          ? x.createConicGradient(sweep - 0.9, cx, cy)
          : null;
        if (g) {
          g.addColorStop(0, "rgba(91,255,154,0)");
          g.addColorStop(0.14, "rgba(91,255,154,.28)");
          g.addColorStop(0.15, "rgba(91,255,154,0)");
          x.fillStyle = g;
          x.beginPath();
          x.arc(cx, cy, R, 0, 7);
          x.fill();
        }
        // the Sentinels round you: ahead is up; 90 m to the edge
        (st.foes || []).forEach((f) => {
          const px = cx + (f.x / 90) * R,
            py = cy + (f.z / 90) * R;
          if (Math.hypot(px - cx, py - cy) > R) return;
          x.fillStyle = f.near ? "#ff6a50" : "#ffb39a";
          x.fillRect(px - 2, py - 2, 4, 4);
        });
        x.fillStyle = "#5bff9a";
        x.fillText("SENTINELS", 8, 14);
      } else if (s.kind === "code") {
        cols.forEach((c, i) => {
          c.y += c.v * 0.1;
          if (c.y > 26) c.y = 0;
          for (let j = 0; j < 8; j++) {
            x.fillStyle = j ? `rgba(91,255,154,${0.6 - j * 0.07})` : "#d9ffe6";
            x.fillText(
              GL[(i * 7 + j + ((t * 3) | 0)) % GL.length],
              6 + i * 11.4,
              (c.y - j) * 11,
            );
          }
        });
      } else {
        const meter = (label, v, y, col) => {
          x.fillStyle = "#5bff9a";
          x.fillText(label, 8, y);
          x.strokeStyle = "rgba(91,255,154,.6)";
          x.strokeRect(70, y - 10, W - 82, 11);
          x.fillStyle = col;
          x.fillRect(71, y - 9, (W - 84) * Math.max(0, Math.min(1, v)), 9);
        };
        meter(
          "HULL",
          st.hull ?? 1,
          22,
          (st.hull ?? 1) < 0.35 ? "#ff6a50" : "#5bff9a",
        );
        meter(
          "EMP",
          st.emp ?? 0,
          42,
          (st.emp ?? 0) >= 1 ? "#bfe6ff" : "#3fbf74",
        );
        x.fillStyle = "#5bff9a";
        x.fillText(
          st.open ? "OPENING: CLEAR" : `SWARM ${st.kills ?? 0}/${st.of ?? 0}`,
          8,
          66,
        );
        x.fillStyle = "rgba(91,255,154,.55)";
        for (let i = 0; i < 5; i++)
          x.fillText(
            (((t * 13 + i * 31) | 0) % 997)
              .toString(16)
              .toUpperCase()
              .padStart(3, "0") +
              " " +
              "|".repeat(((t * 5 + i * 3) % 9) | 0),
            8,
            84 + i * 13,
          );
      }
      // scanlines and a soft vignette: they're old tubes
      x.fillStyle = "rgba(0,0,0,.22)";
      for (let y = 0; y < H; y += 3) x.fillRect(0, y, W, 1);
      s.t.needsUpdate = true;
    }
  }
  return {
    group,
    update(dt, t, st = {}) {
      // the yoke turns and tips as you steer
      yoke.rotation.z +=
        (-(st.yaw || 0) * 0.5 - yoke.rotation.z) * Math.min(1, dt * 8);
      yoke.position.z = -0.6 + (st.pitch || 0) * 0.05;
      lamps.material.color.setScalar(0.8 + 0.2 * Math.sin(t * 9));
      acc += dt;
      if (acc > (reduce ? 0.5 : 0.07)) {
        acc = 0;
        draw(t, st);
      }
    },
  };
}
