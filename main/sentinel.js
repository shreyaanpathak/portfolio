/* A SENTINEL, in 3D, for the Matrix layer (matrix/hunt.js decides when one comes, what it does and fires the ship's EMP).
   The machine is the film's: "Sentinel" by DuduOliveira (CC BY 4.0), shrunk for the web from 179 MB to 1.9 MB with
   its parts kept (models/sentinel.glb; see tools/sentinel-render/), drawn live with three.js, loaded only when needed.
   It lives in one transparent canvas behind the page and is lit like the page: almost no light, a faint cold rim,
   and the red of its own eyes on its armour; fog swallows it in the distance. Its tentacles writhe (a wave in the
   vertex shader; the model has no rig), and its hands work: every finger of the ten tentacle hands and the four
   claws by its face are hinged where they join, and clench and open, hard and fast when it attacks.
   It comes out of the dark, stares at you, scans you, lunges at you, and leaves; it takes several hits to kill:
   each one electrocutes it (Kenney's CC0 lightning sprites, in 3D around it), knocks it spinning and dims its
   eyes. On the last its eyes die and it falls into the dark.
   SENTINEL.preload() -> Promise; SENTINEL.spawn({hp}) -> Promise<{el, hp, max, dying, enter(), stare(on), lunge(),
   leave(), hit(x, y), head(), struck(x, y), die(), stop()}> */
const CDN = "https://cdn.jsdelivr.net/npm/three@0.169.0/";
let kit = null,
  stage = null;
const rand = (a, b) => a + Math.random() * (b - a);

// three.js, the model and the sprites, fetched once
function preload() {
  return (kit ??= (async () => {
    const THREE = await import("three");
    const [{ GLTFLoader }, { DRACOLoader }] = await Promise.all([
      import("three/addons/loaders/GLTFLoader.js"),
      import("three/addons/loaders/DRACOLoader.js"),
    ]);
    const draco = new DRACOLoader().setDecoderPath(
      CDN + "examples/jsm/libs/draco/gltf/",
    );
    const tl = new THREE.TextureLoader();
    const [gltf, ...sparks] = await Promise.all([
      new GLTFLoader().setDRACOLoader(draco).loadAsync("models/sentinel.glb"),
      tl.loadAsync("textures/fx/spark-2.webp"),
      tl.loadAsync("textures/fx/spark-4.webp"),
    ]);
    return { THREE, gltf, sparks };
  })());
}

// the only reflections it gets: a dark tunnel, a little cold light far above
function darkEnvironment(THREE, renderer) {
  const env = new THREE.Scene(),
    geo = new THREE.SphereGeometry(10, 32, 16),
    col = [];
  const top = new THREE.Color(0x0d1b29),
    mid = new THREE.Color(0x03070b),
    low = new THREE.Color(0x000000);
  for (let i = 0; i < geo.attributes.position.count; i++) {
    const y = geo.attributes.position.getY(i) / 10;
    const c = y > 0 ? mid.clone().lerp(top, y) : mid.clone().lerp(low, -y);
    col.push(c.r, c.g, c.b);
  }
  geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  env.add(
    new THREE.Mesh(
      geo,
      new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide }),
    ),
  );
  const strip = new THREE.Mesh(
    new THREE.PlaneGeometry(6, 0.4),
    new THREE.MeshBasicMaterial({ color: 0x2a4258 }),
  ); // a far-off tube light
  strip.position.set(0, 8, -3);
  strip.lookAt(0, 0, 0);
  env.add(strip);
  return new THREE.PMREMGenerator(renderer).fromScene(env, 0.02).texture;
}

// hinge a part where it joins: a pivot at the vertex nearest `toward`, so rotating the pivot swings the part about its joint
function hinge(THREE, part, toward) {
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
  return { pivot, base: best, tip: sum.divideScalar(n) }; // world points, at rest
}

// the one canvas, scene, camera and lights every Sentinel uses
function build({ THREE, gltf, sparks }) {
  const canvas = document.createElement("canvas");
  canvas.className = "mx-sentinel";
  canvas.setAttribute("aria-hidden", "true");
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.9;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.environment = darkEnvironment(THREE, renderer);
  scene.environmentIntensity = 0.9;
  // the world lights it (SKIN.sentinel: {fog, rim, top, fill}, colours as 0xRRGGBB); by default the tunnels' cold
  const L = Object.assign(
    {
      fog: 0x020406,
      rim: 0x5f8fc0,
      rimI: 1.4,
      top: 0x6d8aa3,
      topI: 0.35,
      fill: 0x1a2a3a,
      fillI: 0.25,
    },
    (window.SKIN && window.SKIN.sentinel) || {},
  );
  scene.fog = new THREE.Fog(L.fog, 8, 26);
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 120);
  camera.position.set(0, 0, 10);
  const rim = new THREE.DirectionalLight(L.rim, L.rimI);
  rim.position.set(3, 5, -6); // a cold edge from the tunnel behind it
  const top = new THREE.DirectionalLight(L.top, L.topI);
  top.position.set(-2, 8, 3); // a little from the grates above
  const fill = new THREE.HemisphereLight(L.fill, 0x000000, L.fillI);
  const flash = new THREE.PointLight(0x9fd0ff, 0, 9, 2); // the EMP lighting it up
  scene.add(rim, top, fill, flash);

  // the machine, recoloured like the film: dark gunmetal where the model has red bands and LED strips
  const model = gltf.scene,
    eyes = [];
  model.traverse((o) => {
    if (!o.isMesh) return;
    const n = o.material.name || "";
    if (/LED_Green/.test(n)) {
      o.material = new THREE.MeshStandardMaterial({
        color: 0x220000,
        emissive: 0xff0a05,
        emissiveIntensity: 2.2,
        toneMapped: false,
      });
      eyes.push(o);
    } else if (/LED_(Red|Blue)/.test(n))
      o.material = new THREE.MeshStandardMaterial({
        color: 0x0f1316,
        metalness: 0.85,
        roughness: 0.45,
      });
    else if (/Metallic_Red/.test(n)) {
      o.material = o.material.clone();
      o.material.map = null;
      o.material.color.set(0x1d1916);
      o.material.metalness = 0.9;
      o.material.roughness = 0.45;
    } else {
      o.material = o.material.clone();
      o.material.color.multiplyScalar(0.7);
    } // everything a shade darker, as if wet and filthy
  });
  model.updateMatrixWorld(true);
  const all = new THREE.Box3().setFromObject(model),
    face = new THREE.Box3();
  eyes.forEach((o) => face.expandByObject(o));
  const fc = face.getCenter(new THREE.Vector3()),
    len = all.max.z - all.min.z;
  const head = new THREE.Vector3(fc.x, fc.y, all.max.z - len * 0.2); // inside the head

  // its hands: every finger of the tentacle hands, and the four claws by its face, hinged where they join
  const fingers = [],
    claws = [];
  const nm = (o) => (o.userData && o.userData.name) || o.name; // the loader tidies names; the originals are kept in userData
  const named = (re) => {
    const out = [];
    model.traverse((o) => {
      if (re.test(nm(o))) out.push(o);
    });
    return out;
  };
  named(/^Garra.*\(\d\).*:\d+$/).forEach((hand, h) => {
    // a hand at the end of each tentacle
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
    }); // fingers hold one mesh each
    parts.forEach((f, i) => {
      const j = hinge(THREE, f, c);
      if (!j) return;
      const out = j.tip.clone().sub(j.base).normalize(),
        ax = new THREE.Vector3().crossVectors(axis, out).normalize();
      if (ax.lengthSq() > 0.5)
        fingers.push({ ...j, ax, ph: h * 1.7 + i * 0.15 });
    });
  });
  named(/^Garra [234]:1$/).forEach((claw, i) => {
    // the claws around its face
    const j = hinge(THREE, claw, head);
    if (!j) return;
    const out = j.tip.clone().sub(j.base).normalize(),
      ax = new THREE.Vector3()
        .crossVectors(new THREE.Vector3(0, 0, 1), out)
        .normalize();
    if (ax.lengthSq() > 0.5) claws.push({ ...j, ax, ph: i * 2.1 });
  });
  // a hinge's axis is in model space; the pivot turns in its parent's space
  [...fingers, ...claws].forEach((j) => {
    const q = j.pivot.parent
      .getWorldQuaternion(new THREE.Quaternion())
      .invert();
    j.local = j.ax.clone().applyQuaternion(q).normalize();
    j.rest = j.pivot.quaternion.clone();
  });

  // the pivot of the whole machine sits inside its head, so it turns around itself, not around its tentacles
  const body = new THREE.Group();
  body.add(model);
  model.position.sub(head);
  const zRoot = all.max.z - len * 0.38 - head.z,
    tentLen = zRoot - (all.min.z - head.z);
  const rig = new THREE.Group();
  rig.add(body);
  scene.add(rig);
  const faceLocal = fc.clone().sub(head);

  // tentacles: every vertex behind the head writhes, more toward the tips: a slow sway, a faster whip, a twist
  const U = {
    uTime: { value: 0 },
    uRootInv: { value: new THREE.Matrix4() },
    uRootRot: { value: new THREE.Matrix3() },
    uZRoot: { value: zRoot },
    uLen: { value: tentLen },
    uAmp: { value: len * 0.15 },
    uFury: { value: 0 },
  };
  model.traverse((o) => {
    if (!o.isMesh || eyes.includes(o)) return;
    o.material.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader =
        "uniform float uTime, uZRoot, uLen, uAmp, uFury; uniform mat4 uRootInv; uniform mat3 uRootRot;\n" +
        sh.vertexShader.replace(
          "#include <project_vertex>",
          `
        vec4 sgW = vec4( transformed, 1.0 );
        #ifdef USE_INSTANCING
          sgW = instanceMatrix * sgW;
        #endif
        sgW = modelMatrix * sgW;
        vec3 sgP = ( uRootInv * sgW ).xyz;
        float sgB = clamp( ( uZRoot - sgP.z ) / uLen, 0.0, 1.0 );
        float sgPh = atan( sgP.y, sgP.x ) * 2.0, sgT = uTime * ( 1.6 + uFury * 2.2 );
        vec3 sgD = vec3(
          sin( sgT * 2.3 - sgB * 7.0 + sgPh ) + 0.85 * sin( sgT * 4.7 - sgB * 15.0 + sgPh * 1.7 ),
          cos( sgT * 1.8 - sgB * 6.0 + sgPh * 1.3 ) + 0.75 * sin( sgT * 3.9 - sgB * 12.0 + sgPh ),
          0.5 * sin( sgT * 2.9 - sgB * 9.0 + sgPh * 0.7 ) ) * uAmp * pow( sgB, 1.3 ) * ( 1.0 + uFury * 1.1 );
        float sgA = sin( sgT * 1.3 - sgB * 4.0 ) * 0.45 * sgB * ( 1.0 + uFury );   // twist around its length
        sgD.xy += vec2( -sgP.y, sgP.x ) * sgA * 0.18;
        sgW.xyz += uRootRot * sgD;
        vec4 mvPosition = viewMatrix * sgW;
        gl_Position = projectionMatrix * mvPosition;`,
        );
    };
    o.material.needsUpdate = true;
  });

  // the red of its eyes: a light on its own armour, and a glow over the lenses
  const eyeLight = new THREE.PointLight(0xff1a0a, 7, len * 0.9, 2);
  eyeLight.position.copy(faceLocal).add(new THREE.Vector3(0, 0, len * 0.1));
  body.add(eyeLight);
  const gc = document.createElement("canvas");
  gc.width = gc.height = 128;
  const g = gc.getContext("2d"),
    rg = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  rg.addColorStop(0, "rgba(255,80,60,1)");
  rg.addColorStop(0.25, "rgba(255,20,10,.5)");
  rg.addColorStop(1, "rgba(255,0,0,0)");
  g.fillStyle = rg;
  g.fillRect(0, 0, 128, 128);
  const glow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: new THREE.CanvasTexture(gc),
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      transparent: true,
      fog: false,
    }),
  );
  glow.position.copy(faceLocal).add(new THREE.Vector3(0, 0, len * 0.03));
  glow.scale.setScalar(len * 0.2);
  body.add(glow);
  // lightning crackling over it when it's hit
  const bolts = Array.from({ length: 5 }, () => {
    const s = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: sparks[0],
        color: 0xa8d4ff,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        transparent: true,
        fog: false,
      }),
    );
    s.visible = false;
    body.add(s);
    return s;
  });
  // what you aim at: an invisible ellipsoid around the head and body
  const proxy = new THREE.Mesh(
    new THREE.SphereGeometry(1, 16, 12),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  proxy.scale.set(len * 0.2, len * 0.17, len * 0.3);
  proxy.position.set(0, 0, -len * 0.1);
  body.add(proxy);

  const st = {
    THREE,
    renderer,
    scene,
    camera,
    canvas,
    rig,
    body,
    eyes,
    eyeLight,
    glow,
    bolts,
    sparks,
    proxy,
    flash,
    U,
    len,
    faceLocal,
    fingers,
    claws,
    raf: 0,
    tick: null,
    grip: { amp: 0.6, speed: 3 },
  };
  function size() {
    const w = innerWidth,
      h = innerHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    body.scale.setScalar((w < 700 ? 3.4 : 6.2) / len); // about 6 world units long on a desktop (a third of the screen side-on), smaller on a phone
  }
  addEventListener("resize", size);
  size();
  const tq = new THREE.Quaternion();
  st.start = () => {
    cancelAnimationFrame(st.raf);
    let last = performance.now();
    (function frame(now) {
      st.raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000),
        t = now / 1000;
      last = now;
      if (st.tick) st.tick(dt, t);
      // the hands: fingers clench and open together, each hand in its own time; the claws reach and close
      const { amp, speed } = st.grip;
      fingers.forEach((j) => {
        const clench = Math.sin(t * speed * 2.2 + j.ph) * 0.5 + 0.5,
          twitch =
            Math.sin(t * speed * 7.3 + j.ph * 5) *
            Math.sin(t * speed * 3.1 + j.ph * 2);
        tq.setFromAxisAngle(
          j.local,
          clench * amp - amp * 0.3 + twitch * amp * 0.35,
        );
        j.pivot.quaternion.copy(j.rest).multiply(tq);
      });
      claws.forEach((j) => {
        tq.setFromAxisAngle(
          j.local,
          (Math.sin(t * speed * 1.4 + j.ph) +
            0.4 * Math.sin(t * speed * 4.1 + j.ph * 3)) *
            amp *
            0.95,
        );
        j.pivot.quaternion.copy(j.rest).multiply(tq);
      });
      body.updateMatrixWorld(true);
      U.uTime.value = t;
      U.uRootInv.value.copy(body.matrixWorld).invert();
      U.uRootRot.value.setFromMatrix4(body.matrixWorld);
      renderer.render(scene, camera);
    })(last);
  };
  st.stop = () => cancelAnimationFrame(st.raf);
  return st;
}

async function spawn({ hp = 3 } = {}) {
  const k = await preload();
  stage ??= build(k);
  const S = stage,
    {
      THREE,
      rig,
      camera,
      eyes,
      eyeLight,
      glow,
      bolts,
      sparks,
      proxy,
      flash,
      U,
    } = S;
  const half = () => {
    const hh = Math.tan((camera.fov * Math.PI) / 360) * camera.position.z;
    return [hh * camera.aspect, hh];
  };
  const ctl = { el: S.canvas, hp, max: hp, dying: false };
  const pos = new THREE.Vector3(),
    vel = new THREE.Vector3(),
    tgt = new THREE.Vector3(),
    spin = new THREE.Vector3();
  const q = new THREE.Quaternion(),
    look = new THREE.Object3D();
  let k2 = 4,
    mode = "enter",
    nextMove = 0,
    arrived = null,
    gone = null,
    fallV = null,
    crackleUntil = 0,
    sparkAt = 0,
    recoil = 0,
    eyeLevel = 1,
    roll = 0,
    staring = false,
    fury = 0,
    furyTo = 0,
    stunUntil = 0;
  // where it may prowl: the right side of the screen, behind the page, a little in depth
  function roam(fast = false) {
    const [hw, hh] = half();
    tgt.set(rand(0.05, 0.62) * hw, rand(-0.35, 0.3) * hh, rand(-2.5, 1.2));
    k2 = fast ? 9 : 2.6;
    nextMove = performance.now() + rand(fast ? 1400 : 2600, fast ? 2400 : 4800);
  }
  // it comes out of the dark down the tunnel, or round from the side
  const [hw0, hh0] = half();
  if (Math.random() < 0.6)
    pos.set(rand(0.1, 0.55) * hw0, rand(-0.2, 0.3) * hh0, -40);
  else pos.set(hw0 * 1.9, rand(-0.3, 0.3) * hh0, rand(-4, -1));
  vel.set(0, 0, 0);
  spin.set(0, 0, 0);
  rig.position.copy(pos);
  rig.quaternion.identity();
  rig.lookAt(0, 0, 0);
  rig.visible = true;
  S.grip.amp = 0.6;
  S.grip.speed = 3;

  function crackle(ms) {
    crackleUntil = Math.max(crackleUntil, performance.now() + ms);
  }
  S.tick = (dt, t) => {
    const now = performance.now();
    fury += (furyTo - fury) * Math.min(1, dt * 4);
    U.uFury.value = fury;
    if (fallV) {
      // dying: it drops, tumbling, into the dark
      fallV.y -= 9 * dt;
      pos.addScaledVector(fallV, dt);
      rig.position.copy(pos);
      rig.rotateX(spin.x * dt);
      rig.rotateZ(spin.z * dt);
    } else {
      if (mode === "prowl" && !staring && now > nextMove)
        roam(ctl.hp < ctl.max);
      const d = tgt.clone().sub(pos);
      vel
        .addScaledVector(d, k2 * dt)
        .multiplyScalar(Math.exp(-2.2 * Math.sqrt(k2) * dt));
      pos.addScaledVector(vel, dt);
      if (mode === "enter" && d.length() < 0.8) {
        mode = "prowl";
        nextMove = now + rand(1800, 3000);
        if (arrived) arrived();
      }
      if (
        mode === "leave" &&
        (pos.z < -34 || Math.abs(pos.x) > half()[0] * 2.2)
      ) {
        mode = "gone";
        if (gone) gone();
      }
      // face where it's going; staring, it looks straight at you; otherwise three-quarters across the page
      const speed = vel.length();
      look.position.copy(pos);
      if (staring && now > recoil) look.lookAt(camera.position);
      else if (speed > 0.8 && now > recoil) look.lookAt(pos.clone().add(vel));
      else
        look.lookAt(
          pos.x - Math.sign(pos.x || 1) * 7,
          pos.y * 0.4,
          camera.position.z * 0.45,
        );
      const side = new THREE.Vector3(1, 0, 0)
        .applyQuaternion(rig.quaternion)
        .dot(vel);
      roll += (-side * 0.06 - roll) * Math.min(1, dt * 3);
      q.copy(look.quaternion).multiply(
        new THREE.Quaternion().setFromAxisAngle(
          new THREE.Vector3(0, 0, 1),
          roll,
        ),
      );
      rig.quaternion.slerp(
        q,
        Math.min(1, dt * (now < recoil ? 0.8 : staring ? 4 : 2.6)),
      );
      if (spin.lengthSq() > 1e-4) {
        rig.rotateY(spin.y * dt);
        rig.rotateZ(spin.z * dt);
        spin.multiplyScalar(Math.exp(-3 * dt));
      }
      const shake = fury > 0.5 ? (Math.random() - 0.5) * 0.06 * fury : 0;
      rig.position.set(
        pos.x + shake,
        pos.y + Math.sin(t * 1.6) * 0.08 + shake,
        pos.z,
      );
      if (ctl.hp < ctl.max && now > sparkAt) {
        crackle(140);
        sparkAt = now + rand(600, 1500);
      }
    }
    // the eyes: a slow pulse, brighter when it stares, a stutter when hurt, out when dead
    const pulse = 0.85 + 0.15 * Math.sin(t * 3.1),
      stutter = now < crackleUntil ? (Math.random() < 0.4 ? 0.1 : 1.3) : 1;
    const e =
      eyeLevel * pulse * stutter * (staring ? 1.5 : 1) * (1 + fury * 0.6);
    eyes.forEach((o) => (o.material.emissiveIntensity = 2.2 * e));
    eyeLight.intensity = 7 * e;
    glow.material.opacity = Math.min(1, e * 0.8);
    // lightning over it while it's crackling
    const on = now < crackleUntil;
    bolts.forEach((b) => {
      b.visible = on && Math.random() < 0.85;
      if (!b.visible) return;
      b.material.map = sparks[(Math.random() * 2) | 0];
      b.material.rotation = rand(0, 6.28);
      b.position.set(
        rand(-0.18, 0.18) * S.len,
        rand(-0.14, 0.14) * S.len,
        rand(-0.45, 0.1) * S.len,
      );
      b.scale.setScalar(rand(0.22, 0.4) * S.len);
    });
    flash.position.copy(rig.position).add(new THREE.Vector3(0, 0, 2));
    flash.intensity = on ? rand(20, 60) : flash.intensity * Math.exp(-8 * dt);
  };
  S.start();

  const ray = new THREE.Raycaster(),
    ndc = new THREE.Vector2();
  Object.assign(ctl, {
    enter() {
      roam();
      tgt.z = rand(-1.5, 0.5);
      mode = "enter";
      k2 = 2.4;
      return new Promise((r) => (arrived = r));
    },
    // it stops and stares straight at you
    stare(on) {
      staring = on;
      if (on) {
        tgt.copy(pos);
        tgt.z = Math.max(tgt.z, 0.5);
        k2 = 3;
      }
    },
    // rage, 0 to 1: tentacles thrash harder, hands clench faster and wider
    rage(v) {
      furyTo = v;
      S.grip.amp = 0.6 + 0.7 * v;
      S.grip.speed = 3 + 4 * v;
    },
    // it lunges at the screen, claws and hands going, then pulls back; resolves at the moment it's closest
    // stunned: a hit leaves it reeling for a moment, and it can't attack until it recovers
    stunned: () => performance.now() < stunUntil,
    lunge() {
      if (performance.now() < stunUntil) return Promise.resolve();
      const back = pos.clone();
      furyTo = 1;
      S.grip.amp = 1.3;
      S.grip.speed = 7;
      tgt.set(pos.x * 0.25, pos.y * 0.25 - 0.3, 5.2);
      k2 = 26;
      return new Promise((r) =>
        setTimeout(() => {
          r();
          setTimeout(() => {
            if (!ctl.dying) {
              tgt.copy(back);
              k2 = 6;
              furyTo = 0.5;
              S.grip.amp = 0.8;
              S.grip.speed = 4;
            }
          }, 380);
        }, 420),
      );
    },
    leave() {
      staring = false;
      furyTo = 0;
      mode = "leave";
      tgt.set(pos.x * 1.2, pos.y, -40);
      k2 = 2.4;
      return new Promise((r) => (gone = r));
    },
    hit(x, y) {
      if (ctl.dying || mode === "leave" || mode === "gone") return false;
      ndc.set((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      return ray.intersectObject(proxy, false).length > 0;
    },
    head() {
      const v = S.faceLocal.clone();
      S.body.localToWorld(v);
      v.project(camera);
      return [((v.x + 1) / 2) * innerWidth, ((1 - v.y) / 2) * innerHeight];
    },
    struck(x) {
      if (ctl.dying) return null;
      ctl.hp--;
      crackle(ctl.hp ? 450 : 1000);
      const [hx] = ctl.head(),
        away = x < hx ? 1 : -1;
      vel.add(
        new THREE.Vector3(away * rand(3, 4.5), rand(-1.5, 1.5), -rand(2, 3.5)),
      ); // knocked back, away from the shot and into the dark
      spin.set(0, rand(-2.5, 2.5), away * rand(1.5, 3));
      recoil = performance.now() + 900;
      stunUntil = performance.now() + 1200;
      tgt.set(pos.x + away * 1.5, pos.y, Math.min(pos.z, 0.5));
      k2 = 6; // thrown back out of its lunge
      eyeLevel = 0.3 + (0.7 * ctl.hp) / ctl.max;
      if (ctl.hp > 0) {
        if (!staring) setTimeout(() => roam(true), 700);
        return "hurt";
      }
      ctl.dying = true;
      staring = false;
      tgt.copy(pos);
      k2 = 14;
      furyTo = 0; // pinned by the current
      return "dead";
    },
    die() {
      eyeLevel = 0;
      crackle(500);
      S.grip.amp = 0.1;
      S.grip.speed = 0.5;
      fallV = vel
        .clone()
        .multiplyScalar(0.2)
        .add(new THREE.Vector3(0, 0.5, -1.5));
      spin.set(rand(-1.4, 1.4), 0, rand(-1.8, 1.8));
      return new Promise((r) => setTimeout(r, 1800));
    },
    stop() {
      S.stop();
      S.tick = null;
      rig.visible = false;
      U.uFury.value = 0;
    },
  });
  return ctl;
}

window.SENTINEL = {
  preload,
  spawn,
  rig: () =>
    stage && { fingers: stage.fingers.length, claws: stage.claws.length },
}; // rig() is for testing
