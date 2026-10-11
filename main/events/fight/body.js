/* THE FIGHT, a body: Smith (main/models/smith.glb, the zip's Agent Smith) or you (main/models/you.glb, the Neo model in
   its long black coat), both on the shared skeleton (tools/rig_onto.py), so every move plays on either.
     makeBody(THREE, gltf, {kind:'smith'|'you', near}) -> {root, bones, kind, burn, rest(), pose(p), solve(t),
       aimHead(at, k), reachLeg(side, target, pole), fist(side, amount), hand(side, out), foot(side, out), headPos(out), face(out), chest(out),
       hurt(out), meshes(), headMeshes(), dispose()}
   pose(p) + solve(): the posing language the hand-keyed moves are written in (moves.js bakes them into clips): where
   the hands and feet are (his own space, metres, facing +z, feet at y = 0), the hips' drop, the body's lean / turn /
   tilt (radians), the fists (0 open .. 1 shut; fistL / fistR for one hand, -1 to follow fist), the elbows (1 down, 0 straight), the
   palms (palmL / palmR: the way one faces, in his own space; null: in toward the middle, turning down as the arm reaches out), and the whole body's lift (metres)
   and pitch / yaw / roll about the hips (for flips, spins, flight). The limbs are solved to their points (two-bone IK,
   knees and elbows bending toward poles), then the body is turned as one from the hips.
   The burn (Act 7's end, burn.js) is compiled into every material from the start: burn.uBurn, uGlow, uSeed, uCore; and a
   ripple through the surface (burn.uRipple: a point and how strong, uRippleT its clock), for a face knocked loose. And
   burn.uNear (m): seen from his own eyes (the camera within 6 cm of burn.uEye), what's nearer than that dissolves, so
   a sleeve swinging past them never fills the view. */
import { clone as cloneSkinned } from "three/addons/utils/SkeletonUtils.js";

// a blow's limb, by its short name, and the bone it lands with: hands, feet (the balls of them), elbows (the forearm's
// root) and knees (the shin's root)
export const LIMB_BONES = {
  hL: "hand_l",
  hR: "hand_r",
  fL: "ball_l",
  fR: "ball_r",
  eL: "lowerarm_l",
  eR: "lowerarm_r",
  kL: "calf_l",
  kR: "calf_r",
};

export const KEYS = [
  "hL",
  "hR",
  "fL",
  "fR",
  "drop",
  "lean",
  "turn",
  "tilt",
  "fist",
  "fistL",
  "fistR",
  "elbow",
  "lift",
  "pitch",
  "yaw",
  "roll",
  "palmL",
  "palmR",
];
export const NEUTRAL = {
  hL: [0.24, 0.86, 0.04],
  hR: [-0.24, 0.86, 0.04],
  fL: [0.12, 0, 0.02],
  fR: [-0.12, 0, -0.02],
  drop: 0,
  lean: 0.02,
  turn: 0,
  tilt: 0,
  fist: 0.25,
  fistL: -1,
  fistR: -1,
  elbow: 1,
  lift: 0,
  pitch: 0,
  yaw: 0,
  roll: 0,
  palmL: null,
  palmR: null,
};
export const CURL = { L: 1, R: -1 }; // which way each hand's fingers curl about its knuckle line
export const FIST = {
  knuckle: 1.3,
  middle: 2.2,
  tip: 1.6, // how far each finger joint turns in a shut fist (radians)
  thumbFront: 0.006,
  thumbBack: 0.016,
}; // and where the thumb lies: off the shut fingers' front, back from their middle joints (metres)
const HIDDEN = /Smith_(mouth|eyes)$/; // too small to matter in the crowd

// the burn: gold veins crack open, then the body burns away from the chest out, edges glowing like paper in a flame.
// look: {desat 0..1, tint [r, g, b]}: colour taken out of a texture and another put in (the suits, your shirt)
const NOISE = `
  float bH(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float bN(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
    return mix(mix(mix(bH(i), bH(i + vec3(1, 0, 0)), f.x), mix(bH(i + vec3(0, 1, 0)), bH(i + vec3(1, 1, 0)), f.x), f.y),
               mix(mix(bH(i + vec3(0, 0, 1)), bH(i + vec3(1, 0, 1)), f.x), mix(bH(i + vec3(0, 1, 1)), bH(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
  float bF(vec3 p){ return .5 * bN(p) + .25 * bN(p * 2.03) + .125 * bN(p * 4.01) + .0625 * bN(p * 8.07); }`;
// the ink (his copy attempt): black spreading over you from a point (uInkC), uInk 0 none to 1 (about 0.9 m round it)
const INK = `
        float inkK = smoothstep(0., .1, uInk * .9 - distance(vBurnP, uInkC) + bF(vBurnP * 6. + uSeed) * .22) * step(.001, uInk);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.008, .009, .01), inkK);`;
export function burnable(m, U, look = null, { instanced = false } = {}) {
  // instanced (the crowd): each copy's burn and glow come from its own attribute, and its chest from its own matrix
  const LU = {
    uLookDesat: { value: look ? look.desat : 0 },
    uLookTint: { value: look ? look.tint.slice() : [1, 1, 1] },
  }; // (this part's own look; the program is shared)
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U, LU);
    sh.vertexShader =
      (instanced
        ? "attribute vec2 aBurn; varying vec2 vBurnI; varying vec3 vCoreI;" +
          String.fromCharCode(10)
        : "uniform vec4 uRipple; uniform float uRippleT;" +
          String.fromCharCode(10)) +
      `varying vec3 vBurnP;
` +
      sh.vertexShader.replace(
        "#include <skinning_vertex>",
        `#include <skinning_vertex>
  vBurnP = (modelMatrix * ${instanced ? "instanceMatrix * " : ""}vec4(transformed, 1.0)).xyz;${
    instanced
      ? ""
      : `
  { float rd = distance(vBurnP, uRipple.xyz); transformed += objectNormal * uRipple.w * exp(-rd * rd * 14.) * sin(rd * 46. - uRippleT * 34.) * .045; }`
  }${
    instanced
      ? `
  vBurnI = aBurn; vCoreI = (modelMatrix * instanceMatrix * vec4(0., 1.3, 0., 1.)).xyz;`
      : ""
  }`,
      );
    sh.fragmentShader =
      `uniform float uBurn, uGlow, uSeed, uInk, uLookDesat; uniform vec3 uCore, uInkC, uLookTint; varying vec3 vBurnP;${instanced ? " varying vec2 vBurnI; varying vec3 vCoreI;" : " uniform float uNear; uniform vec3 uEye;"}
${NOISE}
` +
      sh.fragmentShader
        .replace(
          "#include <map_fragment>",
          `#include <map_fragment>
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(.3, .59, .11))) * uLookTint, uLookDesat);` +
            INK,
        )
        .replace(
          "#include <roughnessmap_fragment>",
          `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, .06, inkK);`,
        ) // (the ink: a liquid's sheen)
        .replace(
          "#include <metalnessmap_fragment>",
          `#include <metalnessmap_fragment>
        metalnessFactor = mix(metalnessFactor, .55, inkK);`,
        )
        .replace(
          "#include <clipping_planes_fragment>",
          `#include <clipping_planes_fragment>
        ${instanced ? "float burnK = vBurnI.x, glowK = vBurnI.y; vec3 core = vCoreI;" : "float burnK = uBurn, glowK = uGlow; vec3 core = uCore;"}
        float bv = bF(vBurnP * 4.2 + uSeed) * .55 + distance(vBurnP, core) * .55, bth = burnK * 1.35 - .12;
        if (burnK > 0. && bv < bth) discard;${
          instanced
            ? ""
            : `
        if (uNear > 0. && distance(cameraPosition, uEye) < .06){   // (seen from his own eyes: what's nearer than uNear dissolves)
          vec2 bq = floor(gl_FragCoord.xy), bh = floor(bq * .5);
          float bayer = fract(dot(bq, vec2(.5, bq.y * .75))) + .25 * fract(dot(bh, vec2(.5, bh.y * .75)));
          if (smoothstep(uNear * .62, uNear, distance(vBurnP, cameraPosition)) <= bayer) discard; }`
        }`,
        )
        .replace(
          "#include <tonemapping_fragment>",
          `
        float veins = smoothstep(.6, .68, bF(vBurnP * 9. + uSeed * 1.7));
        gl_FragColor.rgb += vec3(1., .66, .25) * veins * glowK * 5.;
        if (burnK > 0.){ float d = bv - bth; gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1., .5, .1) * 9., 1. - smoothstep(0., .07, d)); gl_FragColor.rgb += vec3(1., .62, .22) * 3. * (1. - smoothstep(0., .3, d)); }
        #include <tonemapping_fragment>`,
        );
  };
  m.customProgramCacheKey = () => "fight-burn" + (instanced ? "-i" : ""); // (the look is a uniform: one program for every part of a kind)
}
// how each figure's parts are dressed: [pattern, {material props}, look]
const DRESS = {
  smith: [
    [
      /Smith_(coat\d|arm[LR]|leg[LR])$/,
      { roughness: 0.36, metalness: 0, envMapIntensity: 1.05 },
      { desat: 0.9, tint: [0.24, 0.25, 0.27] },
    ], // the suit: near black, soaked (the rain's sheen on it, as in the films)
    [/Smith_shirt$/, { roughness: 0.6 }, null],
    [/Smith_tie$/, { roughness: 0.45 }, { desat: 0.6, tint: [0.5, 0.5, 0.52] }],
    [
      /Smith_(face|head|hands|mouth)$/,
      { roughness: 0.38, envMapIntensity: 0.95 },
      { desat: 0.25, tint: [1.03, 0.96, 0.92] },
    ],
    [
      /Smith_hair$/,
      { roughness: 0.26, envMapIntensity: 1.2 },
      { desat: 0.9, tint: [0.2, 0.17, 0.15] },
    ],
    [
      /Smith_sunglasses$/,
      { roughness: 0.08, metalness: 0.85, envMapIntensity: 2.6 },
      { desat: 1, tint: [0.08, 0.08, 0.08] },
    ],
    [/Smith_shoes$/, { roughness: 0.18, envMapIntensity: 2 }, null],
    [/Smith_earheadset$/, { roughness: 0.2 }, null],
  ],
  you: [
    // (the Neo model, main/models/you.glb, made by tools/rig_onto.js: its parts named for what they are)
    [
      /^neo_(chest|back|sleeves|skirt_front|skirt_back)$/,
      { roughness: 0.4, metalness: 0, envMapIntensity: 0.85 },
      { desat: 0.9, tint: [0.3, 0.31, 0.32] },
    ], // the long coat: near black, soaked (the overcast light running off it)
    [
      /^neo_legs$/,
      { roughness: 0.42, metalness: 0, envMapIntensity: 0.8 },
      { desat: 0.9, tint: [0.3, 0.31, 0.32] },
    ],
    [/^neo_shoes$/, { roughness: 0.22, envMapIntensity: 2 }, null],
    [
      /^neo_(glasses|lenses)$/,
      { roughness: 0.08, metalness: 0.85, envMapIntensity: 2.6 },
      null,
    ],
    [/^neo_(hair|hair_back)$/, { roughness: 0.28, envMapIntensity: 1.2 }, null],
    [
      /^neo_(face|ears|head|neck|hands)$/,
      { roughness: 0.4, envMapIntensity: 0.95 },
      null,
    ],
  ],
};
const HEADS = {
  smith: /Smith_(face|head|hair|eyes|mouth|sunglasses|earheadset)$/,
  you: /^neo_(face|ears|head|hair|hair_back|glasses|lenses|neck)$/,
};

export { DRESS };
export function makeBody(THREE, gltf, { kind = "smith", near = true } = {}) {
  const model = cloneSkinned(gltf.scene),
    root = new THREE.Group();
  root.add(model);
  const bones = {},
    BU = {
      uBurn: { value: 0 },
      uGlow: { value: 0 },
      uSeed: { value: Math.random() * 20 },
      uCore: { value: new THREE.Vector3() },
      uInk: { value: 0 },
      uInkC: { value: new THREE.Vector3() },
      uRipple: { value: new THREE.Vector4() },
      uRippleT: { value: 0 },
      uNear: { value: 0 },
      uEye: { value: new THREE.Vector3(0, -1e3, 0) },
    };
  model.traverse((o) => {
    if (o.isBone) bones[o.name] = o;
    if (!o.isMesh) return;
    o.castShadow = near;
    o.receiveShadow = true;
    if (!near && HIDDEN.test(o.material.name)) {
      o.visible = false;
      return;
    }
    const m = (o.material = o.material.clone());
    let look = null;
    for (const [re, props, lk] of DRESS[kind] || [])
      if (re.test(m.name)) {
        Object.assign(m, props);
        look = lk;
        break;
      }
    burnable(m, BU, look);
  });
  root.updateMatrixWorld(true);
  // culled as a whole body: each part's bounds are a sphere round all of him (2.4 m from the hips: enough for a
  // kick, a flip, lying flat), in that part's own space; a skinned part's own bounds would follow its bind pose, not him
  const whole = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 2.4),
    toPart = new THREE.Matrix4();
  model.traverse((o) => {
    if (!o.isMesh) return;
    toPart.copy(o.matrixWorld).invert();
    o.boundingSphere = whole.clone().applyMatrix4(toPart);
    o.frustumCulled = true;
  });
  const restQ = new Map();
  Object.values(bones).forEach((b) => restQ.set(b, b.quaternion.clone()));
  const pelvisRest = bones.pelvis.position.clone();
  const V = () => new THREE.Vector3(),
    Q = () => new THREE.Quaternion();
  const pelvisModel = root.worldToLocal(bones.pelvis.getWorldPosition(V()));
  // which way the face points in the head bone's own space (at rest he faces +z)
  const headFwd = V()
    .set(0, 0, 1)
    .applyQuaternion(bones.head.getWorldQuaternion(Q()).invert())
    .normalize();
  // the fingers, for the fists: each joint curls about the line of the knuckles
  const fingers = { L: [], R: [] },
    knuckle = {
      L: [bones.index_01_l, bones.pinky_01_l],
      R: [bones.index_01_r, bones.pinky_01_r],
    };
  Object.values(bones).forEach((x) => {
    const m = /^(index|middle|ring|pinky|thumb)_0([123])_([lr])$/.exec(x.name);
    if (m)
      fingers[m[3].toUpperCase()].push({
        bone: x,
        thumb: m[1] === "thumb",
        j: +m[2],
      });
  });
  const side = (s) => s.toLowerCase();
  const armLen = {};
  ["L", "R"].forEach((s) => {
    const x = s.toLowerCase(),
      u = bones["upperarm_" + x].getWorldPosition(V()),
      l = bones["lowerarm_" + x].getWorldPosition(V()),
      h = bones["hand_" + x].getWorldPosition(V());
    armLen[s] = u.distanceTo(l) + l.distanceTo(h);
  });

  // ---------- the solver ----------
  const tq = Q(),
    pq = Q(),
    pqi = Q(),
    wq = Q(),
    mq = Q(),
    mqi = Q(),
    rq = Q(),
    d0 = V(),
    d1 = V(),
    a = V(),
    c = V(),
    e = V(),
    t = V(),
    pole = V(),
    tmp = V(),
    hv = V(),
    hv2 = V(),
    fv = V(),
    pp = V();
  const wpos = (o, out) => o.getWorldPosition(out);
  function turnWorld(bone, q) {
    bone.parent.getWorldQuaternion(pq);
    pqi.copy(pq).invert();
    bone.quaternion.premultiply(tq.copy(pqi).multiply(q).multiply(pq));
    bone.updateMatrixWorld(true);
  }
  function turnModel(bone, ex, ey, ez) {
    if (!ex && !ey && !ez) return;
    root.getWorldQuaternion(mq);
    mqi.copy(mq).invert();
    rq.setFromEuler(new THREE.Euler(ex, ey, ez, "YXZ"));
    turnWorld(bone, wq.copy(mq).multiply(rq).multiply(mqi));
  }
  function aim(bone, child, at, w = 1) {
    wpos(bone, a);
    wpos(child, c);
    d0.subVectors(c, a).normalize();
    d1.subVectors(at, a).normalize();
    wq.setFromUnitVectors(d0, d1);
    if (w < 1) wq.slerp(tq.identity(), 1 - w);
    turnWorld(bone, wq);
  }
  function reach(up, mid, end, target, polePt) {
    wpos(up, a);
    wpos(mid, e);
    wpos(end, c);
    const la = a.distanceTo(e),
      lb = e.distanceTo(c);
    t.copy(target);
    let dist = a.distanceTo(t);
    const max = (la + lb) * 0.999;
    if (dist > max) {
      t.sub(a).setLength(max).add(a);
      dist = max;
    }
    dist = Math.max(dist, Math.abs(la - lb) + 1e-3);
    const x = (la * la - lb * lb + dist * dist) / (2 * dist),
      h = Math.sqrt(Math.max(0, la * la - x * x));
    d1.subVectors(t, a).normalize();
    pole.subVectors(polePt, a);
    pole.addScaledVector(d1, -pole.dot(d1));
    if (pole.lengthSq() < 1e-8) pole.set(0, -1, 0);
    pole.normalize();
    tmp.copy(a).addScaledVector(d1, x).addScaledVector(pole, h);
    aim(up, mid, tmp);
    aim(mid, end, t);
  }
  const W = (x, y, z, out) => root.localToWorld(out.set(x, y, z));
  const thumb = {
    L: [1, 2, 3].map((j) => bones[`thumb_0${j}_l`]),
    R: [1, 2, 3].map((j) => bones[`thumb_0${j}_r`]),
  };
  const hf = V(),
    hk = V(),
    hp = V(),
    tf = V(),
    tp = V(),
    bm = new THREE.Matrix4(),
    bq = Q(),
    cq = Q(),
    xq = Q(),
    zx = V();
  const ta = V(),
    tb = V(),
    tfr = V(),
    tpole = V();
  function fist(s, amt) {
    if (amt <= 0) return;
    const [i0, i1] = knuckle[s];
    if (!i0 || !i1) return;
    wpos(i0, a);
    wpos(i1, c);
    const axis = d0.subVectors(c, a).normalize().clone(),
      k = CURL[s];
    fingers[s].forEach((f) => {
      if (!f.thumb)
        turnWorld(
          f.bone,
          wq.setFromAxisAngle(
            axis,
            amt *
              (f.j === 1 ? FIST.knuckle : f.j === 2 ? FIST.middle : FIST.tip) *
              k,
          ),
        );
    });
    // the thumb: across the front of the shut fingers, its last joint over the first finger's middle one and its tip
    // over the second's (the front: the way the first finger folded); amt of the way there from where it was
    const [t1, t2, t3] = thumb[s],
      x = side(s);
    if (!t1 || !t2 || !t3) return;
    handFrame(s, hf, hp);
    wpos(bones["index_01_" + x], a);
    wpos(bones["index_02_" + x], c);
    tfr.subVectors(c, a);
    tfr.addScaledVector(hf, -tfr.dot(hf)).normalize();
    wpos(t2, a);
    wpos(t3, c);
    const dl = a.distanceTo(c) * 0.8;
    tb.subVectors(c, a).setLength(dl).add(c);
    wpos(bones["middle_02_" + x], e);
    tb.lerp(
      e
        .addScaledVector(tfr, FIST.thumbFront * 0.85)
        .addScaledVector(hf, -FIST.thumbBack),
      amt,
    );
    ta.copy(c).lerp(
      wpos(bones["index_02_" + x], e)
        .addScaledVector(tfr, FIST.thumbFront)
        .addScaledVector(hf, -FIST.thumbBack),
      amt,
    );
    wpos(bones["index_01_" + x], tpole);
    wpos(bones["pinky_01_" + x], e);
    tpole.sub(e).setLength(0.03).add(a).addScaledVector(hf, -0.02);
    reach(t1, t2, t3, ta, tpole);
    wpos(t2, a);
    wpos(t3, c);
    d0.subVectors(c, a).normalize();
    d1.subVectors(tb, c).normalize();
    turnWorld(t3, wq.setFromUnitVectors(d0, d1));
  }
  // the hand's own frame: along it (wrist to the middle knuckle), and the way its palm faces
  function handFrame(s, outF, outP) {
    const x = side(s);
    wpos(bones["hand_" + x], a);
    wpos(bones["middle_01_" + x], c);
    outF.subVectors(c, a).normalize();
    wpos(bones["index_01_" + x], c);
    wpos(bones["pinky_01_" + x], e);
    hk.subVectors(e, c).normalize();
    outP.crossVectors(outF, hk).multiplyScalar(s === "L" ? -1 : 1);
    outP.addScaledVector(outF, -outP.dot(outF)).normalize();
  }
  const basis = (f, p, out) =>
    out.setFromRotationMatrix(bm.makeBasis(f, p, zx.crossVectors(f, p)));
  // the wrist: the hand straight out of the forearm, its palm turned to face `palm` (a world direction); half the
  // turn is taken along the forearm, the rest at the wrist, so neither twists like a sweet wrapper. The turn is kept
  // continuous from one solve to the next (lastTurn, cleared by rest()): with the palm wanted nearly opposite to where
  // it faces, it would otherwise flip from a half turn one way to a half turn the other between two frames
  const lastTurn = { L: null, R: null };
  function wrist(s, palm) {
    const x = side(s),
      lo = bones["lowerarm_" + x],
      hb = bones["hand_" + x];
    wpos(lo, a);
    wpos(hb, c);
    tf.subVectors(c, a).normalize();
    tp.copy(palm).addScaledVector(tf, -palm.dot(tf));
    if (tp.lengthSq() < 1e-6) return;
    tp.normalize();
    handFrame(s, hf, hp);
    hp.addScaledVector(tf, -hp.dot(tf));
    if (hp.lengthSq() < 1e-6) return;
    hp.normalize();
    let ang = Math.atan2(tf.dot(zx.crossVectors(hp, tp)), hp.dot(tp));
    const was = lastTurn[s];
    if (was !== null) {
      while (ang - was > Math.PI) ang -= Math.PI * 2;
      while (ang - was < -Math.PI) ang += Math.PI * 2;
    }
    lastTurn[s] = ang;
    turnWorld(lo, xq.setFromAxisAngle(tf, ang * 0.5));
    handFrame(s, hf, hp);
    basis(tf, tp, bq);
    basis(hf, hp, cq);
    turnWorld(hb, bq.multiply(cq.invert()));
  }
  // the head and neck turned toward a point in the world (k: how much)
  function aimHead(at, k = 0.85) {
    if (!at) return;
    wpos(bones.head, a);
    const look = d1.subVectors(at, a).normalize().clone();
    fv.copy(headFwd).applyQuaternion(bones.head.getWorldQuaternion(wq));
    tq.setFromUnitVectors(fv, look);
    turnWorld(bones.neck_01, rq.identity().slerp(tq, k * 0.45));
    fv.copy(headFwd).applyQuaternion(bones.head.getWorldQuaternion(wq));
    tq.setFromUnitVectors(fv, look);
    turnWorld(bones.head, rq.identity().slerp(tq, k * 0.7));
  }
  function rest() {
    lastTurn.L = lastTurn.R = null;
    restQ.forEach((q, b) => b.quaternion.copy(q));
    bones.pelvis.position.copy(pelvisRest);
    root.updateMatrixWorld(true);
  }

  // ---------- the pose ----------
  const cur = {};
  KEYS.forEach((k) => {
    cur[k] = Array.isArray(NEUTRAL[k]) ? NEUTRAL[k].slice() : NEUTRAL[k];
  });
  function pose(p) {
    KEYS.forEach((k) => {
      if (p[k] === undefined) return;
      if (Array.isArray(p[k])) cur[k] = p[k].slice();
      else cur[k] = p[k];
    });
  }
  function solve(time = 0) {
    rest();
    const br = Math.sin(time * 1.7) * 0.005;
    W(
      pelvisModel.x,
      pelvisModel.y - cur.drop + br,
      pelvisModel.z + cur.lean * 0.05,
      pp,
    );
    bones.pelvis.parent.worldToLocal(bones.pelvis.position.copy(pp));
    bones.pelvis.updateMatrixWorld(true);
    turnModel(bones.pelvis, 0, cur.turn * 0.35, 0);
    ["spine_01", "spine_02", "spine_03"].forEach((s) =>
      turnModel(bones[s], cur.lean / 3, (cur.turn * 0.65) / 3, cur.tilt / 3),
    );
    for (const s of ["L", "R"]) {
      const f = cur["f" + s],
        x = side(s);
      W(f[0], f[1] + 0.085, f[2], hv);
      W(f[0] * 1.2, 0.5 + f[1], f[2] + 1.2, hv2);
      reach(
        bones["thigh_" + x],
        bones["calf_" + x],
        bones["foot_" + x],
        hv,
        hv2,
      );
      W(f[0] + 0.02 * (s === "L" ? 1 : -1), f[1] + 0.02, f[2] + 0.24, fv);
      aim(bones["foot_" + x], bones["ball_" + x], fv, 0.9);
    }
    for (const s of ["L", "R"]) {
      const h = cur["h" + s],
        sx = s === "L" ? 1 : -1,
        x = side(s);
      W(h[0], h[1], h[2], hv);
      W(
        sx * (0.55 + 0.2 * cur.elbow),
        0.7 + 0.25 * (1 - cur.elbow),
        -0.35 * cur.elbow + 0.2,
        hv2,
      );
      const up = Math.max(0, Math.min(1, (h[1] - 1.38) / 0.14)); // (the shoulder rising with a raised hand: eased in, never a step)
      turnModel(
        bones["clavicle_" + x],
        0,
        0,
        sx * -0.08 * up * up * (3 - 2 * up),
      );
      reach(
        bones["upperarm_" + x],
        bones["lowerarm_" + x],
        bones["hand_" + x],
        hv,
        hv2,
      );
      // the palm: in toward the middle while the arm is bent, turning down as it reaches out (a punch lands knuckles
      // first, palm down); or the move's own
      const pm = cur["palm" + s];
      if (pm) tmp.set(pm[0], pm[1], pm[2]);
      else {
        wpos(bones["upperarm_" + x], a);
        const ext = Math.min(1, a.distanceTo(hv) / armLen[s]),
          u = Math.max(0, Math.min(1, (ext - 0.45) / 0.52)),
          k = u * u * (3 - 2 * u);
        tmp.set(-sx * (1 - k), -k - 0.15, 0.1 * (1 - k));
      } // (turning over most of the reach, eased, so a fast punch doesn't wrench the forearm)
      tmp.applyQuaternion(root.getWorldQuaternion(mq)).normalize();
      wrist(s, tmp.clone());
      fist(s, cur["fist" + s] >= 0 ? cur["fist" + s] : cur.fist);
    }
    // the whole body, turned as one about the hips, and lifted
    if (cur.pitch || cur.yaw || cur.roll)
      turnModel(bones.pelvis, cur.pitch, cur.yaw, cur.roll);
    if (cur.lift) {
      bones.pelvis.position.y +=
        cur.lift / bones.pelvis.parent.getWorldScale(tmp).y;
      bones.pelvis.updateMatrixWorld(true);
    }
  }

  const hurtList = [
    { bone: "head", up: 0.08, r: 0.13, part: "head" },
    { bone: "spine_03", up: 0.06, r: 0.2, part: "body" },
    { bone: "spine_01", up: 0, r: 0.19, part: "body" },
    { bone: "calf_l", up: 0.2, r: 0.12, part: "legs" },
    { bone: "calf_r", up: 0.2, r: 0.12, part: "legs" },
  ];
  return {
    root,
    bones,
    kind,
    burn: BU,
    pelvisRest,
    rest,
    pose,
    solve,
    aimHead,
    fist,
    cur,
    // a leg reaching for a point in the world (its foot there, the knee bending toward `polePt`), over whatever pose it has
    reachLeg(s, target, polePt) {
      const x = side(s);
      reach(
        bones["thigh_" + x],
        bones["calf_" + x],
        bones["foot_" + x],
        target,
        polePt,
      );
    },
    hand(s, out = V()) {
      return wpos(bones["hand_" + side(s)], out);
    },
    foot(s, out = V()) {
      return wpos(bones["ball_" + side(s)], out);
    },
    headPos(out = V()) {
      return wpos(bones.head, out).add(tmp.set(0, 0.1, 0));
    },
    face(out = V()) {
      wpos(bones.head, out);
      return out.add(
        tmp.set(0, 0.08, 0.1).applyQuaternion(root.getWorldQuaternion(wq)),
      );
    },
    chest(out = V()) {
      return wpos(bones.spine_03, out);
    },
    // where blows land: spheres on the head, the chest, the belly and the legs, in the world
    hurt(out = []) {
      hurtList.forEach((h, i) => {
        const o = out[i] || (out[i] = { p: V(), r: h.r, part: h.part });
        wpos(bones[h.bone], o.p);
        o.p.y += h.up;
      });
      return out;
    },
    meshes() {
      const m = [];
      model.traverse((o) => {
        if (o.isMesh && o.visible) m.push(o);
      });
      return m;
    },
    headMeshes() {
      const m = [];
      model.traverse((o) => {
        if (o.isMesh && HEADS[kind].test(o.material.name)) m.push(o);
      });
      return m;
    },
    dispose() {
      model.traverse((o) => {
        if (o.isMesh) o.material.dispose();
      });
    },
  };
}
