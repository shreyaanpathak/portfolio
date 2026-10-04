/* THE NEBUCHADNEZZAR'S MAIN DECK, built in code for the siege (siege.js runs the fight; this only builds and animates).
   The look follows the film's set: a dark ribbed steel hull, a dense tower of old CRTs in the middle of a round
   grated deck, black jack-in chairs around it half buried in cable, and a forest of thin cables hanging from the
   ceiling and converging on the tower. Lit only by clusters of fluorescent tubes, the screens and a red klaxon.
   Everything is PBR (Poly Haven CC0 albedo, normal and roughness maps, see siege.js), with ambient occlusion
   baked into vertex colours and no shadow maps, so it stays fast on a laptop GPU.
   buildShip(tex, {reduce}) -> {group, lights, breaches, controls, emp, update(dt, t), ...} */
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {clamp, screenMaterial, glyphAtlas} from './siege-fx.js';

// a seeded random, so the ship is the same ship every time
function seeded(seed){ return () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
let R = seeded(1999);
const rr = (a, b) => a + R() * (b - a);
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/* ---------- the hull: a boxy superellipse, wide in the middle, narrowing to the cockpit ---------- */
export const HULL = {z0:-7, z1:6.5, front:-6.6, stack:new THREE.Vector3(0, 0, -.4), disc:3.0};
const W = z => 3.4 - 1.05 * sstep(-3.4, -7, z) - .5 * sstep(4.6, 6.5, z);
const H = z => 3.5 - .55 * sstep(-3.4, -7, z) - .2 * sstep(4.6, 6.5, z);
function prof(s, z){   // s from 0 (port floor) over the crown to 1 (starboard floor)
  const th = Math.PI * (1 - s), c = Math.cos(th), sn = Math.sin(th), e = 2 / 3.2;
  return [W(z) * Math.sign(c) * Math.pow(Math.abs(c), e), H(z) * Math.pow(Math.abs(sn), e)];
}
function inward(s, z){
  const a = prof(Math.max(0, s - .003), z), b = prof(Math.min(1, s + .003), z);
  const tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1;
  return [ty / l, -tx / l];
}
// a point on the inside of the hull, `off` metres in from the plating
export function hullPoint(s, z, off = 0){ const [x, y] = prof(s, z), [nx, ny] = inward(s, z); return new THREE.Vector3(x + nx * off, y + ny * off, z); }
export function hullIn(s, z){ const [nx, ny] = inward(s, z); return new THREE.Vector3(nx, ny, 0); }

/* ---------- small geometry helpers ---------- */
// a padded cushion: a rounded box whose top swells like stuffed leather
function pad(w, h, d, bulge = .02, r = .03){
  const g = new RoundedBoxGeometry(w, h, d, 4, Math.min(r, h / 2 - .002, w / 2 - .002, d / 2 - .002)), p = g.attributes.position;
  for (let i = 0; i < p.count; i++){
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (y > 0) p.setY(i, y + bulge * Math.max(0, 1 - (2 * x / w) ** 2) * Math.max(0, 1 - (2 * z / d) ** 2) * (y / (h / 2)));
  }
  g.computeVertexNormals(); return g;
}
const box = (w, h, d, r = .01, seg = 2) => new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2 - .001, h / 2 - .001, d / 2 - .001));
const lathe = (pts, seg = 48) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg);
function place(g, x, y, z, rx = 0, ry = 0, rz = 0, s = 1){
  const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(s, s, s));
  return g.applyMatrix4(m);
}
// every geometry merged needs the same attributes: position, normal, uv, color (baked occlusion)
function norm(g, ao = 1){
  if (g.index) g = g.toNonIndexed();
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  if (!g.attributes.color){
    const n = g.attributes.position.count, c = new Float32Array(n * 3);
    for (let i = 0; i < n; i++){ const a = typeof ao === 'function' ? ao(g.attributes.position.getX(i), g.attributes.position.getY(i), g.attributes.position.getZ(i)) : ao; c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = a; }
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  }
  return g;
}
function merged(list){ const g = mergeGeometries(list.map(x => norm(x))); list.forEach(x => x.dispose()); return g; }
// world-space occlusion: dark near the floor, the walls and under the cable mass
function aoAt(x, y, z){
  const wall = W(z) - Math.abs(x), floor = clamp(y / .7, 0, 1);
  return clamp(.42 + .58 * floor, 0, 1) * (.6 + .4 * clamp(wall / 1.2, 0, 1)) * (y > 2.7 ? .7 : 1);
}
// scale a geometry's uvs so a texture repeats every `tile` metres
function uvScale(g, su, sv = su){ const uv = g.attributes.uv; if (!uv) return g; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv); return g; }
// box-project uvs from world position, for parts whose own uvs don't suit a tiled texture
function boxUV(g, tile = 1){
  g = g.index ? g.toNonIndexed() : g;
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++){
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    const [u, v] = ax > ay && ax > az ? [p.getZ(i), p.getY(i)] : ay > az ? [p.getX(i), p.getZ(i)] : [p.getX(i), p.getY(i)];
    uv[i * 2] = u / tile; uv[i * 2 + 1] = v / tile;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
}

/* ---------- materials ---------- */
function materials(tex){
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const M = {
    hull:std({map:tex.hullDiff, normalMap:tex.hullNor, roughnessMap:tex.hullRough, color:0x9aa0a4, metalness:.7, roughness:1, vertexColors:true, normalScale:new THREE.Vector2(1.3, 1.3)}),
    rib:std({map:tex.rustDiff, normalMap:tex.rustNor, roughnessMap:tex.rustRough, color:0x55524e, metalness:.65, roughness:1, vertexColors:true}),
    pipe:std({map:tex.rustDiff, normalMap:tex.rustNor, roughnessMap:tex.rustRough, color:0x6a625a, metalness:.6, roughness:1, vertexColors:true}),
    tread:std({map:tex.treadDiff, normalMap:tex.treadNor, roughnessMap:tex.treadRough, color:0x5d5550, metalness:.75, roughness:1}),
    grate:std({map:tex.grateDiff, normalMap:tex.grateNor, color:0xb08a72, metalness:.7, roughness:.62, alphaTest:.5, side:THREE.DoubleSide}),
    dark:std({map:tex.rustDiff, normalMap:tex.rustNor, color:0x2a2622, metalness:.5, roughness:.8, vertexColors:true}),
    box:std({map:tex.consoleDiff, normalMap:tex.consoleNor, roughnessMap:tex.consoleRough, color:0x4a4d4c, metalness:.55, roughness:1, vertexColors:true}),
    crt:std({map:tex.consoleDiff, normalMap:tex.consoleNor, roughnessMap:tex.consoleRough, color:0x3c3f40, metalness:.25, roughness:1, vertexColors:true}),
    leather:std({map:tex.leatherDiff, normalMap:tex.leatherNor, roughnessMap:tex.leatherRough, color:0x3a3634, metalness:0, roughness:.85, vertexColors:true, normalScale:new THREE.Vector2(1.4, 1.4)}),
    chrome:std({color:0x5a5f63, metalness:1, roughness:.42, vertexColors:true, normalMap:tex.rustNor, normalScale:new THREE.Vector2(.25, .25)}),
    rubber:std({color:0x111213, metalness:0, roughness:.6, normalMap:tex.cableNor, vertexColors:true}),
    shutter:std({map:tex.shutterDiff, normalMap:tex.shutterNor, roughnessMap:tex.shutterRough, color:0x8d8f90, metalness:.6, roughness:1, vertexColors:true}),
    cable:std({color:0xffffff, vertexColors:true, metalness:.05, roughness:.48, normalMap:tex.cableNor, normalScale:new THREE.Vector2(.5, .5)}),
    conduit:std({color:0x3a3b3c, vertexColors:true, metalness:.3, roughness:.42, normalMap:tex.conduitNor, normalScale:new THREE.Vector2(1.6, 1.6)}),
    copper:std({map:tex.rustDiff, color:0xd08a58, metalness:.9, roughness:.48, normalMap:tex.rustNor, normalScale:new THREE.Vector2(.6, .6), emissive:0x3a8cff, emissiveIntensity:0, envMapIntensity:.35}),
    ceramic:std({color:0x9c968a, metalness:0, roughness:.35, map:tex.hullDiff}),
    tunnel:std({map:tex.wallDiff, color:0x3a3f44, metalness:0, roughness:.95}),
  };
  return M;
}
// grime streaks over the hull plating, darkest low down and under the cable mass
function grime(m, tex, scale = .45){
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    prev && prev.call(m, sh, r);
    sh.uniforms.uGrime = {value:tex.grime};
    sh.vertexShader = 'varying vec3 vSgG;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vSgG = (modelMatrix * vec4(position, 1.0)).xyz;');
    sh.fragmentShader = 'uniform sampler2D uGrime; varying vec3 vSgG;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      float sgGA = texture2D(uGrime, vec2(vSgG.z * ${scale.toFixed(3)} + vSgG.x * .21, vSgG.y * ${(scale * .55).toFixed(3)})).a;
      diffuseColor.rgb *= 1.0 - sgGA * .75;`);
  };
  m.customProgramCacheKey = () => 'grime' + scale + (prev ? 'd' : '');
}

/* ---------- the hull skin, with dents and tears driven by uniforms ---------- */
const NH = 12;   // hole slots: portholes and breaches
function hullDamage(m, U){
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = `uniform vec4 uHole[${NH}]; uniform vec4 uHoleD[${NH}]; varying vec3 vSgW; varying vec3 vSgP;\n` + sh.vertexShader
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        vec3 sgP = (modelMatrix * vec4(position, 1.0)).xyz;
        vec3 sgIn = normalize(vec3(-sgP.x, 1.75 - sgP.y, 0.0) + 1e-4);
        float sgPush = 0.0; vec3 sgGrad = vec3(0.0);
        for (int i = 0; i < ${NH}; i++){
          vec4 h = uHole[i], d = uHoleD[i];
          if (d.x + d.z <= 0.0) continue;
          vec3 dv = sgP - h.xyz; float r = length(dv) + 1e-4, R = h.w * 2.4, q = clamp(r / R, 0.0, 1.0);
          sgPush += d.x * (1.0 - q * q * (3.0 - 2.0 * q));   // the crater the blows leave
          sgGrad += d.x * (-6.0 * q * (1.0 - q) / R) * dv / r;
          sgPush += d.y * d.z * .3 * (1.0 - smoothstep(h.w * .85, h.w * 1.6, r));   // torn plating bent in round the hole
        }
        objectNormal = normalize(objectNormal - (sgGrad - dot(sgGrad, objectNormal) * objectNormal));`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed += sgIn * sgPush; vSgW = sgP + sgIn * sgPush; vSgP = sgP;');
    sh.fragmentShader = `uniform vec4 uHole[${NH}]; uniform vec4 uHoleD[${NH}]; varying vec3 vSgW; varying vec3 vSgP;\n` + sh.fragmentShader
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        float sgHeat = 0.0;
        for (int i = 0; i < ${NH}; i++){
          vec4 h = uHole[i], d = uHoleD[i];
          if (d.z <= 0.0) continue;
          vec3 dv = vSgP - h.xyz; float r = length(dv);
          float a = atan(dv.y + dv.x, dv.z);
          float jag = d.y * (.22 * sin(a * 7.0 + h.x * 3.1) + .13 * sin(a * 13.0 + h.z * 5.3) + .08 * sin(a * 29.0 + h.y * 2.0));
          float rr = h.w * d.z * (1.0 + jag);
          if (r < rr) discard;
          sgHeat += d.w * (1.0 - smoothstep(rr, rr * 1.3 + .04, r));
        }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(1.0, .3, .05) * sgHeat * 5.0;');
  };
  m.customProgramCacheKey = () => 'sghull';
}

function buildSkin(){
  const S = 132, Z = 150, pos = [], uv = [], col = [], idx = [];
  const ribs = ribZs();
  for (let j = 0; j <= Z; j++){
    const z = HULL.z0 + (HULL.z1 - HULL.z0) * j / Z;
    let arc = 0, prev = null;
    const dr = Math.min(...ribs.map(r => Math.abs(r - z)));
    for (let i = 0; i <= S; i++){
      const s = i / S, [x, y] = prof(s, z);
      if (prev) arc += Math.hypot(x - prev[0], y - prev[1]); prev = [x, y];
      pos.push(x, y, z); uv.push(arc / 1.6, z / 1.6);
      let ao = (.45 + .55 * clamp(y / .9, 0, 1)) * (y > H(z) - .7 ? .55 + .45 * clamp((H(z) - y) / .7, 0, 1) : 1) * (.62 + .38 * sstep(0, .3, dr));
      ao *= .85 + .15 * Math.sin(z * 1.7 + s * 9) * Math.sin(z * .6 - s * 4);
      col.push(ao, ao, ao);
    }
  }
  for (let j = 0; j < Z; j++) for (let i = 0; i < S; i++){ const a = j * (S + 1) + i, b = a + 1, c = a + S + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals();
  // the normals must face into the ship
  const n = g.attributes.normal, mid = (S / 2 | 0) + (Z / 2 | 0) * (S + 1);
  if (n.getY(mid) > 0){ for (let k = 0; k < idx.length; k += 3){ const t = idx[k]; idx[k] = idx[k + 1]; idx[k + 1] = t; } g.setIndex(idx); g.computeVertexNormals(); }
  return g;
}
function ribZs(){ const out = []; for (let z = -6.3; z < 6.2; z += .95) out.push(+z.toFixed(3)); return out; }

// sweep a closed 2D section (a, b) along the hull profile at z: a runs inward from the plating, b along the ship
function sweepRib(z, sec, s0 = .005, s1 = .995, steps = 110){
  const pos = [], nor = [], col = [], uv = [];
  const P = [], N = [];
  for (let i = 0; i <= steps; i++){ const s = s0 + (s1 - s0) * i / steps; const [x, y] = prof(s, z), [nx, ny] = inward(s, z); P.push([x, y]); N.push([nx, ny]); }
  for (let e = 0; e < sec.length; e++){
    const A = sec[e], B = sec[(e + 1) % sec.length];
    let ea = B[0] - A[0], eb = B[1] - A[1]; const el = Math.hypot(ea, eb); const na = eb / el, nb = -ea / el;   // the edge's outward normal in (a, b)
    if (A[0] < .001 && B[0] < .001) continue;   // the face against the plating is never seen
    for (let i = 0; i < steps; i++){
      const quad = [[i, A], [i + 1, A], [i, B], [i + 1, A], [i + 1, B], [i, B]];
      for (const [k, Q] of quad){
        const [x, y] = P[k], [nx, ny] = N[k];
        pos.push(x + nx * Q[0], y + ny * Q[0], z + Q[1]);
        nor.push(nx * na, ny * na, nb);
        const ao = (.35 + .65 * clamp(Q[0] / .16, 0, 1)) * (.5 + .5 * clamp(y / 1, 0, 1));
        col.push(ao, ao, ao); uv.push(k / steps * 7, (Q[0] + Q[1]) * 3);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}
// a T-section frame with chamfered edges
const RIB = [[0, -.035], [.125, -.035], [.125, -.068], [.14, -.075], [.17, -.075], [.178, -.067], [.178, .067], [.17, .075], [.14, .075], [.125, .068], [.125, .035], [0, .035]];

/* ---------- cables: hundreds of tubes merged into two meshes, swaying when the hull is struck ---------- */
function cableSet(){
  const list = [];
  return {
    list,
    add(pts, r, tint, {sway = null, segs = null, radial = 6, conduit = false, ao = null} = {}){
      const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
      const len = curve.getLength(), ts = segs || Math.max(12, Math.min(220, len * 16 | 0));
      const g = new THREE.TubeGeometry(curve, ts, r, radial, false);
      const n = g.attributes.position.count, c = new Float32Array(n * 3), sw = new Float32Array(n), uv = g.attributes.uv;
      for (let i = 0; i < n; i++){
        const t = uv.getX(i), y = g.attributes.position.getY(i);
        const a = ao ? ao(t, y) : (.4 + .6 * clamp((3.3 - y) / 1.2, 0, 1));
        c[i * 3] = tint[0] * a; c[i * 3 + 1] = tint[1] * a; c[i * 3 + 2] = tint[2] * a;
        sw[i] = sway ? sway(t) : Math.sin(Math.PI * t);
        uv.setX(i, t * len / (conduit ? .5 : .35));
      }
      g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('aSway', new THREE.BufferAttribute(sw, 1));
      (conduit ? (this.cd ??= []) : list).push(g.toNonIndexed());
      g.dispose();
    },
  };
}
// the sway: the free middle of every cable swings a little, much more just after a blow to the hull
function cableSway(m, U){
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = 'attribute float aSway; uniform float uTime, uSwing;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec3 sgP = (modelMatrix * vec4(position, 1.0)).xyz;
      transformed += aSway * (.012 + .05 * uSwing) * vec3(sin(uTime * 1.3 + sgP.z * 1.1 + sgP.x * .7), .25 * sin(uTime * 2.1 + sgP.x * 2.0), cos(uTime * 1.1 + sgP.x * 1.3 + sgP.z * .5));`);
  };
  m.customProgramCacheKey = () => 'sgsway';
}
const TINTS = [[.03, .03, .032], [.04, .039, .038], [.022, .022, .025], [.1, .1, .105], [.15, .155, .16], [.3, .31, .32], [.2, .04, .03], [.22, .18, .06], [.07, .09, .13], [.07, .07, .06]];
const tint = () => { const r = R(); return TINTS[r < .6 ? (R() * 3 | 0) : r < .82 ? 3 + (R() * 2 | 0) : r < .9 ? 5 : 6 + (R() * 4 | 0)]; };

/* ---------- the parts ---------- */
function buildFloor(M, tex){
  const group = new THREE.Group(), C = HULL.stack, Rd = HULL.disc;
  // tread plating everywhere but the round grated deck
  const sh = new THREE.Shape(); const zs = []; for (let z = HULL.front; z <= 6.3; z += .25) zs.push(z);
  zs.forEach((z, i) => i ? sh.lineTo(-W(z) - .02, -z) : sh.moveTo(-W(z) - .02, -z));
  [...zs].reverse().forEach(z => sh.lineTo(W(z) + .02, -z));
  const hole = new THREE.Path(); hole.absarc(C.x, -C.z, Rd + .05, 0, Math.PI * 2, true); sh.holes.push(hole);
  const fg = new THREE.ShapeGeometry(sh, 64); fg.rotateX(-Math.PI / 2); uvScale(fg, 1 / 1.2);
  const floor = new THREE.Mesh(fg, M.tread); group.add(floor);
  // the grating, and what you see through it: the pit with its beams, pipes and a faint glow
  const gg = new THREE.CircleGeometry(Rd, 128); gg.rotateX(-Math.PI / 2); gg.translate(C.x, 0, C.z);
  const uv = gg.attributes.uv, p = gg.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / .4, p.getZ(i) / .4);
  const grate = new THREE.Mesh(gg, M.grate); group.add(grate);
  const parts = [];
  parts.push(place(lathe([[Rd - .02, -.45], [Rd, -.45], [Rd, -.03], [Rd + .03, 0], [Rd + .14, 0], [Rd + .16, .02], [Rd + .16, .035], [Rd + .14, .045], [Rd + .02, .045], [Rd - .02, .02], [Rd - .03, -.45]].map(([r, y]) => [r, y]), 160), C.x, 0, C.z));
  [1.05, 2.05].forEach(r => parts.push(place(lathe([[r - .035, -.02], [r - .03, .008], [r + .03, .008], [r + .035, -.02]], 128), C.x, 0, C.z)));
  for (let k = 0; k < 16; k++){   // radial bearers on top of the grating
    const a = k / 16 * Math.PI * 2, g = box(.05, .022, Rd - 1.0, .006, 1); g.translate(0, .004, (Rd + 1.0) / 2 - .02); g.rotateY(a); g.translate(C.x, 0, C.z); parts.push(g);
  }
  for (let k = 0; k < 8; k++){   // I-beams under it
    const a = (k + .5) / 8 * Math.PI * 2, g = box(.08, .2, Rd - .2, .01, 1); g.translate(0, -.12, (Rd - .2) / 2 + .1); g.rotateY(a); g.translate(C.x, 0, C.z); parts.push(g);
  }
  const pit = new THREE.Mesh(merged(parts.map(g => boxUV(g, .8))), M.rib); group.add(pit);
  const bottom = new THREE.CircleGeometry(Rd, 64); bottom.rotateX(-Math.PI / 2); bottom.translate(C.x, -.44, C.z); uvScale(bottom, 3);
  group.add(new THREE.Mesh(norm(bottom, .35), M.dark));
  return {group, grate};
}

// the tower of monitors in the middle of the deck, on a tangle of brackets and boxes
function buildStack(M, atlas){
  const C = HULL.stack, group = new THREE.Group(), boxes = [], frame = [];
  boxes.push(place(box(1.45, .28, 1.05, .03, 3), C.x, .14, C.z));
  const posts = [[-.62, -.42], [.62, -.42], [-.62, .42], [.62, .42], [0, -.5], [-.3, .5], [.35, .5]];
  posts.forEach(([x, z]) => frame.push(place(new THREE.CylinderGeometry(.035, .04, 2.75, 16), C.x + x, 1.62, C.z + z)));
  for (const y of [.95, 1.55, 2.15, 2.65]){   // cross bars
    frame.push(place(box(1.36, .05, .05, .012), C.x, y, C.z + .44), place(box(1.36, .05, .05, .012), C.x, y, C.z - .44));
    frame.push(place(box(.05, .05, .9, .012), C.x - .62, y, C.z), place(box(.05, .05, .9, .012), C.x + .62, y, C.z));
  }
  // electronics boxes packed into the frame
  for (let i = 0; i < 26; i++){
    const w = rr(.18, .5), h = rr(.12, .4), d = rr(.18, .5);
    boxes.push(place(box(w, h, d, .015, 2), C.x + rr(-.45, .45), rr(.4, 2.6), C.z + rr(-.3, .3), 0, rr(-.3, .3), 0));
  }
  // monitors: most face the room toward the camera, some to the sides and back
  const crts = [];
  const ring = (n, y0, y1, a0, a1, r0, r1) => { for (let i = 0; i < n; i++){ const a = a0 + (a1 - a0) * (i + rr(.1, .9)) / n, y = rr(y0, y1), r = rr(r0, r1); crts.push({x:C.x + Math.sin(a) * r, y, z:C.z + Math.cos(a) * r, yaw:a + rr(-.35, .35), pitch:rr(-.18, .12), s:rr(.78, 1.2)}); } };
  ring(5, .75, 1.05, -1.0, 1.0, .72, .82);
  ring(6, 1.25, 1.65, -1.2, 1.2, .74, .86);
  ring(5, 1.85, 2.2, -1.0, 1.0, .7, .82);
  ring(3, 2.4, 2.65, -.7, .7, .62, .72);
  ring(4, .9, 2.2, 1.5, 2.2, .7, .8); ring(4, .9, 2.2, -2.2, -1.5, .7, .8);
  ring(4, 1.0, 2.2, 2.6, 3.7, .68, .78);
  // housing: a deep bezel and a tapered tube behind it
  const bez = box(.44, .37, .1, .03, 3); bez.translate(0, 0, -.05);
  const back = box(.36, .3, .34, .05, 3), bp = back.attributes.position;
  for (let i = 0; i < bp.count; i++){ const z = bp.getZ(i), k = 1 - .38 * clamp((-z + .05) / .22, 0, 1); bp.setX(i, bp.getX(i) * k); bp.setY(i, bp.getY(i) * k); }
  back.computeVertexNormals(); back.translate(0, -.01, -.26);
  const rim = [[.37, .018, 0, .142], [.37, .018, 0, -.142], [.018, .3, .176, 0], [.018, .3, -.176, 0]].map(([w, h, x, y]) => { const g = box(w, h, .022, .006, 1); g.translate(x, y, .006); return boxUV(g, .5); });
  const housing = merged([boxUV(bez, .5), boxUV(back, .5), ...rim]);
  const hm = new THREE.InstancedMesh(housing, M.crt, crts.length);
  const sg = new THREE.PlaneGeometry(.335, .265, 14, 12), sp = sg.attributes.position;
  for (let i = 0; i < sp.count; i++){ const x = sp.getX(i) / .1675, y = sp.getY(i) / .1325; sp.setZ(i, .016 * (1 - x * x * .6) * (1 - y * y * .6)); }
  sg.computeVertexNormals(); sg.translate(0, 0, .002);
  const scr = new Float32Array(crts.length * 3);
  const sm = new THREE.InstancedMesh(sg, screenMaterial(atlas), crts.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  crts.forEach((c, i) => {
    q.setFromEuler(e.set(c.pitch, c.yaw, rr(-.05, .05), 'YXZ')); m4.compose(new THREE.Vector3(c.x, c.y, c.z), q, new THREE.Vector3(c.s, c.s, c.s));
    hm.setMatrixAt(i, m4); sm.setMatrixAt(i, m4);
    scr[i * 3] = R(); scr[i * 3 + 1] = R() < .14 ? 1 : 0; scr[i * 3 + 2] = rr(1.4, 2.6);
    c.matrix = m4.clone();
  });
  sg.setAttribute('aScr', new THREE.InstancedBufferAttribute(scr, 3));
  hm.instanceMatrix.needsUpdate = sm.instanceMatrix.needsUpdate = true;
  hm.computeBoundingSphere(); sm.computeBoundingSphere();
  group.add(new THREE.Mesh(merged(boxes.map(g => boxUV(g, .6))).applyMatrix4(new THREE.Matrix4()), M.box), new THREE.Mesh(merged(frame), M.chrome), hm, sm);
  // little status lamps scattered over the boxes
  const lampN = 70, lamps = new THREE.InstancedMesh(new THREE.SphereGeometry(.009, 8, 6), new THREE.MeshBasicMaterial({color:0xffffff, toneMapped:false}), lampN);
  const lcol = [[3, .4, .2], [.4, 3, .8], [3, 2, .4], [.6, 1.4, 3]];
  for (let i = 0; i < lampN; i++){
    const a = rr(-1.2, 1.2), y = rr(.35, 2.6);
    m4.makeTranslation(C.x + Math.sin(a) * rr(.5, .68), y, C.z + Math.cos(a) * rr(.45, .62)); lamps.setMatrixAt(i, m4);
    const c = lcol[R() * 4 | 0]; lamps.setColorAt(i, new THREE.Color(c[0], c[1], c[2]));
  }
  group.add(lamps);
  return {group, screens:sm, scr, crts, lamps};
}

// a jack-in chair: pedestal, reclined leather pads, a split headrest with the spike behind it
function chairParts(){
  const leather = [], metal = [], rubber = [];
  metal.push(lathe([[.0, 0], [.3, 0], [.31, .02], [.3, .04], [.14, .07], [.085, .11], [.075, .4], [.1, .43], [.11, .5], [0, .5]], 40));
  metal.push(place(box(.5, .06, .5, .02), 0, .52, 0));
  const back = 37 * Math.PI / 180, leg = -20 * Math.PI / 180;
  leather.push(place(pad(.52, .11, .5, .03), 0, .6, 0));
  const bk = pad(.52, .11, .72, .035); bk.translate(0, 0, -.36); bk.rotateX(-back); bk.translate(0, .62, -.22); leather.push(bk);
  const bkF = box(.56, .05, .74, .015); bkF.translate(0, -.07, -.37); bkF.rotateX(-back); bkF.translate(0, .62, -.22); metal.push(bkF);
  const lg = pad(.46, .1, .6, .025); lg.translate(0, 0, .3); lg.rotateX(-leg); lg.translate(0, .6, .25); leather.push(lg);
  const lgF = box(.5, .05, .62, .015); lgF.translate(0, -.065, .31); lgF.rotateX(-leg); lgF.translate(0, .6, .25); metal.push(lgF);
  const fp = box(.4, .14, .04, .01); fp.translate(0, .06, .62); fp.rotateX(-leg); fp.translate(0, .6, .25); metal.push(fp);
  // headrest: two pads with a gap for the back of the skull, where the spike comes through
  const top = new THREE.Vector3(0, .62 + Math.sin(back) * .72, -.22 - Math.cos(back) * .72);
  [-.085, .085].forEach(x => { const h = pad(.11, .09, .2, .02, .025); h.rotateX(-back); h.translate(x, top.y + .05, top.z - .02); leather.push(h); });
  const hf = box(.32, .04, .26, .012); hf.translate(0, -.06, 0); hf.rotateX(-back); hf.translate(0, top.y + .02, top.z - .02); metal.push(hf);
  // the spike: a housing behind the headrest and the needle aimed at the gap
  const spike = lathe([[0, -.16], [.05, -.16], [.055, -.12], [.045, -.08], [.03, -.06], [.028, .02], [.016, .04], [.012, .1], [.006, .14], [0, .15]], 32);
  spike.rotateX(Math.PI / 2 - back - .2); spike.translate(0, top.y - .02, top.z - .14); metal.push(spike);
  // arms, pistons and side rails
  [-.32, .32].forEach(x => {
    leather.push(place(pad(.09, .065, .42, .012, .02), x, .8, .02));
    metal.push(place(new THREE.CylinderGeometry(.014, .014, .2, 12), x, .7, .12), place(new THREE.CylinderGeometry(.014, .014, .2, 12), x, .7, -.1));
    const rail = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(x * .9, .5, .1), new THREE.Vector3(x * .9, .54, -.2), new THREE.Vector3(x * .95, top.y - .1, top.z + .12)]), 24, .016, 10);
    metal.push(rail);
  });
  metal.push(place(new THREE.CylinderGeometry(.03, .03, .55, 14), 0, .62, -.35, -.9, 0, 0));
  rubber.push(place(new THREE.CylinderGeometry(.045, .045, .3, 14), 0, .48, -.3, -.9, 0, 0));
  rubber.push(place(box(.22, .12, .24, .02), 0, .42, .05));
  return {leather, metal, rubber, spikeAt:new THREE.Vector3(0, top.y - .02 - .14 * Math.sin(back), top.z - .14 * Math.cos(back) - .06), headAt:top};
}
function buildChairs(M){
  const C = HULL.stack, group = new THREE.Group(), p = chairParts();
  const ao = (x, y, z) => .45 + .55 * clamp(y / .8, 0, 1);
  const geos = {leather:mergeGeometries(p.leather.map(g => norm(boxUV(g, .45), ao))), metal:mergeGeometries(p.metal.map(g => norm(boxUV(g, .5), ao))), rubber:mergeGeometries(p.rubber.map(g => norm(boxUV(g, .3), ao)))};
  const spots = [[.75, 2.05], [-.75, 2.05], [1.75, 2.15], [-1.75, 2.15], [2.6, 2.2], [-2.6, 2.2]];
  const inst = Object.fromEntries(Object.entries(geos).map(([k, g]) => [k, new THREE.InstancedMesh(g, M[k === 'metal' ? 'dark' : k], spots.length)]));
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), spikes = [];
  spots.forEach(([a, r], i) => {
    const x = C.x + Math.sin(a) * r, z = C.z + Math.cos(a) * r;
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), a + rr(-.25, .25));   // feet out, head toward the tower
    m4.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(1, 1, 1));
    Object.values(inst).forEach(m => m.setMatrixAt(i, m4));
    spikes.push(p.spikeAt.clone().applyMatrix4(m4));
  });
  Object.values(inst).forEach(m => { m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere(); group.add(m); });
  [...p.leather, ...p.metal, ...p.rubber].forEach(g => g.dispose());
  return {group, spikes};
}

// fluorescent tube fixtures in clusters; each sector has its own light so it can fail on its own
function buildTubes(M, tex){
  const group = new THREE.Group();
  const sectors = [
    {name:'aft', light:[.7, 2.65, 2.9], fx:[[.7, 2.95, 2.9, .2, 0]]},
    {name:'port', light:[-1.7, 2.45, -.1], fx:[[-1.5, 2.75, .3, .5, .08], [-2.05, 2.6, -.5, -.35, -.1], [-1.2, 2.9, -1.1, .15, .05]]},
    {name:'starboard', light:[1.8, 2.45, -.7], fx:[[1.6, 2.7, -.2, -.45, -.06], [2.15, 2.85, -1.2, .3, .1], [1.3, 2.95, .9, .1, 0]]},
    {name:'forward', light:[0, 2.35, -4.9], fx:[[-.55, 2.55, -4.75, .12, .1], [.6, 2.6, -5.1, -.1, -.08]]},
  ];
  const housing = merged([boxUV(box(1.26, .07, .15, .02, 2), .5), place(boxUV(box(1.18, .02, .17, .008, 1), .5), 0, -.04, 0)]);
  const tube = mergeGeometries([place(new THREE.CylinderGeometry(.016, .016, 1.16, 14), -0, -.065, -.04, 0, 0, Math.PI / 2), place(new THREE.CylinderGeometry(.016, .016, 1.16, 14), 0, -.065, .04, 0, 0, Math.PI / 2)]);
  const cone = new THREE.CylinderGeometry(.32, 1.25, 2.4, 40, 1, true); cone.translate(0, -1.2 - .07, 0); cone.scale(1.3, 1, .65);
  const all = [], m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  sectors.forEach(s => { s.fx.forEach(f => all.push(f)); });
  const hm = new THREE.InstancedMesh(housing, M.box, all.length);
  all.forEach((f, i) => { q.setFromEuler(new THREE.Euler(0, f[3], f[4])); m4.compose(new THREE.Vector3(f[0], f[1], f[2]), q, new THREE.Vector3(1, 1, 1)); hm.setMatrixAt(i, m4); });
  group.add(hm);
  const coneMat = () => new THREE.ShaderMaterial({
    uniforms:{uI:{value:1}},
    vertexShader:`varying float vH, vD; varying vec3 vN, vV;
      void main(){
        vH = clamp(-(position.y + .07) / 2.4, 0.0, 1.0);
        vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * mat3(instanceMatrix) * normal); vV = normalize(-mv.xyz); vD = -mv.z;
        gl_Position = projectionMatrix * mv; }`,
    fragmentShader:`uniform float uI; varying float vH, vD; varying vec3 vN, vV;
      void main(){ float f = pow(abs(dot(vN, vV)), 2.0); float a = pow(1.0 - vH, 2.2) * f * uI * .11 * smoothstep(.6, 2.2, vD);
        gl_FragColor = vec4(vec3(.78, .88, 1.0) * a, 1.0); }`,
    blending:THREE.AdditiveBlending, transparent:true, depthWrite:false, side:THREE.DoubleSide,
  });
  sectors.forEach(s => {
    s.mat = new THREE.MeshBasicMaterial({color:new THREE.Color(5.5, 6, 6.4), toneMapped:false});
    s.tubes = new THREE.InstancedMesh(tube, s.mat, s.fx.length);
    s.cmat = coneMat(); s.cones = new THREE.InstancedMesh(cone, s.cmat, s.fx.length); s.cones.renderOrder = 2;
    s.fx.forEach((f, i) => { q.setFromEuler(new THREE.Euler(0, f[3], f[4])); m4.compose(new THREE.Vector3(f[0], f[1], f[2]), q, new THREE.Vector3(1, 1, 1)); s.tubes.setMatrixAt(i, m4); s.cones.setMatrixAt(i, m4); });
    s.tubes.computeBoundingSphere(); s.cones.computeBoundingSphere();
    s.at = new THREE.Vector3(...s.light); s.level = 1; s.mode = 'on';
    group.add(s.tubes, s.cones);
  });
  // three lights, not four: every light costs every pixel, so the aft and forward clusters share one, which
  // stands over whichever end of the deck you're in
  const lights = [0, 1, 2].map(i => { const L = new THREE.PointLight(0xdcecff, 6, 10, 1.6); L.position.copy(sectors[i].at); group.add(L); return L; });
  sectors[0].light = sectors[3].light = lights[0]; sectors[1].light = lights[1]; sectors[2].light = lights[2];
  return {group, sectors, fixtures:all, lights};
}

// the red klaxon above the tower: a rotating beacon throwing a spot round the deck
function buildKlaxon(){
  const group = new THREE.Group(), at = new THREE.Vector3(.55, 3.02, -.75);
  const base = new THREE.Mesh(lathe([[0, 0], [.1, 0], [.1, .05], [.085, .07], [0, .07]], 32), new THREE.MeshStandardMaterial({color:0x222222, metalness:.8, roughness:.4}));
  const dome = new THREE.Mesh(new THREE.SphereGeometry(.085, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({color:0x330000, emissive:0xff1200, emissiveIntensity:3, roughness:.1, transparent:true, opacity:.9}));
  base.rotation.x = Math.PI; dome.rotation.x = Math.PI; base.position.copy(at); dome.position.copy(at).add(new THREE.Vector3(0, -.07, 0));
  const spot = new THREE.SpotLight(0xff1a08, 0, 14, .42, .55, 1.4); spot.position.copy(at).add(new THREE.Vector3(0, -.12, 0));
  const target = new THREE.Object3D(); spot.target = target;
  const rot = new THREE.Group(); rot.position.copy(spot.position);
  const beam = new THREE.CylinderGeometry(.03, .9, 4.2, 32, 1, true); beam.translate(0, -2.1, 0); beam.rotateZ(Math.PI / 2 + .35);
  const bm = new THREE.ShaderMaterial({uniforms:{uI:{value:0}},
    vertexShader:'varying float vH; varying vec3 vN, vV; void main(){ vH = clamp(length(position) / 4.2, 0.0, 1.0); vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader:'uniform float uI; varying float vH; varying vec3 vN, vV; void main(){ float a = pow(1.0 - vH, 2.0) * pow(abs(dot(vN, vV)), 1.6) * uI * .2; gl_FragColor = vec4(vec3(1.0, .08, .02) * a, 1.0); }',
    blending:THREE.AdditiveBlending, transparent:true, depthWrite:false, side:THREE.DoubleSide});
  const b1 = new THREE.Mesh(beam, bm), b2 = new THREE.Mesh(beam, bm); b2.rotation.y = Math.PI; rot.add(b1, b2);
  group.add(base, dome, spot, target, rot);
  return {group, spot, target, rot, dome, beamMat:bm, on:false, a:0};
}

// a porthole frame and glass on the curved wall
function porthole(M, s, z, r = .3){
  const at = hullPoint(s, z, .0), n = hullIn(s, z), g = new THREE.Group();
  const ring = lathe([[r, -.05], [r + .09, -.05], [r + .1, .0], [r + .08, .05], [r + .01, .06], [r, .03]], 64);
  const ringM = new THREE.Mesh(norm(boxUV(ring, .3), .7), M.rib);
  const bolts = new THREE.InstancedMesh(new THREE.SphereGeometry(.014, 10, 6), M.chrome, 12);
  for (let i = 0; i < 12; i++){ const a = i / 12 * Math.PI * 2; bolts.setMatrixAt(i, new THREE.Matrix4().makeTranslation(Math.cos(a) * (r + .055), .055, Math.sin(a) * (r + .055))); }
  const glass = new THREE.Mesh(new THREE.CircleGeometry(r, 48).rotateX(-Math.PI / 2), glassMat());
  glass.position.y = -.02;
  g.add(ringM, bolts, glass);
  g.position.copy(at); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
  return {group:g, glass, at, n, r};
}
const glassMat = () => new THREE.MeshStandardMaterial({color:0x0b1418, metalness:.1, roughness:.38, transparent:true, opacity:.25, envMapIntensity:1, depthWrite:false});   // old, scratched glass: a soft sheen, no hard highlight

// cracks drawn once; shown over a window as it gives
function crackTexture(){
  const cv = document.createElement('canvas'); cv.width = cv.height = 512; const c = cv.getContext('2d');
  c.strokeStyle = 'rgba(220,235,245,.9)'; c.lineCap = 'round';
  const r2 = seeded(7), rnd = (a, b) => a + r2() * (b - a);
  for (let k = 0; k < 22; k++){
    let x = 256 + rnd(-20, 20), y = 256 + rnd(-20, 20), a = k / 22 * Math.PI * 2 + rnd(-.2, .2);
    c.lineWidth = rnd(1, 2.6); c.beginPath(); c.moveTo(x, y);
    for (let s = 0; s < 14; s++){ a += rnd(-.35, .35); x += Math.cos(a) * rnd(10, 26); y += Math.sin(a) * rnd(10, 26); c.lineTo(x, y); }
    c.stroke();
  }
  for (let ring = 1; ring < 5; ring++){ c.lineWidth = 1; c.beginPath(); for (let a = 0; a <= Math.PI * 2; a += .3) c.lineTo(256 + Math.cos(a) * ring * 45 * rnd(.8, 1.2), 256 + Math.sin(a) * ring * 45 * rnd(.8, 1.2)); c.stroke(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// the front bulkhead with the cockpit windows, and the pilot's console under them
function buildCockpit(M, tex){
  const group = new THREE.Group(), z = HULL.front;
  const sh = new THREE.Shape(); const N = 80;
  for (let i = 0; i <= N; i++){ const [x, y] = prof(i / N, z); i ? sh.lineTo(x, y) : sh.moveTo(x, y); }
  sh.closePath();
  const wins = [{x:0, y:1.95, w:1.1, h:.62}, {x:-1.28, y:1.85, w:.85, h:.56}, {x:1.28, y:1.85, w:.85, h:.56}];
  const rr2 = (p, x, y, w, h, r) => { p.moveTo(x - w / 2 + r, y - h / 2); p.lineTo(x + w / 2 - r, y - h / 2); p.quadraticCurveTo(x + w / 2, y - h / 2, x + w / 2, y - h / 2 + r); p.lineTo(x + w / 2, y + h / 2 - r); p.quadraticCurveTo(x + w / 2, y + h / 2, x + w / 2 - r, y + h / 2); p.lineTo(x - w / 2 + r, y + h / 2); p.quadraticCurveTo(x - w / 2, y + h / 2, x - w / 2, y + h / 2 - r); p.lineTo(x - w / 2, y - h / 2 + r); p.quadraticCurveTo(x - w / 2, y - h / 2, x - w / 2 + r, y - h / 2); };
  wins.forEach(w => { const p = new THREE.Path(); rr2(p, w.x, w.y, w.w, w.h, .12); sh.holes.push(p); });
  const bg = new THREE.ExtrudeGeometry(sh, {depth:.14, bevelEnabled:true, bevelSize:.02, bevelThickness:.02, bevelSegments:2, curveSegments:10});
  bg.translate(0, 0, z - .14); uvScale(bg, 1 / 1.6);
  const bulk = new THREE.Mesh(norm(bg, (x, y) => .5 + .5 * clamp(y / 1.5, 0, 1)), M.hull); group.add(bulk);
  const crack = crackTexture(), windows = [];
  wins.forEach((w, i) => {
    const fs = new THREE.Shape(); rr2(fs, w.x, w.y, w.w + .16, w.h + .16, .18);
    const hp = new THREE.Path(); rr2(hp, w.x, w.y, w.w, w.h, .12); fs.holes.push(hp);
    const fg = new THREE.ExtrudeGeometry(fs, {depth:.06, bevelEnabled:true, bevelSize:.015, bevelThickness:.015, bevelSegments:3, curveSegments:10}); fg.translate(0, 0, z + .005);
    group.add(new THREE.Mesh(norm(boxUV(fg, .4), .8), M.rib));
    const gs = new THREE.Shape(); rr2(gs, w.x, w.y, w.w, w.h, .12);
    const glass = new THREE.Mesh(new THREE.ShapeGeometry(gs, 8), glassMat()); glass.position.z = z - .05;
    const cg = new THREE.PlaneGeometry(w.w, w.h); cg.translate(w.x, w.y, 0);
    const cracks = new THREE.Mesh(cg, new THREE.MeshBasicMaterial({map:crack, transparent:true, opacity:0, depthWrite:false, color:0x9fb4c0}));
    cracks.position.z = z - .045;
    group.add(glass, cracks);
    windows.push({glass, cracks, at:new THREE.Vector3(w.x, w.y, z - .05), n:new THREE.Vector3(0, 0, 1), r:Math.min(w.w, w.h) * .5, name:['the centre cockpit glass', 'the port cockpit glass', 'the starboard cockpit glass'][i]});
  });
  // the console: an extruded desk with a sloped top and an upright panel at the back
  const ds = new THREE.Shape([[0, 0], [0, .72], [-.55, .98], [-.6, 1.3], [-.78, 1.3], [-.8, 0]].map(([a, b]) => new THREE.Vector2(a, b)));
  const dg = new THREE.ExtrudeGeometry(ds, {depth:2.7, bevelEnabled:true, bevelSize:.02, bevelThickness:.02, bevelSegments:3, curveSegments:4});
  dg.rotateY(-Math.PI / 2); dg.translate(1.35, 0, -5.0);   // the shape's x becomes z: the front face at z = -5.0, the upright at the back
  const desk = new THREE.Mesh(norm(boxUV(dg, .7), (x, y) => .45 + .55 * clamp(y / .9, 0, 1)), M.box); group.add(desk);
  // the sloped top as a frame for the controls: local y is its normal, local +z runs down toward the pilot
  const top = new THREE.Group(); top.position.set(0, .85, -5.275); top.rotation.x = Math.atan2(.26, .55); group.add(top);
  // dressing: rows of little switches and lamps that do nothing
  const sw = new THREE.InstancedMesh(mergeGeometries([norm(box(.03, .012, .04, .004)), norm(place(new THREE.CylinderGeometry(.004, .004, .045, 8), 0, .025, 0, .4))]), M.chrome, 48);
  const lamp = new THREE.InstancedMesh(new THREE.SphereGeometry(.011, 10, 8), new THREE.MeshBasicMaterial({color:0xffffff, toneMapped:false}), 40);
  let k = 0, l = 0;
  for (const side of [-1, 1]) for (let r = 0; r < 3; r++) for (let c = 0; c < 8; c++){
    if (k >= 48) break;
    const x = side * (1.05 + c * .03) - side * .0, zz = -.2 + r * .09;
    const m = new THREE.Matrix4().compose(new THREE.Vector3(side * (.35 + c * .055) + side * .0, .006, zz + (c % 2) * .01), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1));
    if (Math.abs(side * (.35 + c * .055)) > .55 && Math.abs(side * (.35 + c * .055)) < 1.05) continue;
    sw.setMatrixAt(k++, m);
  }
  sw.count = k; top.add(sw);
  const upZ = y => -5.55 - (y - .98) / .32 * .05 + .012;   // the upright's sloped face
  for (let i = 0; i < 40; i++){ const y = rr(1.03, 1.27); let x = rr(-1.25, 1.25); if (Math.abs(x + .82) < .2 && y > 1.07) x += .45; lamp.setMatrixAt(l, new THREE.Matrix4().makeTranslation(x, y, upZ(y))); lamp.setColorAt(l++, new THREE.Color(...[[3, .3, .1], [.3, 2.6, .6], [3, 1.8, .3]][R() * 3 | 0])); }
  group.add(lamp);
  return {group, windows, top, lamps:lamp};
}

// a small CRT on the upright panel that shows the heading as it is set
function headingScreen(){
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const c = cv.getContext('2d');
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  const draw = (hdg, label, lock) => {
    c.fillStyle = '#020a04'; c.fillRect(0, 0, 256, 128);
    c.fillStyle = lock ? '#b8ffcf' : '#46e07f'; c.font = '600 20px "IBM Plex Mono", monospace'; c.fillText('HDG', 16, 34);
    c.font = '600 46px "IBM Plex Mono", monospace'; c.fillText(String(Math.round(hdg) % 360).padStart(3, '0'), 16, 86);
    c.font = '500 16px "IBM Plex Mono", monospace'; c.fillText(label, 16, 114);
    for (let y = 0; y < 128; y += 3){ c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(0, y, 256, 1); }
    t.needsUpdate = true;
  };
  draw(214, 'LAST CITY', false);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(.3, .15), new THREE.MeshStandardMaterial({color:0x020302, emissive:0xffffff, emissiveMap:t, emissiveIntensity:1.8, roughness:.15}));
  return {mesh:m, draw, tex:t};
}

/* ---------- the physical controls: each one glows when it's next, and moves when pressed ---------- */
function glowMat(base, color = 0x2a2a2a){ const m = base.clone(); m.emissive = new THREE.Color(0x58ffa0); m.emissiveIntensity = 0; m.color = new THREE.Color(color); return m; }
function buildControls(M, cockpit, tex){
  const top = cockpit.top, list = [];
  const proxyMat = new THREE.MeshBasicMaterial({visible:false});
  const add = (c) => { c.proxy.userData.control = c; list.push(c); return c; };
  // three toggle switches on the back row, a lamp above each on the upright panel
  const lampMat = () => new THREE.MeshBasicMaterial({color:new THREE.Color(2.5, .25, .1), toneMapped:false});
  [-.24, 0, .24].forEach((x, i) => {
    const g = new THREE.Group(); g.position.set(x * 1.25, 0, -.18); g.scale.setScalar(1.45); top.add(g);
    const plate = new THREE.Mesh(norm(boxUV(box(.11, .02, .14, .006), .2)), M.chrome); plate.position.y = .01;
    const collar = new THREE.Mesh(norm(new THREE.CylinderGeometry(.018, .022, .03, 20)), M.chrome); collar.position.y = .03;
    const pivot = new THREE.Group(); pivot.position.y = .035;
    const bat = new THREE.Mesh(norm(lathe([[0, 0], [.009, 0], [.0075, .07], [.012, .085], [.012, .095], [0, .1]], 20)), glowMat(M.chrome, 0x9aa0a6)); pivot.add(bat);
    pivot.rotation.x = .55;   // down toward the pilot: off
    g.add(plate, collar, pivot);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(.024, 16, 10), lampMat()); lamp.position.set(x * 1.25, 1.1, -5.565); cockpit.group.add(lamp);
    const proxy = new THREE.Mesh(new THREE.SphereGeometry(.09, 8, 6), proxyMat); proxy.position.set(0, .05, 0); g.add(proxy);
    add({id:'toggle' + (i + 1), label:`nav bus switch ${i + 1}`, proxy, glow:[bat.material], anchor:g, lift:.06, t:0,
      press(){ return anim(220, k => { pivot.rotation.x = .55 - 1.1 * k; }).then(() => lamp.material.color.setRGB(.3, 3, .8)); }});
  });
  // the heading dial on the left bank: a knurled knob over a ring of bearings
  {
    const g = new THREE.Group(); g.position.set(-.82, 0, .02); g.scale.setScalar(1.15); top.add(g);
    const cv = document.createElement('canvas'); cv.width = cv.height = 512; const c = cv.getContext('2d');
    c.fillStyle = '#16191a'; c.fillRect(0, 0, 512, 512); c.translate(256, 256);
    c.strokeStyle = '#c9d2c9'; c.fillStyle = '#c9d2c9'; c.font = '600 30px "IBM Plex Mono", monospace'; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let d = 0; d < 360; d += 5){ const a = d / 180 * Math.PI; c.lineWidth = d % 30 ? 2 : 5; c.beginPath(); c.moveTo(Math.sin(a) * 236, -Math.cos(a) * 236); c.lineTo(Math.sin(a) * (d % 30 ? 218 : 200), -Math.cos(a) * (d % 30 ? 218 : 200)); c.stroke(); if (!(d % 60)) c.fillText(String(d).padStart(3, '0'), Math.sin(a) * 172, -Math.cos(a) * 172); }
    c.fillStyle = '#ff5a3a'; c.beginPath(); c.arc(Math.sin(-.6) * 214, -Math.cos(-.6) * 214, 12, 0, 7); c.fill();   // where we are going: the Machine City
    c.font = '700 26px "IBM Plex Mono", monospace'; c.fillText('MC', Math.sin(-.6) * 140, -Math.cos(-.6) * 140);
    const ft = new THREE.CanvasTexture(cv); ft.colorSpace = THREE.SRGBColorSpace; ft.anisotropy = 8;
    const face = new THREE.Mesh(new THREE.CircleGeometry(.17, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({map:ft, roughness:.5, metalness:.3, emissive:0xd8ffe0, emissiveMap:ft, emissiveIntensity:.45}));   // a backlit dial
    face.position.y = .004; face.rotation.y = 0;
    const kn = new THREE.LatheGeometry([[0, 0], [.095, 0], [.1, .01], [.1, .05], [.092, .06], [.06, .07], [.0, .072]].map(p => new THREE.Vector2(p[0], p[1])), 96), kp = kn.attributes.position;
    for (let i = 0; i < kp.count; i++){ const x = kp.getX(i), zz = kp.getZ(i), r = Math.hypot(x, zz), y = kp.getY(i); if (r > .085 && y > .005 && y < .056){ const a = Math.atan2(zz, x), k = 1 + .045 * Math.max(0, Math.cos(a * 36)); kp.setX(i, x * k); kp.setZ(i, zz * k); } }
    kn.computeVertexNormals();
    const knobM = glowMat(M.chrome, 0x2c2f31); knobM.roughness = .35;
    const knob = new THREE.Mesh(norm(kn), knobM);
    const ptr = new THREE.Mesh(norm(box(.012, .012, .09, .004)), new THREE.MeshBasicMaterial({color:new THREE.Color(2.4, .6, .3), toneMapped:false})); ptr.position.set(0, .074, -.045);
    const spin = new THREE.Group(); spin.add(knob, ptr); spin.position.y = .006;
    const from = 214 / 180 * Math.PI, to = -.6;   // reads "the Last City" now; needs to point at the mark
    spin.rotation.y = -from;
    g.add(face, spin);
    const proxy = new THREE.Mesh(new THREE.SphereGeometry(.17, 8, 6), proxyMat); proxy.position.y = .05; g.add(proxy);
    const scr = headingScreen(); scr.mesh.position.set(-.82, 1.15, -5.565); scr.mesh.rotation.x = -.15; cockpit.group.add(scr.mesh);
    add({id:'dial', label:'heading dial', proxy, glow:[knobM], anchor:g, lift:.09, screen:scr,
      press(){
        const a0 = spin.rotation.y, a1 = -(Math.PI * 2 + to) - .0;
        return anim(1500, k => { const e = 1 - Math.pow(1 - k, 3), step = Math.round(e * 24) / 24; spin.rotation.y = a0 + (a1 - a0) * (e * .7 + step * .3); scr.draw(214 + (360 - 214 + (-to * 180 / Math.PI)) * e, e < 1 ? 'TURNING' : 'MACHINE CITY', false); })
          .then(() => scr.draw(360 - 34.4, 'MACHINE CITY', true));
      }});
  }
  // the throttle on the right bank: a T-handle on an arm, pushed all the way forward
  {
    const g = new THREE.Group(); g.position.set(.82, 0, .02); g.scale.setScalar(1.25); top.add(g);
    const slot = new THREE.Mesh(norm(boxUV(box(.12, .02, .44, .008), .3)), M.chrome); slot.position.y = .01;
    const gate = new THREE.Mesh(norm(box(.03, .025, .4, .006)), new THREE.MeshStandardMaterial({color:0x050505, roughness:.9})); gate.position.y = .016;
    const arm = new THREE.Group(); arm.position.y = -.05;
    const rod = new THREE.Mesh(norm(new THREE.CylinderGeometry(.012, .016, .3, 16)), M.chrome); rod.position.y = .15;
    const hm = glowMat(M.rubber, 0x141414);
    const handle = new THREE.Mesh(norm(lathe([[0, -.075], [.018, -.075], [.024, -.06], [.022, .06], [.018, .075], [0, .075]], 24)), hm); handle.rotation.z = Math.PI / 2; handle.position.y = .3;
    const knobTip = new THREE.Mesh(new THREE.SphereGeometry(.02, 16, 10), new THREE.MeshStandardMaterial({color:0x8a1a10, roughness:.4})); knobTip.position.set(.08, .3, 0);
    arm.add(rod, handle, knobTip); arm.rotation.x = .5;   // pulled back toward the pilot: idle
    g.add(slot, gate, arm);
    const proxy = new THREE.Mesh(new THREE.SphereGeometry(.14, 8, 6), proxyMat); proxy.position.set(0, .22, .1); g.add(proxy);
    add({id:'lever', label:'throttle lever', proxy, glow:[hm], anchor:handle, lift:0,
      press(){ return anim(900, k => { const e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; arm.rotation.x = .5 - 1.0 * e; }); }});
  }
  // the ignition: a red mushroom button under a hinged red guard with a striped collar
  {
    const g = new THREE.Group(); g.position.set(0, 0, .12); g.scale.setScalar(1.3); top.add(g);
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 32; const c = cv.getContext('2d');
    for (let x = -32; x < 256; x += 32){ c.fillStyle = '#d8b020'; c.fillRect(0, 0, 256, 32); }
    c.fillStyle = '#111'; for (let x = -32; x < 288; x += 32){ c.beginPath(); c.moveTo(x, 32); c.lineTo(x + 16, 0); c.lineTo(x + 32, 0); c.lineTo(x + 16, 32); c.fill(); }
    const st = new THREE.CanvasTexture(cv); st.colorSpace = THREE.SRGBColorSpace; st.wrapS = THREE.RepeatWrapping;
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(.075, .08, .025, 48, 1, true), new THREE.MeshStandardMaterial({map:st, roughness:.6, metalness:.1, side:THREE.DoubleSide})); collar.position.y = .0125;
    const collarTop = new THREE.Mesh(new THREE.RingGeometry(.05, .075, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({color:0x1a1a1a, roughness:.5, metalness:.6})); collarTop.position.y = .025;
    const bm = glowMat(new THREE.MeshStandardMaterial({roughness:.3, metalness:0}), 0x9a0c06); bm.emissive = new THREE.Color(0xff2a10);
    const btn = new THREE.Mesh(norm(lathe([[0, 0], [.04, 0], [.04, .02], [.05, .025], [.052, .035], [.045, .045], [.02, .05], [0, .05]], 48)), bm); btn.position.y = .02;
    // the guard: a transparent red box hinged at its back edge
    const hinge = new THREE.Group(); hinge.position.set(0, .03, -.085);
    const gm = new THREE.MeshPhysicalMaterial({color:0xc01208, transparent:true, opacity:.55, roughness:.15, metalness:0, emissive:0x58ffa0, emissiveIntensity:0, depthWrite:false});
    const cover = new THREE.Mesh(norm(box(.17, .08, .17, .02, 3)), gm); cover.position.set(0, .04, .085);
    hinge.add(cover);
    const pin = new THREE.Mesh(norm(new THREE.CylinderGeometry(.008, .008, .2, 12).rotateZ(Math.PI / 2)), M.chrome); pin.position.set(0, .03, -.085);
    g.add(collar, collarTop, btn, hinge, pin);
    const gp = new THREE.Mesh(new THREE.SphereGeometry(.15, 8, 6), proxyMat); gp.position.y = .06; g.add(gp);
    const bp = new THREE.Mesh(new THREE.SphereGeometry(.13, 8, 6), proxyMat); bp.position.y = .05; g.add(bp);
    add({id:'guard', label:'ignition guard', proxy:gp, glow:[gm], anchor:g, lift:.12,
      press(){ return anim(600, k => { hinge.rotation.x = -1.95 * (1 - Math.pow(1 - k, 3)); }); }});
    add({id:'button', label:'ignition button', proxy:bp, glow:[bm], anchor:g, lift:.07, base:.0,
      press(){ return anim(380, k => { btn.position.y = .02 - .012 * Math.sin(Math.PI * Math.min(1, k * 1.4)); }).then(() => { bm.emissiveIntensity = 4; }); }});
  }
  return list;
}

// the EMP: a column of copper coils with a big knife switch at its foot, by the camera
function buildEMP(M){
  const group = new THREE.Group(), at = new THREE.Vector3(1.75, 0, 2.05);
  group.position.copy(at); group.rotation.y = -.75;
  const base = new THREE.Mesh(norm(boxUV(box(.62, .95, .5, .035, 3), .5), (x, y) => .5 + .5 * clamp(y / .9, 0, 1)), M.box); base.position.y = .475;
  const core = new THREE.Mesh(norm(lathe([[0, 0], [.1, 0], ...Array.from({length:22}, (_, i) => [i % 2 ? .085 : .105, .05 + i * .06]), [.06, 1.38], [0, 1.4]], 40)), M.ceramic);
  core.position.y = .95;
  const coils = [];
  for (let i = 0; i < 6; i++){
    const m = M.copper.clone(); const c = new THREE.Mesh(new THREE.TorusGeometry(.17, .045, 20, 64), m); c.rotation.x = Math.PI / 2; c.position.y = 1.1 + i * .2; coils.push(c);
  }
  const cap = new THREE.Mesh(norm(lathe([[0, 0], [.22, 0], [.24, .03], [.2, .08], [.08, .12], [0, .13]], 48)), M.chrome); cap.position.y = 2.36;
  // the knife switch on the base's front face
  const panel = new THREE.Mesh(norm(box(.4, .4, .04, .01)), M.dark); panel.position.set(0, .66, .27);
  const piv = new THREE.Group(); piv.position.set(0, .62, .33);
  const hm = glowMat(M.rubber, 0x111111); hm.emissive = new THREE.Color(0x58c8ff);
  const blade = new THREE.Mesh(norm(box(.05, .32, .02, .006)), M.copper); blade.position.y = .16;
  const grip = new THREE.Mesh(norm(lathe([[0, -.11], [.022, -.11], [.026, -.09], [.024, .09], [.02, .11], [0, .11]], 24)), hm); grip.rotation.z = Math.PI / 2; grip.position.y = .33;
  piv.add(blade, grip); piv.rotation.x = -.25;
  const jaws = new THREE.Mesh(norm(box(.12, .05, .06, .008)), M.copper.clone()); jaws.position.set(0, .3, .32);
  const lampM = new THREE.MeshBasicMaterial({color:new THREE.Color(2.5, .2, .1), toneMapped:false});
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(.025, 16, 10), lampM); lamp.position.set(.15, .82, .3);
  group.add(base, core, ...coils, cap, panel, piv, jaws, lamp);
  const proxy = new THREE.Mesh(new THREE.SphereGeometry(.3, 8, 6), new THREE.MeshBasicMaterial({visible:false})); proxy.position.set(0, .72, .35); group.add(proxy);
  const glow = new THREE.PointLight(0x5aa8ff, 0, 5, 2); glow.position.set(0, 1.7, 0); group.add(glow);
  const emp = {id:'emp', label:'EMP switch', proxy, glow:[hm], anchor:piv, lift:.35, coils, lamp, light:glow, group,
    charge(k, t){   // coils warm up blue as it charges, and pulse when it's ready
      coils.forEach((c, i) => { c.material.emissiveIntensity = k * (.4 + .3 * Math.sin(t * 4 - i * .7)) * (k >= 1 ? 2.2 : 1); });
      lampM.color.setRGB(k >= 1 ? .2 : 2.5, k >= 1 ? 1.4 : .2, k >= 1 ? 3 : .1);
    },
    throw(){ return anim(300, k => { piv.rotation.x = -.25 + 2.6 * k; }); },
    reset(){ return anim(800, k => { piv.rotation.x = 2.35 - 2.6 * k; }); },
  };
  proxy.userData.control = emp;
  return emp;
}

// a little tween helper: calls f(0..1) over ms, resolves at the end
function anim(ms, f){ return new Promise(res => { const t0 = performance.now(); (function step(){ const k = Math.min(1, (performance.now() - t0) / ms); f(k); if (k < 1) requestAnimationFrame(step); else res(); })(); }); }

/* ---------- the dark tunnel outside, seen through the windows and tears ---------- */
function buildOutside(M){
  const group = new THREE.Group();
  const tg = new THREE.CylinderGeometry(9, 9, 140, 48, 1, true); tg.rotateX(Math.PI / 2); tg.translate(0, 1, -30); uvScale(tg, 14, 30);
  const tm = M.tunnel; tm.side = THREE.BackSide;
  group.add(new THREE.Mesh(tg, tm));
  return group;
}

/* ---------- putting it together ---------- */
export function buildShip(tex, {reduce = false} = {}){
  R = seeded(1999);
  const M = materials(tex), group = new THREE.Group();
  for (const k of ['hullDiff', 'hullNor', 'hullRough', 'treadDiff', 'treadNor', 'treadRough', 'grateDiff', 'grateNor', 'shutterDiff', 'shutterNor', 'shutterRough', 'leatherDiff', 'leatherNor', 'leatherRough', 'rustDiff', 'rustNor', 'rustRough', 'consoleDiff', 'consoleNor', 'consoleRough', 'cableNor', 'conduitNor', 'wallDiff', 'grime']){
    const t = tex[k]; if (!t) continue; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
    if (/Diff$/.test(k)) t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
  }
  grime(M.tread, tex, .3); grime(M.rib, tex, .5); grime(M.box, tex, .7);

  // the hull: skin with holes and dents, ribs, pipes along the walls
  const holeU = {uHole:{value:Array.from({length:NH}, () => new THREE.Vector4(0, -50, 0, .01))}, uHoleD:{value:Array.from({length:NH}, () => new THREE.Vector4())}};
  hullDamage(M.hull, holeU);
  const skin = new THREE.Mesh(buildSkin(), M.hull); group.add(skin);
  const ribs = new THREE.Mesh(mergeGeometries(ribZs().map(z => sweepRib(z, RIB))), M.rib); group.add(ribs);
  const pipes = [];
  for (const [s, off, r] of [[.07, .12, .055], [.1, .1, .035], [.135, .13, .045], [.93, .12, .055], [.9, .1, .035], [.865, .12, .045], [.3, .1, .04], [.7, .1, .04]]){
    const pts = []; for (let z = -6.3; z <= 6.1; z += .5) pts.push(hullPoint(s, z, off));
    pipes.push(norm(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 140, r, 14), (x, y) => .5 + .5 * clamp(y / 1.2, 0, 1)));
    for (const z of ribZs()) pipes.push(norm(boxUV(place(box(r * 3, r * 2.6, .06, .01), ...hullPoint(s, z, off * .55).toArray(), 0, 0, Math.atan2(hullIn(s, z).x, hullIn(s, z).y)), .3), .6));
  }
  group.add(new THREE.Mesh(mergeGeometries(pipes.map(g => uvScale(g, 1, 1))), M.pipe));
  // ribbed shutter panels and equipment boxes in some bays
  const bays = [];
  for (const z of ribZs().slice(1)) for (const s of [.04, .96]){
    if (R() < .4) continue;
    const at = hullPoint(s, z - .475, .03), n = hullIn(s, z);
    const g = boxUV(box(.05, rr(.6, 1.1), .78, .01), .5); g.rotateZ(Math.atan2(n.x, n.y) - Math.PI / 2 + Math.PI / 2); g.translate(at.x, at.y + .35, at.z); bays.push(g);
  }
  group.add(new THREE.Mesh(merged(bays), M.shutter));
  const boxes = [];
  for (let i = 0; i < 26; i++){
    const z = rr(-6, 5.5), s = R() < .5 ? rr(.05, .2) : rr(.8, .95), at = hullPoint(s, z, .12), n = hullIn(s, z);
    if (Math.abs(z - 2) < .8 && s > .5) continue;   // keep the EMP's corner clear
    const g = boxUV(box(rr(.15, .3), rr(.2, .5), rr(.25, .6), .02), .5); g.rotateZ(Math.atan2(n.x, n.y)); g.translate(at.x, at.y, at.z); boxes.push(g);
  }
  group.add(new THREE.Mesh(merged(boxes), M.box));

  const floor = buildFloor(M, tex); group.add(floor.group);
  const atlas = glyphAtlas();
  const stack = buildStack(M, atlas); group.add(stack.group);
  const chairs = buildChairs(M); group.add(chairs.group);
  const tubes = buildTubes(M, tex); group.add(tubes.group);
  const klaxon = buildKlaxon(); group.add(klaxon.group);
  const cockpit = buildCockpit(M, tex); group.add(cockpit.group);
  const controls = buildControls(M, cockpit, tex);
  const emp = buildEMP(M); group.add(emp.group);
  group.add(buildOutside(M));
  const ports = [porthole(M, .2, -2.9), porthole(M, .8, -3.2), porthole(M, .17, 3.4)];
  ports.forEach(p => group.add(p.group));

  /* the cables: the forest over the tower, runs along the ceiling, loops, drops to the floor, leads to the chairs */
  const cs = cableSet(), C = HULL.stack;
  const ceil = (s, z, off) => hullPoint(s, z, off);
  // the forest: from all over the ceiling down to the top of the tower, sagging on the way
  for (let i = 0; i < 190; i++){
    const s = rr(.2, .8), z = rr(-3.6, 3.4), A = ceil(s, z, rr(.04, .25));
    const B = new THREE.Vector3(C.x + rr(-.5, .5), rr(2.55, 2.9), C.z + rr(-.38, .38));
    const sag = rr(.15, .55) + A.distanceTo(B) * .1, M1 = A.clone().lerp(B, .35).add(new THREE.Vector3(rr(-.1, .1), -sag, rr(-.1, .1))), M2 = A.clone().lerp(B, .7).add(new THREE.Vector3(0, -sag * .7, 0));
    cs.add([A, A.clone().add(new THREE.Vector3(0, -.08, 0)), M1, M2, B], rr(.005, .014), tint(), {radial:5});
  }
  // the tower's own bundles straight up into the cable mass
  for (let i = 0; i < 16; i++){
    const B = new THREE.Vector3(C.x + rr(-.55, .55), 2.75, C.z + rr(-.4, .4)), A = ceil(rr(.42, .58), C.z + rr(-.8, .8), .05);
    cs.add([B, B.clone().lerp(A, .5).add(new THREE.Vector3(rr(-.15, .15), 0, rr(-.15, .15))), A], rr(.018, .03), [.05, .05, .055], {radial:10, conduit:i % 2 === 0});
  }
  // runs along the length of the ship on the upper walls and ceiling, sagging between frames
  const zs = ribZs();
  for (let i = 0; i < 64; i++){
    const s = i < 32 ? rr(.16, .34) : rr(.66, .84), off = rr(.03, .3), sag = rr(.06, .3), r = rr(.008, .026), t = tint(), conduit = R() < .12;
    const pts = []; const z0 = rr(-6.2, -3), z1 = rr(3.5, 6.1);
    zs.filter(z => z >= z0 && z <= z1).forEach((z, k, arr) => { pts.push(ceil(s, z, off)); if (k < arr.length - 1){ const m = ceil(s, z + .475, off); m.y -= sag; m.x += rr(-.05, .05); pts.push(m); } });
    if (pts.length > 3) cs.add(pts, r, t, {radial:conduit ? 10 : 6, conduit, sway:u => Math.abs(Math.sin(u * (pts.length - 1) * Math.PI / 2)) * .6, ao:(u, y) => .3 + .7 * clamp(off / .3, 0, 1) * clamp((3.4 - y) / 1.0, .3, 1)});
  }
  // loops hanging down like vines
  for (let i = 0; i < 80; i++){
    const s = rr(.18, .82), z = rr(-5.5, 4.2), A = ceil(s, z, .05), B = ceil(clamp(s + rr(-.12, .12), .15, .85), z + rr(-.9, .9), .05);
    const low = Math.max(1.85, Math.min(A.y, B.y) - rr(.4, 1.1)), mid = A.clone().lerp(B, .5); mid.y = low;
    if (Math.abs(mid.x) < .9 && mid.z > 1 && mid.z < 4.8) mid.y = Math.max(mid.y, 2.5);   // keep clear of the camera's line of sight
    cs.add([A, A.clone().lerp(mid, .5).add(new THREE.Vector3(0, -.15, 0)), mid, B.clone().lerp(mid, .5).add(new THREE.Vector3(0, -.15, 0)), B], rr(.006, .02), tint(), {radial:6});
  }
  // drops: down the walls to the floor and across the deck to the tower or a chair
  for (let i = 0; i < 30; i++){
    const side = R() < .5 ? -1 : 1, s = side < 0 ? rr(.22, .3) : rr(.7, .78), z = rr(-3.5, 3.2), A = ceil(s, z, .1);
    const foot = hullPoint(side < 0 ? .02 : .98, z + rr(-.3, .3), .2); foot.y = .03;
    const end = R() < .6 ? new THREE.Vector3(C.x + rr(-.6, .6), .03, C.z + rr(-.45, .45)) : chairs.spikes[R() * chairs.spikes.length | 0].clone().setY(.03);
    const mid = foot.clone().lerp(end, .5).add(new THREE.Vector3(rr(-.4, .4), 0, rr(-.4, .4))); mid.y = .03;
    const wall = A.clone().lerp(foot, .5); wall.x += side * -.05;
    cs.add([A, wall, foot.clone().setY(.3), foot, mid, end], rr(.012, .022), tint(), {radial:7, sway:u => u < .3 ? Math.sin(u / .3 * Math.PI) : 0});
  }
  // the chairs' leads: a fat corrugated cable from every spike up into the mass
  chairs.spikes.forEach(p => {
    const A = ceil(p.x < 0 ? rr(.3, .42) : rr(.58, .7), p.z + rr(-.4, .4), .08), m = p.clone().lerp(A, .5); m.y -= .35; m.x *= .9;
    cs.add([p, p.clone().add(new THREE.Vector3(0, .25, 0)), m, A], .028, [.05, .05, .05], {radial:12, conduit:true});
    for (let k = 0; k < 3; k++){ const a2 = ceil(rr(.3, .7), p.z + rr(-.8, .8), .1); const m2 = p.clone().lerp(a2, .5); m2.y -= rr(.2, .6); cs.add([p.clone().add(new THREE.Vector3(rr(-.05, .05), .05, 0)), m2, a2], rr(.007, .012), tint(), {radial:5}); }
  });
  // cable lying over the chairs and the deck
  for (let i = 0; i < 22; i++){
    const a = rr(0, Math.PI * 2), r0 = rr(.5, .7), r1 = rr(1.6, 3.0);
    const pts = []; for (let k = 0; k <= 5; k++){ const r = r0 + (r1 - r0) * k / 5, aa = a + Math.sin(k * 1.3 + i) * .25; pts.push(new THREE.Vector3(C.x + Math.sin(aa) * r, .025 + (k > 0 && k < 5 && R() < .3 ? rr(.3, .8) : 0), C.z + Math.cos(aa) * r)); }
    cs.add(pts, rr(.012, .024), tint(), {radial:7, sway:() => 0});
  }
  // fixtures hang from short cables
  tubes.fixtures.forEach(f => [-.5, .5].forEach(dx => { const p = new THREE.Vector3(f[0] + Math.cos(f[3]) * dx, f[1] + .03, f[2] - Math.sin(f[3]) * dx); const A = p.clone(); A.y = prof(.5, p.z)[1] - .05; cs.add([p, p.clone().lerp(A, .5), A], .005, [.06, .06, .06], {radial:4, sway:() => 0}); }));
  // the pit: loops of cable under the grating
  for (let i = 0; i < 14; i++){
    const a0 = rr(0, 6.28), pts = []; for (let k = 0; k < 7; k++){ const a = a0 + k * .45, r = rr(.6, 2.8); pts.push(new THREE.Vector3(C.x + Math.sin(a) * r, -rr(.3, .4), C.z + Math.cos(a) * r)); }
    cs.add(pts, rr(.02, .04), tint(), {radial:8, sway:() => 0, ao:() => .5});
  }
  const swayU = {uTime:{value:0}, uSwing:{value:0}};
  cableSway(M.cable, swayU); cableSway(M.conduit, swayU);
  const cableMesh = new THREE.Mesh(mergeGeometries(cs.list), M.cable); cs.list.forEach(g => g.dispose());
  const conduitMesh = new THREE.Mesh(mergeGeometries(cs.cd), M.conduit); cs.cd.forEach(g => g.dispose());
  group.add(cableMesh, conduitMesh);

  // emergency strips along the floor edges, dark until the main lights fail
  const stripM = new THREE.MeshBasicMaterial({color:new THREE.Color(0, 0, 0), toneMapped:false});
  const strips = []; for (const side of [-1, 1]) for (let z = -5.5; z < 5.5; z += 1.9){ const g = box(.04, .025, 1.2, .008); g.translate(side * (W(z) - .14), .015, z); strips.push(g); }
  group.add(new THREE.Mesh(merged(strips), stripM));

  // lights: a little cold fill, the screens' green, the eyes, the bolts
  const hemi = new THREE.HemisphereLight(0x33414d, 0x0b0907, .22);
  const crt = new THREE.PointLight(0x3cff7a, 3.4, 6, 1.8); crt.position.set(C.x, 1.5, C.z + 1.7);
  const eyes = [new THREE.PointLight(0xff1a0a, 0, 4.5, 2)];
  const flash = new THREE.PointLight(0x9fd0ff, 0, 9, 1.6);
  group.add(hemi, crt, ...eyes, flash);

  /* breach sites: where the Sentinels come through; slots in the hull's hole table, or windows */
  const holes = holeU.uHole.value, holeD = holeU.uHoleD.value;
  let slot = 0;
  ports.forEach(p => { holes[slot].set(p.at.x, p.at.y, p.at.z, p.r + .02); holeD[slot].set(0, 0, 1, 0); p.slot = slot++; });
  const breaches = [];
  const hullSite = (name, s, z, stance, r = .62) => { const at = hullPoint(s, z, 0), n = hullIn(s, z); const b = {name, kind:'hull', at, n, r, stance, slot:slot++, state:0}; holes[b.slot].set(at.x, at.y, at.z, r); breaches.push(b); return b; };
  hullSite('the port wall', .14, -1.75, 'fight');
  hullSite('the starboard wall', .86, -2.25, 'fight');
  hullSite('the ceiling', .43, .55, 'fight', .58);
  hullSite('the starboard ceiling', .66, 1.25, 'fight', .58);
  ports.slice(0, 2).forEach((p, i) => breaches.push({name:i ? 'the starboard porthole' : 'the port porthole', kind:'port', at:p.at, n:p.n, r:p.r, stance:'fight', port:p, state:0}));
  hullSite('the port bow', .16, -5.65, 'escape', .55);
  hullSite('the starboard bow', .84, -5.55, 'escape', .55);
  cockpit.windows.forEach(w => breaches.push({name:w.name, kind:'window', at:w.at, n:w.n, r:w.r, stance:'escape', win:w, state:0}));

  /* the ship's state, animated every frame */
  const st = {power:1, klaxon:false, swing:0, emergency:0, heat:new Float32Array(NH), list:0, stance:'fight'};
  function setSector(i, mode){ const s = tubes.sectors[i]; if (s) s.mode = mode; }
  function update(dt, t){
    swayU.uTime.value = t; st.swing *= Math.exp(-1.6 * dt); swayU.uSwing.value = st.swing;
    stack.screens.material.userData.U.uTime.value = t;
    // tubes: steady, stuttering, dead, or the dim red of emergency power; all of it scaled by ship power
    tubes.sectors.forEach(s => {
      let target = s.mode === 'on' ? 1 : s.mode === 'flicker' ? (Math.random() < (reduce ? .02 : .12) ? .1 : 1) : s.mode === 'dying' ? (Math.random() < .3 ? 1 : .05) : 0;
      if (reduce && s.mode === 'flicker') target = .55 + .35 * Math.sin(t * 3);
      s.level += (target - s.level) * Math.min(1, dt * (reduce ? 4 : 30));
      const lv = s.level * st.power;
      s.mat.color.setRGB(3.6 * lv + .02, 3.9 * lv + .02, 4.2 * lv + .02);
      s.cmat.uniforms.uI.value = lv;
      s.lv = lv;
    });
    tubes.sectors.forEach((s, i) => {
      if ((i === 0 && st.stance === 'escape') || (i === 3 && st.stance !== 'escape')) return;   // the shared light serves the end you're in
      const L = s.light, lv = s.lv;
      L.position.copy(s.at);
      L.intensity = 6 * lv + 2.2 * st.emergency;
      L.color.setRGB(.86 * lv + .9 * st.emergency * (1 - lv), .92 * lv + .05 * st.emergency * (1 - lv), lv + .03 * st.emergency * (1 - lv));
      L.userData.dust = lv * 1.2 + st.emergency * .25;
    });
    const sp = Math.max(st.power, st.emergency * .3);
    stack.screens.material.userData.U.uPower.value = st.power;
    crt.intensity = (st.stance === 'escape' ? 1.4 : 3.4) * Math.max(st.power, .5 * st.emergency) * (.9 + .1 * Math.sin(t * 13));
    if (st.stance === 'escape') crt.position.set(-.5, 1.35, -5.0); else crt.position.set(C.x, 1.5, C.z + 1.7);
    stack.lamps.material.color.setScalar(sp); cockpit.lamps.material.color.setScalar(sp);
    stripM.color.setRGB(2.2 * st.emergency * (.8 + .2 * Math.sin(t * 2)), .05 * st.emergency, .02 * st.emergency);
    // the klaxon turns and throws its red beam round the deck
    const kOn = st.klaxon ? 1 : 0;
    klaxon.a += dt * (reduce ? 1.6 : 4.2);
    klaxon.target.position.copy(klaxon.spot.position).add(new THREE.Vector3(Math.cos(klaxon.a), -.45, Math.sin(klaxon.a)));
    klaxon.rot.rotation.y = -klaxon.a;
    klaxon.spot.intensity = kOn * 30; klaxon.beamMat.uniforms.uI.value = kOn * (reduce ? .6 : 1);
    klaxon.dome.material.emissiveIntensity = kOn ? 3 + 2 * Math.max(0, Math.cos(klaxon.a * 2)) : .2;
    // torn edges cool from white heat to nothing
    for (let i = 0; i < NH; i++) if (holeD[i].w > 0) holeD[i].w = Math.max(0, holeD[i].w - dt * .35);
  }
  // a blow from outside: the plating dents in where it lands
  function dent(b, amount){
    if (b.kind === 'hull'){ holeD[b.slot].x = Math.min(.28, holeD[b.slot].x + amount); }
    else { const m = (b.win || b.port).glass.material; if (b.win) b.win.cracks.material.opacity = Math.min(.95, b.win.cracks.material.opacity + .45); m.opacity = Math.min(.5, m.opacity + .1); }
    st.swing = Math.min(3, st.swing + 1.2);
  }
  // torn open: the hole grows, its edge glows white-hot
  function tear(b){
    b.state = 2;
    if (b.kind === 'hull'){ const d = holeD[b.slot]; d.y = 1; d.w = 1.6; return anim(380, k => { d.z = k; }); }
    const glass = (b.win || b.port).glass; glass.visible = false; if (b.win) b.win.cracks.visible = false;
    return Promise.resolve();
  }
  function reset(){
    breaches.forEach(b => { b.state = 0; b.busy = false; if (b.kind === 'hull') holeD[b.slot].set(0, 0, 0, 0); else { const g = (b.win || b.port).glass; g.visible = true; g.material.opacity = .28; if (b.win){ b.win.cracks.visible = true; b.win.cracks.material.opacity = 0; } } });
  }
  // a screen in the tower dies: cracked glass, no picture
  function killScreen(i){ stack.scr[i * 3 + 1] = 2; stack.screens.geometry.attributes.aScr.needsUpdate = true; const m = stack.crts[i].matrix; return new THREE.Vector3().setFromMatrixPosition(m); }

  const dustLights = [...tubes.lights, crt];
  return {
    group, M, tex, st, tubes, klaxon, stack, chairs, cockpit, controls, emp, breaches, eyes, flash, hemi, crt, skin, ports, dustLights,
    setSector, update, dent, tear, reset, killScreen,
    emitters:[new THREE.Vector3(.45, 2.92, 3.6), new THREE.Vector3(.2, 2.75, -3.6)],
    steamAt:[{at:hullPoint(.1, 1.0, .1), dir:new THREE.Vector3(.8, .3, -.2)}, {at:hullPoint(.9, -4.4, .12), dir:new THREE.Vector3(-.7, .4, .3)}],
    dispose(){ atlas.dispose(); },
  };
}
