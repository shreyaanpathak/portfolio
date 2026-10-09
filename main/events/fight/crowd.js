/* THE FIGHT, the Smiths watching (the script: they line the streets, their silhouettes fill the windows of the towers,
   a city of dark-suited shadows): rows of copies along both pavements, each turning to watch you, and figures in lit
   windows up the facades that face the street.
     makeCrowd(THREE, scene, smithGltf, {count, towers, W, z0, z1, rows, windows, fallen}) -> {update(dt, target),
        thin(k), stepOut(n, near) -> [{pos, yaw}], gather(points, at) -> n, lie(pos, yaw), lying, restore(),
        burnFrame(t, from, fx), count, visible, dispose()}
   One standing Smith, posed once and baked to plain meshes, drawn as instances: one draw call for each of his parts
   (about eighteen), however many there are, all sharing one set of instance matrices. Each copy has its own burn
   (the same burn as the near ones, body.js), so when it's over the burn takes the crowd too, nearest first.
   thin(k) 0..1: how many are shown (1 all, 0 half), for a slow machine. stepOut(n, near): the n nearest to a point
   leave the crowd (they're hidden here; the fight puts real bodies where they stood). lie(pos, yaw): one beaten in the
   brawl, lying in the road where he fell (a second set of copies, baked lying; up to `fallen` of them); the burn takes
   them too. restore(): those who stepped out back in their places, and none lying (a chapter starting again). */
import {makeBody, DRESS, burnable, NEUTRAL} from './body.js';
import {LYING} from './moves.js';

// a lit window with a figure standing in it, head and shoulders against the light
function windowFigure(THREE){
  const c = document.createElement('canvas'); c.width = 128; c.height = 64; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, '#f4ead0'); g.addColorStop(1, '#c8d8bc'); x.fillStyle = g; x.fillRect(0, 0, 128, 64);
  x.fillStyle = '#0b0c0b';
  x.beginPath(); x.ellipse(64, 25, 8.5, 11, 0, 0, Math.PI * 2); x.fill();                         // head
  x.fillRect(60, 33, 8, 7);                                                                     // neck
  x.beginPath(); x.moveTo(30, 64); x.quadraticCurveTo(34, 44, 56, 40); x.lineTo(72, 40); x.quadraticCurveTo(94, 44, 98, 64); x.closePath(); x.fill();   // shoulders
  x.fillStyle = '#1d1f1c'; x.fillRect(56, 22, 16, 3);                                          // the glasses catching the light
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function makeCrowd(THREE, scene, smithGltf, {count = 200, towers = null, W = 14, z0 = 10, z1 = -110, rows = null, windows = 400, fallen = 48} = {}){
  rows ??= count > 250 ? 3 : 2;   // fewer of them: fewer rows, so they still stand shoulder to shoulder
  const group = new THREE.Group(); scene.add(group);
  const U = {uBurn:{value:0}, uGlow:{value:0}, uSeed:{value:3.7}, uCore:{value:new THREE.Vector3()}, uInk:{value:0}, uInkC:{value:new THREE.Vector3()}};
  const v = new THREE.Vector3(), n = new THREE.Vector3(), M = new THREE.Matrix4(), T = new THREE.Matrix4(), N3 = new THREE.Matrix3();
  // one Smith in a pose, baked to plain meshes, drawn as up to `size` instances
  function bake(pose, size){
    const body = makeBody(THREE, smithGltf, {kind:'smith', near:false});
    body.pose(pose); body.solve(0); body.root.updateMatrixWorld(true);
    const im = new THREE.InstancedBufferAttribute(new Float32Array(size * 16), 16), ab = new THREE.InstancedBufferAttribute(new Float32Array(size * 2), 2);
    im.setUsage(THREE.DynamicDrawUsage); ab.setUsage(THREE.DynamicDrawUsage);
    const meshes = [];
    body.root.traverse(o => {
      if (!o.isSkinnedMesh || !o.visible) return;
      const g = o.geometry, P = g.attributes.position, Nn = g.attributes.normal, si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
      const pos = new Float32Array(P.count * 3), nor = new Float32Array(P.count * 3), bones = o.skeleton.bones, inv = o.skeleton.boneInverses;
      for (let i = 0; i < P.count; i++){
        M.elements.fill(0);
        for (let k = 0; k < 4; k++){ const w = sw.getComponent(i, k); if (!w) continue; const j = si.getComponent(i, k); T.multiplyMatrices(bones[j].matrixWorld, inv[j]); for (let e = 0; e < 16; e++) M.elements[e] += w * T.elements[e]; }
        // to the body's own space: through the bind, the bones, back out of the mesh's frame
        T.copy(o.bindMatrixInverse).multiply(M).multiply(o.bindMatrix).premultiply(o.matrixWorld);
        v.fromBufferAttribute(P, i).applyMatrix4(T); pos.set([v.x, v.y, v.z], i * 3);
        if (Nn){ N3.getNormalMatrix(T); n.fromBufferAttribute(Nn, i).applyMatrix3(N3).normalize(); nor.set([n.x, n.y, n.z], i * 3); }
      }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      if (g.attributes.uv) geo.setAttribute('uv', g.attributes.uv); if (g.index) geo.setIndex(g.index);
      geo.setAttribute('aBurn', ab);
      const src = o.material, m = new THREE.MeshStandardMaterial();
      ['name', 'map', 'normalMap', 'color', 'roughness', 'metalness', 'envMapIntensity', 'alphaTest', 'side', 'transparent', 'opacity'].forEach(k => { if (src[k] !== undefined) m[k] = src[k] && src[k].clone && !src[k].isTexture ? src[k].clone() : src[k]; });
      let look = null; for (const [re, , lk] of DRESS.smith) if (re.test(m.name)){ look = lk; break; }
      burnable(m, U, look, {instanced:true});
      const mesh = new THREE.InstancedMesh(geo, m, size); mesh.instanceMatrix = im; mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = true;
      mesh.layers.set(1);   // (seen, but not in the puddles: a crowd's worth of reflection costs more than it shows)
      group.add(mesh); meshes.push(mesh);
    });
    body.dispose();
    return {im, ab, meshes};
  }
  const N = count, {im, ab, meshes} = bake({...NEUTRAL, hL:[.21, .9, .05], hR:[-.21, .9, .05], fist:.35, lean:.0}, N);
  // the beaten, lying in the road
  const down = bake(LYING, fallen), fell = []; down.meshes.forEach(m => { m.count = 0; });

  // where they stand: rows along both pavements, shuffled so thinning takes them evenly
  const spots = [];
  const per = Math.ceil(N / (2 * rows)), step = (z0 - z1) / per;
  for (const s of [-1, 1]) for (let r = 0; r < rows; r++) for (let i = 0; i < per && spots.length < N; i++)
    spots.push({x:s * (W + 1.3 + r * 1.15) + (Math.random() - .5) * .3, z:z0 - (i + (r % 2) * .5) * step + (Math.random() - .5) * .3, y:.16, yaw:s > 0 ? -Math.PI / 2 : Math.PI / 2, gone:false, burnAt:null});
  for (let i = spots.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [spots[i], spots[j]] = [spots[j], spots[i]]; }
  function put(A, i, s){ const c = Math.cos(s.yaw), sn = Math.sin(s.yaw), k = s.gone ? 0 : 1, o = i * 16;
    A[o] = c * k; A[o + 1] = 0; A[o + 2] = -sn * k; A[o + 3] = 0; A[o + 4] = 0; A[o + 5] = k; A[o + 6] = 0; A[o + 7] = 0;
    A[o + 8] = sn * k; A[o + 9] = 0; A[o + 10] = c * k; A[o + 11] = 0; A[o + 12] = s.x; A[o + 13] = s.y; A[o + 14] = s.z; A[o + 15] = 1; }
  const write = i => put(im.array, i, spots[i]);
  spots.forEach((_, i) => write(i)); im.needsUpdate = true;
  let shown = spots.length; meshes.forEach(m => { m.count = shown; });

  // figures in the windows that face the street
  let figs = null;
  if (towers && windows > 0){
    const quads = [], tex = windowFigure(THREE);
    towers.children.forEach(t => {
      const p = t.geometry.parameters; if (!p) return; const s = Math.sign(t.position.x), face = t.position.x - s * p.width / 2 - s * .04;
      for (let z = t.position.z + p.depth / 2 - 1; z > t.position.z - p.depth / 2 + .5; z -= 2) for (let y = 2.5; y < p.height - 2; y += .94) if (Math.random() < .07) quads.push([face, y, z, s]);
    });
    quads.sort(() => Math.random() - .5); quads.length = Math.min(quads.length, windows);
    figs = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.36, .6), new THREE.MeshBasicMaterial({map:tex, fog:true, toneMapped:false}), quads.length);
    const q = new THREE.Quaternion(), sc = new THREE.Vector3(1, 1, 1), col = new THREE.Color();
    quads.forEach(([x, y, z, s], i) => { q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), s > 0 ? -Math.PI / 2 : Math.PI / 2); M.compose(v.set(x, y, z), q, sc); figs.setMatrixAt(i, M);
      figs.setColorAt(i, col.setRGB(...(Math.random() < .5 ? [1, .9, .72] : [.78, 1, .84]).map(c => c * (.55 + Math.random() * .5)))); });
    figs.frustumCulled = false; group.add(figs);
  }

  const api = {
    get count(){ return spots.length; }, get visible(){ return shown; }, meshes, figures:figs,
    // turning to watch (each a little slower than the last)
    update(dt, target){
      if (!target) return;
      for (let i = 0; i < shown; i++){ const s = spots[i]; if (s.gone) continue;
        let d = Math.atan2(target.x - s.x, target.z - s.z) - s.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); s.yaw += d * Math.min(1, dt * (.8 + (i % 7) * .15)); write(i); }
      im.needsUpdate = true;
    },
    thin(k){ shown = Math.round(spots.length * (.5 + .5 * Math.max(0, Math.min(1, k)))); meshes.forEach(m => { m.count = shown; }); },
    stepOut(n, near){
      const out = [], idx = [...Array(shown).keys()].filter(i => !spots[i].gone).sort((a, b) => Math.hypot(spots[a].x - near.x, spots[a].z - near.z) - Math.hypot(spots[b].x - near.x, spots[b].z - near.z));
      idx.slice(0, n).forEach(i => { const s = spots[i]; s.gone = true; s.out = true; write(i); out.push({pos:new THREE.Vector3(s.x, 0, s.z), yaw:s.yaw}); });
      im.needsUpdate = true; return out;
    },
    lie(pos, yaw){
      if (fell.length >= fallen) return false;
      const s = {x:pos.x, y:pos.y, z:pos.z, yaw, gone:false, burnAt:null}; fell.push(s); put(down.im.array, fell.length - 1, s);
      down.im.needsUpdate = true; down.meshes.forEach(m => { m.count = fell.length; }); return true;
    },
    get lying(){ return fell; },
    restore(){ spots.forEach((s, i) => { if (s.out){ s.out = false; s.gone = false; write(i); } }); im.needsUpdate = true; fell.length = 0; down.meshes.forEach(m => { m.count = 0; }); },
    // the nearest of them walk to stand at these points, facing `at` (the crater's rim); how many came
    gather(points, at){
      const idx = [...Array(shown).keys()].filter(i => !spots[i].gone).sort((a, b) => Math.hypot(spots[a].x - at.x, spots[a].z - at.z) - Math.hypot(spots[b].x - at.x, spots[b].z - at.z));
      let n = 0; points.forEach((p, k) => { const i = idx[k]; if (i === undefined) return; const s = spots[i]; s.x = p.x; s.y = p.y; s.z = p.z; s.yaw = Math.atan2(at.x - p.x, at.z - p.z); write(i); n++; });
      im.needsUpdate = true; return n;
    },
    // the burn (burn.js's clock): the nearest catch first; embers off a few of those burning
    burnFrame(t, from, fx = null){
      let lit = 0;
      const each = (list, n, ab, A) => { for (let i = 0; i < n; i++){
        const s = list[i]; if (s.gone) continue;
        if (s.burnAt === null) s.burnAt = .25 + Math.hypot(s.x - from.x, s.z - from.z) * .18 + Math.random() * .4;
        const k = t - s.burnAt; if (k < 0) continue;
        const glow = Math.min(1, k / .7), burn = Math.min(1, Math.max(0, (k - .6) / 2.4));
        ab.array[i * 2] = burn; ab.array[i * 2 + 1] = glow;
        if (fx && burn > 0 && burn < 1 && lit < 6 && Math.random() < .25){ lit++; fx.embers(v.set(s.x, 1, s.z), 5, [1.7, .95, .35], .32); }
        if (burn >= 1){ s.gone = true; put(A, i, s); }
      } ab.needsUpdate = true; };
      each(spots, shown, ab, im.array); each(fell, fell.length, down.ab, down.im.array);
      im.needsUpdate = true; down.im.needsUpdate = true;
    },
    dispose(){ scene.remove(group); [...meshes, ...down.meshes].forEach(m => { m.geometry.dispose(); m.material.dispose(); }); if (figs){ figs.geometry.dispose(); figs.material.map.dispose(); figs.material.dispose(); } },
  };
  return api;
}
