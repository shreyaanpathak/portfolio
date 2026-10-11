/* AGENT SMITH, the code in the world (the film's own detail: many of the raindrops in that last fight are lines of
   Matrix code): one glyph atlas, the rain's share of drops that fall as strips of glyphs, and a ring of glyphs that runs
   out across the wet street and up the walls from a big impact.
     glyphs(THREE) -> Texture          8 x 8 cells of the katakana and digits, white on black (made once, shared)
     makeCode(THREE, rainUniforms) -> {share(k), amount}   k 0..1: how many drops are code
     makeCodeRing(THREE, scene) -> {ring(at, {size, life, wall}), update(dt)} */
export const GLYPHS =
  "ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ012345678Z:.=*+<>|";
let atlas = null;
export function glyphs(THREE) {
  if (atlas) return atlas;
  const S = 512,
    c = document.createElement("canvas");
  c.width = c.height = S;
  const x = c.getContext("2d");
  x.fillStyle = "#000";
  x.fillRect(0, 0, S, S);
  x.fillStyle = "#fff";
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.font = '600 50px "IBM Plex Mono", "MS Gothic", monospace';
  for (let i = 0; i < 64; i++) {
    const cx = i % 8,
      cy = Math.floor(i / 8);
    x.save();
    x.translate(cx * 64 + 32, cy * 64 + 33);
    x.scale(-1, 1);
    x.fillText(GLYPHS[i % GLYPHS.length], 0, 0);
    x.restore();
  } // mirrored, as the film's are
  atlas = new THREE.CanvasTexture(c);
  atlas.minFilter = THREE.LinearMipmapLinearFilter;
  atlas.anisotropy = 4;
  return atlas;
}

export function makeCode(THREE, U) {
  U.tGlyph.value = glyphs(THREE);
  return {
    share(k) {
      U.uCode.value = Math.max(0, Math.min(1, k));
    },
    get amount() {
      return U.uCode.value;
    },
  };
}

// the ring: glyphs round a flat ring growing out over the ground, and (wall) a band of them standing up at its edge
const RING_V =
  "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }";
const RING_F = `uniform sampler2D tGlyph; uniform float uA, uT, uN, uRows; varying vec2 vUv;
  float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  void main(){
    vec2 g = vec2(vUv.x * uN, vUv.y * uRows), cell = floor(g), f = fract(g);
    float k = floor(h(cell + floor(uT * 9.)) * 64.);
    float a = texture2D(tGlyph, (vec2(mod(k, 8.), floor(k / 8.)) + f) / 8.).r;
    float edge = smoothstep(0., .25, vUv.y) * smoothstep(1., .6, vUv.y);
    gl_FragColor = vec4(vec3(.35, 1., .55) * a * 1.6, a * edge * uA);
  }`;
export function makeCodeRing(THREE, scene) {
  const live = [],
    tex = glyphs(THREE);
  const flat = new THREE.RingGeometry(0.82, 1, 128, 1),
    band = new THREE.CylinderGeometry(1, 1, 1, 128, 1, true);
  // the ring's uv runs round it in x and across it in y
  {
    const p = flat.attributes.position,
      uv = flat.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i);
      uv.setXY(
        i,
        (Math.atan2(y, x) / (Math.PI * 2) + 1) % 1,
        (Math.hypot(x, y) - 0.82) / 0.18,
      );
    }
  }
  band.translate(0, 0.5, 0);
  const mk = (geo, n, rows) =>
    new THREE.ShaderMaterial({
      uniforms: {
        tGlyph: { value: tex },
        uA: { value: 1 },
        uT: { value: 0 },
        uN: { value: n },
        uRows: { value: rows },
      },
      vertexShader: RING_V,
      fragmentShader: RING_F,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      fog: false,
    });
  return {
    ring(at, { size = 8, life = 1.1, wall = true } = {}) {
      const g = new THREE.Group();
      g.position.copy(at);
      g.position.y = Math.max(0.02, at.y);
      const f = new THREE.Mesh(flat, mk(flat, 96, 1));
      f.rotation.x = -Math.PI / 2;
      g.add(f);
      let w = null;
      if (wall) {
        w = new THREE.Mesh(band, mk(band, 140, 6));
        g.add(w);
      }
      g.traverse((o) => {
        o.frustumCulled = false;
      });
      scene.add(g);
      live.push({ g, f, w, t: 0, life, size });
      return g;
    },
    update(dt) {
      for (let i = live.length - 1; i >= 0; i--) {
        const r = live[i];
        r.t += dt;
        const u = r.t / r.life;
        if (u >= 1) {
          scene.remove(r.g);
          r.f.material.dispose();
          if (r.w) r.w.material.dispose();
          live.splice(i, 1);
          continue;
        }
        const rad = 0.3 + r.size * (1 - Math.pow(1 - u, 2.2)),
          a = 1 - u;
        r.f.scale.setScalar(rad);
        r.f.material.uniforms.uA.value = a;
        r.f.material.uniforms.uT.value += dt;
        if (r.w) {
          r.w.scale.set(rad, 0.2 + 2.6 * u, rad);
          r.w.material.uniforms.uA.value = a * 0.8 * Math.min(1, u * 4);
          r.w.material.uniforms.uT.value += dt;
        }
      }
    },
  };
}
