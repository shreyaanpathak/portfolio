/* THE SIEGE OF THE LAST CITY: the game. The machines have found the dock and the Last City needs every ship that can
   fly. You fly the Nebuchadnezzar (pilot.js: from its helm, cockpit.js, or behind it, neb.js; V switches) low in the
   dock (zion.js), its defenders fighting round you (fleet.js), the swarm pouring in through the opening at the top
   (swarm.js) and the ones that hunt you coming at you (siege-foes.js, one hit each here).
     The job, on screen the whole time: destroy enough of them to clear the opening, then fly up through it.
     Mouse: aim (the pointer is locked; click to take the helm). Click: fire. Space or right click: the EMP, once your
     kills have charged it. W / S: faster / slower. A / D: slide sideways. V: first or third person. Esc: pause.
   In first person they only come at you from in front. How many come at once follows the machine (budget.js).
     window.SIEGE = {preload(), start({name}) -> Promise<'won' | 'lost' | 'aborted' | 'skipped'>, release()}
   For everyone, phones too; without WebGL the crew gets you out and it resolves 'skipped'.
   Credits: the Nebuchadnezzar by 863jsarts (Thingiverse, CC BY); the Sentinel by DuduOliveira, the APUs, emplacements,
   gunships and dropships from Sketchfab (main/models/manifest.json, CC BY 4.0); textures ambientCG, Poly Haven (CC0). */
import { HOLE } from "./zion.js";
import { gpu, budget, tip } from "./budget.js";
import { makeLatch } from "./latch.js";
import { makeDigger } from "./digger.js";
import { makeSound } from "../../shared/sound.js";
import { useSatoshi } from "../../shared/fonts.js";

const CDN = "https://cdn.jsdelivr.net/npm/three@0.169.0/";
const BASE = new URL("../../", import.meta.url).href; // main/
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
// the operator, in as few words as will do
const LINES = {
  start:
    "{n}, take the helm. We sit tight on the pad until we know what’s out there.",
  quake: "Something’s digging through the wall. Hold on.",
  go: "They’re through. {n}, lift off: W, or click. Clear them, then out through the top.",
  emp: "EMP charged. Space.",
  open: "The opening is clear. Go. Up and out.",
  low: "Hull is failing.",
  plugged: "Still full of them. Clear it first.",
};
const OPEN_AT = 14,
  EMP_AT = 6;
// how much the machine takes: hunters at once, the swarm's size
const LEVELS = [
  { hunters: 6, swarm: 80 },
  { hunters: 9, swarm: 180 },
  { hunters: 12, swarm: 300 },
  { hunters: 16, swarm: 450 },
  { hunters: 22, swarm: 650 },
];
let kit = null;

function css() {
  useSatoshi();
  const href = new URL("./hud.css", import.meta.url).href;
  if (![...document.styleSheets].some((s) => s.href === href)) {
    const l = document.createElement("link");
    l.rel = "stylesheet";
    l.href = href;
    document.head.appendChild(l);
  }
}
async function preload() {
  css();
  return (kit ??= (async () => {
    const THREE = await import("three");
    const [
      { GLTFLoader },
      { DRACOLoader },
      zion,
      fleet,
      pilot,
      neb,
      swarm,
      foes,
      fx,
      use,
    ] = await Promise.all([
      import("three/addons/loaders/GLTFLoader.js"),
      import("three/addons/loaders/DRACOLoader.js"),
      import("./zion.js"),
      import("./fleet.js"),
      import("./pilot.js"),
      import("./neb.js"),
      import("./swarm.js"),
      import("../siege-foes.js"),
      import("../siege-fx.js"),
      import("../../models/use.js"),
    ]);
    const draco = new DRACOLoader().setDecoderPath(
      CDN + "examples/jsm/libs/draco/gltf/",
    );
    const tl = new THREE.TextureLoader(),
      T = (n) =>
        tl.loadAsync(BASE + "events/siege/tex/" + n).then((t) => {
          t.wrapS = t.wrapT = THREE.RepeatWrapping;
          t.anisotropy = 8;
          return t;
        });
    const loader = new GLTFLoader().setDRACOLoader(draco);
    const [gltf, swarmG, s2, s4, s6, nebG, pc, pn, pr] = await Promise.all([
      loader.loadAsync(BASE + "models/sentinel-far.glb"),
      loader.loadAsync(BASE + "models/sentinel-swarm.glb"),
      ...["spark-2", "spark-4", "spark-6"].map((n) =>
        tl.loadAsync(BASE + "textures/fx/" + n + ".webp"),
      ),
      use.model("neb"),
      T("plates_c.jpg"),
      T("plates_n.jpg"),
      T("plates_r.jpg"),
    ]);
    pc.colorSpace = THREE.SRGBColorSpace;
    return {
      THREE,
      zion,
      fleet,
      pilot,
      neb,
      swarm,
      foes,
      fx,
      use,
      gltf,
      swarmG,
      sparks: [s2, s4, s6],
      nebG,
      steel: { c: pc, n: pn, r: pr },
    };
  })().catch((e) => {
    kit = null;
    throw e;
  }));
}

const webgl = () => {
  try {
    return !!document.createElement("canvas").getContext("webgl2");
  } catch {
    return false;
  }
};

async function start({ name = "stranger" } = {}) {
  css();
  // a phone, or a machine that can't draw the dock: the crew flies you out, and the story goes on
  // everyone gets the siege, phones too (even where it can't be flown well); without WebGL, the crew flies you out
  if (!webgl()) {
    const m = document.createElement("div");
    m.className = "sg-phone";
    m.setAttribute("role", "alert");
    m.innerHTML = `<b>The siege</b><p>The machines are in the dock, and this machine can’t draw it (no WebGL).</p><p class="sm">The crew got you out, ${name}. This time.</p>`;
    document.body.appendChild(m);
    requestAnimationFrame(() => m.classList.add("on"));
    await wait(5200);
    m.classList.remove("on");
    await wait(600);
    m.remove();
    return "skipped";
  }
  const K = await preload(),
    THREE = K.THREE,
    { makeFoes } = K.foes,
    FX = K.fx;
  // the overlay: the game's canvas, and as little writing on it as will do
  const root = document.createElement("div");
  root.className = "sg";
  root.setAttribute("role", "application");
  root.setAttribute("aria-label", "The siege of the Last City");
  root.innerHTML = `<canvas class="sg-cv"></canvas><canvas class="sg-rain"></canvas>
    <div class="sg-hud">
      <div class="sg-obj" role="status" aria-live="polite"><b>Take them down.</b><span>0 of ${OPEN_AT}</span></div>
      <div class="sg-bars"><label><em>Hull</em><i class="sg-hull"><s></s></i></label><label><em>EMP</em><i class="sg-emp"><s></s></i><small>ready</small></label></div>
      <i class="sg-mark" aria-hidden="true"><b>Out</b></i>
      <i class="sg-cross" aria-hidden="true"></i>
      <p class="sg-keys">Mouse to aim, click to fire, W and S for speed, A and D to slide (twice to roll), Space for the EMP, V for the view.</p>
      <div class="sg-say" role="status" aria-live="polite"></div>
      <i class="sg-hit"></i>
    </div>
    <div class="sg-pause"><b>Getting the helm ready.</b></div>`;
  document.body.appendChild(root);
  document.documentElement.classList.add("sg-on");
  const cv = root.querySelector(".sg-cv"),
    $ = (s) => root.querySelector(s);
  const renderer = new THREE.WebGLRenderer({
    canvas: cv,
    antialias: false,
    powerPreference: "high-performance",
  });
  const W = innerWidth,
    H = innerHeight;
  renderer.setPixelRatio(1);
  renderer.setSize(W, H, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const G = gpu(renderer);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1c2530);
  scene.fog = new THREE.FogExp2(0x24303c, 0.0042);
  const Z = K.zion.buildZion(THREE, { reduce });
  scene.add(Z.group);
  const neb = K.neb.buildNeb(THREE, K.nebG, { tex: K.steel });
  const P = K.pilot.buildPilot(THREE, { tex: K.steel, neb, reduce });
  scene.add(P.ship);
  // low in the dock, looking up at the opening: the swarm pours in through it in front of you
  P.ship.position.set(0, 22, Z.R * 0.62);
  P.face(new THREE.Vector3(0, Z.top.y * 0.72, 0));
  P.camera.aspect = W / H;
  P.camera.updateProjectionMatrix();
  const fleet = await K.fleet.buildFleet(THREE, Z, K.use.model, {
    mine: 0,
    neb: () => K.neb.buildNeb(THREE, K.nebG, { tex: K.steel }),
  });
  scene.add(fleet.group); // (yours is the first pad)
  const swarm = K.swarm.buildSwarm(THREE, K.swarmG, {
    top: Z.top.y,
    R: Z.R,
    max: LEVELS[LEVELS.length - 1].swarm,
  });
  scene.add(swarm.group);
  const sparks = FX.makeSparks(1400, 0);
  scene.add(sparks.mesh);
  // the ones that reach the ship grab hold of it (latch.js)
  const latch = makeLatch(THREE, P.ship, { max: 4, sparks });
  // the opening: on the pad, until the digger's come in from the top (digger.js), falling toward your side
  const dock = Z.docks[0],
    dig = makeDigger(THREE, scene, Z, {
      reduce,
      sparks,
      from: "top",
      angle: dock.a + 0.45,
    });
  P.ship.position.copy(dock.pos).add(new THREE.Vector3(0, 4.5, 0));
  P.face(dig.hole.at);
  const bolts = FX.makeBolts(24, 0x9fd0ff);
  scene.add(bolts.mesh);
  // the machine decides how many: a guess from its graphics chip, then its frame rate
  const BUD = budget(LEVELS, G.dedicated ? 4 : G.integrated ? 1 : 2);
  const F = makeFoes(K.gltf, K.sparks, scene, {
    reduce,
    count: LEVELS[LEVELS.length - 1].hunters,
    size: 15,
    hands: false,
  }); // (huge: two and a half times what they were)
  F.list.forEach((f) => {
    f.max = 1;
    f.enterMs = 1600;
  }); // weaker here: one hit; through the opening and straight at you
  swarm.set(0); // (the river of them comes once the wall's open)
  const post = FX.makePost(renderer, scene, P.camera, W, H);
  // a beacon at the opening, lit once it's clear
  const beacon = new THREE.Mesh(
    new THREE.CylinderGeometry(HOLE * 0.55, HOLE * 0.7, 70, 48, 1, true),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(0.4, 2, 1),
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    }),
  );
  beacon.position.copy(Z.top).add(new THREE.Vector3(0, 10, 0));
  scene.add(beacon);

  // ---------- state ----------
  const S = {
    phase: "docked",
    opening: false,
    t: 0,
    kills: 0,
    mine: 0,
    emp: 0,
    hull: 1,
    bump: 0,
    open: false,
    over: null,
    spawned: 0,
    nextSpawn: 2.5,
    said: new Set(),
    hitFlash: 0,
    flash: 0,
    firing: false,
    fireT: 0,
    paused: true,
    pausedAt: 0,
    locked: false,
    keysT: 0,
    ready: false,
  };
  const input = { throttle: 0, strafe: 0, keys: new Set() };
  // the sound (shared/sound.js): the dock's hum and the ship idling on the pad, the quake and the drill as it comes, the
  // alarm through the breach, the engines with your speed, your guns, their screeches, hits, the EMP, the hull, the end
  const SND = makeSound({
    base: new URL("../../sound/", import.meta.url).href,
    only: (n) => !n.startsWith("amb_"),
  }); // (not the worlds' ambiences)
  const SILENCED = !!window.STATE && window.STATE.sound.on() === false; // (the visitor turned sound off: shared/sfx.js's speaker)
  // the score's Threat Mix, the whole siege through (the owner's, with permission: sound/CREDITS.txt); the page's own
  // beds and music wait till it's over (shared/sfx.js hold)
  if (window.SFX) window.SFX.hold(true);
  const music = SND.music(
    new URL("../../sound/music/threat_mix.m4a", import.meta.url).href,
  );
  const GUNS = { every: [1.1, 1.9], vol: 0.35 }; // (the dock's guns heard in bursts, s apart, while they fire)
  let gunsAt = 0;
  const loops = {},
    loop = (n, o) => (loops[n] ??= SND.loop(n, o)),
    quiet = (n) => {
      if (loops[n]) {
        loops[n].stop(0.8);
        delete loops[n];
      }
    };
  const tap = { k: null, t: 0 },
    openCam = new THREE.Vector3(),
    openRt = new THREE.Vector3(),
    openLift = new THREE.Vector3(),
    openLook = new THREE.Vector3();
  const camPos = new THREE.Vector3(),
    target = new THREE.Vector3(),
    aimProxy = { position: target };
  const want = new THREE.Vector3(),
    shipWas = new THREE.Vector3(),
    shipStep = new THREE.Vector3(),
    ray = new THREE.Raycaster(),
    center = new THREE.Vector2(0, 0),
    muz = [new THREE.Vector3(), new THREE.Vector3()],
    tmp = new THREE.Vector3(),
    fwd = new THREE.Vector3(),
    toF = new THREE.Vector3();
  const breach = dig.hole; // they come in after the digger, through the opening at the top
  let sayN = 0;
  const say = (key, again) => {
    if (S.said.has(key) && !again) return;
    S.said.add(key);
    SND.play("radio", { vol: 0.5 }); // (the operator, over the radio)
    const box = $(".sg-say"),
      l = LINES[key].replace("{n}", name),
      n = ++sayN;
    (async () => {
      box.textContent = "";
      box.classList.add("on");
      for (let i = 1; i <= l.length && n === sayN; i++) {
        box.textContent = l.slice(0, i);
        await wait(16);
      }
      await wait(2600);
      if (n === sayN) box.classList.remove("on");
    })();
  };
  const objective = () => {
    const o = $(".sg-obj");
    if (S.open) {
      o.classList.add("open");
      o.querySelector("b").textContent = "The way out is open.";
      o.querySelector("span").textContent = "Fly up through the top";
    } else
      o.querySelector("span").textContent =
        `${Math.min(S.kills, OPEN_AT)} of ${OPEN_AT}`;
  };

  // ---------- input: the mouse is locked to the helm ----------
  const lock = () => {
    try {
      const r = root.requestPointerLock({ unadjustedMovement: true });
      if (r && r.catch) r.catch(() => root.requestPointerLock());
    } catch {
      try {
        root.requestPointerLock();
      } catch {
        /* no pointer lock here: the mouse still works unlocked */
      }
    }
  };
  const setAxes = () => {
    const k = input.keys;
    input.throttle =
      (k.has("w") || k.has("arrowup") ? 1 : 0) -
      (k.has("s") || k.has("arrowdown") ? 1 : 0);
    input.strafe =
      (k.has("d") || k.has("arrowright") ? 1 : 0) -
      (k.has("a") || k.has("arrowleft") ? 1 : 0);
  };
  const onLock = () => {
    S.locked = document.pointerLockElement === root;
    if (S.locked) {
      S.paused = false;
      root.classList.remove("paused");
      if (!S.keysT) S.keysT = performance.now();
    } else if (!S.over) {
      S.paused = true;
      S.pausedAt = performance.now();
      S.firing = false;
      input.keys.clear();
      setAxes();
      root.classList.add("paused");
      $(".sg-pause b").textContent =
        "Click to take the helm again, or press Escape to leave.";
    }
  };
  const onMove = (e) => {
    if (!S.paused && S.phase === "flight")
      P.look(e.movementX || 0, e.movementY || 0);
  };
  const liftOff = () => {
    if (S.phase !== "ready") return false;
    S.phase = "flight";
    return true;
  };
  const onDown = (e) => {
    if (S.paused && !S.ready) {
      e.preventDefault();
      return;
    }
    if (S.paused) {
      lock();
      if (!("pointerLockElement" in document)) {
        S.paused = false;
        root.classList.remove("paused");
      }
      e.preventDefault();
      return;
    }
    if (e.button === 0 && liftOff()) {
      e.preventDefault();
      return;
    }
    if (e.button === 0 && S.phase === "flight") {
      S.firing = true;
      e.preventDefault();
    }
    if (e.button === 2) {
      empFire();
      e.preventDefault();
    }
  };
  const onUp = (e) => {
    if (e.button === 0) S.firing = false;
  };
  const kd = (e) => {
    const k = e.key.toLowerCase();
    if (k === "escape") {
      e.preventDefault();
      if (S.paused && performance.now() - S.pausedAt > 300)
        S.over = S.over || "aborted";
      return;
    } // (Esc first frees the mouse and pauses; again, leaves)
    if (S.paused) return;
    if (k === "w" || k === "arrowup") liftOff();
    if (
      [
        "w",
        "s",
        "a",
        "d",
        "arrowup",
        "arrowdown",
        "arrowleft",
        "arrowright",
      ].includes(k)
    ) {
      input.keys.add(k);
      setAxes();
      e.preventDefault();
    }
    if (k === " " || k === "e") {
      e.preventDefault();
      if (!e.repeat) empFire();
    }
    if (k === "v" && !e.repeat) {
      P.toggleView();
      root.classList.toggle("tp", P.view === "tp");
    }
    // A or D twice, quickly: a hard roll that way, flinging off whatever's holding on that side
    if ((k === "a" || k === "d") && !e.repeat) {
      const now = performance.now(),
        side = k === "a" ? "left" : "right";
      if (tap.k === k && now - tap.t < 300) {
        P.hardRoll(side);
        const flung = latch.roll(side);
        S.kills += flung;
        if (flung) SND.play("tear", { vol: 0.7 });
        objective();
        tap.k = null;
      } else {
        tap.k = k;
        tap.t = now;
      }
    }
  };
  const ku = (e) => {
    input.keys.delete(e.key.toLowerCase());
    setAxes();
  };
  document.addEventListener("pointerlockchange", onLock);
  root.addEventListener("pointermove", onMove);
  root.addEventListener("pointerdown", onDown);
  addEventListener("pointerup", onUp);
  addEventListener("keydown", kd, true);
  addEventListener("keyup", ku, true);
  root.addEventListener("contextmenu", (e) => e.preventDefault());
  root.classList.add("paused");
  P.setView("tp");
  root.classList.add("tp"); // behind the ship to start with (V for the helm)

  // ---------- the Sentinels ----------
  const targets = F.list.map((f) => ({
    f,
    pos: new THREE.Vector3(),
    get alive() {
      return f.alive() && f.state !== "latched";
    },
  })); // (Zion's guns don't fire at one on the ship)
  // where the i-th one hunts from: out in front of the ship, spread across the view, weaving
  const right = new THREE.Vector3(),
    upV = new THREE.Vector3(0, 1, 0);
  function ahead(i, out) {
    P.forward(fwd);
    right.crossVectors(fwd, upV).normalize();
    const wide = i % 4 === 3,
      t = S.t,
      d = 30 + 12 * Math.sin(t * 0.35 + i * 1.7),
      x = (wide ? 1.5 : 1) * 18 * Math.sin(t * 0.42 + i * 2.3),
      y = 4 + 8 * Math.sin(t * 0.6 + i * 1.1);
    return out
      .copy(P.ship.position)
      .addScaledVector(fwd, d)
      .addScaledVector(right, x)
      .addScaledVector(upV, y);
  }
  function spawn() {
    const f = F.list.find((x) => x.state === "off");
    if (!f) return;
    f.enter(breach, ahead(S.spawned, new THREE.Vector3()));
    f.hp = 1;
    S.spawned++;
    if (Math.random() < 0.3) SND.play("screech", { vol: 0.2, rate: 1.1 }); // (now and then, one coming for you)
    f.onStrike = () => {
      damage(0.07);
    };
  }
  function kill(f, at) {
    if (!f.alive()) return false;
    if (f.state === "latched") {
      latch.free(f);
      S.kills++;
      S.emp = Math.min(1, S.emp + 1 / EMP_AT);
      objective();
      if (!S.open && S.kills >= OPEN_AT) openUp();
      return true;
    } // shot off the hull: it falls
    if (f.struck(at) === "dead") {
      S.kills++;
      S.emp = Math.min(1, S.emp + 1 / EMP_AT);
      objective();
      sparks.emit(f.head(tmp), new THREE.Vector3(0, 1, 0), 60, {
        speed: 9,
        spread: 1,
        life: 1.2,
        kind: 1,
      });
      SND.play("explode", { vol: 0.6 });
      if (Math.random() < 0.5) SND.play("screech", { vol: 0.4, rate: 0.8 });
      if (S.emp >= 1 && !S.said.has("emp")) SND.play("emp_ready", { vol: 0.6 });
      if (S.emp >= 1) say("emp");
      if (!S.open && S.kills >= OPEN_AT) openUp();
      return true;
    }
    return false;
  }
  function openUp() {
    S.open = true;
    SND.play("win", { vol: 0.4 });
    say("open", true);
    root.classList.add("open");
    objective();
  }
  function empFire() {
    if (S.emp < 1 || S.over || S.paused) return;
    S.emp = 0;
    S.flash = 1;
    SND.play("emp");
    SND.play("boom", { vol: 0.7 });
    SND.play("clatter", { vol: 0.6, delay: 0.4 });
    S.kills += latch.list.length;
    latch.freeAll(); // everything on the hull lets go
    F.list.forEach((f) => {
      if (f.alive() && f.head(tmp).distanceTo(P.ship.position) < 90) {
        f.blast();
        S.kills++;
      }
    });
    objective();
    for (let k = 0; k < 10; k++)
      bolts.add(
        P.ship.position.clone().add(new THREE.Vector3(0, -2, -6)),
        P.ship.position
          .clone()
          .add(
            new THREE.Vector3(
              (Math.random() - 0.5) * 80,
              (Math.random() - 0.5) * 60,
              (Math.random() - 0.5) * 80,
            ),
          ),
        { width: 0.2, life: 0.35, branches: 3 },
      );
    if (!S.open && S.kills >= OPEN_AT) openUp();
  }
  function damage(k) {
    if (S.over) return;
    S.hull = Math.max(0, S.hull - k);
    S.hitFlash = 1;
    P.st.shake = 1;
    SND.play("hit_metal", { vol: 0.9, rate: 0.7 });
    if (S.hull < 0.35) SND.play("warning", { vol: 0.5 });
    root.classList.add("hit");
    setTimeout(() => root.classList.remove("hit"), 160);
    if (S.hull < 0.35) say("low");
    if (S.hull <= 0) S.over = "lost";
  }
  // a shot down the middle of the view; aim assist takes the nearest one within a few degrees of it
  function shoot() {
    P.guns(muz);
    ray.setFromCamera(center, P.camera);
    let hitF = null,
      hd = 400,
      best = 0.06;
    F.list.forEach((f) => {
      if (!f.alive()) return;
      const h = ray.intersectObject(f.proxy, false)[0];
      if (h && h.distance < hd) {
        hd = h.distance;
        hitF = f;
        best = 0;
        return;
      }
      if (best > 0) {
        toF.subVectors(f.head(tmp), ray.ray.origin);
        const d = toF.length(),
          a = toF.normalize().angleTo(ray.ray.direction);
        if (a < best && d < 260) {
          best = a;
          hitF = f;
          hd = d;
        }
      }
    });
    const end = hitF
      ? hitF.head(new THREE.Vector3())
      : ray.ray.at(260, new THREE.Vector3());
    const g = muz[S.fireT % 2];
    S.fireT++;
    SND.play("gun", { vol: 0.35, rate: 0.95 + Math.random() * 0.1 });
    bolts.add(g, end, { width: 0.06, life: 0.12, rough: 0.14, branches: 1 });
    if (hitF) {
      SND.play("hit_metal", { vol: 0.4 });
      if (kill(hitF, end)) S.mine++;
    }
  }

  window.__siege = {
    S,
    P,
    F,
    Z,
    input,
    empFire,
    kill,
    latch,
    dig,
    skip() {
      dig.skip();
      S.phase = "flight";
      S.opening = true;
      swarm.set(BUD.value("swarm"));
    },
    THREE,
    renderer,
    fleet,
    post,
    swarm,
    gpu: G,
    get budget() {
      return BUD;
    },
    play() {
      S.paused = false;
      root.classList.remove("paused");
      if (!S.keysT) S.keysT = performance.now();
    },
  }; // for the tests
  // every shader compiled now, behind the pause screen (with the hidden things shown for it: the other view, the
  // Sentinels not in yet), so the first seconds of flight don't stall while they're built
  {
    // (for the buffer the post-processing draws into, not the screen: they're different builds of each shader; and
    // one frame drawn with nothing left out for being off screen)
    const hidden = [],
      culled = [];
    scene.traverse((o) => {
      if (!o.visible && !o.isLight) {
        hidden.push(o);
        o.visible = true;
      }
      if (o.isMesh || o.isPoints || o.isLine) {
        if (o.frustumCulled) {
          culled.push(o);
          o.frustumCulled = false;
        }
      }
    });
    renderer.setRenderTarget(post.composer.inputBuffer);
    try {
      await renderer.compileAsync(scene, P.camera);
    } catch {
      try {
        renderer.compile(scene, P.camera);
      } catch {
        /* not warmed up: the first frame is just slower */
      }
    }
    renderer.setRenderTarget(null);
    post.draw(0);
    hidden.forEach((o) => {
      o.visible = false;
    });
    culled.forEach((o) => {
      o.frustumCulled = true;
    });
    S.ready = true;
    $(".sg-pause b").textContent = "Click to take the helm.";
  }
  // ---------- the loop ----------
  say("start");
  tip(root, G);
  let last = performance.now(),
    fireCD = 0;
  // dynamic resolution too: on a laptop's integrated graphics, draw fewer pixels rather than drop frames
  const RES = { scale: 1, avg: 1 / 60, slow: 0 };
  const resize = (k) => {
    RES.scale = k;
    const w = Math.round(W * k),
      h = Math.round(H * k);
    renderer.setSize(w, h, false);
    post.setSize(w, h);
  };
  const result = await new Promise((resolve) => {
    function frame(now) {
      const real = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (S.over) {
        resolve(S.over);
        return;
      }
      SND.mute(S.paused || SILENCED); // (paused, or the visitor's turned sound off: silent)
      if (S.paused) {
        post.draw(S.t);
        requestAnimationFrame(frame);
        return;
      }
      const dt = real;
      S.t += dt;
      // the load follows the frame rate: fewer hunters and a smaller swarm when it's struggling, then fewer pixels
      if (BUD.pace(dt) && dig.through) swarm.set(BUD.value("swarm"));
      RES.avg += (dt - RES.avg) * 0.05;
      RES.slow = RES.avg > 1 / 36 && BUD.level === 0 ? RES.slow + dt : 0;
      if (RES.slow > 1.5 && RES.scale > 0.6) {
        resize(Math.max(0.6, RES.scale - 0.15));
        RES.slow = 0;
        RES.avg = 1 / 45;
      }
      // the key card fades once you've had a few seconds with it
      if (S.keysT && now - S.keysT > 9000) root.classList.add("keys-off");
      // the opening: on the pad while the digger comes through the wall; then the operator's go
      if (S.phase === "docked" && !S.opening) {
        S.opening = true;
        say("quake");
        SND.play("quake");
        loop("drill", { vol: 0.7 });
        dig.play().then(() => {
          S.phase = "ready";
          say("go", true);
          swarm.set(BUD.value("swarm"));
          quiet("drill");
          SND.play("masonry");
          loop("alarm", { vol: 0.4 });
        });
      }
      loop("hum", { vol: 0.35 });
      loop("engine", { vol: 0.3, rate: 0.7 }).set({
        vol: S.phase === "flight" ? 0.55 : 0.3,
        rate:
          S.phase === "flight" ? 0.85 + 0.3 * Math.max(0, input.throttle) : 0.7,
      }); // (the dock's hum; the engines, with your speed)
      if (S.open && loops.alarm) quiet("alarm");
      if (S.phase === "flight" && !S.open) loop("swarm", { vol: 0.3 });
      else if (loops.swarm) quiet("swarm"); // (the swarm, hissing round the dock till the way out is clear)
      dig.update(dt);
      P.st.shake = Math.max(P.st.shake, dig.shake);
      shipWas.copy(P.ship.position);
      P.update(dt, S.phase === "flight" ? input : { still: true });
      // (on the pad, behind the ship: a wide shot past it at the wall, until you lift off)
      if (S.phase !== "flight" && P.view === "tp") {
        const fw = tmp
            .subVectors(dig.hole.at, P.ship.position)
            .setY(0)
            .normalize(),
          rt = openRt.set(-fw.z, 0, fw.x),
          sh = reduce ? 0 : P.st.shake;
        openCam
          .copy(P.ship.position)
          .addScaledVector(fw, -22)
          .addScaledVector(rt, 15)
          .add(
            openLift.set(
              (Math.random() - 0.5) * sh * 0.5,
              11 + (Math.random() - 0.5) * sh * 0.5,
              0,
            ),
          );
        P.camera.position.copy(openCam);
        P.camera.lookAt(
          openLook
            .lerpVectors(
              dig.ball.visible ? dig.ball.position : dig.hole.at,
              P.ship.position,
              0.55,
            )
            .add(openLift.set(0, -6, 0)),
        ); // (following the drill down)
      }
      shipStep.subVectors(P.ship.position, shipWas);
      // the dome holds you in; the opening is full of them until it's cleared
      S.bump = Math.max(0, S.bump - dt);
      const hit = Z.collide(P.ship.position, P.radius);
      if (hit > 0.5 && !S.bump) {
        damage(Math.min(0.06, 0.02 + hit * 0.01));
        S.bump = 0.6;
      }
      const hr = Math.hypot(P.ship.position.x, P.ship.position.z),
        nearTop = P.ship.position.y > Z.top.y - 14;
      if (nearTop && hr < HOLE + 6 && !S.open) {
        P.ship.position.y = Z.top.y - 14;
        if (!S.bump) {
          damage(0.04);
          S.bump = 0.8;
        }
        say("plugged");
      }
      if (S.open && P.ship.position.y > Z.top.y + 8 && hr < HOLE) {
        S.over = "won";
      }
      P.camera.getWorldPosition(camPos);
      // what they come at: you at the helm, or the ship when you're behind it
      if (P.view === "fp") target.copy(camPos);
      else target.copy(P.ship.position);
      // waves: they keep coming through the top, as many as the machine takes
      S.nextSpawn -= dt;
      const alive = F.list.filter((f) => f.alive()).length,
        cap = BUD.value("hunters");
      if (S.nextSpawn <= 0 && alive < cap && dig.through) {
        spawn();
        S.nextSpawn = S.open ? 3.5 : 0.9 + Math.random() * 1.2;
      }
      // each one hunts in front of you, and now and then winds up and comes at you
      let striking = F.list.filter(
        (f) => f.state === "windup" || f.state === "lunge",
      ).length;
      P.forward(fwd);
      F.list.forEach((f, i) => {
        if (!f.alive()) return;
        const h = f.home || null;
        if (f.state === "enter") {
          if (h) h.lerp(ahead(i, want), Math.min(1, dt * 0.6));
        } else if (f.state !== "dying" && f.state !== "drop") {
          f.pos.add(shipStep);
          if (h && f.state === "hover") h.copy(ahead(i, want));
        }
        if (f.state !== "hover" || striking >= 2) return;
        f.head(tmp);
        const d = tmp.distanceTo(target);
        // in first person only one you can see comes at you: it has to be in front, inside the view
        const inFront =
          toF.subVectors(tmp, camPos).normalize().dot(fwd) > Math.cos(0.5);
        if (
          d < 45 &&
          (P.view === "tp" || inFront) &&
          Math.random() < dt * 0.32
        ) {
          f.windup();
          striking++;
        }
      });
      // a lunge you can't see coming doesn't land in first person: it pulls up short
      if (P.view === "fp")
        F.list.forEach((f) => {
          if (
            f.state === "windup" &&
            toF.subVectors(f.head(tmp), camPos).normalize().dot(fwd) <
              Math.cos(0.75)
          )
            f.state = "hover";
        }); // (out of sight, it calls it off)
      fireCD -= dt;
      if (S.firing && fireCD <= 0) {
        fireCD = 0.11;
        shoot();
      }
      F.update(dt, S.t, aimProxy);
      // the ones that reach the hull grab it, and ride it: shaking the ship, cutting into it
      const held = latch.list.length;
      F.list.forEach((f) => {
        if ((f.state === "lunge" || f.state === "recover") && latch.near(f))
          latch.try(f);
      });
      if (latch.list.length > held) SND.play("clang", { vol: 0.6, rate: 0.8 }); // (claws on the hull)
      if (latch.list.length) loop("weld", { vol: 0.45 });
      else quiet("weld"); // (cutting in while they ride it)
      latch.glass(P.view === "fp");
      latch.update(dt);
      if (latch.list.length) {
        P.st.shake = Math.max(P.st.shake, latch.shake);
        S.hull = Math.max(0, S.hull - latch.drain * dt);
        if (S.hull < 0.35) say("low");
        if (S.hull <= 0) S.over = "lost";
      }
      targets.forEach((x) => {
        if (x.f.alive()) x.f.head(x.pos);
      });
      fleet.update(dt, S.t, targets, (x, at) => kill(x.f, at));
      if (fleet.fired && S.t > gunsAt) {
        SND.play("minigun", { vol: GUNS.vol, rate: 0.9 + Math.random() * 0.2 });
        gunsAt =
          S.t + GUNS.every[0] + Math.random() * (GUNS.every[1] - GUNS.every[0]);
      }
      swarm.update(dt, S.t);
      if (sparks.update) sparks.update(dt);
      bolts.update(dt, P.camera);
      Z.update(dt, S.t);
      // the helm's screens: the radar (the Sentinels in the ship's frame), the hull, the EMP, the count
      const foes = [];
      P.ship.updateMatrixWorld();
      const inv = P.ship.matrixWorld.clone().invert();
      F.list.forEach((f) => {
        if (!f.alive()) return;
        f.head(tmp).applyMatrix4(inv);
        foes.push({
          x: tmp.x,
          z: tmp.z,
          near: f.state === "windup" || f.state === "lunge",
        });
      });
      P.cockpit.update(dt, S.t, {
        yaw: P.st.yawRate * 0.6,
        pitch: P.st.pitchRate * 0.4,
        foes,
        hull: S.hull,
        emp: S.emp,
        open: S.open,
        kills: Math.min(S.kills, OPEN_AT),
        of: OPEN_AT,
      });
      // HUD
      $(".sg-hull s").style.transform =
        `scaleX(${Math.min(1, S.hull).toFixed(3)})`;
      $(".sg-emp s").style.transform = `scaleX(${S.emp.toFixed(3)})`;
      root.classList.toggle("emp-ready", S.emp >= 1);
      // the exit marker: only once it's open, on the opening (or at the edge of the view, pointing to it)
      if (S.open) {
        const exitAt = Z.top.clone().add(new THREE.Vector3(0, 10, 0)),
          sp = exitAt.clone().project(P.camera),
          on = sp.z < 1 && Math.abs(sp.x) < 0.92 && Math.abs(sp.y) < 0.92,
          mk = $(".sg-mark");
        const cx = sp.z < 1 ? sp.x : -sp.x,
          cy = sp.z < 1 ? sp.y : -sp.y,
          m = on ? 1 : Math.max(Math.abs(cx), Math.abs(cy)) / 0.9 || 1;
        mk.style.transform = `translate(${(((cx / m + 1) / 2) * innerWidth).toFixed(0)}px,${(((1 - cy / m) / 2) * innerHeight).toFixed(0)}px) rotate(45deg)`;
        mk.classList.toggle("edge", !on);
        beacon.material.opacity = 0.07 + 0.04 * Math.sin(S.t * 4);
      }
      post.U.uRed.value = Math.max(
        S.hitFlash,
        S.hull < 0.35 ? 0.25 + 0.15 * Math.sin(S.t * 6) : 0,
      );
      S.hitFlash = Math.max(0, S.hitFlash - dt * 3);
      post.U.uFlash.value = S.flash;
      S.flash = Math.max(0, S.flash - dt * 2.5);
      post.draw(S.t);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  });

  // ---------- the end ----------
  root.classList.add("ending");
  Object.keys(loops).forEach(quiet);
  music.stop();
  if (window.SFX) window.SFX.hold(false);
  if (result === "won") {
    SND.play("wind", { vol: 0.8 });
    SND.play("engine", { vol: 0.8, rate: 1.3 });
    SND.play("win", { vol: 0.8, delay: 0.8 });
  } else if (result === "lost") {
    SND.play("explode");
    SND.play("clatter", { delay: 0.3 });
  }
  try {
    if (document.pointerLockElement === root) document.exitPointerLock();
  } catch {
    /* the pointer wasn't locked: nothing to undo */
  }
  if (result === "lost") {
    const rc = root.querySelector(".sg-rain"),
      rain = FX.codeRain(rc);
    rc.classList.add("on");
    const t0 = performance.now();
    await new Promise((res) =>
      (function f(now) {
        const u = (now - t0) / 2600;
        rain(1 / 60, Math.min(0.18, u * 0.2));
        if (u < 1) requestAnimationFrame(f);
        else res();
      })(t0),
    );
  } else if (result === "won") {
    S.flash = 1;
    root.classList.add("out");
    const t0 = performance.now();
    await new Promise((res) =>
      (function f(now) {
        const u = (now - t0) / 1600;
        post.U.uFlash.value = Math.min(1, u * 1.2);
        post.U.uFlashCol.value.setRGB(0.86, 0.9, 1);
        P.look(0, -6);
        P.update(1 / 60, { throttle: 1 });
        post.draw((S.t += 1 / 60));
        if (u < 1) requestAnimationFrame(f);
        else res();
      })(t0),
    );
  }
  // tear down
  document.removeEventListener("pointerlockchange", onLock);
  root.removeEventListener("pointermove", onMove);
  removeEventListener("pointerup", onUp);
  removeEventListener("keydown", kd, true);
  removeEventListener("keyup", ku, true);
  start.cleanup = () => {
    try {
      post.dispose();
      F.dispose();
      FX.disposeTree(scene);
      renderer.dispose();
    } catch {
      /* already torn down */
    }
    root.remove();
    document.documentElement.classList.remove("sg-on");
  };
  if (result !== "won") start.cleanup();
  return result;
}
// after 'won': the white of the break-out fades and everything is freed
async function release() {
  const r = document.querySelector(".sg");
  if (r) {
    r.classList.add("gone");
    await wait(500);
  }
  if (start.cleanup) start.cleanup();
  start.cleanup = null;
}

window.SIEGE = { preload, start, release };
export { preload, start, release };
