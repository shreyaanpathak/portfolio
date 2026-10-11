/* The Sentinels that come through the hull. The model and the way it moves are main/sentinel.js's: recoloured like
   the film, tentacles writhing in the vertex shader, every finger and claw hinged where it joins. Here one template
   is made from the model (all the parts that never move merged into one mesh per material, so a Sentinel is a few
   dozen draw calls, not 170), and each Sentinel is a clone that shares its geometry; only the materials are copied,
   because each one writhes on its own uniforms.
   makeFoes(gltf, sparks, scene, {reduce, count, size, hands}) -> {list, update(dt, t, camera)}
   hands: false merges the hinged fingers and claws too (for Sentinels seen from far off, as in the dock). */
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { rand } from "./siege-fx.js";

const nm = (o) => (o.userData && o.userData.name) || o.name; // the loader tidies names; the originals are kept in userData

// hinge a part where it joins: a pivot at the vertex nearest `toward` (sentinel.js)
function hinge(part, toward) {
  part.updateMatrixWorld(true);
  let best = null,
    bd = Infinity;
  const v = new THREE.Vector3(),
    sum = new THREE.Vector3();
  let n = 0;
  part.traverse((m) => {
    if (!m.isMesh) return;
    const p = m.geometry.attributes.position;
    for (let i = 0; i < p.count; i += 3) {
      v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld);
      sum.add(v);
      n++;
      const d = v.distanceToSquared(toward);
      if (d < bd) {
        bd = d;
        best = v.clone();
      }
    }
  });
  if (!best || !n) return null;
  const parent = part.parent,
    pivot = new THREE.Group();
  parent.add(pivot);
  pivot.position.copy(parent.worldToLocal(best.clone()));
  pivot.updateMatrixWorld(true);
  pivot.attach(part);
  return { pivot, base: best, tip: sum.divideScalar(n) };
}

// the tentacles writhe: every vertex behind the head sways, whips and twists, more toward the tips (sentinel.js)
function writhe(m, U) {
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader =
      "uniform float uTime, uZRoot, uLen, uAmp, uFury; uniform mat4 uRootInv; uniform mat3 uRootRot;\n" +
      sh.vertexShader.replace(
        "#include <project_vertex>",
        `
      vec4 sgW = vec4( transformed, 1.0 );
      sgW = modelMatrix * sgW;
      vec3 sgP = ( uRootInv * sgW ).xyz;
      float sgB = clamp( ( uZRoot - sgP.z ) / uLen, 0.0, 1.0 );
      float sgPh = atan( sgP.y, sgP.x ) * 2.0, sgT = uTime * ( 1.6 + uFury * 2.2 );
      vec3 sgD = vec3(
        sin( sgT * 2.3 - sgB * 7.0 + sgPh ) + 0.85 * sin( sgT * 4.7 - sgB * 15.0 + sgPh * 1.7 ),
        cos( sgT * 1.8 - sgB * 6.0 + sgPh * 1.3 ) + 0.75 * sin( sgT * 3.9 - sgB * 12.0 + sgPh ),
        0.5 * sin( sgT * 2.9 - sgB * 9.0 + sgPh * 0.7 ) ) * uAmp * pow( sgB, 1.3 ) * ( 1.0 + uFury * 1.1 );
      float sgA = sin( sgT * 1.3 - sgB * 4.0 ) * 0.45 * sgB * ( 1.0 + uFury );
      sgD.xy += vec2( -sgP.y, sgP.x ) * sgA * 0.18;
      sgW.xyz += uRootRot * sgD;
      vec4 mvPosition = viewMatrix * sgW;
      gl_Position = projectionMatrix * mvPosition;`,
      );
  };
}

/* ---------- the template: recoloured, hinged, static parts merged ---------- */
function template(gltf, hands = true) {
  const model = gltf.scene.clone(true),
    eyes = [],
    eyeMats = new Set(); // a copy: the loaded model stays as it was, for the next siege
  // one recoloured material for each of the model's own (not one per mesh: the meshes that share a material are
  // merged below, and each material is a draw call per Sentinel)
  const recol = new Map(),
    recolour = (src) => {
      const n = src.name || "";
      let m;
      if (/LED_Green/.test(n))
        m = new THREE.MeshStandardMaterial({
          name: "eye",
          color: 0x220000,
          emissive: 0xff0a05,
          emissiveIntensity: 2.2,
          toneMapped: false,
        });
      else if (/LED_(Red|Blue)/.test(n))
        m = new THREE.MeshStandardMaterial({
          name: "led",
          color: 0x0f1316,
          metalness: 0.85,
          roughness: 0.45,
        });
      else if (/Metallic_Red/.test(n)) {
        m = src.clone();
        m.map = null;
        m.color.set(0x1d1916);
        m.metalness = 0.9;
        m.roughness = 0.45;
      } else {
        m = src.clone();
        m.color.multiplyScalar(0.8);
      } // wet and filthy
      if (!/LED_Green/.test(n)) {
        m.envMapIntensity = 2.4;
        if (m.roughness !== undefined) m.roughness = Math.min(m.roughness, 0.5);
      } // glossy, so the tubes catch on it
      return m;
    };
  model.traverse((o) => {
    if (!o.isMesh) return;
    const src = o.material;
    if (!recol.has(src)) recol.set(src, recolour(src));
    o.material = recol.get(src);
    if (/LED_Green/.test(src.name || "")) {
      eyes.push(o);
      eyeMats.add(o.material);
    }
  });
  // eyes share one material, so they can be merged with each other
  const eyeMat = eyes[0].material;
  eyes.forEach((o) => (o.material = eyeMat));
  model.updateMatrixWorld(true);
  const all = new THREE.Box3().setFromObject(model),
    face = new THREE.Box3();
  eyes.forEach((o) => face.expandByObject(o));
  const fc = face.getCenter(new THREE.Vector3()),
    len = all.max.z - all.min.z;
  const head = new THREE.Vector3(fc.x, fc.y, all.max.z - len * 0.2);
  // the hands and claws, hinged (sentinel.js); far off (hands false) they're merged with the rest, a few draw calls
  const joints = [];
  const named = (re) => {
    const out = [];
    if (hands)
      model.traverse((o) => {
        if (re.test(nm(o))) out.push(o);
      });
    return out;
  };
  named(/^Garra.*\(\d\).*:\d+$/).forEach((hand, h) => {
    const c = new THREE.Box3()
        .setFromObject(hand)
        .getCenter(new THREE.Vector3()),
      axis = c.clone().sub(head).normalize();
    const parts = [];
    hand.traverse((o) => {
      if (
        o !== hand &&
        /^Garra( \d)? \(\d\)$/.test(nm(o)) &&
        o.children.length === 1 &&
        o.children[0].isMesh
      )
        parts.push(o);
    });
    parts.forEach((f, i) => {
      const j = hinge(f, c);
      if (!j) return;
      const out = j.tip.clone().sub(j.base).normalize(),
        ax = new THREE.Vector3().crossVectors(axis, out).normalize();
      if (ax.lengthSq() > 0.5)
        joints.push({ ...j, ax, ph: h * 1.7 + i * 0.15, claw: false });
    });
  });
  named(/^Garra [234]:1$/).forEach((claw, i) => {
    const j = hinge(claw, head);
    if (!j) return;
    const out = j.tip.clone().sub(j.base).normalize(),
      ax = new THREE.Vector3()
        .crossVectors(new THREE.Vector3(0, 0, 1), out)
        .normalize();
    if (ax.lengthSq() > 0.5) joints.push({ ...j, ax, ph: i * 2.1, claw: true });
  });
  joints.forEach((j, i) => {
    const q = j.pivot.parent
      .getWorldQuaternion(new THREE.Quaternion())
      .invert();
    j.local = j.ax.clone().applyQuaternion(q).normalize();
    j.rest = j.pivot.quaternion.clone();
    j.pivot.userData.sgJoint = i;
  });
  // merge everything that never moves, by material, into the model's own space
  model.updateMatrixWorld(true);
  const moving = new Set();
  joints.forEach((j) => j.pivot.traverse((o) => moving.add(o)));
  const byMat = new Map(),
    drop = [];
  model.traverse((o) => {
    if (!o.isMesh || moving.has(o)) return;
    let g = o.geometry.clone().applyMatrix4(o.matrixWorld);
    if (g.index) g = g.toNonIndexed();
    for (const k of Object.keys(g.attributes))
      if (!["position", "normal", "uv"].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv)
      g.setAttribute(
        "uv",
        new THREE.Float32BufferAttribute(
          new Float32Array(g.attributes.position.count * 2),
          2,
        ),
      );
    (byMat.get(o.material) || byMat.set(o.material, []).get(o.material)).push(
      g,
    );
    drop.push(o);
  });
  drop.forEach((o) => o.parent.remove(o));
  for (const [mat, gs] of byMat) {
    const m = new THREE.Mesh(mergeGeometries(gs), mat);
    gs.forEach((g) => g.dispose());
    model.add(m);
  }
  // drop the empty branches left behind, so a clone is light
  const prune = (o) => {
    [...o.children].forEach(prune);
    if (
      o !== model &&
      !o.isMesh &&
      !o.children.length &&
      o.userData.sgJoint === undefined
    )
      o.parent.remove(o);
  };
  prune(model);
  const zRoot = all.max.z - len * 0.38 - head.z;
  return {
    model,
    head,
    fc,
    len,
    joints,
    eyeMat,
    zRoot,
    tentLen: zRoot - (all.min.z - head.z),
  };
}

/* ---------- the Sentinels themselves ---------- */
export function makeFoes(
  gltf,
  sparks,
  scene,
  { reduce = false, count = 5, size = 2.3, hands = true } = {},
) {
  const T = template(gltf, hands),
    list = [];
  let NOW = 0; // the game's clock in ms, so a paused game pauses them too
  const gc = document.createElement("canvas");
  gc.width = gc.height = 128;
  const g = gc.getContext("2d"),
    rg = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  rg.addColorStop(0, "rgba(255,90,70,1)");
  rg.addColorStop(0.25, "rgba(255,20,10,.5)");
  rg.addColorStop(1, "rgba(255,0,0,0)");
  g.fillStyle = rg;
  g.fillRect(0, 0, 128, 128);
  const glowTex = new THREE.CanvasTexture(gc);
  const proxyGeo = new THREE.SphereGeometry(1, 16, 12),
    proxyMat = new THREE.MeshBasicMaterial({ visible: false });
  const scale = size / T.len;
  for (let n = 0; n < count; n++) list.push(one(n));

  function one(id) {
    const U = {
      uTime: { value: 0 },
      uRootInv: { value: new THREE.Matrix4() },
      uRootRot: { value: new THREE.Matrix3() },
      uZRoot: { value: T.zRoot },
      uLen: { value: T.tentLen },
      uAmp: { value: T.len * 0.15 },
      uFury: { value: 0 },
    };
    const model = T.model.clone(true),
      mats = new Map(),
      joints = [];
    model.traverse((o) => {
      if (o.userData.sgJoint !== undefined) {
        const j = T.joints[o.userData.sgJoint];
        joints.push({
          pivot: o,
          local: j.local,
          rest: j.rest,
          ph: j.ph,
          claw: j.claw,
        });
      }
      if (!o.isMesh) return;
      let m = mats.get(o.material);
      if (!m) {
        m = o.material.clone();
        if (o.material !== T.eyeMat) writhe(m, U);
        mats.set(o.material, m);
      }
      o.material = m;
    });
    const eyeMat = mats.get(T.eyeMat);
    const body = new THREE.Group();
    body.add(model);
    model.position.copy(T.head).negate();
    body.scale.setScalar(scale);
    const rig = new THREE.Group();
    rig.add(body);
    rig.visible = false;
    scene.add(rig);
    const faceLocal = T.fc.clone().sub(T.head);
    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        transparent: true,
        fog: false,
        toneMapped: false,
      }),
    );
    glow.position.copy(faceLocal).add(new THREE.Vector3(0, 0, T.len * 0.03));
    glow.scale.setScalar(T.len * 0.09);
    body.add(glow);
    const bolts = Array.from({ length: 5 }, () => {
      const s = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: sparks[0],
          color: new THREE.Color(1.6, 2.2, 3),
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          transparent: true,
          fog: false,
          toneMapped: false,
        }),
      );
      s.visible = false;
      body.add(s);
      return s;
    });
    const proxy = new THREE.Mesh(proxyGeo, proxyMat); // what you aim at: a generous ellipsoid round the head and body
    proxy.scale.set(T.len * 0.26, T.len * 0.24, T.len * 0.36);
    proxy.position.set(0, 0, -T.len * 0.12);
    body.add(proxy);

    const pos = new THREE.Vector3(),
      vel = new THREE.Vector3(),
      tgt = new THREE.Vector3(),
      home = new THREE.Vector3(),
      spin = new THREE.Vector3();
    const look = new THREE.Object3D(),
      tq = new THREE.Quaternion(),
      lookAt = new THREE.Vector3();
    const f = {
      id,
      rig,
      body,
      proxy,
      U,
      hp: 3,
      max: 3,
      state: "off",
      breach: null,
      eyeLevel: 1,
      fury: 0,
      furyTo: 0,
      k2: 3,
      crackle: 0,
      stunUntil: 0,
      t0: 0,
      grip: { amp: 0.6, speed: 3 },
      spinning: false,
      fallV: null,
      // in through its breach: from outside the hull, through the hole, to a place to hover in the deck
      enter(b, hover) {
        f.breach = b;
        f.hp = f.max;
        f.eyeLevel = 1;
        f.fury = 0.6;
        f.furyTo = 0.3;
        f.fallV = null;
        spin.set(0, 0, 0);
        pos.copy(b.at).addScaledVector(b.n, -2.6);
        vel.set(0, 0, 0);
        tgt.copy(b.at).addScaledVector(b.n, 0.4);
        home.copy(hover);
        f.k2 = 10;
        f.state = "enter";
        f.t0 = NOW;
        rig.position.copy(pos);
        rig.visible = true;
        rig.lookAt(tgt);
      },
      // waits just outside, pressing on the hull, before it comes through
      lurk(b) {
        f.breach = b;
        pos.copy(b.at).addScaledVector(b.n, -1.8);
        tgt.copy(pos);
        vel.set(0, 0, 0);
        f.state = "lurk";
        rig.visible = true;
        rig.position.copy(pos);
        rig.lookAt(b.at);
        f.eyeLevel = 1;
        f.hp = f.max;
      },
      // rears back with its claws open, then comes at you
      windup() {
        if (f.state !== "hover") return false;
        f.state = "windup";
        f.t0 = NOW;
        f.furyTo = 1;
        f.grip.amp = 1.3;
        f.grip.speed = 6;
        return true;
      },
      head(out = new THREE.Vector3()) {
        out.copy(faceLocal);
        return body.localToWorld(out);
      },
      alive() {
        return [
          "enter",
          "hover",
          "windup",
          "lunge",
          "recover",
          "stunned",
          "latched",
        ].includes(f.state);
      },
      // hit by a bolt: knocked back, spinning, stunned; the third hit kills it
      struck(from) {
        if (!f.alive()) return null;
        f.hp--;
        f.crackle = NOW + (f.hp ? 520 : 1100);
        const away = pos.clone().sub(from).normalize();
        vel
          .addScaledVector(away, rand(2.2, 3))
          .add(
            new THREE.Vector3(
              rand(-0.6, 0.6),
              rand(-0.3, 0.6),
              rand(-0.6, 0.6),
            ),
          );
        spin.set(rand(-1, 1), rand(-2.5, 2.5), rand(-2, 2));
        f.eyeLevel = 0.3 + (0.7 * f.hp) / f.max;
        if (f.hp > 0) {
          f.state = "stunned";
          f.stunUntil = NOW + (reduce ? 1600 : 1200);
          f.furyTo = 0.2;
          return "hurt";
        }
        f.state = "dying";
        f.t0 = NOW;
        f.furyTo = 1;
        return "dead";
      },
      // the ship's EMP: everything in it dies at once and drops
      blast() {
        if (!f.alive() && f.state !== "lurk") return false;
        const wasOut = f.state === "lurk";
        f.state = "drop";
        f.crackle = NOW + 900;
        f.eyeLevel = 0;
        f.furyTo = 0;
        f.grip.amp = 0.1;
        f.grip.speed = 0.5;
        f.fallV = vel.clone().multiplyScalar(0.3);
        spin.set(rand(-1.2, 1.2), 0, rand(-1.5, 1.5));
        if (wasOut) {
          f.state = "off";
          rig.visible = false;
        }
        return true;
      },
      hide() {
        f.state = "off";
        rig.visible = false;
        f.breach = null;
      },
      update(dt, t, cam) {
        const now = NOW;
        f.fury += (f.furyTo - f.fury) * Math.min(1, dt * 4);
        U.uFury.value = f.fury;
        let k2 = f.k2,
          faceCam = true;
        switch (f.state) {
          case "off":
            return;
          case "latched":
            faceCam = false;
            break; // holding on to the ship: latch.js places it
          case "lurk":
            faceCam = false;
            lookAt.copy(f.breach.at);
            tgt
              .copy(f.breach.at)
              .addScaledVector(f.breach.n, -1.6 + 0.2 * Math.sin(t * 2 + id));
            k2 = 2;
            break;
          case "enter":
            if (pos.distanceTo(tgt) < 0.5 && tgt.distanceTo(home) > 0.01) {
              tgt.copy(home);
              f.k2 = 3.2;
            }
            if (
              pos.distanceTo(home) < 0.5 ||
              NOW - f.t0 > (f.enterMs || 4500)
            ) {
              f.state = "hover";
              f.furyTo = 0.25;
              f.grip.amp = 0.6;
              f.grip.speed = 3;
              f.k2 = 2.4;
            }
            break;
          case "hover": // drifts in a slow figure of eight round where it settled
            tgt
              .copy(home)
              .add(
                new THREE.Vector3(
                  Math.sin(t * 0.5 + id * 2) * 0.35,
                  Math.sin(t * 0.9 + id) * 0.18,
                  Math.sin(t * 0.25 + id) * 0.25,
                ),
              );
            k2 = 2.4;
            break;
          case "windup": {
            const back = home.clone().sub(cam.position).normalize();
            tgt
              .copy(home)
              .addScaledVector(back, 0.45)
              .add(new THREE.Vector3(0, 0.15, 0));
            k2 = 5;
            if (now - f.t0 > (reduce ? 1700 : 1150)) {
              f.state = "lunge";
              f.t0 = now;
            }
            break;
          }
          case "lunge": {
            const dir = home.clone().sub(cam.position).normalize();
            tgt
              .copy(cam.position)
              .addScaledVector(dir, 1.45)
              .add(new THREE.Vector3(0, -0.2, 0));
            k2 = reduce ? 12 : 24;
            if (now - f.t0 > (reduce ? 650 : 430)) {
              f.state = "recover";
              f.t0 = now;
              if (f.onStrike) f.onStrike(f);
              f.furyTo = 0.5;
              f.grip.amp = 0.8;
              f.grip.speed = 4;
            }
            break;
          }
          case "recover":
            tgt.copy(home);
            k2 = 5;
            if (now - f.t0 > 900) {
              f.state = "hover";
              f.furyTo = 0.25;
            }
            break;
          case "stunned":
            tgt.copy(home);
            k2 = 2;
            faceCam = now > f.stunUntil - 500;
            if (now > f.stunUntil) {
              f.state = "hover";
              f.grip.amp = 0.7;
            }
            break;
          case "dying": // convulses where it hangs, then is thrown back out of its hole
            if (now - f.t0 < 650) {
              tgt.copy(pos);
              k2 = 14;
              vel.multiplyScalar(0.9);
              pos.add(
                new THREE.Vector3(
                  rand(-0.02, 0.02),
                  rand(-0.02, 0.02),
                  rand(-0.02, 0.02),
                ),
              );
            } else {
              f.eyeLevel = Math.max(0, f.eyeLevel - dt * 2);
              tgt
                .copy(f.breach.at)
                .addScaledVector(f.breach.n, -3.2)
                .add(new THREE.Vector3(0, -1.2, 0));
              k2 = 9;
              faceCam = false;
              f.grip.amp = 0.15;
              f.grip.speed = 0.6;
            }
            if (now - f.t0 > 2000) f.hide();
            break;
          case "drop": // dead: it falls to the deck and lies there
            f.fallV.y -= 9 * dt;
            pos.addScaledVector(f.fallV, dt);
            if (pos.y < 0.45) {
              pos.y = 0.45;
              f.fallV.set(0, 0, 0);
              spin.multiplyScalar(0.9);
            }
            rig.position.copy(pos);
            rig.rotateX(spin.x * dt);
            rig.rotateZ(spin.z * dt);
            break;
        }
        if (f.state !== "drop" && f.state !== "latched") {
          const d = tgt.clone().sub(pos);
          vel
            .addScaledVector(d, k2 * dt)
            .multiplyScalar(Math.exp(-2.2 * Math.sqrt(k2) * dt));
          pos.addScaledVector(vel, dt);
          // facing: at you, or where it's going; turning slowly when stunned
          look.position.copy(pos);
          if (f.state === "enter" && pos.distanceTo(home) > 1) look.lookAt(tgt);
          else if (faceCam)
            look.lookAt(
              cam.position.x + Math.sin(t * 0.7 + id) * 0.4,
              cam.position.y - 0.2,
              cam.position.z,
            );
          else if (f.state === "lurk") look.lookAt(lookAt);
          else
            look.lookAt(
              pos
                .clone()
                .add(vel.lengthSq() > 0.01 ? vel : new THREE.Vector3(0, 0, 1)),
            );
          rig.quaternion.slerp(
            look.quaternion,
            Math.min(
              1,
              dt * (f.state === "lunge" ? 8 : f.state === "stunned" ? 0.8 : 3),
            ),
          );
          if (spin.lengthSq() > 1e-4) {
            rig.rotateY(spin.y * dt);
            rig.rotateZ(spin.z * dt);
            spin.multiplyScalar(Math.exp(-2.5 * dt));
          }
          rig.position.set(pos.x, pos.y + Math.sin(t * 1.6 + id) * 0.05, pos.z);
        }
        // the hands: fingers clench and open, the claws reach and close (sentinel.js)
        const { amp, speed } = f.grip;
        for (const j of joints) {
          let a;
          if (j.claw)
            a =
              (Math.sin(t * speed * 1.4 + j.ph) +
                0.4 * Math.sin(t * speed * 4.1 + j.ph * 3)) *
              amp *
              0.95;
          else {
            const clench = Math.sin(t * speed * 2.2 + j.ph) * 0.5 + 0.5,
              tw =
                Math.sin(t * speed * 7.3 + j.ph * 5) *
                Math.sin(t * speed * 3.1 + j.ph * 2);
            a = clench * amp - amp * 0.3 + tw * amp * 0.35;
          }
          tq.setFromAxisAngle(j.local, a);
          j.pivot.quaternion.copy(j.rest).multiply(tq);
        }
        rig.updateMatrixWorld(true);
        U.uTime.value = t + id * 3.7;
        U.uRootInv.value.copy(body.matrixWorld).invert();
        U.uRootRot.value.setFromMatrix4(body.matrixWorld);
        // eyes: a slow pulse, flaring in the windup, a stutter while crackling, dark when dead
        const crack = now < f.crackle,
          pulse = 0.85 + 0.15 * Math.sin(t * 3.1 + id);
        const stut = crack
          ? reduce
            ? 0.6 + 0.3 * Math.sin(t * 9)
            : Math.random() < 0.4
              ? 0.1
              : 1.3
          : 1;
        const e =
          f.eyeLevel *
          pulse *
          stut *
          (f.state === "windup" || f.state === "lunge" ? 2.2 : 1);
        eyeMat.emissiveIntensity = 2.4 * e;
        glow.material.opacity = Math.min(1, e * 0.85);
        glow.scale.setScalar(T.len * (f.state === "windup" ? 0.16 : 0.09));
        f.eyeOut = e;
        bolts.forEach((b, i) => {
          b.visible = crack && (reduce || Math.random() < 0.85);
          if (!b.visible) return;
          b.material.opacity = reduce ? 0.6 + 0.3 * Math.sin(t * 6 + i) : 1;
          if (!reduce || Math.random() < 0.08) {
            b.material.map = sparks[(Math.random() * sparks.length) | 0];
            b.material.rotation = rand(0, 6.28);
            b.position.set(
              rand(-0.2, 0.2) * T.len,
              rand(-0.15, 0.15) * T.len,
              rand(-0.5, 0.1) * T.len,
            );
            b.scale.setScalar(rand(0.25, 0.45) * T.len);
          }
        });
      },
      pos,
      home,
    };
    return f;
  }

  return {
    list,
    T,
    scale,
    update(dt, t, cam) {
      NOW = t * 1000;
      list.forEach((f) => f.update(dt, t, cam));
    },
    dispose() {
      glowTex.dispose();
      proxyGeo.dispose();
      proxyMat.dispose();
    },
  };
}
