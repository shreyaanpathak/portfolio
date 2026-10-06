/* THE FIGHT, Smith made more like Hugo Weaving's than the model comes: his hair slicked down flat to his skull, the
   earpiece in his right ear and its clear coiled cord down behind the jaw into the back of his collar, and a silver tie
   bar between the lapels. The kit is skinned to his own bones with the weights of the body under it, so it moves with
   his head, his neck and his chest.
     shapeHead(THREE, root)          a shorter forehead, the hairline brought down: once per model, before any pose
     slickHair(THREE, root)          once per model (the clones share the hair), before any pose, after shapeHead
     fitKit(THREE, root) -> [mesh]   root: his figure at rest (rig.js, before any pose), in his own space
   Places measured on the model at its 1.86 m (his right is -x, he faces +z). */
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const BUD = [-.074, 1.695, -.04];   // in the bowl of his ear
const CORD = [[-.079, 1.694, -.04], [-.079, 1.673, -.034], [-.072, 1.645, -.044], [-.066, 1.622, -.058], [-.059, 1.598, -.072], [-.054, 1.578, -.08]];
const BAR = {at:[0, 1.432, .0688], tilt:-.44, size:[.027, .0045, .0022]};   // on the tie, leaning back with it

export function fitKit(THREE, root){
  const skinned = []; root.traverse(o => { if (o.isSkinnedMesh) skinned.push(o); });
  const v = new THREE.Vector3();
  // the bones that move his body at a point, and how much: those of the nearest vertex of that part of him
  function under(part, p){
    const m = skinned.find(o => part.test(o.material.name)); if (!m) return [];
    const n = m.geometry.attributes.position.count, si = m.geometry.attributes.skinIndex, sw = m.geometry.attributes.skinWeight;
    let best = 0, bd = Infinity;
    for (let i = 0; i < n; i++){ m.getVertexPosition(i, v); m.localToWorld(v); const d = v.distanceToSquared(p); if (d < bd){ bd = d; best = i; } }
    const out = []; for (let k = 0; k < 4; k++){ const w = sw.getComponent(best, k); if (w > 0) out.push({bone:m.skeleton.bones[si.getComponent(best, k)], w}); }
    return out;
  }
  const mix = (A, B, s) => { const m = new Map(); A.forEach(x => m.set(x.bone, (1 - s) * x.w)); B.forEach(x => m.set(x.bone, (m.get(x.bone) || 0) + s * x.w)); return [...m].map(([bone, w]) => ({bone, w})); };
  // weights onto a geometry (in his rest space), and the skeleton of the bones it uses
  function skin(geo, ws, mat){
    const bones = [], ix = new Map(), n = geo.attributes.position.count, SI = new Uint16Array(n * 4), SW = new Float32Array(n * 4);
    for (let i = 0; i < n; i++){
      const l = ws(i).sort((a, b) => b.w - a.w).slice(0, 4), tot = l.reduce((s, x) => s + x.w, 0) || 1;
      l.forEach((x, k) => { if (!ix.has(x.bone)){ ix.set(x.bone, bones.length); bones.push(x.bone); } SI[i * 4 + k] = ix.get(x.bone); SW[i * 4 + k] = x.w / tot; });
    }
    geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(SI, 4)); geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(SW, 4));
    const mesh = new THREE.SkinnedMesh(geo, mat); mesh.frustumCulled = false; root.add(mesh);
    mesh.bind(new THREE.Skeleton(bones), new THREE.Matrix4());   // the bones' inverses are taken now, at rest
    return mesh;
  }
  const P = a => new THREE.Vector3(...a);

  // the earpiece: a bud, and the cord coiled tight round a line from it to the collar
  const path = new THREE.CatmullRomCurve3(CORD.map(P)), N = 320, fr = path.computeFrenetFrames(N, false), turns = path.getLength() / .0034;
  const coil = []; for (let i = 0; i <= N; i++){ const u = i / N, a = u * turns * Math.PI * 2;
    coil.push(path.getPointAt(u).addScaledVector(fr.normals[i], Math.cos(a) * .0022).addScaledVector(fr.binormals[i], Math.sin(a) * .0022)); }
  const RS = 5, TS = N * 2, tube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coil), TS, .0008, RS, false);
  const bud = new THREE.CapsuleGeometry(.0036, .004, 3, 8).rotateZ(Math.PI / 2).translate(...BUD);
  const tubeN = tube.attributes.position.count, ear = under(/Skin_Head/, P(BUD)), collar = under(/Shirt/, P(CORD[CORD.length - 1]));
  const cordMat = new THREE.MeshStandardMaterial({name:'Earpiece', color:0xe0d6ca, roughness:.14, envMapIntensity:1.6, transparent:true, opacity:.62, depthWrite:false});
  const cord = skin(mergeGeometries([tube, bud]), i => {
    if (i >= tubeN) return ear.slice();
    const u = Math.floor(i / (RS + 1)) / TS, s = THREE.MathUtils.smoothstep(u, .2, .85);
    return mix(ear, collar, s);
  }, cordMat);

  // the tie bar
  const g = new THREE.BoxGeometry(...BAR.size).rotateX(BAR.tilt).translate(...BAR.at), tie = under(/Necktie/, P(BAR.at));
  const bar = skin(g, () => tie.slice(), new THREE.MeshStandardMaterial({name:'Tiebar', color:0xdadcde, metalness:1, roughness:.2, envMapIntensity:1.6}));
  return [cord, bar];
}

// move a skinned mesh's vertices where they sit at rest, in his own space, and keep the skinning: each vertex goes
// through its own rest transform into his space, is moved there, and comes back. move(p) moves p and returns its
// Jacobian (a Matrix3, to carry the normals and tangents along) or null to leave them
function reshape(THREE, mesh, move){
  const g = mesh.geometry, Pa = g.attributes.position, Na = g.attributes.normal, Ta = g.attributes.tangent, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight;
  const bones = mesh.skeleton.bones, inv = mesh.skeleton.boneInverses, n = Pa.count;
  const P = new Float32Array(n * 3), N = Na ? new Float32Array(n * 3) : null, Tg = Ta ? new Float32Array(n * 4) : null;
  const A = new THREE.Matrix4(), Ai = new THREE.Matrix4(), T = new THREE.Matrix4(), M = new THREE.Matrix4(), a3 = new THREE.Matrix3(), ai3 = new THREE.Matrix3(), jt = new THREE.Matrix3(), v = new THREE.Vector3(), d = new THREE.Vector3();
  for (let i = 0; i < n; i++){
    M.elements.fill(0);
    for (let k = 0; k < 4; k++){ const w = SW.getComponent(i, k); if (!w) continue; const j = SI.getComponent(i, k);
      T.multiplyMatrices(bones[j].matrixWorld, inv[j]); for (let e = 0; e < 16; e++) M.elements[e] += w * T.elements[e]; }
    A.copy(mesh.matrixWorld).multiply(mesh.bindMatrixInverse).multiply(M).multiply(mesh.bindMatrix); Ai.copy(A).invert();
    v.fromBufferAttribute(Pa, i).applyMatrix4(A);
    const J = move(v);
    v.applyMatrix4(Ai); P[i * 3] = v.x; P[i * 3 + 1] = v.y; P[i * 3 + 2] = v.z;
    if (J){ a3.setFromMatrix4(A); ai3.setFromMatrix4(Ai); jt.copy(J).invert().transpose(); }
    // (three carries normals and tangents through the skinning as plain directions; so do we, both ways)
    if (N){ d.fromBufferAttribute(Na, i); if (J) d.applyMatrix3(a3).applyMatrix3(jt).applyMatrix3(ai3).normalize(); N[i * 3] = d.x; N[i * 3 + 1] = d.y; N[i * 3 + 2] = d.z; }
    if (Tg){ d.fromBufferAttribute(Ta, i); if (J) d.applyMatrix3(a3).applyMatrix3(J).applyMatrix3(ai3).normalize(); Tg[i * 4] = d.x; Tg[i * 4 + 1] = d.y; Tg[i * 4 + 2] = d.z; Tg[i * 4 + 3] = Ta.getW(i); }
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  if (N) g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  if (Tg) g.setAttribute('tangent', new THREE.Float32BufferAttribute(Tg, 4));
}
const heads = root => { const sk = []; root.traverse(o => { if (o.isSkinnedMesh) sk.push(o); }); const f = re => sk.find(o => re.test(o.material.name));
  return {skin:f(/Skin_Head/), hair:f(/^Hair/), scalp:f(/^Scalp/)}; };
const MID = [0, 1.7, -.03];   // the middle of his head

// his forehead: the dome above the brow brought down (to SHORT of its height, easing in over the first few
// centimetres), and the hair and scalp rolled forward over the skull (ROLL radians, about the middle of his head,
// from the brow up), so the hairline comes down and forward
const BROW = 1.735, EASE = .03, SHORT = .84, ROLL = .13;
export function shapeHead(THREE, root){
  const {skin, hair, scalp} = heads(root); if (!skin || skin.geometry.userData.shaped) return;
  const mid = new THREE.Vector3(...MID), J = new THREE.Matrix3(), R = new THREE.Matrix3(), q = new THREE.Vector3();
  const ease = d => { const t = Math.min(1, Math.max(0, d / EASE)); return [t * t * (3 - 2 * t), 6 * t * (1 - t) / EASE * (t > 0 && t < 1)]; };
  const lower = p => { const d = p.y - BROW; if (d <= 0) return 1; const [e, de] = ease(d), c = 1 - SHORT; p.y = BROW + d * (1 - c * e); return 1 - c * e - c * d * de; };
  const plain = p => { const k = lower(p); return k === 1 ? null : J.set(1, 0, 0, 0, k, 0, 0, 0, 1); };
  const rolled = p => { const k = lower(p), a = ROLL * ease(p.y - BROW + EASE)[0]; if (k === 1 && !a) return null;
    const c = Math.cos(a), s = Math.sin(a); q.subVectors(p, mid); p.set(mid.x + q.x, mid.y + q.y * c - q.z * s, mid.z + q.y * s + q.z * c);
    return R.set(1, 0, 0, 0, c, -s, 0, s, c).multiply(J.set(1, 0, 0, 0, k, 0, 0, 0, 1)); };
  reshape(THREE, skin, plain); skin.geometry.userData.shaped = true;
  [hair, scalp].forEach(m => { if (m && !m.geometry.userData.shaped){ reshape(THREE, m, rolled); m.geometry.userData.shaped = true; } });
}

// the hair: every strand brought in toward the scalp under it (along the line from the middle of his head), to a third
// of the way out, so it lies flat
const SLICK = .36, GAP = .0015;
export function slickHair(THREE, root){
  const {hair, scalp} = heads(root); if (!hair || !scalp || hair.geometry.userData.slick) return;
  const v = new THREE.Vector3(), mid = new THREE.Vector3(...MID), dirs = [], rads = [], d = new THREE.Vector3();
  for (let i = 0, n = scalp.geometry.attributes.position.count; i < n; i++){ scalp.getVertexPosition(i, v); scalp.localToWorld(v).sub(mid); rads.push(v.length()); dirs.push(v.normalize().clone()); }
  reshape(THREE, hair, p => {
    d.subVectors(p, mid); const r = d.length(); d.divideScalar(r || 1);
    // the scalp's radius that way: its vertex nearest in direction
    let best = -2, rs = 0; for (let q = 0; q < dirs.length; q++){ const c = dirs[q].dot(d); if (c > best){ best = c; rs = rads[q]; } }
    if (best > .96 && r > rs) p.copy(mid).addScaledVector(d, rs + Math.max((r - rs) * SLICK, Math.min(r - rs, GAP)));
    return null;
  });
  hair.geometry.userData.slick = true;
}
