/* RIG ONTO: put a body on the fight's shared skeleton (run in Chrome by tools/rig_onto.py, through rig_onto.html).
   The skeleton is the one from "Be Agent Smith" (tools/.models-raw/agent_smith.glb), cut down to the bones the moves
   drive (the spine, the limbs, the fingers, the toes' ball) and renamed without their numeric tails; every helper bone
   it had (twists, shares, the face, the glasses, the IK targets) gives its weights to the bone it hangs off.
   For a target body:
     1. its parts are loaded and stood 1.86 m tall, feet on the ground, facing +z, its middle over the old body's;
     2. the skeleton is fitted to it: the arms and legs re-aimed and re-lengthened so the elbows, wrists, knees, ankles
        and the balls of the feet fall where its own parts say they are, the neck and head moved to its neck;
     3. the old body is moved the same way (each vertex by its own bones), so it takes the new body's shape, and every
        new vertex takes the weights of the old body's nearest vertex (a 2 cm grid), smoothed over its neighbours;
     4. the result (the fitted skeleton at rest, the parts skinned to it) is exported as one binary glTF.
   build(target) -> {glb: base64, report}. Targets: 'smith' (the zip's Agent_Smith.obj), 'you' (main/models/businessman.glb),
   'neo' (tools/.models-raw/neo.glb: you, in the long black coat; its skirt hangs on chains of bones that coat.js swings). */
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { OBJLoader } from "three/addons/loaders/OBJLoader.js";
import { MTLLoader } from "three/addons/loaders/MTLLoader.js";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";

const HEIGHT = 1.86;
const clean = (n) => n.replace(/_\d+$/, "");
// the shared skeleton: name -> parent (null: the root's child)
const FINGERS = ["thumb", "index", "middle", "ring", "pinky"];
export const SKELETON = (() => {
  const s = {
    pelvis: null,
    spine_01: "pelvis",
    spine_02: "spine_01",
    spine_03: "spine_02",
    neck_01: "spine_03",
    head: "neck_01",
  };
  for (const side of ["l", "r"]) {
    Object.assign(s, {
      [`clavicle_${side}`]: "spine_03",
      [`upperarm_${side}`]: `clavicle_${side}`,
      [`lowerarm_${side}`]: `upperarm_${side}`,
      [`hand_${side}`]: `lowerarm_${side}`,
      [`thigh_${side}`]: "pelvis",
      [`calf_${side}`]: `thigh_${side}`,
      [`foot_${side}`]: `calf_${side}`,
      [`ball_${side}`]: `foot_${side}`,
    });
    FINGERS.forEach((f) => {
      s[`${f}_01_${side}`] = `hand_${side}`;
      s[`${f}_02_${side}`] = `${f}_01_${side}`;
      s[`${f}_03_${side}`] = `${f}_02_${side}`;
    });
  }
  return s;
})();
// a helper bone's weights go to the bone it belongs to
function home(n) {
  if (SKELETON[n] !== undefined) return n;
  const side = /(^|_)l(_|$)|_l_/.test(n)
    ? "l"
    : /(^|_)r(_|$)|_r_/.test(n)
      ? "r"
      : null;
  if (/upperarm|ribstwist|breast/.test(n))
    return /upperarm/.test(n) ? `upperarm_${side}` : "spine_03";
  if (/forearm|lowerarm|elbow/.test(n)) return `lowerarm_${side}`;
  if (/thigh/.test(n)) return `thigh_${side}`;
  if (/calf|knee/.test(n)) return `calf_${side}`;
  if (/toe/.test(n)) return /toebase/.test(n) ? `foot_${side}` : `ball_${side}`;
  if (/necktwist/.test(n)) return "neck_01";
  if (/pelvis|root/.test(n)) return "pelvis";
  if (
    /facial|jaw|tongue|teeth|eye|upperjaw|lenses|matrix|nosepad|temple|pivot|model15/.test(
      n,
    )
  )
    return "head";
  return null;
}

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
// a Mixamo bone's name (the businessman's) -> ours
function MIXAMO(raw) {
  const n = raw.replace(/_\d+$/, "").replace(/^mixamorig:?/, "");
  const T = {
    Hips: "pelvis",
    Spine: "spine_01",
    Spine1: "spine_02",
    Spine2: "spine_03",
    Neck: "neck_01",
    Head: "head",
    HeadTop_End: "head",
  };
  if (T[n]) return T[n];
  const m =
    /^(Left|Right)(Shoulder|Arm|ForeArm|Hand|UpLeg|Leg|Foot|ToeBase|Toe_End|Hand(Thumb|Index|Middle|Ring|Pinky)(\d))$/.exec(
      n,
    );
  if (!m) return null;
  const side = m[1] === "Left" ? "l" : "r";
  if (m[3]) return `${m[3].toLowerCase()}_0${Math.min(3, +m[4])}_${side}`;
  return (
    {
      Shoulder: "clavicle",
      Arm: "upperarm",
      ForeArm: "lowerarm",
      Hand: "hand",
      UpLeg: "thigh",
      Leg: "calf",
      Foot: "foot",
      ToeBase: "ball",
      Toe_End: "ball",
    }[m[2]] +
    "_" +
    side
  );
}

const loader = () => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
// the Neo model's numbered meshes, by what they are
const NEO = {
  Object_2: "neo_face",
  Object_3: "neo_ears",
  Object_4: "neo_back",
  Object_5: "neo_hands",
  Object_6: "neo_hair",
  Object_7: "neo_skirt_back",
  Object_8: "neo_hair_back",
  Object_9: "neo_shoes",
  Object_10: "neo_neck",
  Object_11: "neo_head",
  Object_12: "neo_glasses",
  Object_13: "neo_chest",
  Object_14: "neo_skirt_front",
  Object_15: "neo_legs",
  Object_16: "neo_sleeves",
  Object_17: "neo_lenses",
};

// the old body: its skinned meshes at rest, stood 1.86 m tall, and its skeleton's rest transforms (clean names)
async function old() {
  const g = await loader().loadAsync("/tools/.models-raw/agent_smith.glb");
  const scene = g.scene;
  scene.updateMatrixWorld(true);
  const meshes = [];
  scene.traverse((o) => {
    if (o.isSkinnedMesh) meshes.push(o);
  });
  const v = V();
  let lo = Infinity,
    hi = -Infinity;
  meshes.forEach((m) => {
    const p = m.geometry.attributes.position;
    for (let i = 0; i < p.count; i += 3) {
      m.getVertexPosition(i, v);
      m.localToWorld(v);
      lo = Math.min(lo, v.y);
      hi = Math.max(hi, v.y);
    }
  });
  const k = HEIGHT / (hi - lo);
  const wrap = new THREE.Group();
  wrap.add(scene);
  scene.scale.setScalar(k);
  scene.position.y = -lo * k;
  wrap.updateMatrixWorld(true);
  const bones = {};
  scene.traverse((o) => {
    if (o.isBone) bones[clean(o.name)] = o;
  });
  // the rest world transforms of the shared skeleton's bones
  const rest = {};
  for (const n in SKELETON)
    if (bones[n]) rest[n] = bones[n].matrixWorld.clone();
  // every vertex of the old body at rest, with its weights given to the shared bones
  const verts = [];
  meshes.forEach((m) => {
    if (
      /Tongue|Teeth|Tearline|Occlusion|Cornea|Lenses|Metal|Nosepads|material_0/.test(
        m.material.name,
      )
    )
      return;
    const p = m.geometry.attributes.position,
      si = m.geometry.attributes.skinIndex,
      sw = m.geometry.attributes.skinWeight;
    for (let i = 0; i < p.count; i++) {
      m.getVertexPosition(i, v);
      m.localToWorld(v);
      const w = {};
      for (let j = 0; j < 4; j++) {
        const x = sw.getComponent(i, j);
        if (!x) continue;
        const h = home(clean(m.skeleton.bones[si.getComponent(i, j)].name));
        if (h) w[h] = (w[h] || 0) + x;
      }
      verts.push({ p: v.clone(), w, part: m.material.name });
    }
  });
  return { bones, rest, verts };
}

// the target's parts as separate indexed geometries in its own space, named by material, standard materials
async function source(target) {
  const parts = [];
  if (target === "smith") {
    const dir = "/tools/.models-raw/smith_zip/";
    // every image loaded before anything is exported (the material file's maps load on their own)
    const manager = new THREE.LoadingManager(),
      loaded = new Promise((r) => {
        manager.onLoad = r;
      });
    const mtl = await new MTLLoader(manager)
      .setPath(dir)
      .loadAsync("Agent_Smith_png.mtl");
    mtl.preload();
    const obj = await new OBJLoader(manager)
      .setMaterials(mtl)
      .setPath(dir)
      .loadAsync("Agent_Smith.obj");
    // the normal maps the material file leaves out
    const NORMAL = {
      Smith_face: "face",
      Smith_head: "head",
      Smith_hair: "hair_n_1",
      Smith_hands: "hand",
      Smith_legL: "legL",
      Smith_legR: "legR",
      Smith_mouth: "mouth",
      Smith_shoes: "shoes",
      Smith_tie: "tie",
      Smith_coat3: "coat3",
      Smith_earheadset: "earheadset",
    };
    const tl = new THREE.TextureLoader(manager),
      normals = {};
    for (const k in NORMAL) {
      const f = NORMAL[k].endsWith("_1")
        ? `Smith_${NORMAL[k]}.png`
        : `Smith_${NORMAL[k]}_n.png`;
      normals[k] = tl.load(dir + f);
    }
    await loaded;
    obj.traverse((o) => {
      if (!o.isMesh) return;
      const g = o.geometry,
        mats = Array.isArray(o.material) ? o.material : [o.material],
        groups = g.groups.length
          ? g.groups
          : [
              {
                start: 0,
                count: g.attributes.position.count,
                materialIndex: 0,
              },
            ];
      groups.forEach((gr) => {
        const m = mats[gr.materialIndex],
          sub = new THREE.BufferGeometry();
        for (const a of ["position", "normal", "uv"]) {
          const src = g.attributes[a];
          if (!src) continue;
          sub.setAttribute(
            a,
            new THREE.BufferAttribute(
              src.array.slice(
                gr.start * src.itemSize,
                (gr.start + gr.count) * src.itemSize,
              ),
              src.itemSize,
            ),
          );
        }
        const map = m.map;
        if (map) map.colorSpace = THREE.SRGBColorSpace;
        const mat = new THREE.MeshStandardMaterial({
          name: m.name,
          map,
          normalMap: normals[m.name] || null,
          roughness: 0.6,
          metalness: 0,
        });
        if (/hair/i.test(m.name)) mat.alphaTest = 0.4;
        // the hair and the back of the head are a coarse shell with faceted normals: shade them smooth
        const smooth = /Smith_(hair|head)$/.test(m.name);
        if (smooth) sub.deleteAttribute("normal");
        const geo = mergeVertices(sub, 1e-5);
        if (smooth) geo.computeVertexNormals();
        parts.push({ name: m.name, geo, mat });
      });
    });
  } else if (target === "neo") {
    // its parts by role (the file's meshes are only numbered); its colours are in the old specular-glossiness
    // extension three no longer reads, so each part's diffuse map is fetched from the file directly
    const g = await loader().loadAsync("/tools/.models-raw/neo.glb");
    g.scene.updateMatrixWorld(true);
    const J = g.parser.json,
      v = V();
    const meshes = [];
    g.scene.traverse((o) => {
      if (o.isMesh) meshes.push(o);
    });
    for (const o of meshes) {
      const name = NEO[o.name];
      if (!name) continue;
      const md = J.materials.find((x) => x.name === o.material.name),
        sg =
          md &&
          md.extensions &&
          md.extensions.KHR_materials_pbrSpecularGlossiness;
      const map =
        sg && sg.diffuseTexture
          ? await g.parser.getDependency("texture", sg.diffuseTexture.index)
          : null;
      if (map) map.colorSpace = THREE.SRGBColorSpace;
      const p = o.geometry.attributes.position,
        pos = new Float32Array(p.count * 3);
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
        pos.set([v.x, v.y, v.z], i * 3);
      }
      const sub = new THREE.BufferGeometry();
      sub.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      if (o.geometry.attributes.uv)
        sub.setAttribute("uv", o.geometry.attributes.uv.clone());
      if (o.geometry.index) sub.setIndex(o.geometry.index.clone());
      const geo = mergeVertices(sub, 1e-5);
      geo.computeVertexNormals();
      parts.push({
        name,
        geo,
        mat: new THREE.MeshStandardMaterial({
          name,
          map,
          roughness: 0.6,
          metalness: 0,
          side: /skirt/.test(name) ? THREE.DoubleSide : THREE.FrontSide,
          alphaTest: /hair|glasses/.test(name) ? 0.4 : 0,
        }),
      });
    }
  } else {
    const g = await loader().loadAsync("/main/models/businessman.glb");
    g.scene.updateMatrixWorld(true);
    const v = V();
    g.scene.traverse((o) => {
      // only what's skinned (the unskinned copies of the eyes and teeth would float)
      if (!o.isSkinnedMesh) return;
      const p = o.geometry.attributes.position,
        si = o.geometry.attributes.skinIndex,
        sw = o.geometry.attributes.skinWeight,
        pos = new Float32Array(p.count * 3),
        own = [];
      for (let i = 0; i < p.count; i++) {
        o.getVertexPosition(i, v);
        o.localToWorld(v);
        pos.set([v.x, v.y, v.z], i * 3);
        const w = {};
        for (let j = 0; j < 4; j++) {
          const x = sw.getComponent(i, j);
          if (!x) continue;
          const b = MIXAMO(o.skeleton.bones[si.getComponent(i, j)].name);
          if (b) w[b] = (w[b] || 0) + x;
        }
        own.push(w);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      if (o.geometry.attributes.uv)
        geo.setAttribute("uv", o.geometry.attributes.uv.clone());
      if (o.geometry.index) geo.setIndex(o.geometry.index.clone());
      geo.computeVertexNormals();
      const src = Array.isArray(o.material) ? o.material[0] : o.material;
      const mat = new THREE.MeshStandardMaterial({
        name: src.name || o.name,
        map: src.map || null,
        normalMap: src.normalMap || null,
        roughness: 0.6,
        metalness: 0,
        alphaTest: /Hair/.test(src.name) ? 0.4 : 0,
        side: /Hair/.test(src.name) ? THREE.DoubleSide : THREE.FrontSide,
      });
      parts.push({ name: mat.name, geo, mat, own });
    });
    // its joints, for the fitting
    parts.joints = {};
    g.scene.traverse((o) => {
      if (!o.isBone) return;
      const b = MIXAMO(o.name);
      if (b && !parts.joints[b]) parts.joints[b] = o.getWorldPosition(V());
    });
  }
  return parts;
}

// stand the parts 1.86 m tall, feet on the ground, centred over the old body at the hips
function stand(parts, oldVerts) {
  const box = new THREE.Box3();
  parts.forEach((p) => {
    p.geo.computeBoundingBox();
    box.union(p.geo.boundingBox);
  });
  const k = HEIGHT / (box.max.y - box.min.y);
  parts.forEach((p) => {
    p.geo.translate(0, -box.min.y, 0);
    p.geo.scale(k, k, k);
  });
  if (parts.joints)
    for (const n in parts.joints)
      ((parts.joints[n].y -= box.min.y), parts.joints[n].multiplyScalar(k));
  const slab = (ps, y0, y1) => {
    let a = Infinity,
      b = -Infinity,
      sx = 0,
      n = 0;
    ps.forEach((q) => {
      if (q.y < y0 || q.y > y1) return;
      a = Math.min(a, q.z);
      b = Math.max(b, q.z);
      sx += q.x;
      n++;
    });
    return { z: (a + b) / 2, x: sx / Math.max(1, n) };
  };
  const mine = [];
  parts.forEach((p) => {
    const a = p.geo.attributes.position;
    for (let i = 0; i < a.count; i++) mine.push(V().fromBufferAttribute(a, i));
  });
  const a = slab(mine, 0.95, 1.05),
    b = slab(
      oldVerts.map((o) => o.p),
      0.95,
      1.05,
    );
  parts.forEach((p) => p.geo.translate(b.x - a.x, 0, b.z - a.z));
  if (parts.joints)
    for (const n in parts.joints)
      parts.joints[n].add(V(b.x - a.x, 0, b.z - a.z));
  return { k, shift: [b.x - a.x, b.z - a.z] };
}

// where its joints are, from its own parts (each side's wrist, ankle, the ball of the foot, the neck); null where it
// can't tell, and the old joint stays
function landmarks(target, parts) {
  const pts = (re) => {
    const out = [];
    parts
      .filter((p) => re.test(p.name))
      .forEach((p) => {
        const a = p.geo.attributes.position;
        for (let i = 0; i < a.count; i++)
          out.push(V().fromBufferAttribute(a, i));
      });
    return out;
  };
  const mean = (ps) =>
    ps.reduce((s, q) => s.add(q), V()).divideScalar(Math.max(1, ps.length));
  const L = {};
  const hands = pts(target === "smith" ? /Smith_hands/ : /hand/i),
    shoes = pts(target === "smith" ? /Smith_shoes/ : /shoe/i);
  for (const [side, sx] of [
    ["l", 1],
    ["r", -1],
  ]) {
    const h = hands.filter((q) => q.x * sx > 0.3);
    if (h.length > 20) {
      const inner = Math.min(...h.map((q) => Math.abs(q.x)));
      L[`hand_${side}`] = mean(h.filter((q) => Math.abs(q.x) < inner + 0.025));
    }
    const s = shoes.filter((q) => q.x * sx > 0);
    if (s.length > 20) {
      const top = Math.max(...s.map((q) => q.y)),
        back = Math.min(...s.map((q) => q.z)),
        front = Math.max(...s.map((q) => q.z));
      const t = mean(s.filter((q) => q.y > top - 0.025));
      L[`foot_${side}`] = V(t.x, top - 0.025, back + (front - back) * 0.28);
      L[`ball_${side}`] = V(t.x, 0.03, back + (front - back) * 0.74);
      L.shoeLen = front - back;
    }
  }
  return L;
}

// the fitted skeleton: world matrices for every shared bone, from the old rest and the landmarks
function fit(oldRest, L, J) {
  const W = {};
  for (const n in oldRest) W[n] = oldRest[n].clone();
  const pos = (n) => V().setFromMatrixPosition(W[n]);
  // move a bone and everything under it by a world transform
  const under = (n) =>
    Object.keys(SKELETON).filter((c) => {
      for (let p = c; p; p = SKELETON[p]) if (p === n) return true;
      return false;
    });
  const apply = (n, M) => under(n).forEach((c) => W[c] && W[c].premultiply(M));
  // aim a two-bone chain (a -> b -> c) so b and c land on the targets: re-aim a at the new b, then b at the new c,
  // and slide each child out along its bone to the new length
  function chain(a, b, c, tb, tc) {
    for (const [j, k, t] of [
      [a, b, tb],
      [b, c, tc],
    ]) {
      if (!t) continue;
      const pj = pos(j),
        pk = pos(k),
        d0 = pk.clone().sub(pj),
        d1 = t.clone().sub(pj);
      const q = new THREE.Quaternion().setFromUnitVectors(
        d0.clone().normalize(),
        d1.clone().normalize(),
      );
      const R = new THREE.Matrix4()
        .makeTranslation(pj.x, pj.y, pj.z)
        .multiply(new THREE.Matrix4().makeRotationFromQuaternion(q))
        .multiply(new THREE.Matrix4().makeTranslation(-pj.x, -pj.y, -pj.z));
      apply(j, R);
      const now = pos(k),
        slide = t.clone().sub(now);
      apply(k, new THREE.Matrix4().makeTranslation(slide.x, slide.y, slide.z));
    }
  }
  if (J) {
    // its own joints: down the tree, a limb's bone re-aimed at its child's joint, any other bone moved to its own
    const AIM = /^(upperarm|lowerarm|hand|calf|foot|ball)_/;
    const depth = (n) => {
      let d = 0;
      for (let p = SKELETON[n]; p; p = SKELETON[p]) d++;
      return d;
    };
    Object.keys(W)
      .sort((a, b) => depth(a) - depth(b))
      .forEach((n) => {
        if (!J[n]) return;
        const par = SKELETON[n];
        if (par && AIM.test(n) && W[par]) {
          chain(par, n, n, J[n], null);
          return;
        }
        const d = J[n].clone().sub(pos(n));
        apply(n, new THREE.Matrix4().makeTranslation(d.x, d.y, d.z));
      });
    return W;
  }
  for (const side of ["l", "r"]) {
    const hand = L[`hand_${side}`];
    if (hand) {
      const sh = pos(`upperarm_${side}`),
        mid = sh
          .clone()
          .lerp(hand, 0.5)
          .add(V(0, 0, -0.02));
      chain(`upperarm_${side}`, `lowerarm_${side}`, `hand_${side}`, mid, hand);
    }
    const ankle = L[`foot_${side}`];
    if (ankle) {
      const hip = pos(`thigh_${side}`),
        knee = hip
          .clone()
          .lerp(ankle, 0.52)
          .add(V(0, 0, 0.025));
      chain(`thigh_${side}`, `calf_${side}`, `foot_${side}`, knee, ankle);
    }
    const ball = L[`ball_${side}`];
    if (ball) chain(`foot_${side}`, `ball_${side}`, `ball_${side}`, ball, null);
  }
  return W;
}

// the old body moved by the fitted skeleton (each vertex by its own bones): it takes the new body's shape
function reshapeOld(verts, rest, W) {
  const D = {};
  for (const n in W) D[n] = W[n].clone().multiply(rest[n].clone().invert());
  const v = V(),
    s = V();
  return verts.map((o) => {
    s.set(0, 0, 0);
    let t = 0;
    for (const n in o.w) {
      if (!D[n]) continue;
      v.copy(o.p).applyMatrix4(D[n]);
      s.addScaledVector(v, o.w[n]);
      t += o.w[n];
    }
    return t ? s.divideScalar(t).clone() : o.p.clone();
  });
}

// weights for every new vertex: the nearest old vertex's, then smoothed over its neighbours; the head's parts pinned
function transfer(parts, oldVerts, oldPos, pin) {
  const C = 0.02,
    grid = new Map(),
    key = (x, y, z) => x + "," + y + "," + z;
  oldPos.forEach((p, i) => {
    const k = key(
      Math.floor(p.x / C),
      Math.floor(p.y / C),
      Math.floor(p.z / C),
    );
    if (!grid.has(k)) grid.set(k, []);
    grid.get(k).push(i);
  });
  const nearest = (p) => {
    const cx = Math.floor(p.x / C),
      cy = Math.floor(p.y / C),
      cz = Math.floor(p.z / C);
    let best = -1,
      bd = Infinity;
    for (let r = 1; r <= 6 && best < 0; r++)
      for (let x = -r; x <= r; x++)
        for (let y = -r; y <= r; y++)
          for (let z = -r; z <= r; z++) {
            const l = grid.get(key(cx + x, cy + y, cz + z));
            if (l)
              l.forEach((i) => {
                const d = oldPos[i].distanceToSquared(p);
                if (d < bd) {
                  bd = d;
                  best = i;
                }
              });
          }
    return best;
  };
  const v = V(),
    report = { far: 0 };
  parts.forEach((part) => {
    const a = part.geo.attributes.position,
      n = a.count;
    let W = [];
    for (let i = 0; i < n; i++) {
      v.fromBufferAttribute(a, i);
      if (part.own) {
        W.push({ ...part.own[i] });
        continue;
      }
      if (pin.test(part.name)) {
        W.push({ head: 1 });
        continue;
      }
      const j = nearest(v);
      if (j < 0) {
        W.push({ pelvis: 1 });
        report.far++;
        continue;
      }
      W.push({ ...oldVerts[j].w });
    }
    // a limb doesn't move the other side of the body: a left-side vertex gives any right arm or leg weight to the
    // spine or the pelvis (and the other way round), before and after the smoothing
    // (a part named for one side, like the zip's legL, is all that side)
    const own = /(leg|arm)L$/.test(part.name)
      ? /_r$/
      : /(leg|arm)R$/.test(part.name)
        ? /_l$/
        : null;
    const sided = () =>
      W.forEach((w, i) => {
        v.fromBufferAttribute(a, i);
        const other =
          own || (v.x > 0.015 ? /_r$/ : v.x < -0.015 ? /_l$/ : null);
        if (!other) return;
        for (const b in w)
          if (other.test(b)) {
            const to = /arm|hand|clavicle|thumb|index|middle|ring|pinky/.test(b)
              ? "spine_03"
              : "pelvis";
            w[to] = (w[to] || 0) + w[b];
            delete w[b];
          }
      });
    sided();
    // weights that came with the body are its own, except at the crotch, where auto-weighting gives each leg's seam
    // wholly to its thigh and a raised leg tears the trousers: there they lean on the pelvis toward the middle
    const crotch = (q) => Math.abs(q.x) < 0.08 && q.y > 0.7 && q.y < 1.02;
    // (the shoulders' seams too, within 14 cm of each shoulder joint, the armpit included)
    const sh = parts.joints
      ? ["upperarm_l", "upperarm_r"].map((n) => parts.joints[n]).filter(Boolean)
      : [];
    const seam = (q) => crotch(q) || sh.some((j) => j.distanceTo(q) < 0.14);
    if (part.own) {
      const ids = [];
      W.forEach((w, i) => {
        v.fromBufferAttribute(a, i);
        if (!seam(v)) return;
        ids.push(i);
        if (!crotch(v)) return;
        const f =
          0.7 *
          (1 - Math.abs(v.x) / 0.08) *
          Math.min(1, (1.02 - v.y) / 0.08, (v.y - 0.7) / 0.08);
        for (const b in w) w[b] *= 1 - f;
        w.pelvis = (w.pelvis || 0) + f;
      });
      // and smoothed by distance (4 cm), not along the triangles: the trousers aren't joined across the inseam, nor
      // the jacket across the shoulders
      const P = ids.map((i) => V().fromBufferAttribute(a, i));
      for (let pass = 0; pass < 3; pass++) {
        const next = ids.map((i, m) => {
          const s = {};
          let t = 0;
          ids.forEach((j, q) => {
            const d = P[m].distanceTo(P[q]);
            if (d > 0.04) return;
            const k = 1 - d / 0.04;
            t += k;
            for (const b in W[j]) s[b] = (s[b] || 0) + W[j][b] * k;
          });
          for (const b in s) s[b] /= t;
          return s;
        });
        ids.forEach((i, m) => {
          W[i] = next[m];
        });
      }
    }
    // four passes of smoothing over the triangles' neighbours, the nearer the more (none from past 9 cm: a long
    // triangle down a coarse leg mustn't carry the calf's weight up to the hip); not for a body's own weights
    if (!pin.test(part.name)) {
      const idx = part.geo.index,
        nb = Array.from({ length: n }, () => new Map()),
        P = (i) => V().fromBufferAttribute(a, i);
      const link = (x, y) => {
        const k = Math.max(0, 1 - P(x).distanceTo(P(y)) / 0.09);
        if (k > 0) {
          nb[x].set(y, k);
          nb[y].set(x, k);
        }
      };
      for (let t = 0; t < idx.count; t += 3) {
        const x = idx.getX(t),
          y = idx.getX(t + 1),
          z = idx.getX(t + 2);
        link(x, y);
        link(y, z);
        link(z, x);
      }
      for (let pass = 0; pass < 4; pass++) {
        W = W.map((w, i) => {
          if (part.own) return w;
          const s = {};
          const add = (o, k) => {
            for (const b in o) s[b] = (s[b] || 0) + o[b] * k;
          };
          add(w, 2);
          nb[i].forEach((k, j) => add(W[j], k));
          return s;
        });
      }
    }
    sided();
    // one set of weights per position, so the seams where the UVs split don't open
    const first = new Map();
    for (let i = 0; i < n; i++) {
      v.fromBufferAttribute(a, i);
      const k =
        Math.round(v.x * 1e4) +
        "," +
        Math.round(v.y * 1e4) +
        "," +
        Math.round(v.z * 1e4);
      if (first.has(k)) W[i] = W[first.get(k)];
      else first.set(k, i);
    }
    part.w = W.map((w) => {
      const l = Object.entries(w)
          .sort((x, y) => y[1] - x[1])
          .slice(0, 4),
        t = l.reduce((s, x) => s + x[1], 0) || 1;
      return l.map(([b, x]) => [b, x / t]);
    });
  });
  return report;
}

// your coat: three chains of bones from the waist (behind you, and down each side), and the long skirt they carry,
// open at the front; its girth taken from your body at each height, flaring toward the hem. coat.js swings them.
const COAT = {
  top: 1.12,
  joints: [1.0, 0.8, 0.6],
  hem: 0.4,
  open: 0.3,
  chains: { b: Math.PI, l: Math.PI / 2, r: Math.PI * 1.5 },
};
function coat(parts, W) {
  const pw = new THREE.Vector3(),
    pq = new THREE.Quaternion(),
    ps = new THREE.Vector3();
  W.pelvis.decompose(pw, pq, ps);
  const all = [];
  parts.forEach((p) => {
    const a = p.geo.attributes.position;
    for (let i = 0; i < a.count; i += 2)
      all.push(V().fromBufferAttribute(a, i));
  });
  const BINS = 32,
    ang = (x, z) =>
      (Math.atan2(x - pw.x, z - pw.z) + Math.PI * 2) % (Math.PI * 2);
  // the body's reach from its middle, by angle, around a height
  const girth = (y) => {
    const r = new Array(BINS).fill(0);
    all.forEach((q) => {
      if (Math.abs(q.y - y) > 0.04) return;
      const b = Math.floor((ang(q.x, q.z) / (Math.PI * 2)) * BINS) % BINS;
      r[b] = Math.max(r[b], Math.hypot(q.x - pw.x, q.z - pw.z));
    });
    return r.map((x, i) =>
      Math.max(
        x,
        r[(i + 1) % BINS] * 0.9,
        r[(i + BINS - 1) % BINS] * 0.9,
        0.14,
      ),
    );
  };
  const G = {};
  const g = (y) => {
    const k = Math.max(0.86, Math.round(y * 50) / 50);
    return (G[k] ||= girth(k));
  }; // below the crotch: the hips' girth
  // (at the top the coat lies a few millimetres over the jacket, so there's no step where they meet)
  const radius = (th, y) => {
    const r = g(y),
      f = (th / (Math.PI * 2)) * BINS,
      i = Math.floor(f) % BINS,
      t = f - Math.floor(f);
    return (
      r[i] * (1 - t) +
      r[(i + 1) % BINS] * t +
      0.008 +
      Math.max(0, COAT.joints[0] - y) * 0.18
    );
  };
  // the bones
  const extra = {};
  for (const c in COAT.chains) {
    const th = COAT.chains[c];
    COAT.joints.forEach((y, i) => {
      const r = radius(th, y) - 0.02,
        at = V(pw.x + Math.sin(th) * r, y, pw.z + Math.cos(th) * r);
      extra[`coat_${c}_${i + 1}`] = {
        parent: i ? `coat_${c}_${i}` : "pelvis",
        world: new THREE.Matrix4().compose(at, pq, V(1, 1, 1)),
      };
    });
  }
  // the skirt
  const NT = 34,
    NY = 14,
    pos = [],
    uv = [],
    w = [],
    idx = [];
  for (let j = 0; j <= NY; j++) {
    const y = COAT.top + ((COAT.hem - COAT.top) * j) / NY,
      u = (COAT.joints[0] - y) / 0.2;
    for (let i = 0; i <= NT; i++) {
      const th = COAT.open + ((Math.PI * 2 - COAT.open * 2) * i) / NT,
        r = radius(th, y);
      pos.push(pw.x + Math.sin(th) * r, y, pw.z + Math.cos(th) * r);
      uv.push(i / NT, j / NY);
      // across: the nearest chains by angle; down: the bones above it, blended at the joints
      const ws = {};
      let tot = 0;
      for (const c in COAT.chains) {
        let d = Math.abs(th - COAT.chains[c]);
        d = Math.min(d, Math.PI * 2 - d);
        const k = Math.max(0, 1 - d / (Math.PI / 2));
        if (!k) continue;
        tot += k;
        if (u <= 0) {
          const top = Math.min(1, -u / 0.5);
          ws.pelvis = (ws.pelvis || 0) + k * top;
          ws[`coat_${c}_1`] = (ws[`coat_${c}_1`] || 0) + k * (1 - top);
          continue;
        }
        const f = Math.min(2.999, Math.max(0, u - 0.5)),
          a = Math.floor(f),
          t = u < 0.5 ? 0 : f - a;
        ws[`coat_${c}_${a + 1}`] =
          (ws[`coat_${c}_${a + 1}`] || 0) + k * (1 - t);
        if (t > 0 && a + 2 <= 3)
          ws[`coat_${c}_${a + 2}`] = (ws[`coat_${c}_${a + 2}`] || 0) + k * t;
        else if (t > 0) ws[`coat_${c}_${a + 1}`] += k * t;
      }
      w.push(
        Object.entries(ws)
          .sort((x, y) => y[1] - x[1])
          .slice(0, 4)
          .map(([b, x]) => [b, x / (tot || 1)]),
      );
    }
  }
  for (let j = 0; j < NY; j++)
    for (let i = 0; i < NT; i++) {
      const a = j * (NT + 1) + i,
        b = a + 1,
        c = a + NT + 1,
        d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  w.forEach((l) => {
    const t = l.reduce((s, x) => s + x[1], 0) || 1;
    l.forEach((x) => (x[1] /= t));
  });
  parts.push({
    name: "Coat",
    geo,
    mat: new THREE.MeshStandardMaterial({
      name: "Coat",
      color: 0x0b0c0d,
      roughness: 0.72,
      metalness: 0,
      side: THREE.DoubleSide,
    }),
    w,
  });
  return extra;
}

// your coat's skirt (the Neo model's own, from the waist nearly to the floor): seven chains of four bones round it (behind
// you, either side of behind, either side, and down each front panel), and its weights moved onto them: across, the
// nearest chains by angle (a front panel only ever its own side's); down, the bones above it, blended at the joints;
// near the waist, back into the body's own weights. coat.js swings them.
const SKIRT = {
  joints: [1.0, 0.74, 0.48, 0.24],
  chains: {
    b: Math.PI,
    bl: 2.35,
    br: Math.PI * 2 - 2.35,
    l: 1.45,
    r: Math.PI * 2 - 1.45,
    fl: 0.45,
    fr: Math.PI * 2 - 0.45,
  },
};
function skirt(parts, W) {
  const pw = V(),
    pq = new THREE.Quaternion(),
    ps = V();
  W.pelvis.decompose(pw, pq, ps);
  const ang = (x, z) =>
    (Math.atan2(x - pw.x, z - pw.z) + Math.PI * 2) % (Math.PI * 2);
  const sk = parts.filter((p) => /skirt/.test(p.name)),
    pts = [];
  sk.forEach((p) => {
    const a = p.geo.attributes.position;
    for (let i = 0; i < a.count; i++) pts.push(V().fromBufferAttribute(a, i));
  });
  // the skirt's reach from the middle near an angle and a height
  const radius = (th, y) => {
    let r = 0;
    pts.forEach((q) => {
      if (Math.abs(q.y - y) > 0.05) return;
      let d = Math.abs(ang(q.x, q.z) - th);
      d = Math.min(d, Math.PI * 2 - d);
      if (d < 0.35) r = Math.max(r, Math.hypot(q.x - pw.x, q.z - pw.z));
    });
    return r || 0.2;
  };
  const extra = {};
  for (const c in SKIRT.chains) {
    const th = SKIRT.chains[c];
    SKIRT.joints.forEach((y, i) => {
      const r = radius(th, y) - 0.02,
        at = V(pw.x + Math.sin(th) * r, y, pw.z + Math.cos(th) * r);
      extra[`coat_${c}_${i + 1}`] = {
        parent: i ? `coat_${c}_${i}` : "pelvis",
        world: new THREE.Matrix4().compose(at, pq, V(1, 1, 1)),
      };
    });
  }
  const J = SKIRT.joints,
    n = J.length,
    v = V();
  sk.forEach((p) => {
    const a = p.geo.attributes.position,
      front = /front/.test(p.name);
    p.w = p.w.map((body, i) => {
      v.fromBufferAttribute(a, i);
      const th = ang(v.x, v.z),
        y = v.y,
        left = v.x > pw.x;
      const ws = {};
      let tot = 0;
      for (const c in SKIRT.chains) {
        const ct = SKIRT.chains[c];
        if (front && c !== "b" && ct < Math.PI !== left) continue; // a front panel: its own side
        let d = Math.abs(th - ct);
        d = Math.min(d, Math.PI * 2 - d);
        const k = Math.max(0, 1 - d / 1.0);
        if (!k) continue;
        tot += k;
        // down the chain: between the joints above and below
        let a0 = 0;
        while (a0 < n - 1 && y < J[a0 + 1]) a0++;
        const t =
          a0 < n - 1
            ? Math.min(1, Math.max(0, (J[a0] - y) / (J[a0] - J[a0 + 1])))
            : 0;
        ws[`coat_${c}_${a0 + 1}`] =
          (ws[`coat_${c}_${a0 + 1}`] || 0) + k * (1 - t);
        if (t > 0)
          ws[`coat_${c}_${a0 + 2}`] = (ws[`coat_${c}_${a0 + 2}`] || 0) + k * t;
      }
      if (!tot) return body;
      // near the waist: the body's own (the pelvis, the spine), the chains' coming in below the first joint
      const f = Math.min(1, Math.max(0, (J[0] + 0.08 - y) / 0.12));
      const out = {};
      body.forEach(([b, x]) => {
        out[b] = (out[b] || 0) + x * (1 - f);
      });
      for (const b in ws) out[b] = (out[b] || 0) + (ws[b] / tot) * f;
      const l = Object.entries(out)
          .sort((x, y2) => y2[1] - x[1])
          .slice(0, 4),
        s2 = l.reduce((s3, x) => s3 + x[1], 0) || 1;
      return l.map(([b, x]) => [b, x / s2]);
    });
  });
  return extra;
}

// the fingers: the old skeleton's finger bones only came along with its hands, wherever their own fingers were (out near
// the tips, the thumb's beside it). Here each finger's joints go down the middle of the body's own finger: its knuckle a
// little into the palm from where it parts from the next finger, the other two at the usual places along it; the thumb's
// down its own line from the old root by the wrist. Then the hands' weights are made again from them: down a finger,
// the bone above, blended over a few millimetres at each joint; the palm the hand's, but for the ball of the thumb,
// which goes with the thumb; the wrist as it was.
const HAND = {
  knuckle: 0.2,
  joints: [0.47, 0.76],
  thumb: [0.45, 0.75],
  blend: 0.006,
  near: 0.022,
};
function fingers(parts, W, re) {
  const hp = parts.filter((p) => re.test(p.name));
  if (!hp.length) return null;
  const pos = (n) => V().setFromMatrixPosition(W[n]);
  const kids = (n) =>
    Object.keys(SKELETON).filter((c) => {
      for (let p = c; p; p = SKELETON[p]) if (p === n) return true;
      return false;
    });
  const move = (n, to) => {
    const d = to.clone().sub(pos(n)),
      M = new THREE.Matrix4().makeTranslation(d.x, d.y, d.z);
    kids(n).forEach((c) => W[c] && W[c].premultiply(M));
  };
  // a line through some points: their middle, and the way they spread most (pointing the way of a first guess)
  const line = (ps, guess) => {
    const c = ps.reduce((s, q) => s.add(q), V()).divideScalar(ps.length);
    let d = guess.clone().normalize();
    for (let it = 0; it < 40; it++) {
      const m = V();
      ps.forEach((q) => {
        const r = q.clone().sub(c);
        m.addScaledVector(r, r.dot(d));
      });
      if (m.dot(guess) < 0) m.negate();
      d = m.normalize();
    }
    return {
      c,
      d,
      s: (q) => q.clone().sub(c).dot(d),
      at: (s) => c.clone().addScaledVector(d, s),
      off: (q) => {
        const r = q.clone().sub(c);
        return r.addScaledVector(d, -r.dot(d)).length();
      },
    };
  };
  // weights down a chain: the joints at s1 < s2 < s3 along it, the bones names[0] (above the first) .. names[3]
  const chainW = (s, S, names) => {
    const x = S.map((j) =>
      Math.min(1, Math.max(0, (s - j + HAND.blend) / (2 * HAND.blend))),
    );
    return [
      [names[0], 1 - x[0]],
      [names[1], x[0] - x[1]],
      [names[2], x[1] - x[2]],
      [names[3], x[2]],
    ].filter(([, v]) => v > 1e-4);
  };
  const report = {};
  for (const [side, sx] of [
    ["l", 1],
    ["r", -1],
  ]) {
    const P = [];
    hp.forEach((p) => {
      const a = p.geo.attributes.position;
      for (let i = 0; i < a.count; i++) {
        const q = V().fromBufferAttribute(a, i);
        if (q.x * sx <= 0) continue;
        P.push({
          q,
          p,
          i,
          thumb:
            p.w[i].reduce(
              (s, [b, x]) => s + (b.startsWith("thumb") ? x : 0),
              0,
            ) > 0.5,
        });
      }
    });
    if (P.length < 50) continue;
    const w = pos(`hand_${side}`);
    let far = P[0].q;
    P.forEach((o) => {
      if (o.q.distanceTo(w) > far.distanceTo(w)) far = o.q;
    });
    const f = far.clone().sub(w).normalize(),
      Lh = far.distanceTo(w);
    const k = pos(`pinky_01_${side}`).sub(pos(`index_01_${side}`));
    k.addScaledVector(f, -k.dot(f)).normalize(); // across the knuckles, index to little finger
    P.forEach((o) => {
      const r = o.q.clone().sub(w);
      o.t = r.dot(f);
      o.u = r.dot(k);
    });
    // the four fingers, apart near their tips: four groups across the hand, the index first
    const band = P.filter((o) => !o.thumb && o.t > 0.68 * Lh && o.t < 0.8 * Lh)
      .map((o) => o.u)
      .sort((a, b) => a - b);
    if (band.length < 8) continue;
    let C = [0.12, 0.37, 0.63, 0.88].map(
      (x) => band[Math.floor(x * (band.length - 1))],
    );
    for (let it = 0; it < 20; it++) {
      const s = [0, 0, 0, 0],
        n = [0, 0, 0, 0];
      band.forEach((u) => {
        const j = C.reduce(
          (b, c, j2) => (Math.abs(u - c) < Math.abs(u - C[b]) ? j2 : b),
          0,
        );
        s[j] += u;
        n[j]++;
      });
      C = C.map((c, j) => (n[j] ? s[j] / n[j] : c));
    }
    C.sort((a, b) => a - b);
    // where each pair parts: the hand cut across halfway between them makes a curve up the palm, over the web and down
    // (and loops round any finger the cut catches); the top of the curve the palm's is on is the web
    const key = (q) =>
      Math.round(q.x * 1e4) +
      "," +
      Math.round(q.y * 1e4) +
      "," +
      Math.round(q.z * 1e4);
    const crotch = [0, 1, 2].map((j) => {
      const um = (C[j] + C[j + 1]) / 2,
        hits = new Map(),
        link = new Map();
      const join = (a, b) => {
        (link.get(a) || link.set(a, []).get(a)).push(b);
        (link.get(b) || link.set(b, []).get(b)).push(a);
      };
      hp.forEach((p) => {
        const a = p.geo.attributes.position,
          ix = p.geo.index,
          q = [V(), V(), V()],
          u = [0, 0, 0];
        for (let t = 0; t < ix.count; t += 3) {
          for (let m = 0; m < 3; m++) {
            q[m].fromBufferAttribute(a, ix.getX(t + m));
            u[m] = q[m].clone().sub(w).dot(k);
          }
          if (q.some((x) => x.x * sx <= 0)) continue;
          const here = [];
          for (let m = 0; m < 3; m++) {
            const m2 = (m + 1) % 3;
            if ((u[m] - um) * (u[m2] - um) > 0 || u[m] === u[m2]) continue;
            const e = [key(q[m]), key(q[m2])].sort().join("|");
            if (!hits.has(e)) {
              const x = q[m].clone().lerp(q[m2], (um - u[m]) / (u[m2] - u[m]));
              hits.set(e, { x, t: x.clone().sub(w).dot(f) });
            }
            here.push(e);
          }
          if (here.length === 2) join(here[0], here[1]);
        }
      });
      if (!hits.size)
        return w
          .clone()
          .addScaledVector(f, 0.55 * Lh)
          .addScaledVector(k, um);
      // the palm's curve: the one through the cut's lowest point
      let low = null;
      hits.forEach((h, e) => {
        if (!low || h.t < hits.get(low).t) low = e;
      });
      const seen = new Set([low]),
        todo = [low];
      while (todo.length) {
        const e = todo.pop();
        (link.get(e) || []).forEach((n) => {
          if (!seen.has(n)) {
            seen.add(n);
            todo.push(n);
          }
        });
      }
      let top = null;
      seen.forEach((e) => {
        if (!top || hits.get(e).t > top.t) top = hits.get(e);
      });
      return top.x;
    });
    const NAMES = ["index", "middle", "ring", "pinky"],
      webs = [
        crotch[0],
        crotch[0].clone().lerp(crotch[1], 0.5),
        crotch[1].clone().lerp(crotch[2], 0.5),
        crotch[2],
      ];
    const fing = NAMES.map((name, j) => {
      const wt = webs[j].clone().sub(w).dot(f),
        own = P.filter(
          (o) =>
            !o.thumb &&
            o.t > wt &&
            C.reduce(
              (b, c, j2) => (Math.abs(o.u - c) < Math.abs(o.u - C[b]) ? j2 : b),
              0,
            ) === j,
        );
      const l = line(
          own.map((o) => o.q),
          f,
        ),
        tip = Math.max(...own.map((o) => l.s(o.q))),
        web = l.s(webs[j]),
        s1 = web - HAND.knuckle * (tip - web);
      const S = [
        s1,
        s1 + HAND.joints[0] * (tip - s1),
        s1 + HAND.joints[1] * (tip - s1),
      ];
      S.forEach((s, m) => move(`${name}_0${m + 1}_${side}`, l.at(s)));
      return { name, l, S, tip };
    });
    // the thumb: down its own line, from the old root by the wrist
    const T = P.filter((o) => o.thumb);
    let th = null;
    if (T.length >= 6) {
      const l = line(
          T.map((o) => o.q),
          pos(`thumb_03_${side}`).sub(pos(`thumb_01_${side}`)),
        ),
        tip = Math.max(...T.map((o) => l.s(o.q))),
        base = Math.min(...T.map((o) => l.s(o.q)));
      const s1 = Math.min(l.s(pos(`thumb_01_${side}`)), base - 0.01),
        S = [
          s1,
          s1 + HAND.thumb[0] * (tip - s1),
          s1 + HAND.thumb[1] * (tip - s1),
        ];
      S.forEach((s, m) => move(`thumb_0${m + 1}_${side}`, l.at(s)));
      th = { l, S, base };
    }
    // the weights again
    const hand = `hand_${side}`,
      mine = new RegExp(`^(thumb|index|middle|ring|pinky)_0\\d_${side}$`);
    P.forEach((o) => {
      let out = null;
      if (o.thumb && th)
        out = chainW(th.l.s(o.q), th.S, [
          hand,
          ...[1, 2, 3].map((m) => `thumb_0${m}_${side}`),
        ]);
      else {
        // the nearest finger (by how far from its line, past either end), if it's within a finger's reach of the knuckle
        let best = null,
          bd = Infinity;
        fing.forEach((g) => {
          const s = g.l.s(o.q),
            d = g.l.off(o.q) + Math.max(0, g.S[0] - s, s - g.tip);
          if (d < bd) {
            bd = d;
            best = g;
          }
        });
        const s = best.l.s(o.q);
        if (s > best.S[0] - HAND.blend && best.l.off(o.q) < 0.025)
          out = chainW(s, best.S, [
            hand,
            ...[1, 2, 3].map((m) => `${best.name}_0${m}_${side}`),
          ]);
      }
      if (!out) {
        // the palm and the wrist: as they were, any finger's share the hand's; the ball of the thumb partly the thumb's
        const m = {};
        o.p.w[o.i].forEach(([b, x]) => {
          const to = mine.test(b) ? hand : b;
          m[to] = (m[to] || 0) + x;
        });
        if (th) {
          const s = th.l.s(o.q);
          if (s > th.S[0] && s < th.base && th.l.off(o.q) < HAND.near) {
            const g = ((s - th.S[0]) / (th.base - th.S[0])) * (m[hand] || 0);
            m[hand] -= g;
            m[`thumb_01_${side}`] = g;
          }
        }
        out = Object.entries(m);
      }
      const l = out.sort((a, b) => b[1] - a[1]).slice(0, 4),
        t = l.reduce((s, x) => s + x[1], 0) || 1;
      o.p.w[o.i] = l.map(([b, x]) => [b, x / t]);
    });
    report[side] = {
      fingers: fing.map((g) => +(g.tip - g.S[0]).toFixed(3)),
      thumb: th ? +((th.S[2] - th.S[0]) / HAND.thumb[1]).toFixed(3) : null,
      thumbPts: T.length,
    };
  }
  return report;
}

// the fitted skeleton as bones (rest = the fitted pose), the parts skinned to it, exported
async function exportGLB(target, parts, W, extra = {}) {
  const root = new THREE.Group();
  root.name = target;
  const TREE = { ...SKELETON },
    WW = { ...W };
  for (const n in extra) {
    TREE[n] = extra[n].parent;
    WW[n] = extra[n].world;
  }
  const bones = {};
  for (const n in TREE) {
    if (!WW[n]) continue;
    const b = new THREE.Bone();
    b.name = n;
    bones[n] = b;
  }
  for (const n in bones) {
    const p = TREE[n];
    (p && bones[p] ? bones[p] : root).add(bones[n]);
  }
  // locals from worlds, parents first
  const depth = (n) => {
    let d = 0;
    for (let p = TREE[n]; p; p = TREE[p]) d++;
    return d;
  };
  const order = Object.keys(bones).sort((a, b) => depth(a) - depth(b));
  root.updateMatrixWorld(true);
  order.forEach((n) => {
    const b = bones[n],
      pw = b.parent.matrixWorld.clone().invert();
    const L = pw.multiply(WW[n]);
    L.decompose(b.position, b.quaternion, b.scale);
    b.scale.set(1, 1, 1);
    b.updateMatrixWorld(true);
  });
  const list = order.map((n) => bones[n]),
    ix = new Map(list.map((b, i) => [b.name, i]));
  const skeleton = new THREE.Skeleton(list);
  parts.forEach((part) => {
    const g = part.geo,
      n = g.attributes.position.count,
      SI = new Uint16Array(n * 4),
      SW = new Float32Array(n * 4);
    part.w.forEach((l, i) =>
      l.forEach(([b, x], k) => {
        SI[i * 4 + k] = ix.get(b) ?? ix.get("pelvis");
        SW[i * 4 + k] = x;
      }),
    );
    g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(SI, 4));
    g.setAttribute("skinWeight", new THREE.Float32BufferAttribute(SW, 4));
    if (!g.attributes.normal) g.computeVertexNormals();
    const m = new THREE.SkinnedMesh(g, part.mat);
    m.name = part.name;
    root.add(m);
    m.bind(skeleton, new THREE.Matrix4());
  });
  const buf = await new GLTFExporter().parseAsync(root, { binary: true });
  let s = "";
  const u = new Uint8Array(buf);
  for (let i = 0; i < u.length; i += 32768)
    s += String.fromCharCode.apply(null, u.subarray(i, i + 32768));
  return btoa(s);
}

export async function build(target) {
  const O = await old(),
    parts = await source(target),
    at = stand(parts, O.verts),
    L = landmarks(target, parts);
  const W = fit(O.rest, L, parts.joints),
    oldPos = reshapeOld(O.verts, O.rest, W);
  const pin =
    target === "smith"
      ? /Smith_(face|hair|eyes|mouth|sunglasses)/
      : target === "neo"
        ? /^neo_(face|ears|hair|hair_back|head|glasses|lenses)$/
        : /^$/;
  const rep = transfer(parts, O.verts, oldPos, pin);
  const hands =
    target === "smith"
      ? /Smith_hands/
      : target === "neo"
        ? /^neo_hands$/
        : null;
  if (hands) rep.hands = fingers(parts, W, hands);
  const extra =
    target === "you" ? coat(parts, W) : target === "neo" ? skirt(parts, W) : {};
  const glb = await exportGLB(target, parts, W, extra);
  const J = (n) =>
    W[n]
      ? V()
          .setFromMatrixPosition(W[n])
          .toArray()
          .map((x) => +x.toFixed(3))
      : null;
  return {
    glb,
    report: {
      target,
      parts: parts.map((p) => p.name),
      stood: at,
      landmarks: Object.fromEntries(
        Object.entries(L).map(([k, v]) => [
          k,
          v && v.toArray ? v.toArray().map((x) => +x.toFixed(3)) : v,
        ]),
      ),
      joints: Object.fromEntries(
        [
          "upperarm_l",
          "lowerarm_l",
          "hand_l",
          "thigh_l",
          "calf_l",
          "foot_l",
          "ball_l",
          "neck_01",
          "head",
        ].map((n) => [n, J(n)]),
      ),
      far: rep.far,
      hands: rep.hands,
    },
  };
}
