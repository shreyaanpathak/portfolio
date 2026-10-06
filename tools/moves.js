/* MOVES: the Motifect martial-arts motion capture (tools/.anim-raw/BVH/, never committed) baked onto the fight's shared
   skeleton (run in Chrome by tools/moves.py, through moves.html).
   Rest to rest, in the world: both the clips and you (main/models/you.glb) stand in a T-pose facing +z, so each of our
   bones takes its source bone's turn away from rest in the world, applied to our bone's own rest, then made local to
   its parent. Our spine and neck are shorter chains than theirs; working in the world, the head still ends up where
   theirs does. The hips' height is scaled to our legs; their travel across the ground is taken out of the clip and
   kept as a curve (moves.json) for the game to move the body by. Every move is also baked mirrored (left for right),
   as <name>_m, so a kick can come off either leg.
   bake() -> {glb: base64, info: {name: {src, trim:[t0, t1], dur, mirrored, root:[[t, dx, dz, dyaw], ...]}}} */
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {BVHLoader} from 'three/addons/loaders/BVHLoader.js';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';

const FPS = 30;
// our name: their clip
export const MOVES = {
  kick_front:'tkd_front_kick_high', kick_side:'tkd_side_kick', kick_back:'tkd_back_kick', kick_round:'tkd_roundhouse_high',
  kick_axe:'tkd_axe_kick', kick_spin_heel:'tkd_spinning_heel_kick', kick_jump_front:'tkd_jump_front_kick', kick_jump_spin:'tkd_jump_spinning_kick',
  kick_body:'muay_thai_body_kick', kick_round_low:'muay_thai_roundhouse', teep:'muay_thai_teep', knee:'muay_thai_knee_clinch',
  elbow:'muay_thai_elbow_cut', combo_mt:'muay_thai_combination', guard_mt:'muay_thai_guard_stance', sweep:'judo_ankle_sweep',
  hip_throw:'judo_hip_throw', takedown:'wrestling_double_leg_takedown', takedown_single:'wrestling_single_leg_takedown',
  slam:'wrestling_body_slam', stand_up:'wrestling_stand_up_defense',
};
// whole clips (a stance held, a sequence): not trimmed to their busiest part
const WHOLE = new Set(['guard_mt', 'combo_mt']);
// their bone: ours
const MAP = {Hips:'pelvis', Spine1:'spine_01', Spine2:'spine_02', Chest:'spine_03', Neck1:'neck_01', Head:'head'};
for (const [S, s] of [['Left', 'l'], ['Right', 'r']]){
  Object.assign(MAP, {[`${S}Shoulder`]:`clavicle_${s}`, [`${S}Arm`]:`upperarm_${s}`, [`${S}ForeArm`]:`lowerarm_${s}`, [`${S}Hand`]:`hand_${s}`,
    [`${S}Leg`]:`thigh_${s}`, [`${S}Shin`]:`calf_${s}`, [`${S}Foot`]:`foot_${s}`, [`${S}ToeBase`]:`ball_${s}`});
  for (const f of ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky']) for (let i = 1; i <= 3; i++) MAP[`${S}Hand${f}${i}`] = `${f.toLowerCase()}_0${i}_${s}`;
}
const swap = n => n.replace(/^Left/, '\u0001').replace(/^Right/, 'Left').replace('\u0001', 'Right');

const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();

async function target(){
  const g = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('/main/models/you.glb');
  const root = g.scene; root.updateMatrixWorld(true);
  const bones = {}; root.traverse(o => { if (o.isBone && !/^coat_/.test(o.name)) bones[o.name] = o; });
  const rest = {}; for (const n in bones) rest[n] = bones[n].getWorldQuaternion(Q());
  return {root, bones, rest, hip:bones.pelvis.getWorldPosition(V()).y};
}

// one clip, baked: its frames' world rotations onto our rest, made local; the hips' height scaled; the travel kept apart
function bakeClip(T, src, name, mirrored){
  const {skeleton, clip} = src, sb = {}; skeleton.bones.forEach(b => { sb[b.name] = b; });
  const holder = new THREE.Group(); holder.add(skeleton.bones[0]);
  const mixer = new THREE.AnimationMixer(holder), act = mixer.clipAction(clip); act.play();
  // their rest in the world (the loader builds it unturned)
  const srest = {};
  skeleton.bones.forEach(b => b.quaternion.identity()); holder.updateMatrixWorld(true);
  skeleton.bones.forEach(b => { srest[b.name] = b.getWorldQuaternion(Q()); });
  const order = Object.keys(T.bones).sort((a, b) => depth(T.bones[a]) - depth(T.bones[b]));
  function depth(o){ let d = 0; for (let p = o.parent; p; p = p.parent) d++; return d; }
  // which of theirs drives each of ours (mirrored: the other side's)
  const from = {}; for (const theirs in MAP) from[MAP[theirs]] = mirrored ? swap(theirs) : theirs;
  const N = Math.floor(clip.duration * FPS) + 1, frames = [];
  const M = q => mirrored ? new THREE.Quaternion(q.x, -q.y, -q.z, q.w) : q;   // a turn seen in a mirror (x flipped)
  for (let f = 0; f < N; f++){
    mixer.setTime(f / FPS); holder.updateMatrixWorld(true);
    const world = {}, local = {};
    for (const n of order){
      const b = T.bones[n], theirs = sb[from[n]];
      let w;
      if (theirs){ const qs = theirs.getWorldQuaternion(Q()); const d = M(qs.multiply(srest[theirs.name].clone().invert())); w = d.multiply(T.rest[n]); }
      else { const pw = b.parent && world[b.parent.name] ? world[b.parent.name] : (b.parent ? b.parent.getWorldQuaternion(Q()) : Q()); w = pw.clone().multiply(b.quaternion); }
      world[n] = w;
      const pw = b.parent && world[b.parent.name] ? world[b.parent.name] : (b.parent ? b.parent.getWorldQuaternion(Q()) : Q());
      local[n] = pw.clone().invert().multiply(w);
    }
    const hp = sb.Hips.getWorldPosition(V()); if (mirrored) hp.x = -hp.x;
    const yawQ = M(sb.Hips.getWorldQuaternion(Q()).multiply(srest.Hips.clone().invert()));
    const fwd = V().set(0, 0, 1).applyQuaternion(yawQ);
    frames.push({local, hp, yaw:Math.atan2(fwd.x, fwd.z)});
  }
  holder.remove(skeleton.bones[0]);
  // the busiest stretch (how fast everything turns), padded: the move itself, without the standing before and after
  const busy = frames.map((fr, i) => i ? Object.keys(fr.local).reduce((s, n) => s + fr.local[n].angleTo(frames[i - 1].local[n]), 0) : 0);
  const sm = busy.map((_, i) => { let s = 0, c = 0; for (let j = i - 3; j <= i + 3; j++) if (busy[j] !== undefined){ s += busy[j]; c++; } return s / c; });
  const top = Math.max(...sm);
  let a = 0, z = N - 1;
  if (!WHOLE.has(name.replace(/_m$/, ''))){ a = sm.findIndex(x => x > top * .12); z = N - 1 - [...sm].reverse().findIndex(x => x > top * .12); a = Math.max(0, a - 5); z = Math.min(N - 1, z + 5); }
  const keep = frames.slice(a, z + 1), scale = T.hip / frames[0].hp.y;   // their standing hips (cm) to ours (m)
  // tracks: every bone's turn; the hips' height (and only their height: they stay over the feet's start)
  const times = keep.map((_, i) => i / FPS), tracks = [];
  for (const n of order){ const v = []; keep.forEach(fr => v.push(...fr.local[n].toArray())); tracks.push(new THREE.QuaternionKeyframeTrack(`${n}.quaternion`, times, v)); }
  const p0 = T.bones.pelvis.position, h0 = keep[0].hp, pv = [];
  keep.forEach(fr => pv.push(p0.x, p0.y + (fr.hp.y - frames[0].hp.y) * scale * (1 / worldScale(T.bones.pelvis)), p0.z));
  tracks.push(new THREE.VectorKeyframeTrack('pelvis.position', times, pv));
  const out = new THREE.AnimationClip(name, (keep.length - 1) / FPS, tracks);
  const y0 = keep[0].yaw;
  const root = keep.map((fr, i) => [+(i / FPS).toFixed(3), +((fr.hp.x - h0.x) * scale).toFixed(4), +((fr.hp.z - h0.z) * scale).toFixed(4), +angle(fr.yaw - y0).toFixed(4)]);
  return {clip:out, info:{src:src.name, trim:[+(a / FPS).toFixed(3), +(z / FPS).toFixed(3)], dur:+((keep.length - 1) / FPS).toFixed(3), mirrored, root}};
}
const angle = a => Math.atan2(Math.sin(a), Math.cos(a));
// the pelvis's parent's scale in the world (positions in its track are in its parent's space)
function worldScale(b){ return b.parent ? b.parent.getWorldScale(V()).x : 1; }

export async function bake(){
  const T = await target(), loader = new BVHLoader(), clips = [], info = {};
  for (const [ours, theirs] of Object.entries(MOVES)){
    const src = await loader.loadAsync(`/tools/.anim-raw/BVH/${theirs}.bvh`); src.name = theirs;
    for (const mirrored of [false, true]){
      const name = mirrored ? ours + '_m' : ours;
      const fresh = mirrored ? await loader.loadAsync(`/tools/.anim-raw/BVH/${theirs}.bvh`) : src; fresh.name = theirs;
      const r = bakeClip(T, fresh, name, mirrored); clips.push(r.clip); info[name] = r.info;
    }
  }
  // the skeleton alone (no meshes) carries the clips
  const holder = new THREE.Group(); holder.name = 'moves'; holder.add(T.bones.pelvis.parent.isBone ? T.bones.pelvis.parent : T.bones.pelvis);
  const buf = await new GLTFExporter().parseAsync(holder, {binary:true, animations:clips});
  let s = ''; const u = new Uint8Array(buf); for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768));
  return {glb:btoa(s), info};
}
