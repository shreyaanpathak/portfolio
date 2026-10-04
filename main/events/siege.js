/* THE SIEGE OF THE LAST CITY: the Last City theme's big event. After the alarm the visitor is suddenly on the
   Nebuchadnezzar's main deck while Sentinels tear through the hull; they fight them off with the ship's emitter,
   fire the ship-wide EMP, set the heading for the Machine City on the pilot's console, and break out through the
   storm. The caller decides when it starts and what happens after.

   window.SIEGE = {
     preload(): Promise                  fetch three.js, the Sentinel and the textures (nothing heavy before this)
     start({name, reduce}): Promise<'won'|'lost'|'aborted'>
                                         a full-screen overlay (z-index 9600) that takes the pointer and the keyboard,
                                         runs the whole event and tears itself down; 'won' resolves with the Machine City
                                         still on screen, so the caller can show its popup over it
     release(): Promise                  after 'won': fade the overlay out and free everything
   }
   Keys: Tab / Shift+Tab or the arrows pick a target, Enter or Space fires at it or presses it, E fires the EMP,
   Escape asks to abandon the ship. Clicks and taps work anywhere near a target.

   Modules: siege-ship.js builds the deck, siege-foes.js the Sentinels, siege-city.js the storm, the ship from outside
   and the Machine City, siege-fx.js the effects and post-processing. siege.css styles the overlay.

   Credits. Sentinel model: "Sentinel" by DuduOliveira, CC BY 4.0
   (https://sketchfab.com/3d-models/sentinel-cce7deaefb0841ba9da042d328b3a90b), main/models/sentinel.glb.
   Textures from Poly Haven, CC0 (https://polyhaven.com): metal_plate_02 (hull plating), metal_plate (tread plate),
   worn_shutter (ribbed panels), brown_leather (the chairs), rusty_metal_04 (frames and pipes), green_metal_rust
   (consoles, monitor housings and the ship's outer hull), ribbed_concrete_wall (the tunnel outside); albedo, normal and
   roughness maps at 1k in main/textures/neb/ and main/textures/. Particle sprites: Kenney's Particle Pack, CC0
   (main/textures/fx/). The bar grating and cable sheath maps in main/textures/neb/ are generated for this, CC0.
   All the operator's lines are original. */
const CDN = 'https://cdn.jsdelivr.net/npm/three@0.169.0/';
const BASE = new URL('../', import.meta.url).href;   // main/
let kitP = null, run = null;

const TEX = {
  hullDiff:'textures/metal_plate_02.jpg', hullNor:'textures/neb/hull_nor.webp', hullRough:'textures/neb/hull_rough.webp',
  treadDiff:'textures/metal_plate.jpg', treadNor:'textures/neb/tread_nor.webp', treadRough:'textures/neb/tread_rough.webp',
  grateDiff:'textures/neb/grate_diff.webp', grateNor:'textures/neb/grate_nor.webp',
  shutterDiff:'textures/neb/shutter_diff.webp', shutterNor:'textures/neb/shutter_nor.webp', shutterRough:'textures/neb/shutter_rough.webp',
  leatherDiff:'textures/neb/leather_diff.webp', leatherNor:'textures/neb/leather_nor.webp', leatherRough:'textures/neb/leather_rough.webp',
  rustDiff:'textures/neb/rustpaint_diff.webp', rustNor:'textures/neb/rustpaint_nor.webp', rustRough:'textures/neb/rustpaint_rough.webp',
  consoleDiff:'textures/neb/console_diff.webp', consoleNor:'textures/neb/console_nor.webp', consoleRough:'textures/neb/console_rough.webp',
  cableNor:'textures/neb/cable_nor.webp', conduitNor:'textures/neb/conduit_nor.webp', wallDiff:'textures/ribbed_concrete_wall.jpg',
  grime:'textures/grime-streaks.webp',
  spark2:'textures/fx/spark-2.webp', spark4:'textures/fx/spark-4.webp', spark6:'textures/fx/spark-6.webp', flare:'textures/fx/flare-1.webp',
  circle:'textures/fx/circle-4.webp', light:'textures/fx/light-1.webp', smoke1:'textures/fx/smoke-1.webp', smoke4:'textures/fx/smoke-4.webp', smoke7:'textures/fx/smoke-7.webp',
};

// it brings its own stylesheet if the page hasn't linked it
function ensureCss(){
  const css = new URL('siege.css', import.meta.url).href;
  if ([...document.querySelectorAll('link[rel=stylesheet]')].some(l => l.href === css)) return;
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = css; document.head.appendChild(l);
}

// three.js, the modules, the Sentinel and every texture, fetched once per run
function preload(){
  ensureCss();
  return kitP ??= (async () => {
    const THREE = await import('three');
    const [{GLTFLoader}, {DRACOLoader}, ship, foes, fx, city] = await Promise.all([
      import('three/addons/loaders/GLTFLoader.js'), import('three/addons/loaders/DRACOLoader.js'),
      import('./siege-ship.js'), import('./siege-foes.js'), import('./siege-fx.js'), import('./siege-city.js')]);
    const draco = new DRACOLoader().setDecoderPath(CDN + 'examples/jsm/libs/draco/gltf/');
    const tl = new THREE.TextureLoader();
    const [gltf, ...maps] = await Promise.all([new GLTFLoader().setDRACOLoader(draco).loadAsync(BASE + 'models/sentinel.glb'), ...Object.values(TEX).map(p => tl.loadAsync(BASE + p))]);
    draco.dispose();
    const tex = Object.fromEntries(Object.keys(TEX).map((k, i) => [k, maps[i]]));
    if (document.fonts && document.fonts.load) await document.fonts.load('600 20px "IBM Plex Mono"').catch(() => {});
    return {THREE, GLTFLoader, ship, foes, fx, city, gltf, tex};
  })().catch(e => { kitP = null; throw e; });
}

/* ---------- the operator's lines (original), {n} is the visitor's name ---------- */
const LINES = {
  wake:['{n}. Wake up, we have company.', 'Sentinels on the hull. Every side of it.'],
  how:['Get on the emitter. Click one, or Tab to pick it and Enter to fire. Three hits each.'],
  wave1:['Two of them, coming in on the port side.'],
  wave2:['More on the scope. Three at once this time. We are losing the aft lights.'],
  wave3:['That is the swarm. Hold the line, {n}.'],
  empReady:['The EMP is charged. Throw the big switch by the coils, or press E.', 'It kills our power too. Fire it anyway.'],
  empForce:['There are too many of them. I am dumping the engine reserve into the coils. Fire the EMP, {n}.'],
  empNag:['{n}, the EMP. Now.'],
  empFire:['Firing. Brace yourself.'],
  dark:['Everything is dead. Stay still.', 'Their eyes are still out there.'],
  power:['Emergency power. That bought us seconds, not minutes.'],
  escape:['We cannot lead this swarm back to the Last City. There is one heading left.', 'Get to the pilot\'s console.'],
  toggles:['Wake the nav bus: three switches on the top row, left to right.'],
  dial:['Now the heading. The big dial on the left bank. Bring it round to the Machine City.'],
  lever:['Throttle, on the right bank. All the way forward.'],
  guard:['Ignition is under the red guard. Lift it.'],
  button:['Hit it, {n}.'],
  launch:['Engines lit. Hold on to something.'],
  storm:['That is the storm wall over their city. We go through it, or we go down in it.'],
  city:['There it is, {n}. The Machine City.'],
  kill:['Got it.', 'That one is done.', 'Scratch one.', 'It is down.', 'Good shot.'],
  hurt:['Hull at {p} percent. Keep them off the plating.', 'We cannot take many more of those.', 'Plating is buckling, {n}.'],
  lost:['{n}, the hull is gone. I am losing your signal.'],
};

/* ---------- the event ---------- */
async function start(opts = {}){
  if (run && run.state === 'won') await release();
  if (run) return run.promise;
  const name = String(opts.name || 'friend').slice(0, 40), reduce = !!opts.reduce, test = opts.test || {};
  let resolveRun; const promise = new Promise(r => resolveRun = r);
  run = {promise, state:'loading'};
  const R = run;
  const dom = buildDom();
  const prevFocus = document.activeElement;
  dom.root.focus({preventScroll:true});
  let kit;
  try { kit = await preload(); }
  catch (e){ console.error('siege: preload failed', e); dom.root.remove(); run = null; resolveRun('aborted'); return promise; }
  if (run !== R) return promise;
  let game;
  try { game = await createGame(kit, dom, {name, reduce, test}); }
  catch (e){ console.error('siege: could not build the ship', e); dom.root.remove(); run = null; kitP = null; resolveRun('aborted'); return promise; }
  R.state = 'running'; R.game = game;
  R.end = (result) => {
    if (R.state === 'done' || R.state === 'won') return;
    if (result === 'won'){ R.state = 'won'; game.detachInput(); resolveRun('won'); return; }
    R.state = 'done'; game.teardown(); kitP = null;
    try { prevFocus && prevFocus.focus && prevFocus.focus({preventScroll:true}); } catch (e) {}
    resolveRun(result);
    setTimeout(() => { dom.root.remove(); if (run === R) run = null; }, 60);   // a tick after resolving, so a reload never flashes the page
  };
  R.release = () => {
    if (R.state !== 'won') return Promise.resolve();
    R.state = 'done';
    dom.root.classList.add('sg-out');
    return new Promise(res => setTimeout(() => { game.teardown(); kitP = null; dom.root.remove(); if (run === R) run = null; try { prevFocus && prevFocus.focus && prevFocus.focus({preventScroll:true}); } catch (e) {} res(); }, 700));
  };
  game.begin(R.end);
  return promise;
}
function release(){ return run && run.release ? run.release() : Promise.resolve(); }

// the overlay: canvas, HUD, captions, reticle, the live region and the abandon prompt
function buildDom(){
  ensureCss();
  const root = document.createElement('div');
  root.className = 'sg-root'; root.tabIndex = -1;
  root.setAttribute('role', 'application'); root.setAttribute('aria-roledescription', 'game');
  root.setAttribute('aria-label', 'The siege of the Last City. Tab picks a target, Enter fires, E fires the EMP, Escape abandons the ship.');
  root.innerHTML = `
    <canvas class="sg-canvas" aria-hidden="true"></canvas>
    <div class="sg-scratch" aria-hidden="true"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M18 8 L46 92"/><path d="M30 4 L60 90"/><path d="M44 6 L72 86"/><path d="M57 10 L82 78"/></svg></div>
    <div class="sg-hud" aria-hidden="true">
      <div class="sg-hull"><span class="sg-k">HULL</span><span class="sg-bar"><i></i></span><b>100%</b></div>
      <div class="sg-wave"><span class="sg-k">WAVE</span><b>1 / 3</b></div>
      <button class="sg-emp" type="button" tabindex="-1"><span class="sg-k">EMP</span><span class="sg-bar"><i></i></span><b>0%</b><em>[E]</em></button>
    </div>
    <div class="sg-reticle" aria-hidden="true"><i></i><i></i><i></i><i></i><span></span></div>
    <div class="sg-cap" aria-hidden="true"><b>OPERATOR</b><span></span></div>
    <div class="sg-help" aria-hidden="true">Tab: next target · Enter: fire · E: EMP · Esc: abandon</div>
    <div class="sg-status" role="status" aria-live="polite"></div>
    <div class="sg-confirm" role="alertdialog" aria-modal="true" aria-label="Abandon the ship?" hidden><p>abandon the ship? <b>y/N</b></p></div>
    <div class="sg-load" aria-hidden="true"><span>jacking in</span></div>
    <canvas class="sg-rain" aria-hidden="true"></canvas>`;
  document.body.appendChild(root);
  const $ = s => root.querySelector(s);
  return {root, canvas:$('.sg-canvas'), hud:$('.sg-hud'), hull:$('.sg-hull'), hullBar:$('.sg-hull i'), hullTxt:$('.sg-hull b'), wave:$('.sg-wave b'), waveBox:$('.sg-wave'),
    emp:$('.sg-emp'), empBar:$('.sg-emp i'), empTxt:$('.sg-emp b'), reticle:$('.sg-reticle'), retLabel:$('.sg-reticle span'), cap:$('.sg-cap'), capTxt:$('.sg-cap span'),
    help:$('.sg-help'), status:$('.sg-status'), confirm:$('.sg-confirm'), load:$('.sg-load'), rain:$('.sg-rain'), scratch:$('.sg-scratch')};
}

async function createGame(kit, dom, {name, reduce, test}){
  const T0 = performance.now(), mark = l => (window.__sgT ??= []).push(l + ' ' + Math.round(performance.now() - T0));
  const {THREE, fx} = kit, {rand, clamp, smooth} = fx;
  const tex = kit.tex;
  for (const k of ['spark2', 'spark4', 'spark6', 'flare', 'circle', 'light', 'smoke1', 'smoke4', 'smoke7']) tex[k].colorSpace = THREE.SRGBColorSpace;

  /* renderer, scene, camera */
  const renderer = new THREE.WebGLRenderer({canvas:dom.canvas, antialias:false, powerPreference:'high-performance', stencil:false});
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .9;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const DPR = Math.min(devicePixelRatio || 1, 1.25);
  renderer.setPixelRatio(DPR);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000000);
  scene.fog = new THREE.FogExp2(0x06090b, .048);
  const env = darkEnvironment(THREE, renderer); scene.environment = env; scene.environmentIntensity = .5;
  const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, .05, 220);
  mark('renderer');
  const ship = kit.ship.buildShip(tex, {reduce}); scene.add(ship.group);
  mark('ship');
  const foes = kit.foes.makeFoes(kit.gltf, [tex.spark2, tex.spark4], scene, {reduce, count:5});
  const bolts = fx.makeBolts(16, 0x9fd0ff); scene.add(bolts.mesh);
  const sparks = fx.makeSparks(1100, 0); scene.add(sparks.mesh);
  const steam = fx.makePuffs(tex.smoke1, 90, {color:0x8a96a2}); scene.add(steam.mesh);
  const flares = fx.makeFlares(tex.flare, 14); scene.add(flares.group);
  tex.dot = fx.dotTexture();
  const dust = fx.makeDust(tex.dot, 1100, new THREE.Box3(new THREE.Vector3(-3, .05, -6), new THREE.Vector3(3, 3.3, 4.5)), ship.dustLights); scene.add(dust.mesh);
  mark('foes+fx');
  const ring = empRing(THREE); scene.add(ring.mesh);
  const finale = kit.city.buildFinale(tex, {reduce});
  mark('finale');
  const post = fx.makePost(renderer, scene, camera, innerWidth * DPR, innerHeight * DPR);
  post.U.uGrain.value = .075; post.U.uVig.value = .6;
  post.bloom.strength = .55; post.bloom.radius = .4; post.bloom.threshold = .9;

  function size(){
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false); post.setSize(w * DPR, h * DPR);
    camera.aspect = w / h; camera.fov = w / h < 1 ? 78 : 62; camera.updateProjectionMatrix();
    finale.size(w, h); steam.mat.uniforms.uScale.value = h * DPR * .9;
  }
  size();

  // compile every shader before the first frame, the hidden Sentinels and the finale included, so nothing stutters later
  foes.list.forEach((f, i) => { f.rig.visible = true; f.rig.position.set(-1 + i * .5, 1.6, -2); });
  camera.position.set(0, 1.65, 4.6); camera.lookAt(0, 1.4, -1);
  // (compiled while drawing into the post-processing target: tone mapping happens later, so the programs differ from the screen's)
  renderer.setRenderTarget(post.composer.readBuffer);
  try { await renderer.compileAsync(scene, camera); mark('compile ship'); await renderer.compileAsync(finale.scene, finale.camera); mark('compile finale'); } catch (e) {}
  renderer.setRenderTarget(null);
  foes.list.forEach(f => f.hide());

  /* ---------- state ---------- */
  const G = {t:0, integrity:test.lose ? 9 : 100, emp:0, empBusy:false, empReady:false, wave:0, kills:0, stance:'fight', cool:0, shake:0, list:0, over:false, paused:false,
    phase:'arrival', steps:null, step:0, hits:0, selected:null, keyMode:false, hover:null, finale:false, finaleT:0, resolved:false, lastCap:0, camMove:null, warned:{}, nag:0};
  const timers = [];
  const wait = s => new Promise(r => timers.push({at:G.t + s, r}));
  const fmt = s => s.replace(/\{n\}/g, name).replace(/\{p\}/g, Math.max(0, Math.round(G.integrity)));
  const pick = a => a[Math.random() * a.length | 0];
  let endFn = null, raf = 0, last = performance.now(), capTimer = 0;

  /* ---------- captions and narration ---------- */
  let statusFlip = false;
  function narrate(text){ statusFlip = !statusFlip; dom.status.textContent = text + (statusFlip ? '​' : ''); }
  async function say(key, {hold = 3.2, also = true} = {}){
    const lines = (LINES[key] || [key]).map(fmt);
    for (const l of lines){
      if (G.over && key !== 'lost') return;
      dom.capTxt.textContent = l; dom.cap.classList.add('sg-on');
      if (also) narrate('Operator: ' + l);
      clearTimeout(capTimer);
      const ms = Math.max(1800, l.length * 55) * (hold / 3.2);
      await new Promise(r => { capTimer = setTimeout(r, ms); });
    }
    dom.cap.classList.remove('sg-on');
  }
  function sayOne(key){ const l = fmt(pick(LINES[key])); dom.capTxt.textContent = l; dom.cap.classList.add('sg-on'); narrate('Operator: ' + l); clearTimeout(capTimer); capTimer = setTimeout(() => dom.cap.classList.remove('sg-on'), 2600); }

  /* ---------- the camera: two places to stand, a little parallax, shake when hit ---------- */
  const STANCE = {
    fight:{pos:new THREE.Vector3(0, 1.66, 4.65), look:new THREE.Vector3(0, 1.42, -1.2)},
    escape:{pos:new THREE.Vector3(0, 1.66, -3.6), look:new THREE.Vector3(0, .98, -5.6)},
  };
  const cam = {pos:STANCE.fight.pos.clone(), look:STANCE.fight.look.clone(), mx:0, my:0, sx:0, sy:0};
  const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
  function placeCamera(dt){
    if (G.camMove){
      const m = G.camMove, k = smooth(clamp((G.t - m.t0) / m.dur, 0, 1));
      m.curve.getPoint(k, cam.pos); cam.look.copy(m.l0).lerp(m.l1, smooth(clamp((k - .2) / .8, 0, 1)));
      if (k >= 1){ G.camMove = null; m.done(); }
    } else { cam.pos.copy(STANCE[G.stance].pos); cam.look.copy(STANCE[G.stance].look); }
    cam.sx += (cam.mx - cam.sx) * Math.min(1, dt * 3); cam.sy += (cam.my - cam.sy) * Math.min(1, dt * 3);
    if (G.debugCam){ cam.pos.fromArray(G.debugCam[0]); cam.look.fromArray(G.debugCam[1]); }
    camera.position.copy(cam.pos);
    tmp.copy(cam.look);
    // look a little toward the pointer, and toward the target picked with the keyboard
    const right = tmp2.subVectors(cam.look, cam.pos).normalize().cross(camera.up).normalize();
    const dist = cam.look.distanceTo(cam.pos);
    tmp.addScaledVector(right, cam.sx * dist * .16).add(new THREE.Vector3(0, -cam.sy * dist * .08, 0));
    if (G.keyMode && G.selected && G.selected.world) tmp.lerp(G.selected.world(), .18);
    camera.lookAt(tmp);
    if (!reduce && G.shake > .001){
      camera.position.add(new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(G.shake * .045));
      camera.rotateZ(rand(-1, 1) * G.shake * .02);
    }
    if (!reduce) camera.rotateZ(G.list);
    G.shake *= Math.exp(-5 * dt);
  }
  function moveTo(stance, via, dur = 2.6){
    const curve = new THREE.CatmullRomCurve3([cam.pos.clone(), ...via, STANCE[stance].pos.clone()]);
    ship.st.stance = stance;
    return new Promise(done => { G.camMove = {curve, l0:cam.look.clone(), l1:STANCE[stance].look.clone(), t0:G.t, dur, done:() => { G.stance = stance; done(); }}; });
  }
  const shake = k => { G.shake = Math.min(1.5, G.shake + k); };

  /* ---------- targets: living Sentinels, then the next control, then the EMP switch when it's charged ---------- */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const foeTarget = new Map();
  function asTarget(f){
    if (!foeTarget.has(f)) foeTarget.set(f, {kind:'foe', f, proxy:f.proxy, world:() => f.head(new THREE.Vector3()), label:() => `Sentinel, ${f.hp} of 3 armour`, radius:.9});
    return foeTarget.get(f);
  }
  const ctlTarget = new Map();
  function ctlAsTarget(c){
    if (!ctlTarget.has(c)) ctlTarget.set(c, {kind:'ctl', c, proxy:c.proxy, world:() => c.proxy.getWorldPosition(new THREE.Vector3()), label:() => cap1(c.label) + ', press Enter', radius:c.id === 'emp' ? .35 : .16});
    return ctlTarget.get(c);
  }
  const cap1 = s => s[0].toUpperCase() + s.slice(1);
  function onScreen(p){ const v = p.clone().project(camera); return v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05; }
  function targets(){
    const fs = foes.list.filter(f => f.alive() && f.pos.distanceTo(f.breach.at) > .3 && onScreen(f.head(new THREE.Vector3()))).map(asTarget);
    fs.sort((a, b) => a.world().clone().project(camera).x - b.world().clone().project(camera).x);
    const out = [...fs];
    if (G.steps && G.step < G.steps.length && !G.camMove) out.push(ctlAsTarget(G.steps[G.step]));
    if (G.emp >= 1 && !G.empBusy && G.stance === 'fight' && !G.camMove) out.push(ctlAsTarget(ship.emp));
    return out;
  }
  function cycle(dir){
    const list = targets(); G.keyMode = true;
    if (!list.length){ G.selected = null; narrate('No targets right now.'); return; }
    let i = list.indexOf(G.selected); i = i < 0 ? (dir > 0 ? 0 : list.length - 1) : (i + dir + list.length) % list.length;
    G.selected = list[i]; narrate(G.selected.label());
  }
  // a click: the proxy it lands on, or failing that whichever target is nearest on screen, within reach
  function pickAt(x, y){
    const list = targets(); if (!list.length) return null;
    ndc.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
    let best = null, bd = Infinity;
    for (const t of list){ const h = ray.intersectObject(t.proxy, false)[0]; if (h && h.distance < bd){ bd = h.distance; best = t; } }
    if (best) return best;
    const reach = Math.max(60, innerHeight * .085);
    for (const t of list){
      const v = t.world().project(camera), sx = (v.x + 1) / 2 * innerWidth, sy = (1 - v.y) / 2 * innerHeight;
      const d = Math.hypot(sx - x, sy - y); if (d < reach && d < bd){ bd = d; best = t; }
    }
    return best;
  }
  function activate(t){
    if (!t){ const list = targets(); if (list.length){ G.selected = list[0]; G.keyMode = true; t = G.selected; } else return; }
    if (t.kind === 'foe') fire(t.f);
    else if (t.c.id === 'emp') fireEMP();
    else press(t.c);
  }

  /* ---------- the emitter: a bolt to the target, a hit stuns it, three kill it ---------- */
  const emitterFor = to => ship.emitters.reduce((a, b) => a.distanceTo(to) < b.distanceTo(to) ? a : b);
  function fire(f){
    if (G.over || G.t < G.cool || !f.alive()) return;
    G.cool = G.t + .3;
    const to = f.head(new THREE.Vector3()), from = emitterFor(to);
    bolts.add(from, to, {width:.03, life:reduce ? .35 : .2, rough:.18, branches:2, soft:reduce});
    flares.add(to, 1.1, 0xbfe0ff, .3); flares.add(from, .5, 0x9fd0ff, .2);
    sparks.emit(to, to.clone().sub(from).normalize().multiplyScalar(-.4), 26, {speed:4, spread:.9, life:.6, kind:1});
    ship.flash.position.copy(to).lerp(from, .15); ship.flash.intensity = 30;
    const r = f.struck(from);
    if (r === 'dead'){
      G.kills++; G.emp = Math.min(1, G.emp + .1);
      sparks.emit(to, new THREE.Vector3(0, .5, 0), 60, {speed:5, spread:1, life:1, kind:0});
      flares.add(to, 2, 0xffd0a0, .45);
      const left = foes.list.filter(x => x.alive()).length;
      narrate(`Sentinel destroyed.${left ? ` ${left} left in the ship.` : ''}`);
      if (Math.random() < .5 && !dom.cap.classList.contains('sg-on')) sayOne('kill');
    } else if (r === 'hurt') narrate(`Hit. ${f.hp} more to kill it.`);
  }
  // a shot at nothing: it still goes, and scorches whatever it reaches
  function fireAt(x, y){
    if (G.over || G.t < G.cool) return;
    G.cool = G.t + .3;
    ndc.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObject(ship.skin, false)[0], to = hit ? hit.point : ray.ray.at(6, new THREE.Vector3());
    const from = emitterFor(to);
    bolts.add(from, to, {width:.022, life:.16, rough:.2, branches:1, soft:reduce});
    sparks.emit(to, ray.ray.direction.clone().negate(), 14, {speed:3, spread:.8, life:.5, kind:1});
    flares.add(to, .5, 0x9fd0ff, .2);
  }

  /* ---------- the Sentinels' attacks ---------- */
  const DMG = 7;
  function strike(f){
    if (G.over) return;
    G.integrity = Math.max(0, G.integrity - DMG); G.hits++;
    shake(1.1); post.U.uRed.value = 1; post.U.uAb.value = reduce ? 0 : 1;
    dom.scratch.classList.remove('sg-on'); void dom.scratch.offsetWidth; dom.scratch.classList.add('sg-on');
    dom.scratch.style.transform = `rotate(${rand(-25, 25)}deg) scale(${rand(.9, 1.15)})`;
    const near = camera.position.clone().add(camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(1.2));
    sparks.emit(near, new THREE.Vector3(0, .3, 0), 40, {speed:3.5, spread:1, life:.8});
    ship.st.swing = 3;
    // the deck comes apart a little more with every blow
    if (G.hits === 2 || G.hits === 5 || G.hits === 8){ const i = [3, 8, 14, 1][G.hits % 4]; const p = ship.killScreen(i); sparks.emit(p, new THREE.Vector3(0, .2, .6), 50, {speed:3, spread:.8, life:.8}); sparks.emit(p, new THREE.Vector3(0, 0, .8), 30, {speed:2, spread:1, life:1.4, kind:2}); narrate('A monitor shattered.'); }
    if (G.hits === 3) G.vent = 0;
    if (G.integrity <= 50 && !reduce) G.list = .03;
    const p = Math.round(G.integrity);
    narrate(`Slashed. Hull integrity ${p} percent.`);
    for (const k of [75, 50, 30, 15]) if (p <= k && !G.warned[k]){ G.warned[k] = true; if (k <= 30) sayOne('hurt'); else say('hurt', {hold:2.6}); break; }
    if (G.integrity <= 0) lose();
  }
  function attackTimer(f, first){
    const k = (reduce ? 1.45 : 1) * (G.integrity < 40 ? 1.4 : 1) * (G.stance === 'escape' ? 1.2 : 1);
    f.nextAttack = G.t + (first ? rand(4.8, 6.5) : rand(5.5, 8)) * k;
  }

  /* ---------- a Sentinel coming through a breach ---------- */
  function freeFoe(){ return foes.list.find(f => f.state === 'off'); }
  function hoverPoint(b){
    const p = b.at.clone().addScaledVector(b.n, b.kind === 'window' ? 1.0 : 1.6);
    if (G.stance === 'fight') p.z += 1.2;   // out in front of the tower and its cables, where you can see it
    const box = G.stance === 'fight' ? [[-2.2, 2.2], [1.2, 1.95], [.3, 1.7]] : [[-1.6, 1.6], [1.45, 2.2], [-6.0, -5.1]];
    p.x = clamp(p.x, ...box[0]); p.y = clamp(p.y, ...box[1]); p.z = clamp(p.z, ...box[2]);
    const C = kit.ship.HULL.stack;
    if (G.stance === 'fight' && Math.abs(p.x - C.x) < 1.1 && Math.abs(p.z - C.z) < 1.0) p.x = C.x + Math.sign(p.x - C.x || 1) * 1.15;
    if (G.stance === 'fight' && p.x > 1.1 && p.z > 1.0) p.x = 1.1;   // not on top of the EMP column
    for (const o of foes.list) if (o.alive() && o.home.distanceTo(p) < 1.3) p.x += (p.x > o.home.x ? 1 : -1) * .7;
    return p;
  }
  async function spawn(b){
    const f = freeFoe(); if (!f || G.over) return null;
    b.busy = true; f.lurk(b);
    if (b.state < 2){
      narrate(`Sentinel breaching ${b.name}.`);
      for (let k = 0; k < 2; k++){
        await wait(k ? .75 : .5); if (G.over) return null;
        ship.dent(b, .085); shake(.35);
        sparks.emit(b.at.clone().addScaledVector(b.n, .05), b.n, 22, {speed:3, spread:.7, life:.7});
        if (b.kind !== 'hull') sparks.emit(b.at, b.n, 10, {speed:1.5, spread:.8, life:1.2, kind:2});
      }
      await wait(.6); if (G.over) return null;
      await ship.tear(b);
      sparks.emit(b.at.clone().addScaledVector(b.n, .1), b.n, 90, {speed:5, spread:.9, life:1.1});
      if (b.kind !== 'hull') sparks.emit(b.at, b.n, 60, {speed:3, spread:1, life:1.6, kind:2});
      flares.add(b.at.clone().addScaledVector(b.n, .2), 2.4, 0xffc890, .5);
      ship.flash.position.copy(b.at).addScaledVector(b.n, .4); ship.flash.intensity = 40;
      steam.emit(b.at.clone().addScaledVector(b.n, .1), b.n, 6, {speed:.8, spread:.5, life:2.5, s0:.3, s1:1.4, a:.3});
      shake(.9); ship.st.swing = 3;
      narrate(`${cap1(b.name)} is open. Sentinel inside.`);
    } else { await wait(.4); narrate(`Sentinel coming through ${b.name}.`); }
    if (G.over) return null;
    f.enter(b, hoverPoint(b)); f.onStrike = strike; attackTimer(f, true);
    return f;
  }
  function freeBreach(){
    const open = ship.breaches.filter(b => b.stance === G.stance && !b.busy);
    if (!open.length) return null;
    const fresh = open.filter(b => b.state < 2);
    return pick(fresh.length && Math.random() < .7 ? fresh : open);
  }
  const alive = () => foes.list.filter(f => f.alive() || f.state === 'lurk').length;

  // a wave: n Sentinels, at most `max` in the ship at once, the next one coming a few seconds after there's room
  async function wave(n, max, gap = [2.5, 4.5]){
    let sent = 0;
    while (sent < n && !G.over){
      if (alive() < max){ const b = freeBreach(); if (b){ sent++; spawn(b); await wait(rand(...gap)); continue; } }
      await wait(.3);
    }
    while (!G.over && foes.list.some(f => f.alive() || f.state === 'lurk' || f.state === 'dying')) await wait(.3);
  }

  /* ---------- the EMP ---------- */
  async function fireEMP(){
    if (G.over || G.emp < 1 || G.empBusy || G.finale) return;
    G.empBusy = true; G.empFired = true;
    narrate('EMP firing.'); say('empFire', {hold:2});
    ship.emp.throw();
    // the charge-up: the coils go white-blue from the bottom up and the light climbs the column
    const t0 = G.t;
    while (G.t - t0 < 1.6){
      const k = (G.t - t0) / 1.6;
      ship.emp.coils.forEach((c, i) => c.material.emissiveIntensity = 2 + 10 * clamp(k * 6 - i, 0, 1));
      ship.emp.light.intensity = 40 * k; post.U.uFlash.value = reduce ? k * .12 : k * .18; post.U.uFlashCol.value.setRGB(.6, .8, 1);
      shake(.02);
      await wait(0);
    }
    // the pulse: a white-blue flash, rings running out, every Sentinel in reach drops
    post.U.uFlash.value = reduce ? .55 : 1; ring.fire(ship.emp.group.position.clone().add(new THREE.Vector3(0, 1.6, 0)), G.t);
    ship.flash.position.set(0, 2, 1); ship.flash.intensity = 120;
    foes.list.forEach(f => { if (f.alive()){ const h = f.head(new THREE.Vector3()); sparks.emit(h, new THREE.Vector3(0, .3, 0), 50, {speed:4, spread:1, life:1, kind:1}); f.blast(); G.kills++; } });
    shake(1.4); G.emp = 0;
    narrate('EMP fired. Every Sentinel in the ship is down. Ship power is out.');
    // and, as it always does, it takes the ship with it
    await wait(.15);
    ship.st.power = 0; ship.st.klaxon = false; ship.st.emergency = 0; ship.emp.light.intensity = 0;
    ship.emp.coils.forEach(c => c.material.emissiveIntensity = 0);
    // only their eyes, outside
    lurkers(2);
    await wait(.6); say('dark', {hold:2.6});
    await wait(reduce ? 4.5 : 3.6);
    // emergency power stutters back
    narrate('Emergency power coming back.');
    for (let i = 0; i < (reduce ? 1 : 5); i++){ ship.st.emergency = 1; ship.st.power = .25; await wait(rand(.08, .2)); ship.st.emergency = 0; ship.st.power = 0; await wait(rand(.1, .3)); }
    ship.st.emergency = 1; ship.st.power = .7; ship.st.klaxon = true;
    ship.tubes.sectors.forEach((s, i) => ship.setSector(i, i === 3 ? 'on' : 'off'));
    foes.list.forEach(f => { if (f.state === 'lurk') f.hide(); });
    ship.emp.reset();
    G.empBusy = false;
    say('power', {hold:2.6});
  }
  // a couple of Sentinels waiting just outside the portholes and cockpit glass, eyes in the dark
  function lurkers(n){
    const spots = ship.breaches.filter(b => (b.kind === 'port' || b.kind === 'window') && !b.busy);
    for (let i = 0; i < n && spots.length; i++){ const f = freeFoe(); if (!f) break; const b = spots.splice(Math.random() * spots.length | 0, 1)[0]; f.lurk(b); }
  }

  /* ---------- the escape: the pilot's console, one control after another ---------- */
  function press(c){
    if (G.over || !G.steps) return;
    const next = G.steps[G.step];
    if (c !== next){ narrate(`Not yet. The ${next.label} first.`); return; }
    if (c.busy) return;
    c.busy = true; G.step++;
    narrate(`${cap1(c.label)} ${c.id === 'dial' ? 'turned: heading set for the Machine City' : c.id === 'lever' ? 'pushed forward' : c.id === 'guard' ? 'lifted' : c.id === 'button' ? 'pressed' : 'on'}.`);
    c.press().then(() => { c.done = true; G.onStep && G.onStep(c); });
  }
  async function escape(){
    G.phase = 'escape'; G.wave = 4;
    say('escape', {hold:2.6});
    // the dead ones on the deck are left behind as we go forward
    await moveTo('escape', [new THREE.Vector3(-1.9, 1.75, 2.0), new THREE.Vector3(-1.75, 1.7, -2.4)], reduce ? 3.4 : 2.6);
    foes.list.forEach(f => { if (f.state === 'drop') f.hide(); });
    G.steps = ship.controls;   // toggle 1, 2, 3, dial, lever, guard, button
    // Sentinels keep coming, two at most, while you work
    let spawning = true;
    (async () => { await wait(4); while (spawning && !G.over){ if (alive() < 2){ const b = freeBreach(); if (b) spawn(b); } await wait(rand(5.5, 8.5) * (reduce ? 1.3 : 1)); } })();
    const said = {};
    const prompt = () => { const id = G.steps[G.step]?.id; const key = id && id.startsWith('toggle') ? 'toggles' : id; if (key && !said[key]){ said[key] = true; say(key, {hold:2.8}); } };
    prompt();
    await new Promise(res => { G.onStep = c => { if (G.step >= G.steps.length) res(); else prompt(); }; });
    spawning = false;
    if (G.over) return;
    await launch();
  }
  async function launch(){
    G.phase = 'launch'; G.selected = null;
    say('launch', {hold:2.2});
    narrate('Engines firing.');
    // the engines throw off whatever is clinging to the hull
    foes.list.forEach(f => { if (f.alive() || f.state === 'lurk') f.blast(); });
    ship.st.klaxon = false;
    const t0 = G.t;
    while (G.t - t0 < 2.4){ const k = (G.t - t0) / 2.4; shake(.08 + k * .1); post.U.uFlash.value = k * k * (reduce ? .7 : 1); post.U.uFlashCol.value.setRGB(1, .95, .85); ship.st.swing = 3; await wait(0); }
    startFinale();
  }

  /* ---------- the ending: storm, break-out, the Machine City ---------- */
  function startFinale(){
    G.finale = true; G.phase = 'finale'; G.selected = null;
    dom.hud.classList.add('sg-gone'); dom.help.classList.add('sg-gone'); dom.reticle.classList.remove('sg-on');
    post.setScene(finale.scene, finale.camera);
    post.U.uRed.value = 0; post.U.uAb.value = 0;
    post.bloom.strength = .9; post.bloom.threshold = .82;
    G.finaleT = 0;
    if (test.city) finale.jump(kit.city.STORM_END - .3);
    setTimeout(() => say('storm', {hold:2.6}), test.city ? 0 : 900);
  }
  function finaleTick(dt){
    finale.update(dt);
    post.U.uFlash.value *= Math.exp(-3 * dt);
    if (!G.citySaid && finale.st.t > kit.city.BREAK_END - .4){ G.citySaid = true; say('city', {hold:3}); narrate('Through the storm. The Machine City is below: endless spires, lit by pinpoints and ember glows.'); }
    if (!G.resolved && finale.st.t > kit.city.BREAK_END + 3){ G.resolved = true; endFn('won'); }
  }

  /* ---------- losing ---------- */
  let rain = null, rainCover = 0;
  async function lose(){
    if (G.over) return; G.over = true; G.phase = 'lost';
    dom.reticle.classList.remove('sg-on');
    say('lost', {hold:2});
    narrate('The hull has failed. You were killed.');
    shake(1.5); post.U.uRed.value = 1.4;
    await new Promise(r => setTimeout(r, 900));
    dom.rain.classList.add('sg-on'); rain = fx.codeRain(dom.rain);
    await new Promise(r => setTimeout(r, 1000 + 1500));
    endFn('lost');
  }

  /* ---------- the HUD ---------- */
  const hudLast = {};
  function hud(){
    const p = Math.round(G.integrity), e = Math.floor(G.emp * 100);
    if (hudLast.p !== p){ hudLast.p = p; dom.hullBar.style.transform = `scaleX(${p / 100})`; dom.hullTxt.textContent = p + '%'; dom.hull.classList.toggle('sg-low', p <= 30); }
    if (hudLast.e !== e || hudLast.busy !== G.empBusy){ hudLast.e = e; hudLast.busy = G.empBusy; dom.empBar.style.transform = `scaleX(${e / 100})`; dom.empTxt.textContent = G.empBusy ? 'FIRING' : e >= 100 ? 'READY' : e + '%'; dom.emp.classList.toggle('sg-ready', e >= 100 && !G.empBusy); }
    const w = G.wave > 3 ? 'ESCAPE' : `${Math.max(1, G.wave)} / 3`;
    if (hudLast.w !== w){ hudLast.w = w; dom.wave.textContent = w; dom.waveBox.querySelector('.sg-k').textContent = G.wave > 3 ? 'SET COURSE' : 'WAVE'; }
  }
  // the reticle: brackets round the picked target (keyboard), or the one under the pointer
  function reticle(){
    const t = G.keyMode ? G.selected : G.hover;
    if (!t || G.over || G.finale){ dom.reticle.classList.remove('sg-on'); return; }
    const w = t.world(), v = w.clone().project(camera);
    if (v.z > 1){ dom.reticle.classList.remove('sg-on'); return; }
    const d = camera.position.distanceTo(w), px = innerHeight / (2 * Math.tan(camera.fov * Math.PI / 360)) * t.radius / d;
    const s = clamp(px * 2, 54, innerHeight * .5);
    dom.reticle.style.transform = `translate(${(v.x + 1) / 2 * innerWidth - s / 2}px, ${(1 - v.y) / 2 * innerHeight - s / 2}px)`;
    dom.reticle.style.width = dom.reticle.style.height = s + 'px';
    dom.retLabel.textContent = t.label();
    dom.reticle.classList.add('sg-on'); dom.reticle.classList.toggle('sg-ctl', t.kind === 'ctl');
    dom.reticle.classList.toggle('sg-warn', t.kind === 'foe' && (t.f.state === 'windup' || t.f.state === 'lunge'));
  }

  /* ---------- every frame ---------- */
  const eyeV = new THREE.Vector3();
  function tick(dt){
    G.t += dt;
    for (let i = timers.length - 1; i >= 0; i--) if (timers[i].at <= G.t){ const r = timers[i].r; timers.splice(i, 1); r(); }
    if (G.finale){ finaleTick(dt); return; }
    // EMP charge: slowly by itself, faster with kills; the operator says when it's ready
    if (!G.empBusy && G.phase !== 'escape' && G.phase !== 'launch' && !G.empFired) G.emp = Math.min(1, G.emp + dt * .006);
    if (G.emp >= 1 && !G.empReady && !G.empBusy){ G.empReady = true; say('empReady', {hold:2.8}); narrate('EMP charged. Press E to fire it.'); }
    if (G.emp < 1) G.empReady = false;
    ship.emp.charge(G.empBusy ? 1 : G.emp, G.t);
    // attacks: each Sentinel winds up on its own timer
    for (const f of foes.list){
      if (f.state === 'hover' && f.nextAttack && G.t > f.nextAttack && !G.over){ if (f.windup()){ narrate('A Sentinel is about to strike.'); attackTimer(f, false); } }
      if (f.state === 'stunned' && f.nextAttack - G.t < 1.5) f.nextAttack = G.t + 1.5;   // a hit buys you time
    }
    foes.update(dt, G.t, camera);
    // the two eye lights go to the Sentinels nearest you
    const lit = foes.list.filter(f => f.state !== 'off' && f.eyeOut > .05).sort((a, b) => a.pos.distanceToSquared(camera.position) - b.pos.distanceToSquared(camera.position));
    ship.eyes.forEach((L, i) => { const f = lit[i]; if (!f){ L.intensity = 0; return; } f.head(eyeV); L.position.copy(eyeV).addScaledVector(tmp2.subVectors(camera.position, eyeV).normalize(), 1.1); L.intensity = 1.6 * f.eyeOut * (f.state === 'lurk' ? .5 : 1); });
    // sparks rain from torn cables round every open tear; a burst pipe vents steam once the deck is hurt
    for (const b of ship.breaches) if (b.state >= 2 && b.kind === 'hull' && Math.random() < dt * 2.2) sparks.emit(b.at.clone().add(new THREE.Vector3(rand(-.4, .4), rand(-.3, .2), rand(-.4, .4))).addScaledVector(b.n, .15), new THREE.Vector3(0, -.2, 0), 6, {speed:1.2, spread:.4, life:1.1});
    if (G.vent !== undefined && G.stance === 'fight'){ G.vent -= dt; if (G.vent <= 0){ const v = ship.steamAt[0]; steam.emit(v.at, v.dir, 2, {speed:1.6, spread:.25, life:2.4, s0:.15, s1:1.1, a:.22}); G.vent = .12; } }
    ship.update(dt, G.t);
    ship.flash.intensity *= Math.exp(-14 * dt);
    ring.update(G.t);
    post.U.uRed.value *= Math.exp(-2.4 * dt); post.U.uAb.value *= Math.exp(-4 * dt);
    if (!G.empBusy && G.phase !== 'launch') post.U.uFlash.value *= Math.exp(-(reduce ? 2 : 4) * dt);
    // a selection that died moves on to the next target
    if (G.keyMode && G.selected && G.selected.kind === 'foe' && !G.selected.f.alive()){ const l = targets(); G.selected = l[0] || null; }
    if (G.keyMode && G.selected && G.selected.kind === 'ctl' && (G.selected.c.done || G.selected.c.busy)){ const l = targets(); G.selected = l.find(t => t.kind === 'ctl') || l[0] || null; if (G.selected) narrate(G.selected.label()); }
    if (G.hover && G.hover.kind === 'foe' && !G.hover.f.alive()) G.hover = null;
    // the control that's next pulses green; the EMP switch pulses blue when it's ready
    if (G.steps) G.steps.forEach((c, i) => c.glow.forEach(m => m.emissiveIntensity = i === G.step && !c.busy ? (reduce ? .9 : .6 + .55 * Math.sin(G.t * 6)) : 0));
    ship.emp.glow.forEach(m => m.emissiveIntensity = G.emp >= 1 && !G.empBusy ? (reduce ? 1 : .7 + .6 * Math.sin(G.t * 6)) : 0);
  }
  let nF = 0;
  function frame(now){
    raf = requestAnimationFrame(frame);
    if (nF++ < 12) mark('frame' + nF);
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (!G.paused) tick(dt);
    if (!G.finale){
      placeCamera(G.paused ? 0 : dt);
      bolts.update(G.paused ? 0 : dt, camera); sparks.update(G.paused ? 0 : dt); steam.update(G.paused ? 0 : dt); flares.update(G.paused ? 0 : dt); dust.update(G.t);
      dust.mesh.material.uniforms.uPower.value = Math.max(ship.st.power, ship.st.emergency * .4);
    }
    if (G.noPost) renderer.render(scene, camera); else post.draw(G.t);
    if (rain){ rainCover = Math.min(1, rainCover + dt * 1.2); rain(dt, .16 + rainCover * .5); dom.rain.style.opacity = Math.min(1, rainCover * 1.6); }
    hud(); reticle();
  }

  /* ---------- input ---------- */
  function onKey(e){
    if (!dom.root.isConnected) return;
    e.stopPropagation();
    if (G.paused){
      if (e.key === 'y' || e.key === 'Y'){ e.preventDefault(); endFn('aborted'); }
      else if (['n', 'N', 'Escape', 'Enter', ' '].includes(e.key)){ e.preventDefault(); closeConfirm(); }
      else if (e.key === 'Tab') e.preventDefault();
      return;
    }
    switch (e.key){
      case 'Escape': openConfirm(); break;
      case 'Tab': cycle(e.shiftKey ? -1 : 1); break;
      case 'ArrowRight': case 'ArrowDown': cycle(1); break;
      case 'ArrowLeft': case 'ArrowUp': cycle(-1); break;
      case 'Enter': case ' ': G.keyMode = true; activate(G.selected); break;
      case 'e': case 'E': fireEMP(); break;
      default: return;
    }
    e.preventDefault();
  }
  function openConfirm(){ if (G.over || G.finale) return; G.paused = true; dom.confirm.hidden = false; dom.confirm.tabIndex = -1; dom.confirm.focus({preventScroll:true}); narrate('Paused. Abandon the ship? Press Y to abandon, N to keep fighting.'); }
  function closeConfirm(){ G.paused = false; dom.confirm.hidden = true; dom.root.focus({preventScroll:true}); narrate('Back to the fight.'); last = performance.now(); }
  function onMove(e){
    cam.mx = clamp(e.clientX / innerWidth * 2 - 1, -1, 1); cam.my = clamp(e.clientY / innerHeight * 2 - 1, -1, 1);
    if (e.pointerType === 'mouse'){ G.keyMode = false; G.hover = pickAt(e.clientX, e.clientY); dom.root.classList.toggle('sg-aim', !!G.hover); }
  }
  function onDown(e){
    if (G.paused || G.over || G.finale) return;
    if (e.target.closest('.sg-emp')){ fireEMP(); e.preventDefault(); return; }
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.preventDefault(); dom.root.focus({preventScroll:true});
    const t = pickAt(e.clientX, e.clientY);
    if (t){ if (e.pointerType !== 'mouse') G.hover = t; activate(t); } else if (G.phase !== 'launch') fireAt(e.clientX, e.clientY);
  }
  const block = e => e.preventDefault();
  const onResize = () => size();
  const onBlurFocus = e => { if (dom.root.isConnected && !dom.root.contains(e.target) && run && run.state === 'running') dom.root.focus({preventScroll:true}); };
  const lost = e => { e.preventDefault(); };
  function attachInput(){
    addEventListener('keydown', onKey, true); addEventListener('resize', onResize); document.addEventListener('focusin', onBlurFocus);
    dom.root.addEventListener('pointermove', onMove); dom.root.addEventListener('pointerdown', onDown);
    dom.root.addEventListener('wheel', block, {passive:false}); dom.root.addEventListener('contextmenu', block); dom.root.addEventListener('touchmove', block, {passive:false});
    dom.canvas.addEventListener('webglcontextlost', lost);
  }
  function detachInput(){
    removeEventListener('keydown', onKey, true); document.removeEventListener('focusin', onBlurFocus);
    dom.root.removeEventListener('pointermove', onMove); dom.root.removeEventListener('pointerdown', onDown);
    dom.root.removeEventListener('wheel', block); dom.root.removeEventListener('contextmenu', block); dom.root.removeEventListener('touchmove', block);
    dom.root.classList.add('sg-passive'); dom.root.setAttribute('aria-hidden', 'true');
  }

  /* ---------- the script ---------- */
  async function script(){
    if (test.city){ startFinale(); return; }
    ship.st.klaxon = true;
    ship.setSector(1, 'flicker');
    if (test.win){
      // straight to the escape: the EMP already spent, emergency power on
      G.empFired = true; ship.st.power = .7; ship.st.emergency = 1; ship.tubes.sectors.forEach((s, i) => ship.setSector(i, i === 3 ? 'on' : 'off'));
      await wait(.5); return escape();
    }
    // arrival: mid-alarm, eyes at the portholes, the operator's voice
    lurkers(1);
    G.wave = 1;
    await say('wake', {hold:2.6});
    say('how', {hold:3.6});
    foes.list.forEach(f => { if (f.state === 'lurk') f.hide(); });
    await wait(1.2);
    say('wave1', {hold:2.4});
    await wave(2, 2, [3, 4.5]);
    if (G.over) return;
    G.wave = 2; ship.setSector(0, 'dying'); setTimeout(() => ship.setSector(0, 'off'), 1200); ship.st.emergency = .6;
    say('wave2', {hold:2.6}); await wait(1.5);
    await wave(4, 3, [2.5, 4]);
    if (G.over) return;
    G.wave = 3; ship.setSector(1, 'off'); ship.setSector(2, 'flicker'); ship.st.emergency = 1;
    say('wave3', {hold:2.4}); await wait(1);
    // the swarm: four in the ship, more behind them, until the EMP clears them
    if (!G.empFired || G.emp < 1){ G.emp = 1; G.empReady = true; }
    let swarm = true;
    (async () => { while (swarm && !G.over){ if (alive() < 4){ const b = freeBreach(); if (b) spawn(b); } await wait(rand(1.6, 2.8)); } })();
    await wait(4); if (!G.empBusy) say('empForce', {hold:3});
    while (!G.empFired || G.empBusy){ if (G.over) return; await wait(.3); if (!G.empFired && (G.nag += .3) > 14){ G.nag = 0; say('empNag', {hold:2}); } }
    swarm = false;
    await wait(1.5);
    if (G.over) return;
    await escape();
  }

  /* ---------- lifecycle ---------- */
  function teardown(){
    cancelAnimationFrame(raf); clearTimeout(capTimer);
    detachInput(); removeEventListener('resize', onResize);
    dom.canvas.removeEventListener('webglcontextlost', lost);
    timers.length = 0;
    fx.disposeTree(scene); fx.disposeTree(finale.scene);
    [bolts, sparks, steam, flares, dust, foes, ring, finale, ship].forEach(o => o.dispose && o.dispose());
    post.dispose(); env.dispose();
    Object.values(tex).forEach(t => t.dispose());
    renderer.dispose(); renderer.forceContextLoss();
  }
  return {
    begin(end){
      endFn = end;
      attachInput();
      dom.load.remove();
      if (test.lose) G.integrity = 9;
      last = performance.now(); raf = requestAnimationFrame(frame);
      script().catch(e => console.error('siege:', e));
    },
    teardown, detachInput,
    _debug:{G, ship, foes, camera, finale, post, renderer, scene, dust, THREE, bolts, fireEMP, fire, press, targets, spawn, cam, STANCE},
  };
}

// the reflections: a dark hull, cold strips of tube light up high, a smear of screen green
function darkEnvironment(THREE, renderer){
  const env = new THREE.Scene(), geo = new THREE.SphereGeometry(10, 32, 16), col = [];
  const top = new THREE.Color(0x10161c), mid = new THREE.Color(0x05070a), low = new THREE.Color(0x020202);
  for (let i = 0; i < geo.attributes.position.count; i++){ const y = geo.attributes.position.getY(i) / 10; const c = y > 0 ? mid.clone().lerp(top, y) : mid.clone().lerp(low, -y); col.push(c.r, c.g, c.b); }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  env.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({vertexColors:true, side:THREE.BackSide})));
  const strip = (x, z, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(4, .25), new THREE.MeshBasicMaterial({color:new THREE.Color(3, 3.3, 3.6), side:THREE.DoubleSide})); m.position.set(x, 6, z); m.rotation.set(Math.PI / 2, 0, ry); env.add(m); };
  strip(-3, 1, .4); strip(3, -2, -.3); strip(0, -6, 1.5);
  const g = new THREE.Mesh(new THREE.PlaneGeometry(3, 2), new THREE.MeshBasicMaterial({color:new THREE.Color(.1, .9, .3), side:THREE.DoubleSide})); g.position.set(0, 1, -8); env.add(g);
  const pm = new THREE.PMREMGenerator(renderer), t = pm.fromScene(env, .03).texture;
  pm.dispose(); geo.dispose(); env.traverse(o => { if (o.material) o.material.dispose(); if (o.geometry) o.geometry.dispose(); });
  return t;
}

// the EMP's rings: three bright bands running out from the coils
function empRing(THREE){
  const mat = new THREE.ShaderMaterial({uniforms:{uK:{value:-1}},
    vertexShader:'varying vec3 vN, vV; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader:'uniform float uK; varying vec3 vN, vV; void main(){ if (uK < 0.0 || uK > 1.0) discard; float f = pow(1.0 - abs(dot(vN, vV)), 2.5); gl_FragColor = vec4(vec3(.6, .85, 1.0) * f * (1.0 - uK) * 6.0, 1.0); }',
    blending:THREE.AdditiveBlending, transparent:true, depthWrite:false, side:THREE.DoubleSide, toneMapped:false});
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), mat); mesh.visible = false; mesh.renderOrder = 7; mesh.frustumCulled = false;
  let t0 = -9;
  return {mesh,
    fire(at, t){ mesh.position.copy(at); t0 = t; mesh.visible = true; },
    update(t){ const k = (t - t0) / .9; mat.uniforms.uK.value = k; mesh.visible = k >= 0 && k <= 1; mesh.scale.setScalar(.3 + k * 14); },
    dispose(){ mesh.geometry.dispose(); mat.dispose(); }};
}

window.SIEGE = {preload, start, release, get _debug(){ return run && run.game && run.game._debug; }};   // _debug is for the test harness
