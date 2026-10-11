/* Effects shared by the siege: lightning ribbons, sparks, steam, flares, dust, the CRT code shader, the
   post-processing chain (bloom, grain, vignette, flashes) and the green code rain that ends a lost fight.
   Everything here is pooled: made once when the event starts, reused every frame, disposed at the end. */
import * as THREE from "three";
import {
  EffectComposer,
  RenderPass,
  EffectPass,
  Effect,
  EffectAttribute,
  BlendFunction,
  BloomEffect,
  ToneMappingEffect,
  ToneMappingMode,
  FXAAEffect,
} from "https://cdn.jsdelivr.net/npm/postprocessing@6.39.5/build/index.js";

export const rand = (a, b) => a + Math.random() * (b - a);
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const smooth = (t) => t * t * (3 - 2 * t);

/* ---------- lightning: jagged ribbons that always face the camera ---------- */
// a jagged path from a to b: midpoint displacement, rougher in the middle
export function boltPath(a, b, rough = 0.22, levels = 5) {
  let pts = [a.clone(), b.clone()];
  const len = a.distanceTo(b),
    side = new THREE.Vector3(),
    up = new THREE.Vector3();
  for (let l = 0; l < levels; l++) {
    const next = [pts[0]];
    for (let i = 0; i < pts.length - 1; i++) {
      const p = pts[i],
        q = pts[i + 1],
        m = p.clone().add(q).multiplyScalar(0.5),
        d = q.clone().sub(p);
      side.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).cross(d).normalize();
      up.copy(d).cross(side).normalize();
      const s = ((len * rough) / Math.pow(2, l)) * rand(0.4, 1);
      m.addScaledVector(side, rand(-s, s)).addScaledVector(
        up,
        rand(-s, s) * 0.5,
      );
      next.push(m, q);
    }
    pts = next;
  }
  return pts;
}

// up to `max` bolts at once, each up to 65 points, drawn in one call as camera-facing ribbons
export function makeBolts(max = 16, color = 0x9fd0ff) {
  const N = 65,
    verts = max * N * 2;
  const pos = new Float32Array(verts * 3),
    across = new Float32Array(verts),
    alpha = new Float32Array(verts);
  const idx = [];
  for (let b = 0; b < max; b++)
    for (let i = 0; i < N - 1; i++) {
      const o = (b * N + i) * 2;
      idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute(
    "position",
    new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage),
  );
  geo.setAttribute("aAcross", new THREE.BufferAttribute(across, 1));
  geo.setAttribute(
    "aAlpha",
    new THREE.BufferAttribute(alpha, 1).setUsage(THREE.DynamicDrawUsage),
  );
  geo.setIndex(idx);
  for (let v = 0; v < verts; v++) across[v] = v % 2 ? 1 : -1;
  const mat = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color) } },
    vertexShader: `attribute float aAcross, aAlpha; varying float vA, vX;
      void main(){ vA = aAlpha; vX = aAcross; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform vec3 uColor; varying float vA, vX;
      void main(){ float core = exp(-abs(vX) * 5.0), halo = exp(-abs(vX) * 1.6);
        gl_FragColor = vec4((vec3(1.0) * core * 6.0 + uColor * halo * 2.2) * vA, 1.0); }`,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    transparent: true,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 5;
  const list = []; // {pts, w, life, max, soft, regen}
  const t = new THREE.Vector3(),
    v = new THREE.Vector3(),
    s = new THREE.Vector3();
  return {
    mesh,
    // a bolt from a to b; regen: re-jag it every so often while it lives (a crackling arc); soft: fades instead of flickering
    add(
      a,
      b,
      {
        width = 0.03,
        life = 0.2,
        rough = 0.22,
        branches = 2,
        regen = 0,
        soft = false,
      } = {},
    ) {
      if (list.length >= max) list.shift();
      const e = {
        a: a.clone(),
        b: b.clone(),
        pts: boltPath(a, b, rough),
        w: width,
        life,
        max: life,
        soft,
        regen,
        next: regen,
        rough,
      };
      list.push(e);
      for (let k = 0; k < branches && list.length < max; k++) {
        // forks off the main channel
        const from = e.pts[(e.pts.length * rand(0.2, 0.7)) | 0],
          dir = b.clone().sub(a).multiplyScalar(rand(0.2, 0.4));
        dir.add(
          new THREE.Vector3(
            rand(-1, 1),
            rand(-1, 1),
            rand(-1, 1),
          ).multiplyScalar(a.distanceTo(b) * 0.25),
        );
        list.push({
          a: from.clone(),
          b: from.clone().add(dir),
          pts: boltPath(from, from.clone().add(dir), rough * 1.2, 4),
          w: width * 0.5,
          life: life * 0.8,
          max: life * 0.8,
          soft,
          regen,
          next: regen,
          rough,
        });
      }
      return e;
    },
    clear() {
      list.length = 0;
    },
    update(dt, camera) {
      for (let i = list.length - 1; i >= 0; i--) {
        const e = list[i];
        e.life -= dt;
        if (e.life <= 0) list.splice(i, 1);
      }
      let o = 0;
      const cam = camera.position;
      for (const e of list) {
        if (e.regen && (e.next -= dt) <= 0) {
          e.pts = boltPath(e.a, e.b, e.rough);
          e.next = e.regen;
        }
        const k = e.life / e.max;
        const a = e.soft
          ? Math.sin(Math.PI * Math.min(1, k))
          : k > 0.35
            ? Math.random() < 0.8
              ? 1
              : 0.35
            : k / 0.35;
        const n = Math.min(N, e.pts.length);
        for (let i = 0; i < N; i++) {
          const p = e.pts[Math.min(i, n - 1)],
            q = e.pts[Math.min(i + 1, n - 1)],
            pp = e.pts[Math.max(0, Math.min(i, n - 1) - 1)];
          t.copy(q).sub(pp);
          v.copy(p).sub(cam);
          s.crossVectors(t, v)
            .normalize()
            .multiplyScalar(e.w * (i >= n - 1 ? 0.2 : 1));
          const j = (o * N + i) * 2;
          pos[j * 3] = p.x - s.x;
          pos[j * 3 + 1] = p.y - s.y;
          pos[j * 3 + 2] = p.z - s.z;
          pos[j * 3 + 3] = p.x + s.x;
          pos[j * 3 + 4] = p.y + s.y;
          pos[j * 3 + 5] = p.z + s.z;
          alpha[j] = alpha[j + 1] = a;
        }
        o++;
      }
      geo.setDrawRange(0, o * (N - 1) * 6);
      geo.attributes.position.needsUpdate = true;
      geo.attributes.aAlpha.needsUpdate = true;
    },
    get count() {
      return list.length;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
}

/* ---------- sparks: hot streaks that fall, bounce on the grating and cool ---------- */
export function makeSparks(max = 900, floorY = 0) {
  const pos = new Float32Array(max * 6),
    col = new Float32Array(max * 6);
  const P = new Float32Array(max * 3),
    V = new Float32Array(max * 3),
    L = new Float32Array(max),
    LM = new Float32Array(max),
    K = new Uint8Array(max);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute(
    "position",
    new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage),
  );
  geo.setAttribute(
    "color",
    new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage),
  );
  const mat = new THREE.LineBasicMaterial({
    vertexColors: true,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });
  const mesh = new THREE.LineSegments(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 4;
  let head = 0;
  // kind 0: hot metal (white to orange), 1: electric (white to blue), 2: glass (pale, slow to fade)
  const HOT = [
      [3, 2.4, 1.6],
      [2.6, 0.9, 0.2],
    ],
    ELEC = [
      [2.5, 3, 3.5],
      [0.4, 0.8, 2.2],
    ],
    GLASS = [
      [1.4, 1.6, 1.8],
      [0.3, 0.4, 0.5],
    ];
  return {
    mesh,
    emit(
      at,
      dir,
      n,
      { speed = 4, spread = 0.7, life = 0.9, kind = 0, gravity = 1 } = {},
    ) {
      for (let k = 0; k < n; k++) {
        const i = head;
        head = (head + 1) % max;
        P[i * 3] = at.x;
        P[i * 3 + 1] = at.y;
        P[i * 3 + 2] = at.z;
        const sp = speed * rand(0.35, 1.1);
        V[i * 3] = (dir.x + rand(-spread, spread)) * sp;
        V[i * 3 + 1] = (dir.y + rand(-spread, spread)) * sp;
        V[i * 3 + 2] = (dir.z + rand(-spread, spread)) * sp;
        L[i] = LM[i] = life * rand(0.5, 1.2);
        K[i] = kind + (gravity ? 0 : 8);
      }
    },
    update(dt) {
      for (let i = 0; i < max; i++) {
        const j = i * 6;
        if (L[i] <= 0) {
          col[j] =
            col[j + 1] =
            col[j + 2] =
            col[j + 3] =
            col[j + 4] =
            col[j + 5] =
              0;
          continue;
        }
        L[i] -= dt;
        const g = K[i] >= 8 ? 0 : 9.8,
          kind = K[i] & 7;
        V[i * 3 + 1] -= g * dt;
        const drag = Math.exp(-(kind === 1 ? 3 : 0.6) * dt);
        V[i * 3] *= drag;
        V[i * 3 + 1] *= drag;
        V[i * 3 + 2] *= drag;
        P[i * 3] += V[i * 3] * dt;
        P[i * 3 + 1] += V[i * 3 + 1] * dt;
        P[i * 3 + 2] += V[i * 3 + 2] * dt;
        if (P[i * 3 + 1] < floorY && V[i * 3 + 1] < 0) {
          P[i * 3 + 1] = floorY;
          V[i * 3 + 1] *= -0.28;
          V[i * 3] *= 0.55;
          V[i * 3 + 2] *= 0.55;
        }
        const tl = kind === 2 ? 0.05 : 0.028; // the streak: where it was a moment ago
        pos[j] = P[i * 3];
        pos[j + 1] = P[i * 3 + 1];
        pos[j + 2] = P[i * 3 + 2];
        pos[j + 3] = P[i * 3] - V[i * 3] * tl;
        pos[j + 4] = P[i * 3 + 1] - V[i * 3 + 1] * tl;
        pos[j + 5] = P[i * 3 + 2] - V[i * 3 + 2] * tl;
        const f = L[i] / LM[i],
          C = kind === 1 ? ELEC : kind === 2 ? GLASS : HOT,
          a = Math.min(1, f * 1.6);
        for (let c = 0; c < 3; c++) {
          const hot = C[1][c] + (C[0][c] - C[1][c]) * f;
          col[j + c] = hot * a;
          col[j + 3 + c] = hot * a * 0.25;
        }
      }
      geo.attributes.position.needsUpdate = true;
      geo.attributes.color.needsUpdate = true;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
}

/* ---------- soft sprites: steam, smoke and flares as one point cloud each ---------- */
export function makePuffs(
  map,
  max = 80,
  { additive = false, color = 0x8c99a6 } = {},
) {
  const pos = new Float32Array(max * 3),
    size = new Float32Array(max),
    alpha = new Float32Array(max),
    rot = new Float32Array(max);
  const V = new Float32Array(max * 3),
    L = new Float32Array(max),
    LM = new Float32Array(max),
    S0 = new Float32Array(max),
    S1 = new Float32Array(max),
    A = new Float32Array(max),
    R = new Float32Array(max);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute(
    "position",
    new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage),
  );
  geo.setAttribute(
    "aSize",
    new THREE.BufferAttribute(size, 1).setUsage(THREE.DynamicDrawUsage),
  );
  geo.setAttribute(
    "aAlpha",
    new THREE.BufferAttribute(alpha, 1).setUsage(THREE.DynamicDrawUsage),
  );
  geo.setAttribute(
    "aRot",
    new THREE.BufferAttribute(rot, 1).setUsage(THREE.DynamicDrawUsage),
  );
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      map: { value: map },
      uColor: { value: new THREE.Color(color) },
      uScale: { value: 600 },
      uLight: { value: 1 },
    },
    vertexShader: `attribute float aSize, aAlpha, aRot; varying float vA, vR; uniform float uScale;
      void main(){ vA = aAlpha; vR = aRot; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = aSize * uScale / max(.1, -mv.z); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 uColor; uniform float uLight; varying float vA, vR;
      void main(){ vec2 p = gl_PointCoord - .5; float c = cos(vR), s = sin(vR); p = mat2(c, -s, s, c) * p + .5;
        vec4 t = texture2D(map, p); float a = t.a * vA; if (a < .003) discard;
        gl_FragColor = vec4(uColor * uLight * (.6 + .4 * t.r), a); }`,
    transparent: true,
    depthWrite: false,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
  });
  const mesh = new THREE.Points(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  let head = 0;
  return {
    mesh,
    mat,
    emit(
      at,
      dir,
      n,
      { speed = 1, spread = 0.3, life = 2, s0 = 0.2, s1 = 1, a = 0.35 } = {},
    ) {
      for (let k = 0; k < n; k++) {
        const i = head;
        head = (head + 1) % max;
        pos[i * 3] = at.x;
        pos[i * 3 + 1] = at.y;
        pos[i * 3 + 2] = at.z;
        V[i * 3] = (dir.x + rand(-spread, spread)) * speed;
        V[i * 3 + 1] = (dir.y + rand(-spread, spread)) * speed;
        V[i * 3 + 2] = (dir.z + rand(-spread, spread)) * speed;
        L[i] = LM[i] = life * rand(0.7, 1.2);
        S0[i] = s0 * rand(0.7, 1.2);
        S1[i] = s1 * rand(0.7, 1.3);
        A[i] = a;
        R[i] = rand(-0.6, 0.6);
        rot[i] = rand(0, 6.28);
      }
    },
    update(dt) {
      for (let i = 0; i < max; i++) {
        if (L[i] <= 0) {
          alpha[i] = 0;
          continue;
        }
        L[i] -= dt;
        const f = 1 - L[i] / LM[i];
        const drag = Math.exp(-1.4 * dt);
        V[i * 3] *= drag;
        V[i * 3 + 1] = V[i * 3 + 1] * drag + 0.25 * dt;
        V[i * 3 + 2] *= drag;
        pos[i * 3] += V[i * 3] * dt;
        pos[i * 3 + 1] += V[i * 3 + 1] * dt;
        pos[i * 3 + 2] += V[i * 3 + 2] * dt;
        size[i] = S0[i] + (S1[i] - S0[i]) * Math.sqrt(f);
        alpha[i] = A[i] * Math.min(1, f * 6) * (1 - f);
        rot[i] += R[i] * dt;
      }
      geo.attributes.position.needsUpdate =
        geo.attributes.aSize.needsUpdate =
        geo.attributes.aAlpha.needsUpdate =
        geo.attributes.aRot.needsUpdate =
          true;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
}

// short-lived additive sprites: impact flares and hot flashes
export function makeFlares(map, max = 12) {
  const group = new THREE.Group(),
    list = [];
  for (let i = 0; i < max; i++) {
    const s = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        transparent: true,
        toneMapped: false,
        fog: false,
      }),
    );
    s.visible = false;
    s.renderOrder = 6;
    group.add(s);
    list.push({ s, life: 0, max: 1, size: 1 });
  }
  let head = 0;
  return {
    group,
    add(at, size = 0.6, color = 0xbfe0ff, life = 0.25) {
      const f = list[head];
      head = (head + 1) % max;
      f.s.position.copy(at);
      f.s.material.color.set(color).multiplyScalar(4);
      f.s.material.rotation = rand(0, 6.28);
      f.life = f.max = life;
      f.size = size;
      f.s.visible = true;
    },
    update(dt) {
      for (const f of list) {
        if (!f.s.visible) continue;
        f.life -= dt;
        if (f.life <= 0) {
          f.s.visible = false;
          continue;
        }
        const k = f.life / f.max;
        f.s.scale.setScalar(f.size * (1.3 - 0.3 * k));
        f.s.material.opacity = k;
      }
    },
    dispose() {
      list.forEach((f) => f.s.material.dispose());
    },
  };
}

// a soft round dot, for dust and embers
export function dotTexture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 64;
  const c = cv.getContext("2d"),
    g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.35, "rgba(255,255,255,.45)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  c.fillStyle = g;
  c.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(cv);
}

/* ---------- dust in the air, brighter where the light pools ---------- */
export function makeDust(map, n, box, lights) {
  const pos = new Float32Array(n * 3),
    seed = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    pos[i * 3] = rand(box.min.x, box.max.x);
    pos[i * 3 + 1] = rand(box.min.y, box.max.y);
    pos[i * 3 + 2] = rand(box.min.z, box.max.z);
    seed[i] = Math.random();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
  const L = lights.map(() => new THREE.Vector4());
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      map: { value: map },
      uTime: { value: 0 },
      uL: { value: L },
      uMin: { value: box.min },
      uSize: { value: box.getSize(new THREE.Vector3()) },
      uPower: { value: 1 },
    },
    vertexShader: `attribute float aSeed; uniform float uTime, uPower; uniform vec3 uMin, uSize; uniform vec4 uL[${lights.length}]; varying float vB;
      void main(){
        vec3 p = position + vec3(sin(uTime * .11 + aSeed * 40.0) * .4, uTime * (.02 + aSeed * .03), cos(uTime * .09 + aSeed * 30.0) * .4);
        p = uMin + mod(p - uMin, uSize);
        float b = 0.0;
        for (int i = 0; i < ${lights.length}; i++){ vec3 d = p - uL[i].xyz; d.y *= .5; b += uL[i].w / (1.0 + dot(d, d) * 1.8); }
        vB = b * (.5 + .5 * sin(uTime * 2.0 + aSeed * 60.0)) * uPower;
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_PointSize = (1.0 + aSeed * 2.5) * 5.0 / max(.5, -mv.z); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D map; varying float vB;
      void main(){ float a = texture2D(map, gl_PointCoord).a * vB; if (a < .004) discard; gl_FragColor = vec4(vec3(.85, .9, .95) * a * .6, 1.0); }`,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });
  const mesh = new THREE.Points(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  return {
    mesh,
    update(t) {
      mat.uniforms.uTime.value = t;
      lights.forEach((l, i) => {
        l.getWorldPosition(L[i]);
        L[i].w = l.userData.dust ?? Math.min(1.5, l.intensity / 8);
      });
    },
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
}

/* ---------- the CRT screens: falling code drawn in the shader, no texture uploads ---------- */
export const GL =
  "ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ0123456789Z:.=*+-<>¦";
export function glyphAtlas() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 512;
  const c = cv.getContext("2d");
  c.fillStyle = "#000";
  c.fillRect(0, 0, 512, 512);
  c.fillStyle = "#fff";
  c.font = '52px "IBM Plex Mono", "MS Gothic", ui-monospace, monospace';
  c.textAlign = "center";
  c.textBaseline = "middle";
  for (let i = 0; i < 64; i++) {
    c.save();
    c.translate((i % 8) * 64 + 32, ((i / 8) | 0) * 64 + 34);
    if (i % 3 === 0) c.scale(-1, 1); // mirrored, like the film's
    c.fillText(GL[i % GL.length], 0, 0);
    c.restore();
  }
  const t = new THREE.CanvasTexture(cv);
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.anisotropy = 4;
  return t;
}
// a MeshStandardMaterial for screens: dark glass that reflects, with code (type 0), a pale data display (1) or a dead, cracked tube (2)
// per screen: aScr = (seed, type, brightness); uniform uPower dims every screen at once (the EMP)
export function screenMaterial(atlas) {
  const U = {
    uTime: { value: 0 },
    uPower: { value: 1 },
    uGlyphs: { value: atlas },
  };
  const m = new THREE.MeshStandardMaterial({
    color: 0x020403,
    roughness: 0.12,
    metalness: 0,
    emissive: 0xffffff,
  });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader =
      "attribute vec3 aScr; varying vec3 vScr; varying vec2 vSUv;\n" +
      sh.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n vScr = aScr; vSUv = uv;",
      );
    sh.fragmentShader =
      `uniform float uTime, uPower; uniform sampler2D uGlyphs; varying vec3 vScr; varying vec2 vSUv;
      float sgH(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      vec3 sgScreen(vec2 uv){
        float seed = vScr.x, type = vScr.y;
        vec2 e = min(uv, 1.0 - uv); float edge = smoothstep(0.0, .06, min(e.x, e.y));
        if (type > 1.5){   // dead: a cracked black tube with a dying ember of phosphor
          return vec3(.0, .015, .005) * edge;
        }
        if (type > .5){   // pale display: bars of data on a blue-white field
          float row = floor(uv.y * 26.0), bar = step(sgH(vec2(row, floor(uTime * 1.5 + seed * 9.0))), .7) * step(uv.x, .2 + .75 * sgH(vec2(row, seed)));
          vec3 c = vec3(.45, .62, .78) * (.55 + .2 * bar) + vec3(.2, .3, .4) * step(.985, fract(uv.y * 3.0 - uTime * .2));
          return c * edge * (.92 + .08 * sin(uv.y * 900.0));
        }
        vec2 g = vec2(18.0 + floor(seed * 3.0) * 4.0, 15.0 + floor(seed * 2.0) * 4.0);
        vec2 cell = floor(uv * g), f = fract(uv * g);
        float cs = sgH(vec2(cell.x, seed * 13.0));
        float speed = 3.0 + cs * 9.0, rows = g.y + 14.0;
        float head = mod(uTime * speed + cs * 77.0, rows), fromTop = g.y - 1.0 - cell.y, d = head - fromTop;
        float trail = d >= 0.0 ? max(0.0, 1.0 - d / (6.0 + cs * 8.0)) : 0.0;
        float gi = floor(sgH(cell + floor(uTime * (2.0 + cs * 4.0)) + seed) * 64.0);
        vec2 guv = (vec2(mod(gi, 8.0), 7.0 - floor(gi / 8.0)) + vec2(f.x, f.y) * .9 + .05) / 8.0;
        float glyph = texture2D(uGlyphs, guv).r;
        vec3 c = vec3(.18, 1.0, .42) * glyph * trail * trail + vec3(.85, 1.0, .9) * glyph * step(d, .99) * step(0.0, d);
        c += vec3(.0, .06, .02);
        c *= .78 + .22 * sin(uv.y * g.y * 18.8);   // scanlines
        return c * edge;
      }
      ` +
      sh.fragmentShader.replace(
        "#include <emissivemap_fragment>",
        `
        float sgFl = .93 + .07 * sin(uTime * 61.0 + vScr.x * 30.0);
        totalEmissiveRadiance = sgScreen(vSUv) * vScr.z * uPower * sgFl;`,
      );
  };
  m.userData.U = U;
  return m;
}

/* ---------- post-processing (pmndrs postprocessing): bloom on the emissives, the filmic tone mapping, FXAA (MSAA
   halves the frame rate on an Intel laptop), then the vignette, the flashes and grain ---------- */
// (the grade works in display colours, as it always has: into them, the grade, and back out for the output)
const GRADE = `
  uniform float uTime, uFlash, uRed, uDark, uAb, uGrain, uVig; uniform vec3 uFlashCol;
  vec3 toS(vec3 c){ c = max(c, 0.); return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); }
  vec3 toL(vec3 c){ c = max(c, 0.); return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }
  float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor){
    vec2 d = uv - .5;
    vec3 c;
    if (uAb > .02){ vec2 o = d * uAb * .02; c = toS(vec3(texture2D(inputBuffer, uv + o).r, inputColor.g, texture2D(inputBuffer, uv - o).b)); }
    else c = toS(inputColor.rgb);
    float r = dot(d * vec2(1.0, .8), d * vec2(1.0, .8));
    c *= 1.0 - uVig * smoothstep(.06, .5, r);
    c += uRed * vec3(.5, .02, .0) * smoothstep(.05, .45, r);
    c = mix(c, uFlashCol, clamp(uFlash, 0.0, 1.0));
    c *= 1.0 - uDark;
    float g = h(uv * resolution + fract(uTime * 7.31) * 100.0) - .5;
    c += g * uGrain * (.35 + .65 * (1.0 - dot(c, vec3(.33))));
    outputColor = vec4(toL(clamp(c, 0., 1.)), 1.0);
  }`;
export function makePost(renderer, scene, camera, w, h) {
  const composer = new EffectComposer(renderer, {
    frameBufferType: THREE.HalfFloatType,
  });
  const U = {
    uTime: new THREE.Uniform(0),
    uFlash: new THREE.Uniform(0),
    uFlashCol: new THREE.Uniform(new THREE.Color(0.8, 0.9, 1)),
    uRed: new THREE.Uniform(0),
    uDark: new THREE.Uniform(0),
    uAb: new THREE.Uniform(0),
    uGrain: new THREE.Uniform(0.06),
    uVig: new THREE.Uniform(0.55),
  };
  // (matched to the glow the dock had before)
  const bloom = new BloomEffect({
    mipmapBlur: true,
    levels: 7,
    intensity: 2,
    radius: 0.85,
    luminanceThreshold: 0.92,
    luminanceSmoothing: 0.01,
  });
  const render = new RenderPass(scene, camera);
  composer.addPass(render);
  composer.addPass(
    new EffectPass(
      camera,
      bloom,
      new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC }),
    ),
  );
  composer.addPass(new EffectPass(camera, new FXAAEffect()));
  composer.addPass(
    new EffectPass(
      camera,
      new Effect("Grade", GRADE, {
        blendFunction: BlendFunction.SRC,
        attributes: EffectAttribute.CONVOLUTION,
        uniforms: new Map(Object.entries(U)),
      }),
    ),
  );
  composer.setSize(w, h, false);
  return {
    composer,
    render,
    bloom,
    U,
    setScene(s, c) {
      render.mainScene = s;
      render.mainCamera = c;
    },
    setSize(width, height) {
      composer.setSize(width, height, false);
    },
    draw(t) {
      U.uTime.value = t;
      composer.render();
    },
    dispose() {
      composer.dispose();
    },
  };
}

/* ---------- the code rain that takes over the screen when you die (the site's rain, full screen) ---------- */
export function codeRain(canvas) {
  const W = innerWidth,
    H = innerHeight,
    dpr = Math.min(devicePixelRatio || 1, 1.5),
    c = canvas.getContext("2d");
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const cell = 16,
    L = 7,
    sh = document.createElement("canvas"),
    s = sh.getContext("2d");
  sh.width = GL.length * cell * dpr;
  sh.height = L * cell * dpr;
  s.scale(dpr, dpr);
  s.font = `${Math.round(cell * 0.82)}px "IBM Plex Mono", ui-monospace, monospace`;
  s.textAlign = "center";
  s.textBaseline = "middle";
  for (let l = 0; l < L; l++) {
    s.shadowBlur = l ? 0 : 8;
    s.shadowColor = "#45E07F";
    s.fillStyle = l
      ? `rgba(69,224,127,${(1 - ((l - 1) / (L - 1)) * 0.82).toFixed(2)})`
      : "#E8FFF0";
    for (let i = 0; i < GL.length; i++)
      s.fillText(GL[i], i * cell + cell / 2, l * cell + cell / 2);
  }
  const cols = Math.ceil(W / cell),
    rows = Math.ceil(H / cell);
  const glyphs = new Uint8Array(cols * rows).map(
    () => (Math.random() * GL.length) | 0,
  );
  // every column starts above the screen and pours down, so the screen fills in about a second
  const heads = Array.from({ length: cols }, () => ({
    y: rand(-rows * 0.5, 0),
    v: rand(26, 48),
    len: (12 + Math.random() * 22) | 0,
  }));
  return (dt, cover) => {
    c.globalAlpha = 1;
    c.fillStyle = `rgba(0,0,0,${cover})`;
    c.fillRect(0, 0, W, H);
    for (let x = 0; x < cols; x++) {
      const h = heads[x];
      h.y += h.v * dt;
      if (h.y - h.len > rows) {
        h.y = rand(-8, 0);
        h.v = rand(20, 40);
        h.len = (12 + Math.random() * 22) | 0;
      }
      const hy = Math.floor(h.y);
      for (let k = 0; k < h.len; k++) {
        const y = hy - k;
        if (y < 0 || y >= rows) continue;
        if (Math.random() < 0.03)
          glyphs[y * cols + x] = (Math.random() * GL.length) | 0;
        const l = k ? Math.min(L - 1, 1 + (((k * (L - 1)) / h.len) | 0)) : 0;
        c.drawImage(
          sh,
          glyphs[y * cols + x] * cell * dpr,
          l * cell * dpr,
          cell * dpr,
          cell * dpr,
          x * cell,
          y * cell,
          cell,
          cell,
        );
      }
    }
  };
}

// free everything a scene holds on the GPU
export function disposeTree(root) {
  const seen = new Set();
  root.traverse((o) => {
    if (o.geometry && !seen.has(o.geometry)) {
      seen.add(o.geometry);
      o.geometry.dispose();
    }
    const ms = Array.isArray(o.material)
      ? o.material
      : o.material
        ? [o.material]
        : [];
    ms.forEach((m) => {
      if (seen.has(m)) return;
      seen.add(m);
      for (const k in m) {
        const v = m[k];
        if (v && v.isTexture && !seen.has(v)) {
          seen.add(v);
          v.dispose();
        }
      }
      if (m.uniforms)
        for (const k in m.uniforms) {
          const v = m.uniforms[k].value;
          if (v && v.isTexture && !seen.has(v)) {
            seen.add(v);
            v.dispose();
          }
        }
      m.dispose();
    });
    if (o.dispose && !o.isScene && o.isLight) o.dispose();
  });
}
