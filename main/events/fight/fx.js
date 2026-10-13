/* THE FIGHT, what flies off it: water bursting off a soaked suit at every impact, the shockwave ring a big blow sends
   through the rain, sparks and a scored groove where a body skids across the asphalt, glass shards from windows the
   midair clash blows in, the crater and its dust, and (for the burn) embers and ash.
     makeFX(THREE, scene, {reduce}) -> {spray(at, dir, n), splash(at), ring(at, {flat, size, color}), shell(at, {size, life, opacity}), sparks(at, dir, n), gouge(from, to),
       shards(at, n, normal), crater(at), dust(at), embers(at, n, color), ash(at, n), badge(at, key, word, dt), badgePop(), codeBurst(at), update(dt, cam), clear()}
   badge(at, key, word, dt, left): his opening, on him: the key that takes it on a gold plate, its word under it, its
   gold glow behind it and a gold circle round it, one piece, standing just off his body at that point (BADGE.off
   toward you, BADGE.size across; further than BADGE.near from your view, bigger with the distance, so seen from behind
   you it's as big on screen as from your own eyes; drawn over the bodies), pulsing; the circle drains as the opening runs out (left: 1 to 0); badge(null) hides
   it. plateShown: whether it shows now (the tests read it).
   badgePop(): the opening taken: the badge, where it is, swells and fades at once (BADGE_POP), and gold code glyphs
   burst out of it across your view, flickering as they fall (GLYPH_BURST), acknowledging the key (call it before the badge is hidden; the next opening's badge shows meanwhile). */
// particles closer to the lens than NEAR.from (m) are gone, fading in by NEAR.to: none fill the view as a blob
const NEAR = { from: 0.18, to: 0.7 },
  NEAR_FADE = `${NEAR.from.toFixed(3)}, ${NEAR.to.toFixed(3)}`;
const VERT = `
  attribute float aSize, aAlpha; attribute vec3 aColor; varying vec3 vC; varying float vA; uniform float uPx;
  void main(){ vC = aColor; vec4 mv = modelViewMatrix * vec4(position, 1.); vA = aAlpha * smoothstep(${NEAR_FADE}, -mv.z);
    gl_Position = projectionMatrix * mv; gl_PointSize = min(aSize * uPx / max(.3, -mv.z), 260.); }`;
const FRAG = `
  varying vec3 vC; varying float vA; uniform float uSoft;
  void main(){ float d = length(gl_PointCoord - .5); if (d > .5) discard; float a = mix(1., 1. - smoothstep(.0, .5, d), uSoft); gl_FragColor = vec4(vC * a * vA, a * vA); }`;

// a drop drawn as a streak: a thin quad from where it is back along its velocity (STREAK.s seconds of its travel, at
// most STREAK.max m), across it its size; bright at its head, fading to its tail (the films' water off a blow: flung
// lines, not round blobs). A drop barely moving is as long as it is wide
const STREAK = { s: 0.035, max: 0.4, width: 0.45 };
const STREAK_VERT = `
  attribute vec3 aPos, aVel, aColor; attribute float aSize, aAlpha; uniform float uS, uMax, uW;
  varying vec3 vC; varying float vA; varying vec2 vUv;
  void main(){
    vC = aColor; vUv = position.xy; vec4 head = modelViewMatrix * vec4(aPos, 1.);
    vec3 back = -(modelViewMatrix * vec4(aVel, 0.)).xyz * uS; float len = length(back);
    vec3 along = len > 1e-5 ? back / len : vec3(0., 1., 0.); len = clamp(len, aSize, uMax);
    vec3 side = cross(along, normalize(head.xyz)); side = length(side) > 1e-4 ? normalize(side) : vec3(1., 0., 0.);
    vec3 p = head.xyz + along * len * position.y + side * aSize * uW * position.x;
    vA = aAlpha * smoothstep(${NEAR_FADE}, -head.z); gl_Position = projectionMatrix * vec4(p, 1.); }`;
const STREAK_FRAG = `
  varying vec3 vC; varying float vA; varying vec2 vUv;
  void main(){ float a = (1. - vUv.x * vUv.x) * pow(1. - vUv.y, 1.4) * vA; gl_FragColor = vec4(vC * a, a); }`;
// the streaks' mesh: one quad (x across -1..1, y along 0..1), instanced, its attributes the pool's own arrays
function streakMesh(THREE, N, { pos, vel, col, size, alpha }) {
  const g = new THREE.InstancedBufferGeometry(),
    q = new THREE.BufferGeometry();
  q.setAttribute(
    "position",
    new THREE.BufferAttribute(
      new Float32Array([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0]),
      3,
    ),
  );
  q.setIndex([0, 1, 2, 2, 1, 3]);
  g.index = q.index;
  g.setAttribute("position", q.getAttribute("position"));
  g.instanceCount = N;
  const at = (a, n) => new THREE.InstancedBufferAttribute(a, n);
  g.setAttribute("aPos", at(pos, 3));
  g.setAttribute("aVel", at(vel, 3));
  g.setAttribute("aColor", at(col, 3));
  g.setAttribute("aSize", at(size, 1));
  g.setAttribute("aAlpha", at(alpha, 1));
  const m = new THREE.ShaderMaterial({
    uniforms: {
      uS: { value: STREAK.s },
      uMax: { value: STREAK.max },
      uW: { value: STREAK.width },
    },
    vertexShader: STREAK_VERT,
    fragmentShader: STREAK_FRAG,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const o = new THREE.Mesh(g, m);
  o.frustumCulled = false;
  return { o, m, g, posName: "aPos" };
}
// the points' mesh: one point each, round and soft (POINT's VERT and FRAG)
function pointMesh(THREE, N, { pos, col, size, alpha }, { additive, soft }) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
  g.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
  g.setAttribute("aAlpha", new THREE.BufferAttribute(alpha, 1));
  const m = new THREE.ShaderMaterial({
    uniforms: { uPx: { value: innerHeight * 0.9 }, uSoft: { value: soft } },
    vertexShader: VERT,
    fragmentShader: FRAG,
    transparent: true,
    depthWrite: false,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
  });
  const o = new THREE.Points(g, m);
  o.frustumCulled = false;
  return { o, m, g, posName: "position" };
}

// a pool of particles: each with a position, a velocity, a life, a size and a colour; drag and gravity per pool;
// drawn as points (round, soft) or, streak, as streaks along their velocity
function pool(
  THREE,
  scene,
  N,
  {
    additive = true,
    soft = 1,
    gravity = -9.8,
    drag = 0.4,
    streak = false,
  } = {},
) {
  const pos = new Float32Array(N * 3),
    vel = new Float32Array(N * 3),
    col = new Float32Array(N * 3),
    size = new Float32Array(N),
    alpha = new Float32Array(N);
  const P = Array.from({ length: N }, () => ({
    life: 0,
    max: 1,
    v: new THREE.Vector3(),
    s: 1,
    a: 1,
    fade: 1,
    grow: 0,
    flick: 0,
  }));
  const arrays = { pos, vel, col, size, alpha };
  const {
    o: pts,
    m,
    g,
    posName,
  } = streak
    ? streakMesh(THREE, N, arrays)
    : pointMesh(THREE, N, arrays, { additive, soft });
  scene.add(pts);
  let next = 0,
    live = 0,
    dirty = false; // nothing to move or upload while none of them are alive
  return {
    emit(
      at,
      speed,
      {
        life = 1,
        size: sz = 6,
        color = [1, 1, 1],
        alpha: al = 1,
        fade = 1,
        grow = 0,
        flick = 0,
      } = {},
    ) {
      const i = next;
      next = (next + 1) % N;
      const p = P[i];
      live = N;
      dirty = true;
      p.life = p.max = life;
      p.v.copy(speed);
      p.s = sz;
      p.a = al;
      p.fade = fade;
      p.grow = grow;
      p.flick = flick;
      pos.set([at.x, at.y, at.z], i * 3);
      speed.toArray(vel, i * 3);
      col.set(color, i * 3);
      size[i] = sz;
      alpha[i] = al;
    },
    update(dt) {
      if (!live && !dirty) return;
      let n = 0;
      dirty = false;
      for (let i = 0; i < N; i++) {
        const p = P[i];
        if (p.life <= 0) {
          if (alpha[i]) {
            alpha[i] = 0;
            dirty = true;
          }
          continue;
        }
        n++;
        p.life -= dt;
        p.v.y += gravity * dt;
        p.v.multiplyScalar(Math.exp(-drag * dt));
        pos[i * 3] += p.v.x * dt;
        pos[i * 3 + 1] += p.v.y * dt;
        pos[i * 3 + 2] += p.v.z * dt;
        if (streak) p.v.toArray(vel, i * 3);
        if (pos[i * 3 + 1] < 0.01 && gravity < 0) {
          pos[i * 3 + 1] = 0.01;
          p.v.y *= -0.2;
          p.v.x *= 0.5;
          p.v.z *= 0.5;
        }
        const u = Math.max(0, p.life / p.max);
        alpha[i] =
          p.a *
          Math.pow(u, p.fade) *
          (p.flick ? 0.55 + 0.45 * Math.sin(p.life * 40 + i) : 1);
        size[i] = p.s * (1 + p.grow * (1 - u));
      }
      live = n;
      g.attributes[posName].needsUpdate =
        g.attributes.aAlpha.needsUpdate =
        g.attributes.aSize.needsUpdate =
        g.attributes.aColor.needsUpdate =
          true;
      if (streak) g.attributes.aVel.needsUpdate = true;
    },
    clear() {
      P.forEach((p) => (p.life = 0));
      alpha.fill(0);
      g.attributes.aAlpha.needsUpdate = true;
    },
    mat: m,
    points: pts,
  };
}

import { GL as CODE } from "./bars.js";
const KANA = CODE.replace(/[0-9]/g, ""); // (the burst draws the code's katakana)

// the gold key's burst of code: how many glyphs, how fast they fly out across the view (m/s) and fall (m/s²), how
// long each lives (s), its size (m), how often it flickers to another glyph (s), and the glyphs drawn (a few, reused)
const GLYPH_BURST = {
  speed: [0.9, 2.1],
  gravity: 2.4,
  life: [0.6, 0.95],
  flicker: 0.07,
  drawn: 12,
  // each kind: how many, their size (m), their fill and glow: the gold key's, and your landed blow's (green, smaller)
  kinds: {
    gold: {
      n: 12,
      size: [0.22, 0.44],
      fill: "#ffe9a8",
      glow: "rgba(255,190,60,.9)",
    },
    green: {
      n: 7,
      size: [0.08, 0.16],
      fill: "#d2ffe0",
      glow: "rgba(80,255,140,.9)",
    },
  },
};

// the shell of shocked rain a collision throws out (the films' R1 1:56, R2 1:05): a sphere growing to its size over its
// life (eased out), seen at its rim (a Fresnel glow, the rain's pale green-white), fading as it goes; the water thrown
// round its middle with it. SHELL: its colour, how bright its rim, how sharp, and how much of its face shows
const SHELL = { colour: [0.78, 0.95, 0.86], k: 1.1, rim: 2.4, face: 0.06 };
const SHELL_VERT = `varying vec3 vN, vV; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`;
const SHELL_FRAG = `uniform vec3 uC; uniform float uA; varying vec3 vN, vV;
  void main(){ float f = pow(1. - abs(dot(normalize(vN), normalize(vV))), ${SHELL.rim.toFixed(2)}); float a = uA * (f * ${SHELL.k.toFixed(2)} + ${SHELL.face.toFixed(2)}); gl_FragColor = vec4(uC * a, a); }`;

// a footstep's splash: how many drops, how fast out and up (m/s), its ring's size (m) and how strong, and the water's
// height (m: where both start)
const SPLASH = {
  n: 8,
  out: [0.5, 1.2],
  up: [1, 2],
  ring: 0.12,
  ringA: 0.22,
  y: 0.03,
};

export function makeFX(THREE, scene, { reduce = false } = {}) {
  const water = pool(THREE, scene, 2400, {
    gravity: -9.8,
    drag: 0.6,
    streak: true,
  }); // (flung drops: streaks along their flight)
  const mist = pool(THREE, scene, 300, { gravity: 0.3, drag: 1.8, soft: 1 });
  const sparkP = pool(THREE, scene, 900, { gravity: -6, drag: 1.2 });
  const ember = pool(THREE, scene, 2600, { gravity: 1.6, drag: 0.8 });
  const ashP = pool(THREE, scene, 1200, {
    additive: false,
    gravity: 0.9,
    drag: 1.1,
    soft: 0.3,
  });
  const tmp = new THREE.Vector3(),
    v = new THREE.Vector3();
  const rnd = (a, b) => a + Math.random() * (b - a);
  const cone = (dir, spread, out) =>
    out
      .set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1))
      .multiplyScalar(spread)
      .add(dir)
      .normalize();

  // shockwave rings
  const rings = [];
  const ringGeo = new THREE.RingGeometry(0.86, 1, 96);
  const thinGeo = new THREE.RingGeometry(0.94, 1, 64);
  // a ripple's soft ring (soft: no hard edge, as water's are), drawn once: clear inside, brightest near its rim
  const softGeo = new THREE.PlaneGeometry(2, 2),
    softTex = (() => {
      const c = document.createElement("canvas");
      c.width = c.height = 128;
      const x = c.getContext("2d"),
        g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, "rgba(255,255,255,0)");
      g.addColorStop(0.62, "rgba(255,255,255,0)");
      g.addColorStop(0.86, "rgba(255,255,255,.9)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      x.fillStyle = g;
      x.fillRect(0, 0, 128, 128);
      return new THREE.CanvasTexture(c);
    })();
  function ring(
    at,
    {
      flat = false,
      size = 6,
      color = 0xdff7e6,
      life = 0.55,
      opacity = 0.9,
      thin = false,
      soft = false,
    } = {},
  ) {
    const m = new THREE.MeshBasicMaterial({
      color,
      map: soft ? softTex : null,
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
    });
    const o = new THREE.Mesh(soft ? softGeo : thin ? thinGeo : ringGeo, m);
    o.position.copy(at);
    if (flat) o.rotation.x = -Math.PI / 2;
    scene.add(o);
    rings.push({ o, t: 0, life, size, flat, a: opacity });
    return o;
  }
  // shells of shocked rain
  const shells = [],
    shellGeo = new THREE.SphereGeometry(1, 48, 24);
  function shell(at, { size = 14, life = 1.1, opacity = 0.8 } = {}) {
    const m = new THREE.ShaderMaterial({
      uniforms: {
        uC: { value: new THREE.Color(...SHELL.colour) },
        uA: { value: opacity },
      },
      vertexShader: SHELL_VERT,
      fragmentShader: SHELL_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const o = new THREE.Mesh(shellGeo, m);
    o.position.copy(at);
    o.scale.setScalar(0.1);
    o.frustumCulled = false;
    scene.add(o);
    shells.push({ o, t: 0, life, size, a: opacity });
    ring(at, {
      flat: true,
      size: size * 0.9,
      life: life * 0.9,
      opacity: opacity * 0.5,
      thin: true,
    }); // (the water thrown round its middle)
    for (let i = 0; i < 40; i++) {
      const a = Math.random() * Math.PI * 2;
      v.set(Math.cos(a), rnd(-0.1, 0.15), Math.sin(a)).multiplyScalar(
        rnd(8, 16),
      );
      water.emit(at, v, {
        life: rnd(0.5, 1),
        size: rnd(0.015, 0.03),
        color: [0.7, 0.86, 0.78],
        alpha: 0.8,
        fade: 1.3,
      });
    }
  }
  // grooves where a body was dragged along the road
  const grooves = [];
  const grooveTex = (() => {
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 512;
    const x = c.getContext("2d");
    const g = x.createLinearGradient(0, 0, 64, 0);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(0.3, "rgba(10,10,8,.85)");
    g.addColorStop(0.5, "rgba(40,38,32,.9)");
    g.addColorStop(0.7, "rgba(10,10,8,.85)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 512);
    for (let i = 0; i < 90; i++) {
      x.fillStyle = `rgba(${90 + Math.random() * 60},${85 + Math.random() * 50},70,${Math.random() * 0.5})`;
      x.fillRect(
        16 + Math.random() * 32,
        Math.random() * 512,
        1 + Math.random() * 2,
        4 + Math.random() * 30,
      );
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  function gouge(from, to) {
    const len = from.distanceTo(to),
      m = new THREE.MeshStandardMaterial({
        map: grooveTex,
        transparent: true,
        roughness: 0.9,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      });
    const o = new THREE.Mesh(new THREE.PlaneGeometry(0.32, len), m);
    o.rotation.x = -Math.PI / 2;
    o.position.copy(from).lerp(to, 0.5);
    o.position.y = 0.012;
    o.rotation.z = -Math.atan2(to.x - from.x, -(to.z - from.z));
    scene.add(o);
    grooves.push(o);
    return o;
  }
  // glass from the windows: little tumbling shards that catch the light as they fall
  const SH = 700,
    shardGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0.08, 0),
      new THREE.Vector3(-0.05, -0.04, 0),
      new THREE.Vector3(0.06, -0.05, 0.004),
    ]);
  shardGeo.computeVertexNormals();
  const shardMat = new THREE.MeshPhysicalMaterial({
    color: 0xcfe9d8,
    metalness: 0.2,
    roughness: 0.05,
    transmission: 0,
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
    envMapIntensity: 3,
    emissive: 0x244a34,
    emissiveIntensity: 0.6,
  });
  const shardMesh = new THREE.InstancedMesh(shardGeo, shardMat, SH);
  shardMesh.count = 0;
  shardMesh.frustumCulled = false;
  scene.add(shardMesh);
  const S = [];
  const m4 = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    e = new THREE.Euler(),
    one = new THREE.Vector3();
  function shards(at, n = 80, normal = new THREE.Vector3(1, 0, 0)) {
    for (let i = 0; i < n && S.length < SH; i++)
      S.push({
        p: at
          .clone()
          .add(
            tmp
              .set(rnd(-1.5, 1.5), rnd(-1.2, 1.2), rnd(-1.5, 1.5))
              .multiplyScalar(1),
          ),
        v: normal
          .clone()
          .multiplyScalar(rnd(3, 9))
          .add(tmp.set(rnd(-2, 2), rnd(-1, 3), rnd(-2, 2))),
        r: new THREE.Vector3(rnd(0, 6), rnd(0, 6), rnd(0, 6)),
        w: new THREE.Vector3(rnd(-9, 9), rnd(-9, 9), rnd(-9, 9)),
        s: rnd(0.6, 2.2),
        life: rnd(2.5, 4),
      });
  }
  // the crater: the road caved in and broken up into a bowl, a rim of slabs pushed up round it
  let craterG = null;
  function crater(at) {
    if (craterG) {
      scene.remove(craterG);
      craterG = null;
    }
    const g = new THREE.Group();
    g.position.copy(at);
    g.position.y = 0;
    const R = 3.2,
      geo = new THREE.CircleGeometry(R + 1.4, 96, 0, Math.PI * 2),
      p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        r = Math.hypot(x, y),
        a = Math.atan2(y, x);
      const n =
        0.08 * Math.sin(a * 7 + r * 3) + 0.05 * Math.sin(a * 13 - r * 5);
      const z =
        r < R
          ? -0.55 * Math.pow(1 - r / R, 1.6) - n * (1 - r / R)
          : 0.22 * Math.exp(-Math.pow((r - R) * 1.6, 2)) +
            n * 0.5 * Math.exp(-(r - R));
      p.setZ(i, z);
    }
    geo.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({
      color: 0x1c2420,
      roughness: 0.55,
      metalness: 0.05,
      envMapIntensity: 0.4,
    });
    const bowl = new THREE.Mesh(geo, mat);
    bowl.rotation.x = -Math.PI / 2;
    bowl.position.y = 0.015;
    bowl.receiveShadow = true;
    g.add(bowl);
    // slabs of asphalt round the rim
    const slab = new THREE.MeshStandardMaterial({
      color: 0x232b26,
      roughness: 0.7,
      metalness: 0,
    });
    for (let k = 0; k < 26; k++) {
      const a = (k / 26) * Math.PI * 2 + rnd(-0.1, 0.1),
        r = R + rnd(-0.2, 0.5),
        w = rnd(0.3, 0.8),
        b = new THREE.Mesh(
          new THREE.BoxGeometry(w, rnd(0.06, 0.12), rnd(0.25, 0.6)),
          slab,
        );
      b.position.set(Math.cos(a) * r, rnd(0.05, 0.2), Math.sin(a) * r);
      b.rotation.set(
        rnd(-0.5, 0.5),
        -a + rnd(-0.4, 0.4),
        rnd(0.2, 0.7) * (Math.random() < 0.5 ? 1 : -1),
      );
      b.castShadow = b.receiveShadow = true;
      g.add(b);
    }
    scene.add(g);
    craterG = g;
    return g;
  }

  // his opening, on him (a sprite in the scene: it scales with him, catches the bloom, and his own limbs pass in front of it)
  const BADGE = { size: 0.36, off: 0.2, pulse: 4, swell: 0.025, near: 1.5 },
    badgeTex = {}; // (pulse: rad/s; swell: how much it grows and shrinks)
  // the key on the badge, in its 256 px texture: its size and top, its corners' radius, its letter's and its word's
  // sizes (px); the glow round it fills the whole texture, so the key can shrink and the halo keep its size
  const BADGE_KEY = { w: 64, h: 60, top: 82, r: 11, glyph: 40, word: 20 };
  const round = (x, l, t, w, h, r) => {
    x.beginPath();
    x.roundRect(l, t, w, h, r);
  };
  function badgeTexture(key, word) {
    if (badgeTex[key]) return badgeTex[key];
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const x = c.getContext("2d"),
      glow = x.createRadialGradient(128, 128, 0, 128, 128, 128);
    glow.addColorStop(0, "rgba(255,215,110,.32)");
    glow.addColorStop(0.5, "rgba(255,180,50,.1)");
    glow.addColorStop(1, "rgba(255,160,30,0)");
    x.fillStyle = glow;
    x.fillRect(0, 0, 256, 256);
    const K = BADGE_KEY,
      left = 128 - K.w / 2; // (the key, centred in the glow)
    const gold = x.createLinearGradient(0, K.top, 0, K.top + K.h);
    gold.addColorStop(0, "#ffd970");
    gold.addColorStop(1, "#f2b62c");
    x.fillStyle = gold;
    round(x, left, K.top, K.w, K.h, K.r);
    x.fill();
    x.fillStyle = "rgba(255,255,255,.55)";
    x.fillRect(left + 10, K.top + 2, K.w - 20, 2); // (the keycaps' top light)
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.fillStyle = "#1a1200";
    x.font = `800 ${K.glyph}px "IBM Plex Mono", monospace`;
    x.fillText(key, 128, K.top + K.h / 2 + 2);
    x.shadowColor = "rgba(0,0,0,.85)";
    x.shadowBlur = 6; // (the word on the glow alone: a dark edge keeps it legible)
    x.fillStyle = "#ffd36b";
    x.font = `700 ${K.word}px "IBM Plex Mono", monospace`;
    x.fillText(word, 128, K.top + K.h + K.word);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return (badgeTex[key] = t);
  }
  const badgeS = new THREE.Sprite(
    new THREE.SpriteMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: false,
      fog: false,
    }),
  );
  badgeS.visible = false;
  badgeS.renderOrder = 6;
  scene.add(badgeS);
  const ringC = document.createElement("canvas");
  ringC.width = ringC.height = 128;
  const ringX = ringC.getContext("2d"),
    ringT = new THREE.CanvasTexture(ringC);
  ringT.colorSpace = THREE.SRGBColorSpace;
  const ringS = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: ringT,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      fog: false,
    }),
  );
  ringS.visible = false;
  ringS.renderOrder = 7;
  scene.add(ringS);
  // the badge popping: a copy of it where it was, swelling to BADGE_POP.grow times its size and fading over BADGE_POP.s
  const BADGE_POP = { s: 0.35, grow: 1.9 };
  const popS = new THREE.Sprite(
    new THREE.SpriteMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: false,
      fog: false,
    }),
  );
  popS.visible = false;
  popS.renderOrder = 8;
  scene.add(popS);
  let badgeT = 0,
    far = 1,
    eye = null,
    camQ = null,
    popT = -1;
  // gold code glyphs, each a sprite of a glyph drawn once (GLYPH_BURST.drawn of them), bursting across the view
  const glyphMaps = {}; // (each kind's, drawn at its first burst: drawn at start-up, before the fonts for the katakana, they come out blank)
  function drawGlyphs(kind) {
    glyphMaps[kind] = Array.from({ length: GLYPH_BURST.drawn }, () =>
      drawGlyph(GLYPH_BURST.kinds[kind]),
    );
  }
  function drawGlyph(K) {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const x = c.getContext("2d"); // (big enough that a thin stroke survives being drawn small)
    x.font =
      '300 100px "Yu Gothic", "Meiryo", "MS Gothic", "Hiragino Sans", "Noto Sans JP", monospace'; // (fonts with the katakana)
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.shadowColor = K.glow;
    x.shadowBlur = 10; // (thin strokes, a soft glow)
    x.fillStyle = K.fill;
    x.fillText(KANA[Math.floor(Math.random() * KANA.length)], 64, 68);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.generateMipmaps = false;
    t.minFilter = THREE.LinearFilter;
    return t; // (no mipmaps: they'd average the strokes away)
  }
  const glyphs = Array.from({ length: 40 }, () => {
    // (a pool: room for a few bursts at once)
    const s = new THREE.Sprite(
      new THREE.SpriteMaterial({
        transparent: true,
        depthWrite: false,
        fog: false,
      }),
    ); // (drawn over, not added: it reads on a lit sky too)
    s.visible = false;
    s.renderOrder = 9;
    scene.add(s);
    return {
      s,
      v: new THREE.Vector3(),
      life: 0,
      age: 0,
      flick: 0,
      kind: "gold",
    };
  });
  const pickMap = (kind) =>
    glyphMaps[kind][Math.floor(Math.random() * glyphMaps[kind].length)];
  function glyphBurst(at, kind = "gold") {
    if (!glyphMaps[kind]) drawGlyphs(kind);
    const K = GLYPH_BURST.kinds[kind];
    let n = 0;
    for (const g of glyphs) {
      if (g.s.visible) continue;
      if (n++ >= K.n) break;
      const a = Math.random() * Math.PI * 2,
        sp = rnd(...GLYPH_BURST.speed) * (reduce ? 0.4 : 1);
      g.v.set(Math.cos(a) * sp, Math.sin(a) * sp + 0.5, rnd(0.2, 0.6));
      if (camQ) g.v.applyQuaternion(camQ); // (out across your view, a little toward you)
      g.kind = kind;
      g.s.position.copy(at);
      g.s.material.map = pickMap(kind);
      g.s.material.needsUpdate = true;
      g.s.material.opacity = 1;
      const [lo, hi] = K.size;
      g.s.scale.setScalar(lo + (hi - lo) * Math.random() ** 2); // (varying sizes: most small, a few large)
      g.life = rnd(...GLYPH_BURST.life);
      g.age = 0;
      g.flick = 0;
      g.s.visible = true;
    }
  }
  function stepGlyphs(dt) {
    for (const g of glyphs) {
      if (!g.s.visible) continue;
      g.age += dt;
      if (g.age >= g.life) {
        g.s.visible = false;
        continue;
      }
      g.v.y -= GLYPH_BURST.gravity * dt;
      g.s.position.addScaledVector(g.v, dt);
      g.flick += dt;
      if (g.flick >= GLYPH_BURST.flicker) {
        g.flick = 0;
        g.s.material.map = pickMap(g.kind);
      } // (the code flickering, as it does)
      const u = g.age / g.life;
      g.s.material.opacity = u < 0.5 ? 1 : 1 - (u - 0.5) / 0.5;
    }
  }
  function stepPop(dt) {
    if (popT < 0) return;
    popT += dt;
    const u = popT / BADGE_POP.s;
    if (u >= 1) {
      popS.visible = false;
      popT = -1;
      return;
    }
    const grow = reduce ? 1 : 1 + (BADGE_POP.grow - 1) * (1 - (1 - u) ** 3);
    popS.scale.setScalar(BADGE.size * far * grow);
    popS.material.opacity = (1 - u) ** 2;
  }
  // the gold circle round the badge: a faint track, and the time left of it bright, from the top, clockwise
  let ringLeft = -1;
  function drawRing(left) {
    ringX.clearRect(0, 0, 128, 128);
    ringX.lineWidth = 3;
    ringX.shadowBlur = 0;
    ringX.strokeStyle = "rgba(255,215,110,.18)";
    ringX.beginPath();
    ringX.arc(64, 64, 56, 0, Math.PI * 2);
    ringX.stroke();
    ringX.strokeStyle = "rgba(255,211,107,.85)";
    ringX.shadowBlur = 5;
    ringX.shadowColor = "rgba(255,200,80,.9)";
    ringX.beginPath();
    ringX.arc(64, 64, 56, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * left);
    ringX.stroke();
    ringX.shadowBlur = 0;
    ringT.needsUpdate = true;
    ringLeft = left;
  }
  return {
    badge(at, key, word, dt = 0, left = 1) {
      if (!at) {
        badgeS.visible = ringS.visible = false;
        return;
      }
      const map = badgeTexture(key, word);
      if (badgeS.material.map !== map) {
        badgeS.material.map = map;
        badgeS.material.needsUpdate = true;
      }
      badgeT += dt;
      const k = reduce
        ? 1
        : 1 - BADGE.swell + BADGE.swell * Math.sin(badgeT * BADGE.pulse);
      badgeS.position.copy(at);
      if (eye)
        badgeS.position.add(
          tmp.subVectors(eye, at).normalize().multiplyScalar(BADGE.off),
        ); // (just off his body, toward you)
      far = eye ? Math.max(1, badgeS.position.distanceTo(eye) / BADGE.near) : 1; // (from further off: as big on screen as from your own eyes)
      badgeS.scale.setScalar(BADGE.size * k * far);
      badgeS.visible = true;
      left = Math.max(0, Math.min(1, left));
      if (Math.abs(left - ringLeft) > 0.01) drawRing(left);
      ringS.position.copy(badgeS.position);
      ringS.scale.setScalar(BADGE.size * 0.62 * far);
      ringS.visible = true;
    },
    get plateShown() {
      return badgeS.visible;
    },
    get plateSprite() {
      return badgeS;
    }, // (the tests measure it)
    spray(at, dir, n = 120) {
      for (let i = 0; i < (reduce ? n / 3 : n); i++) {
        cone(dir, 0.85, v);
        water.emit(at, v.multiplyScalar(rnd(2, 7.5)), {
          life: rnd(0.45, 1.1),
          size: rnd(0.012, 0.03),
          color: [0.7, 0.86, 0.78],
          alpha: 0.9,
          fade: 1.5,
        });
      }
      for (let i = 0; i < 14; i++) {
        cone(dir, 1.2, v);
        mist.emit(at, v.multiplyScalar(rnd(0.4, 1.6)), {
          life: rnd(0.6, 1.4),
          size: rnd(0.3, 0.7),
          color: [0.32, 0.42, 0.38],
          alpha: 0.16,
          fade: 1,
          grow: 1.2,
        });
      }
    },
    ring,
    shell,
    gouge,
    shards,
    crater,
    // a foot coming down in the flood (SPLASH): a little crown of drops kicked up round it, and a ring spreading on the water
    splash(at) {
      const w = tmp.copy(at).setY(SPLASH.y);
      for (let i = 0; i < (reduce ? SPLASH.n / 3 : SPLASH.n); i++) {
        const a = Math.random() * Math.PI * 2,
          r = rnd(...SPLASH.out);
        v.set(Math.cos(a) * r, rnd(...SPLASH.up), Math.sin(a) * r);
        water.emit(w, v, {
          life: rnd(0.2, 0.4),
          size: rnd(0.008, 0.014),
          color: [0.5, 0.6, 0.56],
          alpha: 0.55,
          fade: 1.4,
        });
      }
      ring(w, {
        flat: true,
        size: SPLASH.ring,
        life: 0.9,
        opacity: SPLASH.ringA,
        soft: true,
        color: 0xcfe6dc,
      });
    },
    sparks(at, dir, n = 30) {
      for (let i = 0; i < n; i++) {
        cone(dir, 0.9, v);
        sparkP.emit(at, v.multiplyScalar(rnd(3, 9)), {
          life: rnd(0.25, 0.7),
          size: rnd(0.012, 0.026),
          color: [1.6, 0.85, 0.35],
          alpha: 1,
          fade: 1,
        });
      }
    },
    dust(at) {
      for (let i = 0; i < 70; i++) {
        const a = Math.random() * Math.PI * 2;
        v.set(Math.cos(a), rnd(0.1, 0.6), Math.sin(a)).multiplyScalar(
          rnd(2, 7),
        );
        mist.emit(at, v, {
          life: rnd(1, 2.4),
          size: rnd(1, 2.4),
          color: [0.22, 0.27, 0.24],
          alpha: 0.22,
          fade: 1,
          grow: 1.6,
        });
      }
      for (let i = 0; i < 300; i++) {
        const a = Math.random() * Math.PI * 2;
        v.set(Math.cos(a), rnd(0.6, 2), Math.sin(a)).multiplyScalar(rnd(2, 8));
        water.emit(at, v, {
          life: rnd(0.6, 1.4),
          size: rnd(0.015, 0.035),
          color: [0.6, 0.74, 0.66],
          alpha: 0.9,
          fade: 1.4,
        });
      }
    },
    embers(at, n = 60, color = [1.6, 0.95, 0.35], spread = 0.4) {
      for (let i = 0; i < n; i++) {
        tmp
          .set(rnd(-spread, spread), rnd(0, 1.8), rnd(-spread, spread))
          .add(at);
        v.set(rnd(-0.6, 0.6), rnd(0.4, 2.2), rnd(-0.6, 0.6));
        ember.emit(tmp, v, {
          life: rnd(1.2, 3.2),
          size: rnd(0.015, 0.045),
          color,
          alpha: 1,
          fade: 0.8,
          flick: 1,
        });
      }
    },
    ash(at, n = 30) {
      for (let i = 0; i < n; i++) {
        tmp.set(rnd(-0.35, 0.35), rnd(0, 1.8), rnd(-0.35, 0.35)).add(at);
        v.set(rnd(-0.5, 0.5), rnd(0.3, 1.4), rnd(-0.5, 0.5));
        ashP.emit(tmp, v, {
          life: rnd(2, 4.5),
          size: rnd(0.02, 0.05),
          color: [0.05, 0.05, 0.045],
          alpha: 0.85,
          fade: 0.6,
        });
      }
    },
    get burst() {
      return glyphs.filter((g) => g.s.visible).length;
    }, // (the gold glyphs flying now: the tests read it)
    codeBurst(at) {
      glyphBurst(at, "green");
    }, // (a blow of yours landing: green code out of it, smaller than the gold key's)
    badgePop() {
      if (!badgeS.visible) return;
      popS.material.map = badgeS.material.map;
      popS.material.needsUpdate = true;
      popS.position.copy(badgeS.position);
      popS.scale.setScalar(BADGE.size);
      popS.material.opacity = 1;
      popS.visible = true;
      popT = 0;
      glyphBurst(badgeS.position); // (gold code bursting out of it)
    },
    update(dt, cam) {
      if (cam) {
        eye = cam.position;
        camQ = cam.quaternion;
      }
      stepPop(dt);
      stepGlyphs(dt);
      water.update(dt);
      mist.update(dt);
      sparkP.update(dt);
      ember.update(dt);
      ashP.update(dt);
      for (let i = shells.length - 1; i >= 0; i--) {
        const h = shells[i];
        h.t += dt;
        const u = h.t / h.life;
        if (u >= 1) {
          scene.remove(h.o);
          h.o.material.dispose();
          shells.splice(i, 1);
          continue;
        }
        h.o.scale.setScalar(0.1 + h.size * (1 - Math.pow(1 - u, 3)));
        h.o.material.uniforms.uA.value = h.a * (1 - u) * (1 - u);
      }
      for (let i = rings.length - 1; i >= 0; i--) {
        const r = rings[i];
        r.t += dt;
        const u = r.t / r.life;
        if (u >= 1) {
          scene.remove(r.o);
          r.o.material.dispose();
          rings.splice(i, 1);
          continue;
        }
        const k = 0.2 + r.size * (1 - Math.pow(1 - u, 3));
        r.o.scale.setScalar(k);
        r.o.material.opacity = r.a * (1 - u) * (1 - u);
        if (!r.flat && cam && !r.o.userData.fixed)
          r.o.quaternion.copy(cam.quaternion);
      }
      let n = 0;
      for (let i = S.length - 1; i >= 0; i--) {
        const s = S[i];
        s.life -= dt;
        if (s.life <= 0 || s.p.y < -0.2) {
          S.splice(i, 1);
          continue;
        }
        s.v.y -= 9.8 * dt;
        s.p.addScaledVector(s.v, dt);
        s.r.addScaledVector(s.w, dt);
        if (s.p.y < 0.02) {
          s.p.y = 0.02;
          s.v.set(0, 0, 0);
          s.w.multiplyScalar(0);
        }
        m4.compose(
          s.p,
          q.setFromEuler(e.set(s.r.x, s.r.y, s.r.z)),
          one.setScalar(s.s),
        );
        shardMesh.setMatrixAt(n++, m4);
      }
      shardMesh.count = n;
      shardMesh.instanceMatrix.needsUpdate = true;
    },
    clear() {
      shells.forEach((h) => {
        scene.remove(h.o);
        h.o.material.dispose();
      });
      shells.length = 0;
      water.clear();
      mist.clear();
      sparkP.clear();
      ember.clear();
      ashP.clear();
      glyphs.forEach((g) => {
        g.s.visible = false;
      });
      popS.visible = false;
      popT = -1;
      S.length = 0;
      grooves.forEach((o) => scene.remove(o));
      grooves.length = 0;
      if (craterG) {
        scene.remove(craterG);
        craterG = null;
      }
    },
    pools: { water, mist, sparkP, ember, ashP },
  };
}
