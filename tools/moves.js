/* MOVES: the Motifect martial-arts motion capture (tools/.anim-raw/BVH/, never committed) baked onto the fight's shared
   skeleton (run in Chrome by tools/moves.py, through moves.html); and the everyday loops (walk, idle, run, jog) from
   the Quaternius Universal Animation Library (CC0), the same way (bakeLoop, below).
   Rest to rest, in the world: the clips stand in a T-pose facing +z, you (main/models/you.glb) in an A, facing +z, so
   each of our bones is first turned from its rest's line onto theirs, then takes its source bone's turn away from rest
   in the world, then is made local to its parent. Our spine and neck are shorter chains than theirs; working in the world, the head still ends up where
   theirs does. The hips' height is scaled to our legs; their travel across the ground is taken out of the clip and
   kept as a curve (moves.json) for the game to move the body by. Every move is also baked mirrored (left for right),
   as <name>_m, so a kick can come off either leg.
   bake() -> {glb: base64, info: {name: {src, trim:[t0, t1], dur, mirrored, root:[[t, dx, dz, dyaw], ...]}}} */
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { BVHLoader } from "three/addons/loaders/BVHLoader.js";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";

const FPS = 30;
// our name: their clip
export const MOVES = {
  kick_front: "tkd_front_kick_high",
  kick_side: "tkd_side_kick",
  kick_back: "tkd_back_kick",
  kick_round: "tkd_roundhouse_high",
  kick_axe: "tkd_axe_kick",
  kick_spin_heel: "tkd_spinning_heel_kick",
  kick_jump_front: "tkd_jump_front_kick",
  kick_jump_spin: "tkd_jump_spinning_kick",
  kick_body: "muay_thai_body_kick",
  kick_round_low: "muay_thai_roundhouse",
  teep: "muay_thai_teep",
  knee: "muay_thai_knee_clinch",
  elbow: "muay_thai_elbow_cut",
  combo_mt: "muay_thai_combination",
  guard_mt: "muay_thai_guard_stance",
  sweep: "judo_ankle_sweep",
  hip_throw: "judo_hip_throw",
  takedown: "wrestling_double_leg_takedown",
  takedown_single: "wrestling_single_leg_takedown",
  slam: "wrestling_body_slam",
  stand_up: "wrestling_stand_up_defense",
};
// whole clips (a stance held, a sequence): not trimmed to their busiest part
const WHOLE = new Set(["guard_mt", "combo_mt"]);
// their bone: ours
const MAP = {
  Hips: "pelvis",
  Spine1: "spine_01",
  Spine2: "spine_02",
  Chest: "spine_03",
  Neck1: "neck_01",
  Head: "head",
};
for (const [S, s] of [
  ["Left", "l"],
  ["Right", "r"],
]) {
  Object.assign(MAP, {
    [`${S}Shoulder`]: `clavicle_${s}`,
    [`${S}Arm`]: `upperarm_${s}`,
    [`${S}ForeArm`]: `lowerarm_${s}`,
    [`${S}Hand`]: `hand_${s}`,
    [`${S}Leg`]: `thigh_${s}`,
    [`${S}Shin`]: `calf_${s}`,
    [`${S}Foot`]: `foot_${s}`,
    [`${S}ToeBase`]: `ball_${s}`,
  });
  for (const f of ["Thumb", "Index", "Middle", "Ring", "Pinky"])
    for (let i = 1; i <= 3; i++)
      MAP[`${S}Hand${f}${i}`] = `${f.toLowerCase()}_0${i}_${s}`;
}
const swap = (n) =>
  n
    .replace(/^Left/, "\u0001")
    .replace(/^Right/, "Left")
    .replace("\u0001", "Right");
// everyday motion, from the Quaternius Universal Animation Library (the free standard pack, CC0: tools/.anim-raw/ual/ual.glb,
// the Godot export, unzipped): our name: their clip. Whole loops, in place, unmirrored; each walk's pace (how fast its
// planted foot goes back under it) kept, so the game can walk the body at the speed its feet step
export const LOCO = {
  walk: "Walk_Formal_Loop",
  idle: "Idle_Loop",
  run: "Sprint_Loop",
  jog: "Jog_Fwd_Loop",
};
// their bone: ours
const UAL = {
  "DEF-hips": "pelvis",
  "DEF-spine001": "spine_01",
  "DEF-spine002": "spine_02",
  "DEF-spine003": "spine_03",
  "DEF-neck": "neck_01",
  "DEF-head": "head",
};
for (const [S, s] of [
  ["L", "l"],
  ["R", "r"],
]) {
  Object.assign(UAL, {
    [`DEF-shoulder${S}`]: `clavicle_${s}`,
    [`DEF-upper_arm${S}`]: `upperarm_${s}`,
    [`DEF-forearm${S}`]: `lowerarm_${s}`,
    [`DEF-hand${S}`]: `hand_${s}`,
    [`DEF-thigh${S}`]: `thigh_${s}`,
    [`DEF-shin${S}`]: `calf_${s}`,
    [`DEF-foot${S}`]: `foot_${s}`,
    [`DEF-toe${S}`]: `ball_${s}`,
    [`DEF-thumb01${S}`]: `thumb_01_${s}`,
    [`DEF-thumb02${S}`]: `thumb_02_${s}`,
    [`DEF-thumb03${S}`]: `thumb_03_${s}`,
  });
  for (const f of ["index", "middle", "ring", "pinky"])
    for (let i = 1; i <= 3; i++) UAL[`DEF-f_${f}0${i}${S}`] = `${f}_0${i}_${s}`;
}
// ours: the bone its line runs to (where their rest and ours stand differently, an A against a T, each bone is first
// turned to lie along their rest's line)
const NEXT = {
  pelvis: "spine_01",
  spine_01: "spine_02",
  spine_02: "spine_03",
  spine_03: "neck_01",
  neck_01: "head",
};
for (const s of ["l", "r"]) {
  Object.assign(NEXT, {
    [`clavicle_${s}`]: `upperarm_${s}`,
    [`upperarm_${s}`]: `lowerarm_${s}`,
    [`lowerarm_${s}`]: `hand_${s}`,
    [`hand_${s}`]: `middle_01_${s}`,
    [`thigh_${s}`]: `calf_${s}`,
    [`calf_${s}`]: `foot_${s}`,
    [`foot_${s}`]: `ball_${s}`,
  });
  for (const f of ["thumb", "index", "middle", "ring", "pinky"])
    for (const i of [1, 2]) NEXT[`${f}_0${i}_${s}`] = `${f}_0${i + 1}_${s}`;
}

const V = () => new THREE.Vector3(),
  Q = () => new THREE.Quaternion();

async function target() {
  const g = await new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .loadAsync("/main/models/you.glb");
  const root = g.scene;
  root.updateMatrixWorld(true);
  const bones = {};
  root.traverse((o) => {
    if (o.isBone && !/^coat_/.test(o.name)) bones[o.name] = o;
  });
  const rest = {},
    pos = {};
  for (const n in bones) {
    rest[n] = bones[n].getWorldQuaternion(Q());
    pos[n] = bones[n].getWorldPosition(V());
  }
  return { root, bones, rest, pos, hip: pos.pelvis.y };
}

// one clip, baked: its frames' world rotations onto our rest, made local; the hips' height scaled; the travel kept apart
function bakeClip(T, src, name, mirrored) {
  const { skeleton, clip } = src,
    sb = {};
  skeleton.bones.forEach((b) => {
    sb[b.name] = b;
  });
  const holder = new THREE.Group();
  holder.add(skeleton.bones[0]);
  const mixer = new THREE.AnimationMixer(holder),
    act = mixer.clipAction(clip);
  act.play();
  // their rest in the world (the loader builds it unturned)
  const srest = {};
  skeleton.bones.forEach((b) => b.quaternion.identity());
  holder.updateMatrixWorld(true);
  const spos = {};
  skeleton.bones.forEach((b) => {
    srest[b.name] = b.getWorldQuaternion(Q());
    spos[b.name] = b.getWorldPosition(V());
  });
  const order = Object.keys(T.bones).sort(
    (a, b) => depth(T.bones[a]) - depth(T.bones[b]),
  );
  function depth(o) {
    let d = 0;
    for (let p = o.parent; p; p = p.parent) d++;
    return d;
  }
  // which of theirs drives each of ours (mirrored: the other side's)
  const from = {},
    same = {};
  for (const theirs in MAP) {
    from[MAP[theirs]] = mirrored ? swap(theirs) : theirs;
    same[MAP[theirs]] = theirs;
  }
  // each of ours turned from our rest's line onto theirs (their T; ours may stand in an A), by the same side's bones
  const lie = {};
  for (const n of order) {
    const nx = NEXT[n],
      par = T.bones[n].parent && T.bones[n].parent.name;
    if (nx && spos[same[n]] && spos[same[nx]])
      lie[n] = Q().setFromUnitVectors(
        T.pos[nx].clone().sub(T.pos[n]).normalize(),
        spos[same[nx]].clone().sub(spos[same[n]]).normalize(),
      );
    else lie[n] = lie[par] ? lie[par].clone() : Q();
  }
  const N = Math.floor(clip.duration * FPS) + 1,
    frames = [];
  const M = (q) => (mirrored ? new THREE.Quaternion(q.x, -q.y, -q.z, q.w) : q); // a turn seen in a mirror (x flipped)
  for (let f = 0; f < N; f++) {
    mixer.setTime(f / FPS);
    holder.updateMatrixWorld(true);
    const world = {},
      local = {};
    for (const n of order) {
      const b = T.bones[n],
        theirs = sb[from[n]];
      let w;
      if (theirs) {
        const qs = theirs.getWorldQuaternion(Q());
        const d = M(qs.multiply(srest[theirs.name].clone().invert()));
        w = d.multiply(lie[n]).multiply(T.rest[n]);
      } else {
        const pw =
          b.parent && world[b.parent.name]
            ? world[b.parent.name]
            : b.parent
              ? b.parent.getWorldQuaternion(Q())
              : Q();
        w = pw.clone().multiply(b.quaternion);
      }
      world[n] = w;
      const pw =
        b.parent && world[b.parent.name]
          ? world[b.parent.name]
          : b.parent
            ? b.parent.getWorldQuaternion(Q())
            : Q();
      local[n] = pw.clone().invert().multiply(w);
    }
    const hp = sb.Hips.getWorldPosition(V());
    if (mirrored) hp.x = -hp.x;
    const yawQ = M(
      sb.Hips.getWorldQuaternion(Q()).multiply(srest.Hips.clone().invert()),
    );
    const fwd = V().set(0, 0, 1).applyQuaternion(yawQ);
    frames.push({ local, hp, yaw: Math.atan2(fwd.x, fwd.z) });
  }
  holder.remove(skeleton.bones[0]);
  // the busiest stretch (how fast everything turns), padded: the move itself, without the standing before and after
  const busy = frames.map((fr, i) =>
    i
      ? Object.keys(fr.local).reduce(
          (s, n) => s + fr.local[n].angleTo(frames[i - 1].local[n]),
          0,
        )
      : 0,
  );
  const sm = busy.map((_, i) => {
    let s = 0,
      c = 0;
    for (let j = i - 3; j <= i + 3; j++)
      if (busy[j] !== undefined) {
        s += busy[j];
        c++;
      }
    return s / c;
  });
  const top = Math.max(...sm);
  let a = 0,
    z = N - 1;
  if (!WHOLE.has(name.replace(/_m$/, ""))) {
    a = sm.findIndex((x) => x > top * 0.12);
    z = N - 1 - [...sm].reverse().findIndex((x) => x > top * 0.12);
    a = Math.max(0, a - 5);
    z = Math.min(N - 1, z + 5);
  }
  const keep = frames.slice(a, z + 1),
    scale = T.hip / frames[0].hp.y; // their standing hips (cm) to ours (m)
  // tracks: every bone's turn; the hips' height (and only their height: they stay over the feet's start)
  const times = keep.map((_, i) => i / FPS),
    tracks = [];
  for (const n of order) {
    const v = [];
    keep.forEach((fr) => v.push(...fr.local[n].toArray()));
    tracks.push(new THREE.QuaternionKeyframeTrack(`${n}.quaternion`, times, v));
  }
  const p0 = T.bones.pelvis.position,
    h0 = keep[0].hp,
    pv = [];
  keep.forEach((fr) =>
    pv.push(
      p0.x,
      p0.y +
        (fr.hp.y - frames[0].hp.y) * scale * (1 / worldScale(T.bones.pelvis)),
      p0.z,
    ),
  );
  tracks.push(new THREE.VectorKeyframeTrack("pelvis.position", times, pv));
  const out = new THREE.AnimationClip(name, (keep.length - 1) / FPS, tracks);
  const y0 = keep[0].yaw;
  const root = keep.map((fr, i) => [
    +(i / FPS).toFixed(3),
    +((fr.hp.x - h0.x) * scale).toFixed(4),
    +((fr.hp.z - h0.z) * scale).toFixed(4),
    +angle(fr.yaw - y0).toFixed(4),
  ]);
  return {
    clip: out,
    info: {
      src: src.name,
      trim: [+(a / FPS).toFixed(3), +(z / FPS).toFixed(3)],
      dur: +((keep.length - 1) / FPS).toFixed(3),
      mirrored,
      root,
    },
  };
}
const angle = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// one of the everyday loops, baked: as bakeClip, but their rest needn't stand as ours does (each of our bones is first
// turned from our rest's line to theirs, then given their turn away from it), the whole loop kept, and its pace measured
function bakeLoop(T, g, theirs, name) {
  const sb = {};
  g.scene.traverse((o) => {
    if (o.isBone) sb[o.name] = o;
  });
  const clip = g.animations.find((a) => a.name === theirs);
  if (!clip) throw new Error("no clip " + theirs);
  // their rest: as the file stands them (put back before each clip)
  g.userData.rest ||= Object.fromEntries(
    Object.entries(sb).map(([n, b]) => [
      n,
      [b.position.clone(), b.quaternion.clone()],
    ]),
  );
  for (const n in sb) {
    const [p, q] = g.userData.rest[n];
    sb[n].position.copy(p);
    sb[n].quaternion.copy(q);
  }
  g.scene.updateMatrixWorld(true);
  const from = {};
  for (const t in UAL) from[UAL[t]] = sb[t];
  // facing +z, as we do (turned round if they face the other way)
  const toe = sb["DEF-toeL"].getWorldPosition(V()),
    heel = sb["DEF-footL"].getWorldPosition(V()),
    R = Q().setFromAxisAngle(V().set(0, 1, 0), toe.z > heel.z ? 0 : Math.PI);
  const W = (b) => R.clone().multiply(b.getWorldQuaternion(Q())),
    P = (b) => b.getWorldPosition(V()).applyQuaternion(R);
  const srest = {},
    spos = {};
  for (const n in from) {
    srest[n] = W(from[n]);
    spos[n] = P(from[n]);
  }
  const order = Object.keys(T.bones).sort(
    (a, b) => depth(T.bones[a]) - depth(T.bones[b]),
  );
  function depth(o) {
    let d = 0;
    for (let p = o.parent; p; p = p.parent) d++;
    return d;
  }
  // each of ours turned onto their rest's line (a bone with no line of its own goes as its parent does)
  const lie = {};
  for (const n of order) {
    const nx = NEXT[n],
      par = T.bones[n].parent && T.bones[n].parent.name;
    if (nx && from[n] && from[nx])
      lie[n] = Q().setFromUnitVectors(
        T.pos[nx].clone().sub(T.pos[n]).normalize(),
        spos[nx].clone().sub(spos[n]).normalize(),
      );
    else lie[n] = lie[par] ? lie[par].clone() : Q();
  }
  const mixer = new THREE.AnimationMixer(g.scene),
    act = mixer.clipAction(clip);
  act.play();
  const N = Math.round(clip.duration * FPS) + 1,
    frames = [],
    hip0 = spos.pelvis.y,
    scale = T.hip / hip0;
  for (let f = 0; f < N; f++) {
    mixer.setTime(Math.min(clip.duration, f / FPS));
    g.scene.updateMatrixWorld(true);
    const world = {},
      local = {};
    for (const n of order) {
      const b = T.bones[n],
        theirs = from[n],
        pw =
          b.parent && world[b.parent.name]
            ? world[b.parent.name]
            : b.parent
              ? b.parent.getWorldQuaternion(Q())
              : Q();
      const w = theirs
        ? W(theirs)
            .multiply(srest[n].clone().invert())
            .multiply(lie[n])
            .multiply(T.rest[n])
        : pw.clone().multiply(b.quaternion);
      world[n] = w;
      local[n] = pw.clone().invert().multiply(w);
    }
    frames.push({
      local,
      hy: P(from.pelvis).y,
      toes: [P(from.ball_l), P(from.ball_r)],
    });
  }
  act.stop();
  mixer.uncacheRoot(g.scene);
  // the pace: how fast the foot on the ground goes back under the body (only while one is down, within 3 cm of the
  // lowest a foot gets: a run's feet are both off it for a while; the middle of those frames', to leave out the changeovers)
  const ground = Math.min(...frames.flatMap((fr) => fr.toes.map((p) => p.y))),
    v = [];
  for (let f = 1; f < N; f++) {
    const [a0, b0] = frames[f - 1].toes,
      [a1, b1] = frames[f].toes,
      low = a1.y < b1.y ? [a0, a1] : [b0, b1];
    if (low[1].y < ground + 0.03) v.push(-(low[1].z - low[0].z) * FPS * scale);
  }
  v.sort((a, b) => a - b);
  const pace = v.length ? Math.max(0, v[Math.floor(v.length / 2)]) : 0;
  const times = frames.map((_, i) => Math.min(clip.duration, i / FPS)),
    tracks = [];
  for (const n of order) {
    const q = [];
    frames.forEach((fr) => q.push(...fr.local[n].toArray()));
    tracks.push(new THREE.QuaternionKeyframeTrack(`${n}.quaternion`, times, q));
  }
  const p0 = T.bones.pelvis.position,
    pv = [];
  frames.forEach((fr) =>
    pv.push(
      p0.x,
      p0.y + ((fr.hy - hip0) * scale) / worldScale(T.bones.pelvis),
      p0.z,
    ),
  );
  tracks.push(new THREE.VectorKeyframeTrack("pelvis.position", times, pv));
  const dur = +clip.duration.toFixed(3);
  return {
    clip: new THREE.AnimationClip(name, clip.duration, tracks),
    info: {
      src: "ual:" + theirs,
      trim: [0, dur],
      dur,
      mirrored: false,
      root: [
        [0, 0, 0, 0],
        [dur, 0, 0, 0],
      ],
      pace: +pace.toFixed(3),
    },
  };
}
// the pelvis's parent's scale in the world (positions in its track are in its parent's space)
function worldScale(b) {
  return b.parent ? b.parent.getWorldScale(V()).x : 1;
}

export async function bake() {
  const T = await target(),
    loader = new BVHLoader(),
    clips = [],
    info = {};
  for (const [ours, theirs] of Object.entries(MOVES)) {
    const src = await loader.loadAsync(`/tools/.anim-raw/BVH/${theirs}.bvh`);
    src.name = theirs;
    for (const mirrored of [false, true]) {
      const name = mirrored ? ours + "_m" : ours;
      const fresh = mirrored
        ? await loader.loadAsync(`/tools/.anim-raw/BVH/${theirs}.bvh`)
        : src;
      fresh.name = theirs;
      const r = bakeClip(T, fresh, name, mirrored);
      clips.push(r.clip);
      info[name] = r.info;
    }
  }
  const ual = await new GLTFLoader().loadAsync("/tools/.anim-raw/ual/ual.glb");
  for (const [ours, theirs] of Object.entries(LOCO)) {
    const r = bakeLoop(T, ual, theirs, ours);
    clips.push(r.clip);
    info[ours] = r.info;
  }
  // the skeleton alone (no meshes) carries the clips
  const holder = new THREE.Group();
  holder.name = "moves";
  holder.add(
    T.bones.pelvis.parent.isBone ? T.bones.pelvis.parent : T.bones.pelvis,
  );
  const buf = await new GLTFExporter().parseAsync(holder, {
    binary: true,
    animations: clips,
  });
  let s = "";
  const u = new Uint8Array(buf);
  for (let i = 0; i < u.length; i += 32768)
    s += String.fromCharCode.apply(null, u.subarray(i, i + 32768));
  return { glb: btoa(s), info };
}
