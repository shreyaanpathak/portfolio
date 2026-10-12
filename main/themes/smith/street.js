/* AGENT SMITH, the street (three.js): the rain fight's city at night. A wide wet street running away between glass
   and brick towers, lit windows, street lamps in the downpour; the asphalt is soaked and its puddles mirror
   everything (road.js: one wet surface with water in its dips, done properly); heavy rain with drops splashing up;
   green-black fog; the storm (storm.js: forked bolts and sheet lightning lighting everything, thunder after);
   and agents standing in the rain.
     createStreet({canvas, quality, agents}) -> {renderer, scene, camera, update(t, dt, draw), strike(), resize(), dispose(),
                                                  agents:[{root, pose, ...}], setCamera(x, y, z, tx, ty, tz), ready,
                                                  rain (its uniforms: push, gold, alpha), towers, lamps, road}
   quality 'low' is the world's backdrop behind the page; 'high' is the fight. */
import * as THREE from "three";
import { makeRoad } from "./road.js";
import { makeStorm } from "./storm.js";
import { makeCode } from "./code.js";
import { gpu } from "../../events/siege/budget.js";
import { RGBELoader } from "three/addons/loaders/RGBELoader.js";
import { agent } from "./agent.js";
import { model } from "../../models/use.js";

const TEX = new URL("./tex/", import.meta.url).href;

// lit windows for the towers: a random few warm and green-white, most dark
// the facades' grids, in their tile (the 1024 px images, 8 m across and 10 m up: tex/): the glass, 16 panels by 10; the
// brick, 6 windows by 6, each opening starting `at` and `size` across (a share of the tile, the same both ways)
const FACADE = {
  glass: { cols: 16, rows: 10 },
  brick: { cols: 6, rows: 6, at: 0.107, size: 0.118 },
};
const WINDOW_LIT = { glass: 0.07, brick: 0.16, smiths: 0.45 }; // (how many of them lit; of the lit, how many have Smiths standing in them)
// a tower's lit windows (its emissive map), on its facade's own grid, so each light is in a window: warm or green-white,
// brighter at the top; in some, two or three of him standing, dark against it (the films' 0:13: every window full)
function windowLights(seed, brick) {
  const S = 512,
    c = document.createElement("canvas");
  c.width = c.height = S;
  const x = c.getContext("2d");
  x.fillStyle = "#000";
  x.fillRect(0, 0, S, S);
  let s = seed;
  const r = () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
  const G = brick ? FACADE.brick : FACADE.glass,
    cw = S / G.cols,
    ch = S / G.rows;
  const cells = [];
  for (let row = 0; row < G.rows; row++)
    for (let col = 0; col < G.cols; col++) {
      if (r() >= (brick ? WINDOW_LIT.brick : WINDOW_LIT.glass)) continue;
      const wx = brick ? (G.at * S + col * cw) % S : col * cw + 2,
        wy = brick ? (G.at * S + row * ch) % S : row * ch + 2;
      const w = brick ? G.size * S : cw - 4,
        h = brick ? G.size * S : ch - 4;
      cells.push([wx, wy, w, h]);
      if (brick && wx + w > S) cells.push([wx - S, wy, w, h]); // (a window across the tile's edge: drawn both sides)
    }
  for (const [wx, wy, w, h] of cells) {
    const warm = r() < 0.5,
      a = 0.45 + r() * 0.45,
      g = x.createLinearGradient(0, wy, 0, wy + h);
    g.addColorStop(
      0,
      warm ? `rgba(255,222,165,${a})` : `rgba(200,236,205,${a})`,
    );
    g.addColorStop(
      1,
      warm ? `rgba(220,170,110,${a * 0.7})` : `rgba(150,200,165,${a * 0.7})`,
    );
    x.fillStyle = g;
    x.fillRect(wx, wy, w, h);
    if (r() < WINDOW_LIT.smiths) smithsIn(x, wx, wy, w, h, r);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
// two or three of him in a lit window, dark against it: head and shoulders, the glasses catching nothing
function smithsIn(x, wx, wy, w, h, r) {
  const n = 2 + Math.floor(r() * 2),
    head = h * 0.15;
  x.fillStyle = "rgba(6,8,7,.92)";
  for (let i = 0; i < n; i++) {
    const cx = wx + (w * (i + 0.5 + (r() - 0.5) * 0.3)) / n,
      top = wy + h * (0.32 + r() * 0.08);
    x.beginPath();
    x.ellipse(cx, top + head, head * 0.72, head, 0, 0, Math.PI * 2);
    x.fill(); // (head)
    x.beginPath();
    x.moveTo(cx - head * 2.3, wy + h);
    x.quadraticCurveTo(cx - head * 2, top + head * 2.4, cx, top + head * 2.1);
    x.quadraticCurveTo(
      cx + head * 2,
      top + head * 2.4,
      cx + head * 2.3,
      wy + h,
    );
    x.fill(); // (shoulders)
  }
}

// a lamp post: its height (m), its model's own height (its units), and where its bulb is under the head (out from the
// pole, up: m)
const LAMP_POST = { h: 7.5, modelH: 0.675, bulb: [1.95, 7.23] };
const LAMP = 0.45; // the street lamps' brightness, light and haze both (the films' street is lit by the overcast sky, the lamps only a touch)
// lit: [zMin, zMax], the stretch of street whose lamps light the bodies (the others keep their bulbs and haze; fewer lights,
// smaller shaders, a faster start); the two of them nearest its middle cast the shadows. null: all of them.
export function createStreet({
  canvas,
  quality = "low",
  agents = 4,
  lit = null,
} = {}) {
  const HQ = quality === "high";
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: HQ,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, HQ ? 1.5 : 0.85));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = HQ ? 1.05 : 0.95;
  renderer.shadowMap.enabled = HQ;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const FOG = new THREE.Color(0x24342d); // (the films' overcast grey-green: distance gets paler, not darker)
  scene.background = FOG.clone();
  scene.fog = new THREE.FogExp2(FOG.clone(), HQ ? 0.03 : 0.036);
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 400);
  camera.position.set(0, 1.7, 9);
  camera.lookAt(0, 1.6, -20);
  camera.layers.enable(1); // layer 1: seen, but not in the puddles (the reflection's camera sees layer 0 only)
  const loader = new THREE.TextureLoader(),
    maxAniso = renderer.capabilities.getMaxAnisotropy();
  const tex = (n, rep = [1, 1], srgb = false) => {
    const t = loader.load(TEX + n);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...rep);
    t.anisotropy = maxAniso;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };

  // the overcast sky (Poly Haven's Potsdamer Platz, CC0): the HDRI lights the reflections in the wet, not the scene
  const ready = new Promise((res) => {
    new RGBELoader().load(
      TEX + "overcast.hdr",
      (hdr) => {
        const pm = new THREE.PMREMGenerator(renderer);
        scene.environment = pm.fromEquirectangular(hdr).texture;
        hdr.dispose();
        pm.dispose();
        res();
      },
      undefined,
      () => res(),
    );
  });
  scene.environmentIntensity = 0.16; // the HDRI is a warm street: only a little of it, so the street stays his green

  // light: a sick green sky, the street lamps, a cold rim from far down the street; lightning on top
  const hemi = new THREE.HemisphereLight(0x6f8f80, 0x161e1a, 0.9);
  scene.add(hemi); // (the overcast sky over it all)
  const rim = new THREE.DirectionalLight(0x9fd4ae, 0.6);
  rim.position.set(-6, 10, -30);
  scene.add(rim);
  const bolt = new THREE.DirectionalLight(0xe8fff0, 0);
  bolt.position.set(10, 30, -10);
  scene.add(bolt);
  // (the lightning's shadows are only drawn while it's lit: the map is kept, so nothing recompiles)
  if (HQ) {
    bolt.castShadow = true;
    bolt.shadow.mapSize.set(1024, 1024);
    bolt.shadow.autoUpdate = false;
    Object.assign(bolt.shadow.camera, {
      left: -12,
      right: 12,
      top: 12,
      bottom: -12,
      far: 80,
    });
  }

  /* ---------- the street ---------- */
  const W = 14,
    L = 140;
  const road = makeRoad(THREE, renderer, scene, camera, {
    HQ,
    W,
    L,
    z0: -L / 2 + 15,
    tex,
    gpu: gpu(renderer),
  });
  // pavements either side, raised a kerb's height
  const kerbMat = new THREE.MeshStandardMaterial({
    color: 0x141a16,
    roughness: 0.26,
    metalness: 0.05,
    map: tex("road_c.jpg", [1, 18], true),
    envMapIntensity: 0.45,
  }); // soaked too
  [-1, 1].forEach((s) => {
    const k = new THREE.Mesh(new THREE.BoxGeometry(5, 0.16, L), kerbMat);
    k.position.set(s * (W + 2.5), 0.08, -L / 2 + 15);
    k.receiveShadow = true;
    scene.add(k);
  });

  /* ---------- the towers ---------- */
  const glassC = tex("glass_c.jpg", [1, 1], true),
    glassN = tex("glass_n.jpg"),
    brickC = tex("brick_c.jpg", [1, 1], true),
    brickN = tex("brick_n.jpg");
  let rs = 11;
  const R = () => {
    rs ^= rs << 13;
    rs ^= rs >>> 17;
    rs ^= rs << 5;
    return (rs >>> 0) / 4294967296;
  };
  const towers = new THREE.Group();
  scene.add(towers);
  for (const s of [-1, 1])
    for (let z = 12, i = 0; z > -L + 20; i++) {
      const d = 8 + R() * 10,
        h = 22 + R() * 60,
        w = 9 + R() * 8,
        brick = R() < 0.45;
      const c = (brick ? brickC : glassC).clone(),
        n = (brick ? brickN : glassN).clone();
      [c, n].forEach((t) => t.repeat.set(d / 8, h / 10)); // clones share the image: it updates them when it loads
      const e = windowLights(i * 31 + (s > 0 ? 7 : 3), brick);
      e.wrapS = e.wrapT = THREE.RepeatWrapping;
      e.repeat.set(d / 8, h / 10); // (the facade's own tiling: each light in a window)
      const m = new THREE.MeshStandardMaterial({
        map: c,
        normalMap: n,
        roughness: brick ? 0.8 : 0.18,
        metalness: brick ? 0 : 0.7,
        emissive: 0xffffff,
        emissiveMap: e,
        emissiveIntensity: brick ? 0.4 : 0.55,
        color: brick ? 0x3a403b : 0x3b4a41,
        envMapIntensity: brick ? 0.15 : 0.5,
      });
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
      b.position.set(s * (W + 5 + w / 2 + R() * 3), h / 2, z - d / 2);
      b.receiveShadow = true;
      towers.add(b);
      z -= d + 0.5 + R() * 3;
    }
  // far off, the city's dark mass closing the street
  const far = new THREE.Mesh(
    new THREE.PlaneGeometry(240, 120),
    new THREE.MeshBasicMaterial({ color: 0x030806, fog: true }),
  );
  far.position.set(0, 50, -L + 10);
  scene.add(far);

  /* ---------- the lamps ---------- */
  const lampMat = new THREE.MeshStandardMaterial({
    color: 0x111412,
    roughness: 0.4,
    metalness: 0.8,
  });
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xdcfff4 }); // (cool white: the tone mapping turns a warm-ish white amber when it's bright)
  const cone = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uC: { value: new THREE.Color(0xb8dcd2) },
      uK: { value: (HQ ? 0.22 : 0.17) * LAMP },
    },
    vertexShader:
      "varying float vY; varying float vF; void main(){ vY = uv.y; vec3 n = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vF = abs(dot(n, normalize(-mv.xyz))); gl_Position = projectionMatrix * mv; }",
    fragmentShader:
      "uniform vec3 uC; uniform float uK; varying float vY; varying float vF; void main(){ float a = uK * pow(vY, 1.6) * pow(vF, 2.2); gl_FragColor = vec4(uC * a, a); }",
  });
  const lamps = [];
  let shadowed = 0;
  for (let k = 0; k < 6; k++) {
    const s = k % 2 ? 1 : -1,
      z = 4 - k * 11,
      g = new THREE.Group();
    g.position.set(s * (W + 0.6), 0, z);
    scene.add(g);
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.1, 7.5, 10),
      lampMat,
    );
    pole.position.y = 3.75;
    pole.castShadow = HQ;
    g.add(pole);
    const arm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.04, 2.2, 8),
      lampMat,
    );
    arm.rotation.z = Math.PI / 2;
    arm.position.set(-s * 1.05, 7.4, 0);
    g.add(arm);
    const head = new THREE.Mesh(
      new THREE.BoxGeometry(0.7, 0.14, 0.32),
      lampMat,
    );
    head.position.set(-s * 2, 7.35, 0);
    g.add(head);
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.03, 0.2), bulbMat);
    bulb.position.set(-s * LAMP_POST.bulb[0], LAMP_POST.bulb[1], 0);
    g.add(bulb);
    const light = new THREE.SpotLight(
      0xbfe6dc,
      (HQ ? 60 : 40) * LAMP,
      22,
      0.62,
      0.55,
      1.6,
    );
    light.position.set(-s * LAMP_POST.bulb[0], LAMP_POST.bulb[1] - 0.07, 0);
    light.target.position.set(-s * 3, 0, 0);
    const on = !lit || (z >= lit[0] && z <= lit[1]);
    light.visible = on;
    if (
      HQ &&
      on &&
      shadowed < 2 &&
      (!lit || Math.abs(z - (lit[0] + lit[1]) / 2) < 11)
    ) {
      light.castShadow = true;
      light.shadow.mapSize.set(1024, 1024);
      shadowed++;
    }
    g.add(light, light.target);
    const c = new THREE.Mesh(
      new THREE.ConeGeometry(3.4, 7.1, 48, 1, true),
      cone,
    );
    c.position.set(-s * 2.4, 3.65, 0);
    c.layers.set(1);
    g.add(c); // (a cone of haze has no reflection: overlapping and added up in the water, it blows out)
    lamps.push({
      light,
      base: light.intensity,
      bulb,
      group: g,
      side: s,
      h: LAMP_POST.h,
      built: [pole, arm, head],
      torn: null,
      rip(dir, force = 10) {
        this.torn = {
          v: dir
            .clone()
            .setLength(force)
            .add(new THREE.Vector3(0, force * 0.5, 0)),
          w: new THREE.Vector3(
            (Math.random() - 0.5) * 6,
            (Math.random() - 0.5) * 3,
            (Math.random() - 0.5) * 6,
          ),
          rest: false,
        };
      },
    });
  }

  // the lamps' own model, once it's loaded (main/models: Kenney's curved street light, its cobra head over the road),
  // in place of the pole, arm and head built above (kept if it can't be had)
  model("street_lamp").then((gltf) => {
    let geo = null;
    if (gltf)
      gltf.scene.traverse((o) => {
        if (o.isMesh && !geo) geo = o.geometry;
      });
    if (!geo) return;
    for (const l of lamps) {
      const m = new THREE.Mesh(geo, lampMat);
      m.scale.setScalar(LAMP_POST.h / LAMP_POST.modelH);
      m.rotation.y = (l.side * Math.PI) / 2;
      m.castShadow = HQ;
      l.built.forEach((o) => l.group.remove(o));
      l.built = [m];
      l.group.add(m);
    }
  });

  /* ---------- the rain: soft streaks, blurred by their fall, bright where they pass through a lamp's light ---------- */
  // (each drop is a thin quad turned to face you along its fall; far fewer than hard lines, and it's left out of the
  // puddles' reflection, layer 1, which would draw it all again)
  const lampAt = lamps.map((l, i) => {
    const s = i % 2 ? 1 : -1,
      z = 4 - i * 11;
    return new THREE.Vector3(
      s * (W + 0.6) - s * LAMP_POST.bulb[0],
      LAMP_POST.bulb[1],
      z,
    );
  });
  const rainU = {
    uT: { value: 0 },
    uH: { value: 20 },
    uFlash: { value: 0 },
    uCam: { value: new THREE.Vector3() },
    uPushC: { value: new THREE.Vector3() },
    uPushR: { value: 0 },
    uPushK: { value: 0 },
    uGold: { value: 0 },
    uAlpha: { value: 1 },
    uLamps: { value: lampAt },
    uCode: { value: 0 },
    tGlyph: { value: null },
  };
  const RAIN_V = `attribute vec3 aOff; attribute float aSeed; uniform float uT, uH, uPushR, uPushK, uWide, uCode; uniform vec3 uCam, uPushC; uniform vec3 uLamps[6];
    varying float vA; varying vec2 vUv; varying float vLit; varying float vCode, vSeed;
    void main(){
      vec3 p = aOff; p.y = mod(p.y - uT * (15. + aSeed * 9.), uH) + max(0., uCam.y - uH * .5); p.z += uCam.z - 9.; p.x += uCam.x;   // (the box round you as you climb: in the air, rain too)
      vec3 d = p - uPushC; float L = length(d); p += d / max(L, .001) * uPushK * exp(-(L - uPushR) * (L - uPushR) * .12);   // a shockwave blows it back
      vec3 axis = normalize(vec3(.05, 1., .02)), side = normalize(cross(axis, normalize(cameraPosition - p)));
      float len = mix(.45, 1.05, aSeed) * uWide, w = mix(.016, .032, fract(aSeed * 7.31)) * uWide;   // (thick drops: the films' downpour)
      vCode = step(fract(aSeed * 13.7 + .31), uCode); vSeed = aSeed; w *= 1. + vCode * 3.6; len *= 1. + vCode * .5;   // a line of code, wider and longer
      vec3 wp = p + side * position.x * w + axis * position.y * len;
      float lit = 0.;
      for (int i = 0; i < 6; i++){ vec3 q = uLamps[i] - p; lit += (1. - smoothstep(0., 4.2, length(q.xz))) * step(p.y, uLamps[i].y) * smoothstep(-.5, 2., p.y); }
      vLit = min(1.5, lit); vUv = vec2(position.x + .5, position.y);
      vA = (.16 + aSeed * .22) * smoothstep(0., 1., p.y);
      gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.);
    }`;
  const RAIN_F = `uniform float uFlash, uGold, uAlpha, uT; uniform sampler2D tGlyph; varying float vA; varying vec2 vUv; varying float vLit; varying float vCode, vSeed;
    void main(){
      if (vCode > .5){
        // a strip of glyphs, changing as it falls, the leading one bright
        float row = floor(vUv.y * 9.), k = floor(fract(sin(dot(vec2(row + floor(vSeed * 97.), floor(uT * 7. + vSeed * 50.)), vec2(12.9898, 78.233))) * 43758.5453) * 64.);
        float g = texture2D(tGlyph, (vec2(mod(k, 8.), floor(k / 8.)) + vec2(vUv.x, fract(vUv.y * 9.))) / 8.).r;
        float head = 1. - smoothstep(0., .14, vUv.y), fade = smoothstep(1., .25, vUv.y);
        vec3 cc = mix(vec3(.25, .95, .45), vec3(.85, 1., .9), head) * (1.2 + vLit + uFlash * 2.);
        gl_FragColor = vec4(cc, g * fade * (.55 + head * .45) * uAlpha * (1. - uGold));
        return;
      }
      float across = 1. - abs(vUv.x - .5) * 2.; across *= across;
      float along = smoothstep(0., .12, vUv.y) * pow(1. - vUv.y, .7);   // brightest at the leading end, the tail fading up
      vec3 c = mix(mix(vec3(.5, .66, .58), vec3(.92, 1., .9), clamp(vLit, 0., 1.)), vec3(1.), uFlash);
      c = mix(c, vec3(1., .72, .28) * 1.6, uGold);
      gl_FragColor = vec4(c, vA * across * along * (1. + vLit * 2.4 + uFlash * 2.5 + uGold) * uAlpha);
    }`;
  function rainLayer(n, box, wide) {
    const quad = new THREE.PlaneGeometry(1, 1);
    quad.translate(0, 0.5, 0);
    const g = new THREE.InstancedBufferGeometry();
    g.index = quad.index;
    g.setAttribute("position", quad.attributes.position);
    const off = new Float32Array(n * 3),
      sd = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      off[i * 3] = (Math.random() - 0.5) * box.x;
      off[i * 3 + 1] = Math.random() * 20;
      off[i * 3 + 2] = box.z0 - Math.random() * box.z;
      sd[i] = Math.random();
    }
    g.setAttribute("aOff", new THREE.InstancedBufferAttribute(off, 3));
    g.setAttribute("aSeed", new THREE.InstancedBufferAttribute(sd, 1));
    g.instanceCount = n;
    const m = new THREE.ShaderMaterial({
      uniforms: Object.assign({ uWide: { value: wide } }, rainU),
      vertexShader: RAIN_V,
      fragmentShader: RAIN_F,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const mesh = new THREE.Mesh(g, m);
    mesh.frustumCulled = false;
    mesh.layers.set(1);
    scene.add(mesh);
    return mesh;
  }
  const small = innerWidth < 700;
  rainLayer(HQ ? 3200 : small ? 1100 : 2200, { x: 28, z: 44, z0: 7.5 }, 1);
  rainLayer(HQ ? 90 : small ? 30 : 50, { x: 6, z: 3, z0: 7.4 }, 1.35); // a few close by (not too close: a drop at your nose fills the screen), bigger, for depth
  const rainMat = { uniforms: rainU };
  // splashes: where a drop lands, a few droplets thrown up and out, falling back (drawn by the GPU, round the camera)
  const SPL = HQ ? 1260 : 480,
    DROPS = 5, // (three times as many as once: the flooded street boiling with them)
    sg = new THREE.BufferGeometry(),
    seeds = new Float32Array(SPL * DROPS * 3);
  for (let i = 0; i < SPL; i++) {
    const a = Math.random(),
      b = Math.random();
    for (let d = 0; d < DROPS; d++) seeds.set([a, b, d], (i * DROPS + d) * 3);
  }
  sg.setAttribute(
    "position",
    new THREE.BufferAttribute(new Float32Array(SPL * DROPS * 3), 3),
  );
  sg.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 3));
  const splashU = {
    uT: { value: 0 },
    uCam: { value: new THREE.Vector3() },
    uA: { value: 0.5 },
    uPx: { value: innerHeight },
  };
  const splash = new THREE.Points(
    sg,
    new THREE.ShaderMaterial({
      uniforms: splashU,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `attribute vec3 aSeed; uniform float uT, uPx; uniform vec3 uCam; varying float vA;
      vec2 h2(vec2 p){ return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
      void main(){
        float cyc = uT * (1.6 + aSeed.x) + aSeed.y * 10., k = floor(cyc), ph = fract(cyc);
        vec2 h = h2(vec2(k, aSeed.x * 91.7 + aSeed.y * 13.1));
        vec3 base = vec3(uCam.x + (h.x - .5) * 18., 0., uCam.z - 1.5 - h.y * 24.);
        float ang = aSeed.z * 1.2566 + h.x * 6.283, sp = .5 + .5 * fract(aSeed.z * 7.31 + h.y);
        vec3 p = base + vec3(cos(ang), 0., sin(ang)) * ph * .14 * sp; p.y = sin(min(ph * 1.6, 1.) * 3.1416) * .16 * sp;   // (crowns: wider and taller, as on deep water)
        vec4 mv = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(uPx * .006 / -mv.z, 1., 5.); vA = (1. - ph) * step(ph, .62);
      }`,
      fragmentShader: `uniform float uA; varying float vA; void main(){ float d = length(gl_PointCoord - .5); if (d > .5) discard; gl_FragColor = vec4(vec3(.75, .9, .8) * uA * vA * (1. - d * 2.), 1.); }`,
    }),
  );
  splash.frustumCulled = false;
  splash.layers.set(1);
  scene.add(splash);

  /* ---------- the agents ---------- */
  const people = [];
  const spots = HQ
    ? [[0, 0, 0]]
    : [
        [-2.4, 0, -6],
        [3.1, 0, -11],
        [-0.6, 0, -17],
        [5.5, 0, -24],
        [-5, 0, -30],
        [1.6, 0, -38],
      ];
  spots.slice(0, Math.max(0, agents)).forEach(([x, y, z], i) => {
    const a = agent(THREE, { wet: 1, seed: i + 1 });
    a.root.position.set(x, y, z);
    a.root.rotation.y = Math.atan2(
      camera.position.x - x,
      camera.position.z - z,
    );
    a.root.traverse((o) => {
      if (o.isMesh) o.castShadow = HQ;
    });
    scene.add(a.root);
    people.push(a);
  });

  /* ---------- lightning (storm.js) ---------- */
  const storm = makeStorm(THREE, scene, {
    HQ,
    camera,
    hemi,
    hemiBase: 0.9,
    light: bolt,
    fogBase: FOG,
  });
  let flash = 0;
  const strike = (opts) => storm.strike(opts);
  const code = makeCode(THREE, rainMat.uniforms); // (none of it to start: the fight turns it up)

  function resize() {
    const w = canvas.clientWidth || innerWidth,
      h = canvas.clientHeight || innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    road.resize();
    splashU.uPx.value = h;
  }
  resize();

  function update(t, dt, draw = true) {
    storm.update(t, dt);
    flash = storm.flash;
    lamps.forEach((l, i) => {
      // torn out of the concrete (the second collision): it tumbles, lands, lies there, its light gone
      if (l.torn && !l.torn.rest) {
        const g = l.group,
          T = l.torn;
        g.position.addScaledVector(T.v, dt);
        T.v.y -= 9.8 * dt;
        g.rotation.x += T.w.x * dt;
        g.rotation.y += T.w.y * dt;
        g.rotation.z += T.w.z * dt;
        l.light.intensity = 0;
        if (g.position.y < 0.2 && T.v.y < 0) {
          g.position.y = 0.2;
          T.v.multiplyScalar(0.25);
          T.v.y = -T.v.y * 0.3;
          T.w.multiplyScalar(0.4);
          if (T.v.length() < 0.4) {
            T.rest = true;
            g.rotation.x =
              (Math.round(g.rotation.x / (Math.PI / 2)) * Math.PI) / 2 ||
              Math.PI / 2;
          }
        }
        return;
      }
      if (l.torn) return;
      if (l.pulled) {
        l.light.intensity = 0;
        return;
      } // (torn out to fight with: fight/pole.js has it)
      l.light.intensity = l.base * (Math.sin(t * 37 + i * 3) > 0.985 ? 0.4 : 1); // a lamp buzzes now and then
    });
    rainMat.uniforms.uT.value = t;
    rainMat.uniforms.uFlash.value = flash;
    rainMat.uniforms.uCam.value.copy(camera.position);
    splashU.uT.value = t;
    splashU.uCam.value.copy(camera.position);
    splashU.uA.value = 0.5 * (1 - 0.5 * flash) * rainMat.uniforms.uAlpha.value;
    road.update(t, rainMat.uniforms.uAlpha.value);
    people.forEach((a) => a.update(t, dt));
    if (draw) renderer.render(scene, camera);
  }
  function setCamera(x, y, z, tx, ty, tz) {
    camera.position.set(x, y, z);
    camera.lookAt(tx, ty, tz);
  }
  function dispose() {
    renderer.dispose();
    scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        [].concat(o.material).forEach((m) => {
          Object.values(m).forEach((v) => v && v.isTexture && v.dispose());
          m.dispose();
        });
      }
    });
  }
  return {
    renderer,
    scene,
    camera,
    update,
    strike,
    onThunder: (fn) => storm.onThunder(fn),
    resize,
    dispose,
    agents: people,
    setCamera,
    ready,
    flash: () => flash,
    rain: rainMat.uniforms,
    towers,
    lamps,
    splash,
    road,
    reflector: road.reflector,
    bolt,
    storm,
    code,
    far,
  };
}
