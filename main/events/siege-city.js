/* The way out: the Nebuchadnezzar, seen from outside for the first time, tears through the storm over the Machine
   City and comes out above it at night. The ship is built like the deck: smooth, textured, nothing low-poly; a long
   flat hull of weathered grey-green plating, ringed with hover pads that glow warm white, lamp pods at the bow,
   antennas, cables trailing from the stern. The city is endless: biomechanical spires under an indigo and violet
   sky, pinpoint lights on every tower, ember-orange glows deep down, arcs of energy crawling over the tallest.
   buildFinale(tex, {reduce}) -> {scene, camera, update(dt), t, dispose()}; its timeline runs on its own:
   0 to 6 s the storm, 6 to 8.5 s the break-out, then the city. */
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {rand, clamp, smooth, makeBolts} from './siege-fx.js';

function seeded(seed){ return () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const lathe = (pts, seg = 48) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg);
const ni = g => g.index ? g.toNonIndexed() : g;
const box = (w, h, d, r = .05, seg = 2) => new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2 - .001, h / 2 - .001, d / 2 - .001));
export const STORM_END = 6, BREAK_END = 8.5;

/* ---------- the ship from outside ---------- */
function shipHull(L = 30){
  // a long, low, flattened body: a superellipse section that swells mid-ships, domed on top, flatter below
  const S = 112, N = 140, pos = [], uv = [], col = [], idx = [];
  const wAt = u => 6.4 * Math.pow(Math.sin(Math.PI * (.06 + .9 * u)), .42) * (1 - .12 * u);
  const hAt = u => 2.5 * Math.pow(Math.sin(Math.PI * (.05 + .9 * u)), .5);
  for (let j = 0; j <= N; j++){
    const u = j / N, z = -L / 2 + u * L, w = wAt(u), h = hAt(u);
    let arc = 0, prev = null;
    for (let i = 0; i <= S; i++){
      const th = i / S * Math.PI * 2, c = Math.cos(th), s = Math.sin(th);
      const n = s > 0 ? 2.6 : 4.2, e = 2 / n;
      let x = w * Math.sign(c) * Math.pow(Math.abs(c), e), y = (s > 0 ? h : -h * .62) * Math.sign(s) * Math.pow(Math.abs(s), e);
      y += .25 * Math.sin(u * Math.PI) - .3;   // a slight sheer
      if (prev) arc += Math.hypot(x - prev[0], y - prev[1]); prev = [x, y];
      pos.push(x, y, z); uv.push(arc / 3.2, z / 3.2);
      const ao = (s < -.3 ? .55 : 1) * (.75 + .25 * Math.sin(u * 37 + th * 5) * Math.sin(u * 11));
      col.push(ao, ao, ao);
    }
  }
  for (let j = 0; j < N; j++) for (let i = 0; i < S; i++){ const a = j * (S + 1) + i, b = a + 1, c = a + S + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals();
  return {g, wAt, hAt, L};
}
function buildNeb(tex){
  const R = seeded(1999), rr = (a, b) => a + R() * (b - a);
  const ship = new THREE.Group();
  const M = {
    hull:new THREE.MeshStandardMaterial({map:tex.consoleDiff, normalMap:tex.hullNor, roughnessMap:tex.hullRough, color:0x8e968a, metalness:.55, roughness:1, vertexColors:true, normalScale:new THREE.Vector2(1.6, 1.6)}),
    plate:new THREE.MeshStandardMaterial({map:tex.hullDiff, normalMap:tex.hullNor, roughnessMap:tex.hullRough, color:0x9aa292, metalness:.6, roughness:1}),
    dark:new THREE.MeshStandardMaterial({map:tex.rustDiff, normalMap:tex.rustNor, color:0x3a3a36, metalness:.7, roughness:.6}),
    vent:new THREE.MeshStandardMaterial({map:tex.shutterDiff, normalMap:tex.shutterNor, color:0x7c8078, metalness:.6, roughness:.7}),
    ring:new THREE.MeshBasicMaterial({color:new THREE.Color(9, 8, 6.2), toneMapped:false}),
    padIn:new THREE.MeshStandardMaterial({map:tex.rustDiff, normalMap:tex.rustNor, color:0x2a2420, metalness:.8, roughness:.5}),
    lamp:new THREE.MeshStandardMaterial({color:0x332a18, emissive:0xffd9a0, emissiveIntensity:6, roughness:.1, transparent:true, opacity:.92}),
    teal:new THREE.MeshBasicMaterial({color:new THREE.Color(.4, 3.2, 3), toneMapped:false}),
    cable:new THREE.MeshStandardMaterial({color:0x2a2c2a, roughness:.5, metalness:.2, normalMap:tex.cableNor}),
  };
  const H = shipHull(); ship.add(new THREE.Mesh(H.g, M.hull));
  const geos = {plate:[], dark:[], vent:[]};
  const surf = (u, th, out = 0) => {   // a point on the hull surface (approximately), for placing details
    const w = H.wAt(u), h = H.hAt(u), c = Math.cos(th), s = Math.sin(th), n = s > 0 ? 2.6 : 4.2, e = 2 / n;
    const x = w * Math.sign(c) * Math.pow(Math.abs(c), e), y = (s > 0 ? h : -h * .62) * Math.sign(s) * Math.pow(Math.abs(s), e) + .25 * Math.sin(u * Math.PI) - .3;
    const nn = new THREE.Vector3(x / (w * w), y / (h * h), 0).normalize();
    return {p:new THREE.Vector3(x, y, -H.L / 2 + u * H.L).addScaledVector(nn, out), n:nn};
  };
  const put = (g, at, n, spin = 0) => { const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n); q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), spin)); return g.applyMatrix4(new THREE.Matrix4().compose(at, q, new THREE.Vector3(1, 1, 1))); };
  // armour plates and vents scattered over the top and sides
  for (let i = 0; i < 70; i++){ const u = rr(.08, .9), th = rr(.25, 2.9), s = surf(u, th, .02); geos.plate.push(put(box(rr(1, 2.6), .14, rr(1.2, 3.4), .06), s.p, s.n)); }
  for (let i = 0; i < 26; i++){ const u = rr(.15, .85), th = rr(.6, 2.5), s = surf(u, th, .05); geos.vent.push(put(box(rr(.8, 1.6), .25, rr(1.6, 3), .08), s.p, s.n)); }
  // a dorsal spine and side strakes along the widest line
  geos.dark.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({length:12}, (_, i) => surf(.12 + i * .068, Math.PI / 2, .15).p)), 80, .45, 12));
  for (const th of [0, Math.PI]) geos.dark.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({length:12}, (_, i) => surf(.1 + i * .072, th, .1).p)), 90, .32, 12));
  for (let k = 0; k < 4; k++){ const th = [.35, 2.8, -.25, -2.9][k]; geos.dark.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({length:10}, (_, i) => surf(.18 + i * .07, th, .12).p)), 70, .14, 8)); }
  ship.add(new THREE.Mesh(mergeGeometries(geos.plate.map(ni)), M.plate), new THREE.Mesh(mergeGeometries(geos.dark.map(ni)), M.dark), new THREE.Mesh(mergeGeometries(geos.vent.map(ni)), M.vent));
  // the hover pads: a deep housing ringed in warm light, round a dark dished centre
  const padGeo = {house:lathe([[1.1, -.5], [2.15, -.5], [2.35, -.3], [2.4, .1], [2.3, .38], [2.05, .48], [1.85, .3], [1.7, .02], [1.2, -.05], [.4, -.2], [0, -.22]], 72)};
  const ringGeo = new THREE.TorusGeometry(1.9, .14, 16, 96);
  const glowTex = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d'), gr = c.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,236,200,1)'); gr.addColorStop(.3, 'rgba(255,214,160,.35)'); gr.addColorStop(1, 'rgba(255,200,140,0)'); c.fillStyle = gr; c.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(cv); })();
  const pads = [];
  const padAt = (pos, n, s = 1, arm = null) => {
    const g = new THREE.Group();
    const house = new THREE.Mesh(padGeo.house, M.padIn); const ring = new THREE.Mesh(ringGeo, M.ring); ring.rotation.x = Math.PI / 2; ring.position.y = .3;
    const hub = new THREE.Mesh(lathe([[0, 0], [.45, 0], [.5, .15], [.3, .35], [0, .4]], 32), M.dark);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex, blending:THREE.AdditiveBlending, depthWrite:false, transparent:true, opacity:.55, toneMapped:false})); glow.scale.setScalar(7.5); glow.position.y = .4;
    g.add(house, ring, hub, glow); g.position.copy(pos); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n); g.scale.setScalar(s);
    ship.add(g); pads.push({g, glow});
    if (arm){ const a = new THREE.Mesh(new THREE.CylinderGeometry(.35, .45, arm.length(), 16), M.dark); a.position.copy(pos).addScaledVector(arm, -.5); a.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), arm.clone().normalize()); ship.add(a); }
  };
  for (const side of [-1, 1]){
    padAt(new THREE.Vector3(side * 6.9, .1, -1.8), new THREE.Vector3(side, -.15, 0).normalize(), 1.15);   // the big ones flush in the flanks
    padAt(new THREE.Vector3(side * 8.3, .6, -11.5), new THREE.Vector3(side * .8, -.6, -.1).normalize(), .8, new THREE.Vector3(side * 2.4, .4, 0));   // forward, out on arms
    padAt(new THREE.Vector3(side * 7.6, .4, 10.5), new THREE.Vector3(side * .7, -.7, .1).normalize(), .8, new THREE.Vector3(side * 2.2, .3, 0));   // aft, on arms
    padAt(new THREE.Vector3(side * 3, -2.1, 4.5), new THREE.Vector3(side * .15, -1, 0).normalize(), .78);   // under the belly
  }
  padAt(new THREE.Vector3(0, 2.6, -6.5), new THREE.Vector3(0, 1, -.1).normalize(), .75);   // one on top, forward
  // the bow: two lamp pods behind glass, and antennas
  for (const side of [-1, 1]){
    const pod = new THREE.Mesh(new THREE.SphereGeometry(1.15, 40, 24), M.lamp); pod.scale.set(1, .8, 1.25); pod.position.set(side * 3.4, .5, -14.4); ship.add(pod);
    const cage = new THREE.Mesh(new THREE.TorusGeometry(1.2, .1, 10, 48), M.dark); cage.position.copy(pod.position); cage.rotation.y = Math.PI / 2; ship.add(cage);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex, blending:THREE.AdditiveBlending, depthWrite:false, transparent:true, opacity:.8, toneMapped:false})); glow.scale.setScalar(9); glow.position.copy(pod.position).add(new THREE.Vector3(0, 0, -1)); ship.add(glow);
  }
  for (const [x, z, h] of [[-1.6, -9, 6.5], [-.6, -8.2, 4.2], [1.3, -9.6, 5.2]]){
    const a = new THREE.Mesh(new THREE.CylinderGeometry(.03, .07, h, 8), M.dark); a.position.set(x, 2.3 + h / 2, z); a.rotation.x = -.35; a.rotation.z = x * .05; ship.add(a);
  }
  // the stern: a faint teal glow aft, and cables trailing loose
  const aft = new THREE.Mesh(new THREE.TorusGeometry(1.7, .16, 12, 64), M.teal); aft.position.set(0, -.1, 15.1); ship.add(aft);
  const aglow = new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex, color:0x60fff0, blending:THREE.AdditiveBlending, depthWrite:false, transparent:true, opacity:.7, toneMapped:false})); aglow.scale.setScalar(14); aglow.position.set(0, -.1, 16); ship.add(aglow);
  const trail = [];
  for (let i = 0; i < 7; i++){
    const x0 = rr(-3.5, 3.5), y0 = rr(-1.2, .8), pts = Array.from({length:6}, (_, k) => new THREE.Vector3(x0 + Math.sin(k + i) * .4 * k, y0 - k * .5 - k * k * .08, 14.4 + k * 1.6));
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, rr(.06, .14), 6);
    const sw = new Float32Array(g.attributes.position.count); for (let v = 0; v < sw.length; v++) sw[v] = Math.max(0, g.attributes.position.getZ(v) - 14.4) / 8;
    g.setAttribute('aSway', new THREE.BufferAttribute(sw, 1)); trail.push(g);
  }
  const swayU = {uTime:{value:0}};
  M.cable.onBeforeCompile = sh => { Object.assign(sh.uniforms, swayU); sh.vertexShader = 'attribute float aSway; uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed.x += aSway * aSway * 1.2 * sin(uTime * 7.0 + position.z * .8 + position.y); transformed.y += aSway * aSway * .8 * cos(uTime * 5.0 + position.z * .6);'); };
  ship.add(new THREE.Mesh(mergeGeometries(trail), M.cable));
  return {ship, pads, M, swayU, glowTex};
}

/* ---------- clouds: soft billboards, dark, lit from inside by the lightning ---------- */
function buildClouds(tex, n, box, R){
  const geo = new THREE.InstancedBufferGeometry(); const base = new THREE.PlaneGeometry(1, 1);
  geo.index = base.index; geo.attributes.position = base.attributes.position; geo.attributes.uv = base.attributes.uv;
  const off = new Float32Array(n * 3), sz = new Float32Array(n), rot = new Float32Array(n), kind = new Float32Array(n);
  for (let i = 0; i < n; i++){
    off[i * 3] = box.min.x + R() * (box.max.x - box.min.x); off[i * 3 + 1] = box.min.y + R() * (box.max.y - box.min.y); off[i * 3 + 2] = box.min.z + R() * (box.max.z - box.min.z);
    sz[i] = 50 + R() * 90; rot[i] = R() * 6.28; kind[i] = R();
  }
  geo.setAttribute('aOff', new THREE.InstancedBufferAttribute(off, 3)); geo.setAttribute('aSize', new THREE.InstancedBufferAttribute(sz, 1));
  geo.setAttribute('aRot', new THREE.InstancedBufferAttribute(rot, 1)); geo.setAttribute('aKind', new THREE.InstancedBufferAttribute(kind, 1));
  geo.instanceCount = n;
  const U = {uA:{value:tex.smoke1}, uB:{value:tex.smoke4}, uTime:{value:0}, uFlash:{value:0}, uFlashPos:{value:new THREE.Vector3()}, uFade:{value:1}, uCol:{value:new THREE.Color(.05, .055, .07)}, uGlow:{value:new THREE.Color(.0, .0, .0)}};
  const mat = new THREE.ShaderMaterial({
    uniforms:U,
    vertexShader:`attribute vec3 aOff; attribute float aSize, aRot, aKind; uniform float uTime; uniform vec3 uFlashPos; varying vec2 vUv; varying float vK, vD, vL, vNear;
      void main(){
        float r = aRot + uTime * (aKind - .5) * .25; float c = cos(r), s = sin(r);
        vec2 p = mat2(c, -s, s, c) * position.xy * aSize;
        vec4 mv = viewMatrix * vec4(aOff, 1.0); mv.xy += p;
        vUv = uv; vK = aKind; vD = -mv.z;
        vL = 1.0 / (1.0 + pow(distance(aOff, uFlashPos) / 160.0, 2.0));
        vNear = smoothstep(4.0, 60.0, -mv.z);
        gl_Position = projectionMatrix * mv; }`,
    fragmentShader:`uniform sampler2D uA, uB; uniform float uFlash, uFade, uTime; uniform vec3 uCol, uGlow; varying vec2 vUv; varying float vK, vD, vL, vNear;
      void main(){
        vec2 w = vUv + .03 * vec2(sin(uTime * .7 + vUv.y * 6.0 + vK * 9.0), cos(uTime * .6 + vUv.x * 5.0));
        vec4 t = vK > .5 ? texture2D(uA, w) : texture2D(uB, w);
        float a = t.a * 1.6 * uFade * vNear; if (a < .01) discard;
        vec3 c = uCol * (.6 + .8 * t.r) + uGlow * (1.0 - vUv.y) + vec3(.55, .62, .85) * uFlash * vL * (.4 + t.r);
        gl_FragColor = vec4(c, clamp(a, 0.0, 1.0)); }`,
    transparent:true, depthWrite:false,
  });
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false;
  return {mesh, U, dispose(){ geo.dispose(); base.dispose(); mat.dispose(); }};
}

/* ---------- the sky: storm-black blending into the city's indigo, violet and ember glow ---------- */
function buildSky(){
  const U = {uTime:{value:0}, uCity:{value:0}, uFlash:{value:0}};
  const mat = new THREE.ShaderMaterial({
    uniforms:U, side:THREE.BackSide, depthWrite:false, fog:false,
    vertexShader:'varying vec3 vD; void main(){ vD = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }',
    fragmentShader:`uniform float uTime, uCity, uFlash; varying vec3 vD;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      float fbm(vec2 p){ float s = 0.0, a = .5; for (int i = 0; i < 5; i++){ s += a * n(p); p = p * 2.03 + vec2(1.7, 9.2); a *= .5; } return s; }
      void main(){
        float y = vD.y; vec2 q = vD.xz / max(.08, y + .25) * 1.4;
        float cl = fbm(q + vec2(uTime * .03, uTime * .05)), cl2 = fbm(q * 2.1 - vec2(uTime * .05, 0.0));
        vec3 storm = mix(vec3(.018, .02, .028), vec3(.05, .055, .07), cl) * (.6 + .6 * cl2);
        vec3 top = vec3(.035, .025, .09), band = vec3(.2, .1, .32), ember = vec3(.75, .28, .1);
        float hz = exp(-abs(y) * 9.0);
        vec3 city = mix(band, top, smoothstep(0.0, .45, y)) * (.55 + .7 * cl * smoothstep(-.05, .3, y));
        city += ember * hz * .5 * (.6 + .4 * cl2) + vec3(.3, .2, .55) * pow(max(0.0, cl - .45), 2.0) * 1.5 * smoothstep(0.0, .2, y);
        city *= y < -.02 ? .4 : 1.0;
        vec3 c = mix(storm, city, uCity) + vec3(.5, .55, .8) * uFlash * (.25 + .6 * cl);
        gl_FragColor = vec4(c, 1.0); }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(4000, 48, 24), mat); mesh.frustumCulled = false; mesh.renderOrder = -1;
  return {mesh, U};
}

/* ---------- the city ---------- */
function spireProfile(R, kind){
  // a tower's silhouette, bottom to top, radius as a fraction of its width and height as a fraction of its height
  const pts = [];
  const steps = 34;
  for (let i = 0; i <= steps; i++){
    const y = i / steps;
    let r;
    if (kind === 0) r = (1 - y) ** 1.4 * (.75 + .25 * Math.sin(y * 40) ** 8) + .02;                        // ringed needle
    else if (kind === 1) r = (y < .12 ? 1 - y * 2.5 : .7 * (1 - y) ** .8) * (.85 + .15 * Math.cos(y * 26)) + .015;   // flared base, ribbed shaft
    else if (kind === 2) r = (.55 + .45 * Math.sin(Math.PI * Math.min(1, y * 1.3)) ** .5) * (1 - y) ** .6 * (y > .7 ? .6 + .4 * Math.sin(y * 70) ** 2 : 1) + .01;   // a bulb, then a spiked crown
    else r = (1 - y) ** 2.2 * .9 + .03 * Math.sin(y * 90) ** 2 + .01;                                   // a thin spike
    pts.push([Math.max(.005, r), y]);
  }
  pts.push([0, 1]); pts.unshift([0, 0]);
  return pts;
}
function buildCity(tex){
  const R = seeded(2199), rr = (a, b) => a + R() * (b - a);
  const group = new THREE.Group();
  // the ground: almost black, with embers glowing deep between the towers
  const groundMat = new THREE.ShaderMaterial({
    uniforms:{uTime:{value:0}, fogColor:{value:new THREE.Color()}, fogDensity:{value:0}},
    vertexShader:'varying vec3 vW; varying float vFog; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vec4 mv = viewMatrix * w; vFog = -mv.z; gl_Position = projectionMatrix * mv; }',
    fragmentShader:`uniform float uTime; uniform vec3 fogColor; uniform float fogDensity; varying vec3 vW; varying float vFog;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main(){
        vec2 p = vW.xz * .012; float e = n(p) * .6 + n(p * 3.1) * .3 + n(p * 9.0 + uTime * .05) * .1;
        float g = smoothstep(.62, .85, e) * (.7 + .3 * sin(uTime * .8 + e * 20.0));
        vec3 c = vec3(.012, .01, .016) + vec3(1.0, .38, .1) * g * .9;
        float f = 1.0 - exp(-fogDensity * fogDensity * vFog * vFog);
        gl_FragColor = vec4(mix(c, fogColor, f * .85), 1.0); }`,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(12000, 12000).rotateX(-Math.PI / 2), groundMat); group.add(ground);
  // spires: four kinds, near ones with more segments than far ones
  const towerMat = new THREE.MeshStandardMaterial({color:0x17131f, metalness:.85, roughness:.42, normalMap:tex.hullNor, normalScale:new THREE.Vector2(.6, .6)});
  towerMat.onBeforeCompile = sh => {   // thin rings of light up each tower, a different rhythm on each
    sh.vertexShader = 'varying float vSgY; varying float vSgI;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vSgY = position.y; vSgI = float(gl_InstanceID);');
    sh.fragmentShader = 'varying float vSgY; varying float vSgI;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      float sgK = fract(sin(vSgI * 12.9898) * 43758.5);
      float sgB = step(.93, fract(vSgY * (14.0 + sgK * 30.0) + sgK * 7.0)) * step(.35, fract(sin(floor(vSgY * (14.0 + sgK * 30.0)) * 78.2 + vSgI) * 43758.5));
      totalEmissiveRadiance += mix(vec3(.5, .55, .9), vec3(1.0, .45, .15), step(.7, sgK)) * sgB * .35 * (1.0 - vSgY * .5);`);
  };
  const kinds = [0, 1, 2, 3];
  const near = kinds.map(k => lathe(spireProfile(R, k), 20)), far = kinds.map(k => lathe(spireProfile(R, k), 7));
  const towers = [];
  const core = new THREE.Vector3(0, 0, -2600);
  for (let i = 0; i < 1500; i++){
    const z = -rr(500, 5200), x = rr(-1, 1) * (500 + (-z) * .75);
    const dc = Math.hypot(x - core.x, (z - core.z) * .8);
    const h = rr(.25, 1) ** 2 * 260 + 60 + 380 * Math.exp(-dc / 700) * rr(.5, 1.1);
    const w = h * rr(.05, .11);
    towers.push({x, z, h, w, k:R() * 4 | 0, d:Math.hypot(x, z + 500)});
  }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  for (const lvl of [0, 1]) for (const k of kinds){
    const set = towers.filter(t => t.k === k && (lvl === 0 ? t.d < 1600 : t.d >= 1600));
    if (!set.length) continue;
    const im = new THREE.InstancedMesh(lvl === 0 ? near[k] : far[k], towerMat, set.length);
    set.forEach((t, i) => { q.setFromAxisAngle(up, rr(0, 6.28)); m4.compose(new THREE.Vector3(t.x, 0, t.z), q, new THREE.Vector3(t.w, t.h, t.w)); im.setMatrixAt(i, m4); });
    im.computeBoundingSphere(); group.add(im);
  }
  // pinpoint lights on the towers, and the embers deep among them
  const NP = 9000, pp = new Float32Array(NP * 3), pc = new Float32Array(NP * 3), ps = new Float32Array(NP);
  for (let i = 0; i < NP; i++){
    const t = towers[R() * towers.length | 0], y = rr(.03, .95), prof = spireProfile(R, t.k), r = prof[Math.min(prof.length - 1, 1 + (y * 34 | 0))][0] * t.w * 1.02, a = rr(0, 6.28);
    pp[i * 3] = t.x + Math.cos(a) * r; pp[i * 3 + 1] = y * t.h; pp[i * 3 + 2] = t.z + Math.sin(a) * r;
    const c = R(); const col = c < .62 ? [.8, .85, 1.3] : c < .8 ? [1.6, .25, .12] : [1.6, .8, .3];
    const k = rr(.8, 2.2); pc[i * 3] = col[0] * k; pc[i * 3 + 1] = col[1] * k; pc[i * 3 + 2] = col[2] * k; ps[i] = rr(1.4, 3.2);
  }
  const pgeo = new THREE.BufferGeometry(); pgeo.setAttribute('position', new THREE.BufferAttribute(pp, 3)); pgeo.setAttribute('color', new THREE.BufferAttribute(pc, 3)); pgeo.setAttribute('aSize', new THREE.BufferAttribute(ps, 1));
  const pmat = new THREE.ShaderMaterial({uniforms:{uTime:{value:0}, uDpr:{value:1}},
    vertexShader:'attribute float aSize; uniform float uTime, uDpr; varying vec3 vC; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); float tw = .65 + .35 * sin(uTime * (1.0 + fract(position.x * .13) * 3.0) + position.y); vC = color * tw; gl_PointSize = aSize * uDpr * clamp(900.0 / -mv.z, .6, 1.6); gl_Position = projectionMatrix * mv; }',
    fragmentShader:'varying vec3 vC; void main(){ vec2 d = gl_PointCoord - .5; float a = smoothstep(.5, .1, length(d)); gl_FragColor = vec4(vC * a, 1.0); }',
    vertexColors:true, blending:THREE.AdditiveBlending, transparent:true, depthWrite:false});
  const points = new THREE.Points(pgeo, pmat); points.frustumCulled = false; group.add(points);
  const NE = 1100, ep = new Float32Array(NE * 3), es = new Float32Array(NE);
  for (let i = 0; i < NE; i++){ const t = towers[R() * towers.length | 0]; ep[i * 3] = t.x + rr(-1, 1) * t.w * 3; ep[i * 3 + 1] = rr(2, 30); ep[i * 3 + 2] = t.z + rr(-1, 1) * t.w * 3; es[i] = rr(20, 70); }
  const egeo = new THREE.BufferGeometry(); egeo.setAttribute('position', new THREE.BufferAttribute(ep, 3)); egeo.setAttribute('aSize', new THREE.BufferAttribute(es, 1));
  const emat = new THREE.ShaderMaterial({uniforms:{map:{value:tex.dot}, uTime:{value:0}, uScale:{value:600}},
    vertexShader:'attribute float aSize; uniform float uTime, uScale; varying float vA; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vA = .55 + .45 * sin(uTime * .9 + position.x * .05 + position.z * .03); gl_PointSize = aSize * uScale / -mv.z; gl_Position = projectionMatrix * mv; }',
    fragmentShader:'uniform sampler2D map; varying float vA; void main(){ float a = texture2D(map, gl_PointCoord).a * vA; gl_FragColor = vec4(vec3(1.0, .4, .1) * a * 2.2, 1.0); }',
    blending:THREE.AdditiveBlending, transparent:true, depthWrite:false});
  const embers = new THREE.Points(egeo, emat); embers.frustumCulled = false; group.add(embers);
  const tall = [...towers].sort((a, b) => b.h - a.h).slice(0, 14);
  return {group, groundMat, pmat, emat, towerMat, tall, near, far, pgeo, egeo};
}

/* ---------- the whole finale ---------- */
export function buildFinale(tex, {reduce = false} = {}){
  const R = seeded(42);
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x07080b, .0035);
  const camera = new THREE.PerspectiveCamera(55, 1, .5, 9000);
  const sky = buildSky(); scene.add(sky.mesh);
  const neb = buildNeb(tex); scene.add(neb.ship);
  const city = buildCity(tex); scene.add(city.group);
  const clouds = buildClouds(tex, 240, new THREE.Box3(new THREE.Vector3(-170, 150, -700), new THREE.Vector3(170, 380, 60)), R);
  scene.add(clouds.mesh);
  const bolts = makeBolts(16, 0xb4c8ff); scene.add(bolts.mesh);
  const arcs = makeBolts(14, 0xc0a8ff); scene.add(arcs.mesh);
  const hemi = new THREE.HemisphereLight(0x3a4458, 0x08060a, .9); scene.add(hemi);
  const key = new THREE.DirectionalLight(0xb8c8ff, .6); key.position.set(-40, 80, 30); scene.add(key, key.target);
  const under = new THREE.PointLight(0xffd8a8, 900, 60, 2); scene.add(under);
  const cityGlow = new THREE.DirectionalLight(0xff7a3a, 0); cityGlow.position.set(0, -1, -2); scene.add(cityGlow, cityGlow.target);
  const st = {t:0, flash:0, nextBolt:.6, nextArc:0, shake:new THREE.Vector3()};
  const shipPos = new THREE.Vector3(0, 255, 40), camPos = new THREE.Vector3(), look = new THREE.Vector3();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  function lightning(){
    // a fork somewhere in the cloud ahead and around the ship
    const a = shipPos.clone().add(V(rand(-120, 120), rand(60, 130), rand(-260, -40)));
    const b = a.clone().add(V(rand(-60, 60), -rand(120, 220), rand(-40, 40)));
    bolts.add(a, b, {width:reduce ? .9 : 1.4, life:reduce ? .9 : .32, rough:.25, branches:3, soft:reduce});
    st.flash = reduce ? .5 : 1; clouds.U.uFlashPos.value.copy(a.clone().lerp(b, .4));
  }
  function arc(){
    // energy crawling between the tips of the tallest towers
    const t1 = city.tall[R() * city.tall.length | 0], t2 = city.tall[R() * city.tall.length | 0];
    const a = V(t1.x, t1.h * .97, t1.z);
    const b = t1 === t2 || Math.hypot(t1.x - t2.x, t1.z - t2.z) > 900 ? a.clone().add(V(rand(-60, 60), rand(40, 120), rand(-60, 60))) : V(t2.x, t2.h * .97, t2.z);
    arcs.add(a, b, {width:reduce ? 2 : 3, life:reduce ? 1.6 : rand(.5, 1.1), rough:.3, branches:2, regen:reduce ? 0 : .07, soft:reduce});
  }

  function update(dt){
    st.t += dt; const t = st.t;
    sky.U.uTime.value = t; clouds.U.uTime.value = t; city.groundMat.uniforms.uTime.value = t; city.pmat.uniforms.uTime.value = t; city.emat.uniforms.uTime.value = t; neb.swayU.uTime.value = t;
    // the ship's flight: through the storm wall level, then out, down a little toward the city
    const speed = t < BREAK_END ? 105 : 70;
    shipPos.z -= speed * dt;
    const cityK = smooth(clamp((t - STORM_END) / (BREAK_END - STORM_END), 0, 1));
    shipPos.y = 255 - 40 * smooth(clamp((t - STORM_END) / 6, 0, 1));
    // the hull shudders in the storm
    const storm = 1 - cityK, sh = reduce ? 0 : storm;
    neb.ship.position.copy(shipPos).add(V(Math.sin(t * 13) * .25 * sh, Math.sin(t * 17.3) * .35 * sh, 0));
    neb.ship.rotation.set(Math.sin(t * 1.1) * .03 + Math.sin(t * 11) * .015 * sh, 0, Math.sin(t * .8) * .06 + Math.sin(t * 9.7) * .02 * sh - .05);
    // the camera: low and off the port bow looking back along the hull, then pulling out over the city
    const c0 = V(-26, -7, -38), c1 = V(-14, 22, 70);
    const k = smooth(clamp((t - 4.8) / 5.5, 0, 1));
    camPos.copy(shipPos).add(c0.clone().lerp(c1, k));
    if (!reduce) camPos.add(V(Math.sin(t * 21) * .35, Math.sin(t * 17) * .3, 0).multiplyScalar(storm));
    camera.position.copy(camPos);
    look.copy(shipPos).add(V(0, 0, 10)).lerp(shipPos.clone().add(V(0, -120, -900)), k * .85);
    camera.lookAt(look);
    camera.rotateZ(.04 * (1 - k));
    // lightning in the storm; arcs over the city
    st.flash = Math.max(0, st.flash - dt * (reduce ? 1.2 : 5));
    if (t < BREAK_END + .5 && (st.nextBolt -= dt) <= 0){ lightning(); st.nextBolt = reduce ? rand(1.2, 1.8) : rand(.35, .9); }
    if (t > STORM_END - .3 && t < STORM_END + .2 && st.flash < .2) lightning();
    if (t > STORM_END && (st.nextArc -= dt) <= 0){ arc(); st.nextArc = reduce ? rand(.8, 1.4) : rand(.15, .45); }
    clouds.U.uFlash.value = st.flash * 2.2; sky.U.uFlash.value = st.flash * .6 * storm;
    key.intensity = .5 + st.flash * (reduce ? 2 : 6); key.target.position.copy(shipPos); key.position.copy(shipPos).add(V(-40, 80, 30));
    clouds.U.uFade.value = 1 - smooth(clamp((t - STORM_END - .6) / 1.8, 0, 1));
    clouds.U.uGlow.value.setRGB(.12 * cityK, .05 * cityK, .1 * cityK);
    clouds.mesh.visible = clouds.U.uFade.value > .01;
    sky.U.uCity.value = cityK;
    scene.fog.color.setRGB(.028 + .05 * cityK, .03 + .02 * cityK, .045 + .08 * cityK);
    scene.fog.density = .0035 - .0029 * cityK;
    city.groundMat.uniforms.fogColor.value.copy(scene.fog.color); city.groundMat.uniforms.fogDensity.value = scene.fog.density;
    hemi.color.setRGB(.23 + .1 * cityK, .27 - .05 * cityK, .35 + .1 * cityK); hemi.intensity = .9;
    cityGlow.intensity = 1.2 * cityK; cityGlow.target.position.copy(shipPos); cityGlow.position.copy(shipPos).add(V(0, -50, -100));
    under.position.copy(shipPos).add(V(0, -6, 0));
    bolts.update(dt, camera); arcs.update(dt, camera);
    neb.pads.forEach((p, i) => p.glow.material.opacity = .45 + .1 * Math.sin(t * 9 + i));
  }
  function size(w, h){ camera.aspect = w / h; camera.updateProjectionMatrix(); city.pmat.uniforms.uDpr.value = Math.min(devicePixelRatio || 1, 1.25); city.emat.uniforms.uScale.value = h * .7; }
  return {
    scene, camera, update, size, st,
    get phase(){ return st.t < STORM_END ? 'storm' : st.t < BREAK_END ? 'break' : 'city'; },
    jump(t){ while (st.t < t) update(1 / 30); },
    dispose(){ clouds.dispose(); bolts.dispose(); arcs.dispose(); neb.glowTex.dispose(); },
  };
}
