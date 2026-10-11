/* THE DEUS EX MACHINA: the face of the Machine City, as Neo meets it in Revolutions. A swarm of tens of thousands
   of tiny lights, gold and blue, that pours together into a vast face and talks; nothing solid, nothing low-poly.
   The face's shape is a head scan (deus/head.glb, Lee Perry-Smith, CC BY 3.0): only its surface is sampled, a point
   for every particle; everything else happens in the vertex shader (the swarm, the face forming, its jaw when it
   speaks, the lean, the beam it collapses into), with bloom over the top.
     createDeus(canvas, {reduce}) -> Promise<{form(ms), say(ms), lean(on, ms), beam(ms), eyes() -> [{x, y}],
                                              resize(), dispose()}>
   eyes(): where its two eyes are on the screen now (CSS pixels), for the résumé lines it reads to pour into. */
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshSurfaceSampler } from "three/addons/math/MeshSurfaceSampler.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

// the scan's own space (units): its eyes, its mouth line, its chin; the bust below the chin fades out
const EYES = [
    new THREE.Vector3(-0.77, 1.59, 1.85),
    new THREE.Vector3(0.77, 1.59, 1.85),
  ],
  MOUTH = 0.42,
  CHIN = -0.15;

const VERT = `
  uniform float uTime, uForm, uBeam, uSay, uSize, uPx;
  attribute vec3 aNormal; attribute vec4 aSeed; attribute vec3 aSwarm;
  varying vec3 vCol; varying float vA;
  vec3 swirl(vec3 p, float t){   // the swarm before it's a face: a slow storm of lights turning round it
    float a = t * (.12 + aSeed.z * .1) + aSeed.w * 6.2832, r = length(p.xz), c = cos(a), s = sin(a);
    return vec3(c * p.x - s * p.z, p.y + sin(t * .5 + aSeed.x * 9.) * 1.5, s * p.x + c * p.z) * (1. + .08 * sin(t * .7 + r));
  }
  void main(){
    float t = uTime;
    // the face: each light crawls a little over the surface, like a swarm holding a shape
    vec3 face = position + aNormal * (.05 * sin(t * 2.1 + aSeed.y * 40.)) + .035 * vec3(sin(t * 1.3 + aSeed.z * 30.), cos(t * 1.7 + aSeed.w * 30.), sin(t * .9 + aSeed.x * 30.));
    // the jaw: the lower face drops as it speaks, the mouth line opening
    float jaw = (1. - smoothstep(${(MOUTH - 1.1).toFixed(2)}, ${MOUTH.toFixed(2)}, position.y)) * (1. - smoothstep(.5, 1.9, abs(position.x))) * smoothstep(.2, 1.2, position.z);
    face.y -= uSay * jaw * .32; face.z += uSay * jaw * .06;
    // forming: each light leaves the storm at its own moment and flies in
    float k = clamp(uForm * 1.7 - aSeed.x * .7, 0., 1.); k = k * k * (3. - 2. * k);
    vec3 p = mix(swirl(aSwarm, t), face, k);
    // the beam: it all rushes up into one column of gold light
    float b = clamp(uBeam * 1.8 - aSeed.y * .8, 0., 1.); b = b * b;
    float ang = aSeed.z * 6.2832 + t * 3., rad = .12 + aSeed.w * .35;
    vec3 col = vec3(cos(ang) * rad, mix(-6., 40., fract(aSeed.x + t * (.25 + aSeed.y * .5))), sin(ang) * rad + 1.);
    p = mix(p, col, b);
    vec4 mv = modelViewMatrix * vec4(p, 1.);
    gl_Position = projectionMatrix * mv;
    // light: gold where it faces you and the key light, blue on the turn and in the shadows; a few always blue
    vec3 n = normalize(normalMatrix * aNormal);
    float facing = clamp(n.z, 0., 1.), key = clamp(dot(n, normalize(vec3(-.45, .6, .66))), 0., 1.);
    vec3 gold = vec3(1., .64, .2), blue = vec3(.3, .55, 1.);
    // the key light picks out the brow, the nose, the cheekbones; the sockets and the turn of the face go dark and blue
    vec3 L = normalize(vec3(-.45, .6, .66));
    vCol = mix(blue * .3, gold * (.18 + 1.35 * pow(key, 1.4)), smoothstep(.05, .5, key));
    vCol += blue * .16 * (1. - smoothstep(.0, .4, facing));
    // a sheen where the light glances off: the bridge of the nose, the brow, the cheekbones, the lips
    vCol += vec3(1., .82, .5) * 1.3 * pow(clamp(dot(n, normalize(L + vec3(0., 0., 1.))), 0., 1.), 28.);
    if (aSeed.w > .9) vCol = blue * .9;
    // its eyes burn
    float e = min(distance(position, vec3(${EYES[0].x}, ${EYES[0].y}, ${EYES[0].z})), distance(position, vec3(${EYES[1].x}, ${EYES[1].y}, ${EYES[1].z})));
    vCol += gold * 2.4 * exp(-e * e * 26.);
    vCol = mix(vCol, vec3(1., .78, .38) * .8, b);
    // below the chin it thins away to nothing; the swarm is dimmer than the face it makes
    vA = mix(.45, 1., k) * mix(smoothstep(${(CHIN - 1.6).toFixed(2)}, ${CHIN.toFixed(2)}, position.y), 1., 1. - k) * (.6 + .4 * aSeed.y);
    // seen edge-on, points on a surface crowd together on the screen: thin them there, or the outline outshines the face
    vA *= mix(1., .55 + .45 * facing, k * (1. - b));
    // and the far side of the head (and the inside of the mouth) doesn't shine through the face
    vA *= mix(1., smoothstep(-.12, .22, n.z), k * (1. - b));
    gl_PointSize = uSize * uPx * (.6 + aSeed.y * .9) * (1. + b) / -mv.z;
  }`;
const FRAG = `
  varying vec3 vCol; varying float vA;
  void main(){
    float d = length(gl_PointCoord - .5); if (d > .5) discard;
    float a = 1. - smoothstep(.0, .5, d); a *= a;
    gl_FragColor = vec4(vCol * a * vA * .42, 1.);   // tens of thousands overlap: each one is faint
  }`;

const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

export async function createDeus(canvas, { reduce = false } = {}) {
  const small = matchMedia("(max-width: 700px)").matches;
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false,
    alpha: false,
    powerPreference: "high-performance",
  });
  const px = Math.min(devicePixelRatio || 1, small ? 1.5 : 1.25);
  renderer.setPixelRatio(px);
  renderer.setClearColor(0x010205, 1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  const scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(small ? 46 : 34, 1, 0.1, 200);
  camera.position.set(0, 1.3, 12.2);
  camera.lookAt(0, 1.3, 0);

  // the shape: points on the scan's surface
  const gltf = await new GLTFLoader().loadAsync(
    new URL("./deus/head.glb", import.meta.url).href,
  );
  let mesh = null;
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse((o) => {
    if (o.isMesh && !mesh) mesh = o;
  });
  const geo0 = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld);
  const sampler = new MeshSurfaceSampler(new THREE.Mesh(geo0)).build();
  const N = reduce ? 30000 : small ? 45000 : 110000;
  const pos = new Float32Array(N * 3),
    nor = new Float32Array(N * 3),
    seed = new Float32Array(N * 4),
    swarm = new Float32Array(N * 3);
  const p = new THREE.Vector3(),
    n = new THREE.Vector3();
  for (let i = 0; i < N; i++) {
    // the bust below the neck is mostly left out: resample a point that low most of the time
    do sampler.sample(p, n);
    while (p.y < CHIN - 1.6 && Math.random() < 0.9);
    pos.set([p.x, p.y, p.z], i * 3);
    nor.set([n.x, n.y, n.z], i * 3);
    seed.set(
      [Math.random(), Math.random(), Math.random(), Math.random()],
      i * 4,
    );
    const a = Math.random() * Math.PI * 2,
      r = 7 + Math.random() * 16,
      h = (Math.random() - 0.5) * 18;
    swarm.set([Math.cos(a) * r, h + 1.2, Math.sin(a) * r - 4], i * 3);
  }
  geo0.dispose();
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("aNormal", new THREE.BufferAttribute(nor, 3));
  geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 4));
  geo.setAttribute("aSwarm", new THREE.BufferAttribute(swarm, 3));
  const U = {
    uTime: { value: 0 },
    uForm: { value: reduce ? 1 : 0 },
    uBeam: { value: 0 },
    uSay: { value: 0 },
    uSize: { value: small ? 34 : 34 },
    uPx: { value: px },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: U,
    vertexShader: VERT,
    fragmentShader: FRAG,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: THREE.AdditiveBlending,
  });
  const face = new THREE.Points(geo, mat);
  face.frustumCulled = false;
  const head = new THREE.Group();
  head.add(face);
  scene.add(head);

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(
    new THREE.Vector2(256, 256),
    0.95,
    0.55,
    0.3,
  );
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  function resize() {
    const w = canvas.clientWidth || innerWidth,
      h = canvas.clientHeight || innerHeight;
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  addEventListener("resize", resize);

  // tweens on the uniforms and the lean
  const tw = [];
  const to = (get, set, v, ms) =>
    new Promise((res) => {
      if (reduce || ms <= 0) {
        set(v);
        res();
        return;
      }
      tw.push({ from: get(), v, set, t0: performance.now(), ms, res });
    });
  const L = { lean: 0 };
  let talk = 0,
    talkUntil = 0,
    alive = true,
    last = performance.now();
  (function loop(now) {
    if (!alive) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    U.uTime.value += dt;
    for (let i = tw.length - 1; i >= 0; i--) {
      const x = tw[i],
        u = Math.min(1, (now - x.t0) / x.ms);
      x.set(x.from + (x.v - x.from) * ease(u));
      if (u >= 1) {
        tw.splice(i, 1);
        x.res();
      }
    }
    // speaking: the jaw follows a rough syllable rhythm while it talks
    const want =
      now < talkUntil
        ? 0.5 + 0.5 * Math.sin(now * 0.021) * Math.sin(now * 0.0083 + 1)
        : 0;
    talk += (Math.max(0, want) - talk) * Math.min(1, dt * 14);
    U.uSay.value = reduce ? 0 : talk;
    // it breathes and turns a little, and leans in to read you
    const t = U.uTime.value;
    head.rotation.y = reduce ? 0 : Math.sin(t * 0.23) * 0.07;
    head.rotation.x = reduce ? 0 : Math.sin(t * 0.17) * 0.03 - L.lean * 0.06;
    head.position.set(0, -L.lean * 0.35, L.lean * 3.4);
    composer.render();
    requestAnimationFrame(loop);
  })(last);

  const v = new THREE.Vector3();
  return {
    form: (ms) =>
      to(
        () => U.uForm.value,
        (x) => (U.uForm.value = x),
        1,
        ms,
      ),
    say(ms) {
      talkUntil = performance.now() + ms;
    },
    lean: (on, ms) =>
      to(
        () => L.lean,
        (x) => (L.lean = x),
        on ? 1 : 0,
        ms,
      ),
    beam: (ms) =>
      to(
        () => U.uBeam.value,
        (x) => (U.uBeam.value = x),
        1,
        ms,
      ),
    eyes() {
      const r = canvas.getBoundingClientRect();
      return EYES.map((e) => {
        v.copy(e);
        head.localToWorld(v);
        v.project(camera);
        return {
          x: r.left + ((v.x + 1) / 2) * r.width,
          y: r.top + ((1 - v.y) / 2) * r.height,
        };
      });
    },
    resize,
    dispose() {
      alive = false;
      removeEventListener("resize", resize);
      geo.dispose();
      mat.dispose();
      bloom.dispose();
      composer.dispose?.();
      renderer.dispose();
    },
  };
}
