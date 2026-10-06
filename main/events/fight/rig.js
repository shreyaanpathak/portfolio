/* THE FIGHT, Smith himself: the rigged Agent Smith model (main/models/agent_smith.glb, "Be Agent Smith" by Miguelangelo
   Rosario, CC BY 4.0) posed by hand, every frame. It has a skeleton but no animation, so the fight moves him the way a
   puppeteer would: where his hands, his feet and his hips should be, where he's looking, how his body leans and turns
   (all in his own space, in metres, facing +z), and the joints are solved to get there (two-bone IK for the limbs, aim
   rotations for the rest). A pose is a set of those numbers; poses blend by mixing the numbers.
     makeSmith(THREE, gltf, {near}) -> {root, set(pose, rate), hit(kind), punch(side, at), look(at), update(dt, t),
                                       hand(side, out), headPos(out), face(out), dispose()}
   near: the full figure; otherwise the small hidden parts (teeth, tongue, tear lines, nails) are left out, for the
   copies in the crowd. Units: metres; he stands 1.86 m tall with his feet at y = 0. */
import {clone as cloneSkinned} from 'three/addons/utils/SkeletonUtils.js';
import {fitKit, shapeHead, slickHair} from './likeness.js';

const HEIGHT = 1.86;
const BONE = {pelvis:'pelvis_03', s1:'spine_01_05', s2:'spine_02_06', s3:'spine_03_07', neck:'neck_01_08', head:'head_010',
  clavL:'clavicle_l_038', armL:'upperarm_l_039', foreL:'lowerarm_l_040', handL:'hand_l_043',
  clavR:'clavicle_r_066', armR:'upperarm_r_067', foreR:'lowerarm_r_068', handR:'hand_r_071',
  thighL:'thigh_l_090', calfL:'calf_l_091', footL:'foot_l_092', ballL:'ball_l_094',
  thighR:'thigh_r_0105', calfR:'calf_r_0106', footR:'foot_r_0108', ballR:'ball_r_0109'};
const HIDDEN = /Tongue|Teeth|Tearline|Eye_Occlusion|Nails|Nosepads|Cornea/;

// the poses: hands, feet (model space, metres), the hips' drop, the body's lean / turn / tilt (radians), the fists
const P = {
  idle:   {hL:[.24, .86, .04], hR:[-.24, .86, .04], fL:[.12, 0, .02], fR:[-.12, 0, -.02], drop:0, lean:.02, turn:0, tilt:0, fist:.25, elbow:1},
  stance: {hL:[.1, 1.42, .34], hR:[-.13, 1.34, .22], fL:[.13, 0, .22], fR:[-.17, 0, -.24], drop:.08, lean:.1, turn:.32, tilt:0, fist:1, elbow:1},
  guard:  {hL:[.08, 1.46, .34], hR:[-.08, 1.44, .31], fL:[.13, 0, .2], fR:[-.16, 0, -.22], drop:.1, lean:.18, turn:.12, tilt:0, fist:1, elbow:1},
  windR:  {hL:[.1, 1.45, .32], hR:[-.34, 1.36, -.3], fL:[.14, 0, .24], fR:[-.18, 0, -.26], drop:.1, lean:.08, turn:.62, tilt:.05, fist:1, elbow:1},
  punchR: {hL:[.14, 1.42, .2], hR:[-.02, 1.58, .62], fL:[.14, 0, .3], fR:[-.18, 0, -.22], drop:.07, lean:.28, turn:-.45, tilt:-.06, fist:1, elbow:.4},
  punchL: {hL:[.03, 1.6, .64], hR:[-.13, 1.45, .2], fL:[.15, 0, .3], fR:[-.17, 0, -.24], drop:.07, lean:.26, turn:.6, tilt:.06, fist:1, elbow:.4},
  block:  {hL:[.06, 1.52, .4], hR:[-.07, 1.47, .38], fL:[.13, 0, .2], fR:[-.17, 0, -.24], drop:.12, lean:.08, turn:.1, tilt:0, fist:1, elbow:1.4},
  hitHead:{hL:[.4, 1.25, -.12], hR:[-.38, 1.3, -.1], fL:[.14, 0, .12], fR:[-.18, 0, -.34], drop:.05, lean:-.42, turn:-.3, tilt:.18, fist:.4, elbow:1},
  hitBody:{hL:[.12, 1.08, .28], hR:[-.14, 1.06, .26], fL:[.14, 0, .16], fR:[-.16, 0, -.3], drop:.16, lean:.62, turn:.1, tilt:-.06, fist:.6, elbow:1},
  down:   {hL:[.3, .5, .42], hR:[-.3, .1, .1], fL:[.16, 0, .4], fR:[-.16, .02, -.55], drop:.5, lean:.4, turn:.1, tilt:.1, fist:.3, elbow:1},
  aim:    {hL:[.08, 1.42, .3], hR:[-.1, 1.5, .66], fL:[.14, 0, .18], fR:[-.18, 0, -.22], drop:.04, lean:.06, turn:-.2, tilt:0, fist:.85, elbow:.25},
  aim2:   {hL:[.14, 1.5, .64], hR:[-.14, 1.5, .64], fL:[.15, 0, .16], fR:[-.15, 0, -.16], drop:.05, lean:.05, turn:0, tilt:0, fist:.85, elbow:.25},
  fly:    {hL:[.18, 1.35, .3], hR:[-.05, 1.62, .6], fL:[.12, .35, -.25], fR:[-.14, .2, -.4], drop:-.05, lean:.5, turn:-.3, tilt:0, fist:1, elbow:.5},
  swing:  {hL:[.25, 1.4, .25], hR:[.05, 1.4, .3], fL:[.15, 0, .24], fR:[-.2, 0, -.24], drop:.1, lean:.15, turn:1.1, tilt:0, fist:1, elbow:.6},
};
const KEYS = Object.keys(P.idle);
export const CURL = {L:1, R:-1};   // which way each hand's fingers curl about its knuckle line
const copyPose = p => { const o = {}; KEYS.forEach(k => o[k] = Array.isArray(p[k]) ? p[k].slice() : p[k]); return o; };

// the burn (Act 7's end): gold veins crack open in him, then he burns away from the chest out, edges glowing,
// like paper held to a flame. Compiled in from the start with the burn at 0, so the end doesn't stall on shaders.
const NOISE = `
  float bH(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float bN(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
    return mix(mix(mix(bH(i), bH(i + vec3(1, 0, 0)), f.x), mix(bH(i + vec3(0, 1, 0)), bH(i + vec3(1, 1, 0)), f.x), f.y),
               mix(mix(bH(i + vec3(0, 0, 1)), bH(i + vec3(1, 0, 1)), f.x), mix(bH(i + vec3(0, 1, 1)), bH(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
  float bF(vec3 p){ return .5 * bN(p) + .25 * bN(p * 2.03) + .125 * bN(p * 4.01) + .0625 * bN(p * 8.07); }`;
// look: {desat 0..1, tint [r, g, b]}: the colour taken out of a texture and a new one put in (his hair, his skin)
function burnable(m, U, look = null){
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = `varying vec3 vBurnP;
` + sh.vertexShader.replace('#include <skinning_vertex>', `#include <skinning_vertex>
  vBurnP = (modelMatrix * vec4(transformed, 1.0)).xyz;`);
    sh.fragmentShader = `uniform float uBurn, uGlow, uSeed; uniform vec3 uCore; varying vec3 vBurnP;
${NOISE}
` + sh.fragmentShader
      .replace('#include <map_fragment>', look ? `#include <map_fragment>
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(.3, .59, .11))) * vec3(${look.tint.map(v => v.toFixed(3)).join(', ')}), ${look.desat.toFixed(2)});` : '#include <map_fragment>')
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        float bv = bF(vBurnP * 4.2 + uSeed) * .55 + distance(vBurnP, uCore) * .55, bth = uBurn * 1.35 - .12;
        if (uBurn > 0. && bv < bth) discard;`)
      .replace('#include <tonemapping_fragment>', `
        float veins = smoothstep(.6, .68, bF(vBurnP * 9. + uSeed * 1.7));
        gl_FragColor.rgb += vec3(1., .66, .25) * veins * uGlow * 5.;
        if (uBurn > 0.){ float d = bv - bth; gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1., .5, .1) * 9., 1. - smoothstep(0., .07, d)); gl_FragColor.rgb += vec3(1., .62, .22) * 3. * (1. - smoothstep(0., .3, d)); }
        #include <tonemapping_fragment>`);
  };
  m.customProgramCacheKey = () => 'smith-burn' + (look ? JSON.stringify(look) : '');
}

export function makeSmith(THREE, gltf, {near = true} = {}){
  const model = cloneSkinned(gltf.scene);
  const bones = {};
  const BU = {uBurn:{value:0}, uGlow:{value:0}, uSeed:{value:Math.random() * 20}, uCore:{value:new THREE.Vector3()}};
  model.traverse(o => {
    if (o.isBone) bones[o.name] = o;
    if (!o.isMesh) return;
    o.frustumCulled = false;   // a skinned mesh's bounds don't follow the pose
    o.castShadow = true; o.receiveShadow = true;
    if (!near && HIDDEN.test(o.material.name)){ o.visible = false; return; }
    // the exporter marked half of him see-through: cloth and skin are solid; hair and lashes are cut out
    const m = o.material = o.material.clone();
    const cut = /Hair|Scalp|Eyelash/.test(m.name), glassy = /Lenses|Tearline|Occlusion/.test(m.name);
    if (!glassy){ m.transparent = false; m.depthWrite = true; if (cut) m.alphaTest = .45; }
    // Hugo Weaving's Smith: a matte black suit (soaked, but cloth, not satin), white shirt, dark tie; near-black hair
    // slicked down with a sheen; pale skin; the lenses black mirrors
    let look = null;
    if (/Suit|pant/.test(m.name)){ m.roughness = .66; m.color.setRGB(.032, .034, .036); m.envMapIntensity = .7; }
    if (/shoes/.test(m.name)){ m.roughness = .16; m.envMapIntensity = 2; }
    if (/Hair|Scalp/.test(m.name)){ m.roughness = .38; m.envMapIntensity = 1.2; look = {desat:.92, tint:[.17, .14, .12]}; }
    if (/Eyelash/.test(m.name)) look = {desat:.9, tint:[.2, .17, .15]};
    if (/Skin/.test(m.name)){ m.roughness = Math.min(m.roughness, .55); m.envMapIntensity = .85; look = {desat:.32, tint:[1.04, .95, .9]}; }
    if (/Lenses/.test(m.name)){ m.color.set(0x020202); m.roughness = .03; m.metalness = .9; m.opacity = .96; m.envMapIntensity = 3; }
    if (/Shirt/.test(m.name)){ m.roughness = .6; }
    if (/Necktie/.test(m.name)){ m.color.multiplyScalar(.55); m.roughness = .45; }
    burnable(m, BU, look);
  });
  // stand him up at his real height, feet on the ground
  model.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(model), k = HEIGHT / (box.max.y - box.min.y);
  model.scale.multiplyScalar(k); model.position.y = -box.min.y * k;
  const root = new THREE.Group(); root.add(model); root.updateMatrixWorld(true);
  const b = {}; for (const key in BONE) b[key] = bones[BONE[key]];
  const rest = new Map(); Object.values(bones).forEach(x => rest.set(x, x.quaternion.clone()));
  const pelvisRestPos = b.pelvis.position.clone();
  const pelvisModel = root.worldToLocal(b.pelvis.getWorldPosition(new THREE.Vector3()));
  shapeHead(THREE, root); slickHair(THREE, root);
  // the earpiece and its cord, the tie bar (the full figure only: in the crowd they'd be a pixel)
  if (near) fitKit(THREE, root).forEach(m => burnable(m.material, BU));
  // which way his face points, in the head bone's own space (measured at rest, where he faces +z)
  const headFwd = new THREE.Vector3(0, 0, 1).applyQuaternion(b.head.getWorldQuaternion(new THREE.Quaternion()).invert()).normalize();
  // the fingers, to make a fist: each joint curls about the line of the knuckles
  const fingers = {L:[], R:[]};
  Object.values(bones).forEach(x => { const m = /^(index|middle|ring|pinky|thumb)_0([123])_([lr])_/.exec(x.name); if (m) fingers[m[3].toUpperCase()].push({bone:x, thumb:m[1] === 'thumb', j:+m[2]}); });
  const knuckle = {L:[bones[Object.keys(bones).find(n => /^index_01_l_/.test(n))], bones[Object.keys(bones).find(n => /^pinky_01_l_/.test(n))]], R:[bones[Object.keys(bones).find(n => /^index_01_r_/.test(n))], bones[Object.keys(bones).find(n => /^pinky_01_r_/.test(n))]]};

  // ---------- the solver ----------
  const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
  const tq = Q(), pq = Q(), pqi = Q(), wq = Q(), d0 = V(), d1 = V(), a = V(), c = V(), t = V(), e = V(), pole = V(), tmp = V(), rq = Q(), mq = Q(), mqi = Q();
  const wpos = (o, out) => o.getWorldPosition(out);
  // turn a bone by a rotation given in the world
  function turnWorld(bone, q){
    bone.parent.getWorldQuaternion(pq); pqi.copy(pq).invert();
    bone.quaternion.premultiply(tq.copy(pqi).multiply(q).multiply(pq)); bone.updateMatrixWorld(true);
  }
  // turn a bone by a rotation given in his own space (about his own axes)
  function turnModel(bone, ex, ey, ez){
    if (!ex && !ey && !ez) return;
    root.getWorldQuaternion(mq); mqi.copy(mq).invert();
    rq.setFromEuler(new THREE.Euler(ex, ey, ez, 'YXZ'));
    turnWorld(bone, wq.copy(mq).multiply(rq).multiply(mqi));
  }
  // aim a bone so its child lies on the line to a point
  function aim(bone, child, at, w = 1){
    wpos(bone, a); wpos(child, c);
    d0.subVectors(c, a).normalize(); d1.subVectors(at, a).normalize();
    wq.setFromUnitVectors(d0, d1); if (w < 1) wq.slerp(tq.identity(), 1 - w);
    turnWorld(bone, wq);
  }
  // two bones (shoulder-elbow-wrist, hip-knee-ankle) reaching for a point, the middle joint bending toward a pole
  function reach(up, mid, end, target, polePt){
    wpos(up, a); wpos(mid, e); wpos(end, c);
    const la = a.distanceTo(e), lb = e.distanceTo(c);
    t.copy(target); let dist = a.distanceTo(t);
    const max = (la + lb) * .999; if (dist > max){ t.sub(a).setLength(max).add(a); dist = max; }
    dist = Math.max(dist, Math.abs(la - lb) + 1e-3);
    const x = (la * la - lb * lb + dist * dist) / (2 * dist), h = Math.sqrt(Math.max(0, la * la - x * x));
    d1.subVectors(t, a).normalize();
    pole.subVectors(polePt, a); pole.addScaledVector(d1, -pole.dot(d1));
    if (pole.lengthSq() < 1e-8) pole.set(0, -1, 0); pole.normalize();
    tmp.copy(a).addScaledVector(d1, x).addScaledVector(pole, h);   // where the elbow (knee) should be
    aim(up, mid, tmp);
    aim(mid, end, t);
  }
  const W = (x, y, z, out) => root.localToWorld(out.set(x, y, z));
  function fist(side, amt){
    if (amt <= 0) return;
    const [i0, i1] = knuckle[side]; if (!i0 || !i1) return;
    wpos(i0, a); wpos(i1, c); const axis = d0.subVectors(c, a).normalize();
    const s = CURL[side];
    fingers[side].forEach(f => {
      const ang = amt * (f.thumb ? .45 : f.j === 1 ? 1.25 : f.j === 2 ? 1.5 : 1.0) * s;
      if (f.thumb) return void turnWorld(f.bone, wq.setFromAxisAngle(axis, ang * .6));
      turnWorld(f.bone, wq.setFromAxisAngle(axis, ang));
    });
  }

  // ---------- the pose, and what's laid over it ----------
  const cur = copyPose(P.idle), goal = copyPose(P.idle);
  let rate = 8;
  const over = {hitT:0, hitKind:null, punchT:0, punchSide:'R', punchAt:V(), lookAt:null, breath:Math.random() * 6};
  function set(pose, r = 8){ const p = typeof pose === 'string' ? P[pose] : pose; if (!p) return; KEYS.forEach(k => { goal[k] = Array.isArray(p[k]) ? p[k].slice() : p[k]; }); rate = r; }
  function snap(pose){ set(pose); KEYS.forEach(k => { cur[k] = Array.isArray(goal[k]) ? goal[k].slice() : goal[k]; }); }
  const hv = V(), hv2 = V(), fv = V(), pp = V(), look = V();

  function update(dt, time){
    // ease toward the goal
    const u = 1 - Math.exp(-rate * dt);
    KEYS.forEach(k => { if (Array.isArray(cur[k])) for (let i = 0; i < 3; i++) cur[k][i] += (goal[k][i] - cur[k][i]) * u; else cur[k] += (goal[k] - cur[k]) * u; });
    over.hitT = Math.max(0, over.hitT - dt); over.punchT = Math.max(0, over.punchT - dt);
    // back to rest, then pose
    rest.forEach((q, bone) => bone.quaternion.copy(q));
    b.pelvis.position.copy(pelvisRestPos);
    root.updateMatrixWorld(true);
    const br = Math.sin(time * 1.7 + over.breath) * .006;
    // the hips: down by `drop`, the whole body turning and leaning from them
    W(pelvisModel.x, pelvisModel.y - cur.drop + br, pelvisModel.z + cur.lean * .05, pp);
    b.pelvis.parent.worldToLocal(b.pelvis.position.copy(pp)); b.pelvis.updateMatrixWorld(true);
    turnModel(b.pelvis, 0, cur.turn * .35, 0);
    // the spine carries the rest of the lean and the turn, and the side tilt; a hit snaps it
    const jolt = over.hitT > 0 ? Math.sin(over.hitT / .28 * Math.PI) : 0;
    const lean = cur.lean + (over.hitKind === 'head' ? -.25 : over.hitKind === 'body' ? .3 : 0) * jolt;
    [b.s1, b.s2, b.s3].forEach(s => turnModel(s, lean / 3, cur.turn * .65 / 3, cur.tilt / 3 + (over.hitKind === 'head' ? .05 * jolt : 0)));
    // the legs: feet planted where the pose puts them, knees forward
    for (const s of ['L', 'R']){
      const f = cur['f' + s]; W(f[0], f[1] + .085, f[2], hv);
      W(f[0] * 1.2, .5, f[2] + 1.2, hv2);
      reach(b['thigh' + s], b['calf' + s], b['foot' + s], hv, hv2);
      // keep the foot flat, pointing where he faces
      W(f[0] + .02 * (s === 'L' ? 1 : -1), f[1] + .02, f[2] + .24, fv); aim(b['foot' + s], b['ball' + s], fv, .9);
    }
    // the arms: hands to the pose (or the punch), elbows down and out
    for (const s of ['L', 'R']){
      const h = cur['h' + s], side = s === 'L' ? 1 : -1;
      W(h[0], h[1], h[2], hv);
      if (over.punchT > 0 && over.punchSide === s){ const k = Math.sin(Math.min(1, (.22 - over.punchT) / .22) * Math.PI); hv.lerp(over.punchAt, k * .9); }
      W(side * (.55 + .2 * cur.elbow), .7 + .25 * (1 - cur.elbow), -.35 * cur.elbow + .2, hv2);
      turnModel(b['clav' + s], 0, 0, side * -.08 * (h[1] > 1.45 ? 1 : 0));
      reach(b['arm' + s], b['fore' + s], b['hand' + s], hv, hv2);
      fist(s, cur.fist);
    }
    // the head: he looks at you, whatever else he's doing
    if (over.lookAt){
      wpos(b.head, a);
      fv.copy(headFwd).applyQuaternion(b.head.getWorldQuaternion(wq));
      look.subVectors(over.lookAt, a).normalize();
      tq.setFromUnitVectors(fv, look); const k = over.hitT > 0 ? .3 : .85;
      turnWorld(b.neck, rq.identity().slerp(tq, k * .45));
      fv.copy(headFwd).applyQuaternion(b.head.getWorldQuaternion(wq)); tq.setFromUnitVectors(fv, look);
      turnWorld(b.head, rq.identity().slerp(tq, k * .7));
    }
    if (over.hitKind === 'head' && over.hitT > 0) turnModel(b.head, -.5 * jolt, .4 * jolt * over.hitSide, 0);
    wpos(b.s2, BU.uCore.value);   // the burn starts in his chest
  }

  return {
    root, bones:b, poses:P,
    set, snap,
    // a blow lands on him: his head snaps or he doubles over
    hit(kind = 'head', side = 1){ over.hitT = .28; over.hitKind = kind; over.hitSide = side; },
    // a quick strike at a point in the world, laid over whatever pose he's in
    punch(side, at){ over.punchT = .22; over.punchSide = side; over.punchAt.copy(at); },
    look(at){ over.lookAt = at ? (over.lookAt || V()).copy(at) : null; },
    update,
    hand(side, out = V()){ return wpos(b['hand' + side], out); },
    headPos(out = V()){ return wpos(b.head, out).add(tmp.set(0, .1, 0)); },
    face(out = V()){ wpos(b.head, out); return out.add(tmp.set(0, .08, .1).applyQuaternion(root.getWorldQuaternion(wq))); },
    meshes(){ const m = []; model.traverse(o => { if (o.isMesh && o.visible) m.push(o); }); return m; },
    burn:BU,   // {uBurn 0..1: burnt away; uGlow 0..1: the gold showing through him first}
    dispose(){ root.traverse(o => { if (o.isMesh) o.material.dispose(); }); },
  };
}
