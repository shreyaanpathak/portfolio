/* THE SIEGE OF THE LAST CITY: the game. Smith is in everything, the machines have found the dock, and the Last City
   needs every ship that can fly. You're in the Nebuchadnezzar's pilot seat, low in the dock (siege/zion.js), with the
   dock's defenders fighting round you (siege/fleet.js). The Sentinels pour in through the opening at the top of the
   dome, the only way out, and they plug it: clear enough of them and the way opens; fly out through it to escape.
   They're weaker here than on the page: one hit each. Your hull takes their lunges; the EMP (Space, once charged by
   kills) drops every one near you. Escape: you break out toward the Machine City ('won'). Hull gone: the screen fills
   with code and you're back in the Last City to try again ('lost'). Escape key: abandon ('aborted').
     window.SIEGE = {preload(), start({name}) -> Promise<'won' | 'lost' | 'aborted' | 'skipped'>, release()}
   Desktop only: on a phone or a small screen, or without WebGL, there's a message, the crew gets you out, and it
   resolves 'skipped'.
   Credits: Sentinel by DuduOliveira (CC BY 4.0); the APU, the emplacements, the gunships, the dropships and the cockpit
   from Sketchfab (main/models/manifest.json, CC BY 4.0); textures from ambientCG and Poly Haven (CC0). */
import {R, HOLE} from './zion.js';

const CDN = 'https://cdn.jsdelivr.net/npm/three@0.169.0/';
const BASE = new URL('../../', import.meta.url).href;   // main/
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = ms => new Promise(r => setTimeout(r, ms));
const LINES = {
  start:['{n}, you have the helm. the swarm is coming in through the top.', 'that hole is the only way out. clear it and get us through.'],
  how:['steer with the pointer. hold the button to fire. W for thrust. space for the EMP when it’s charged.'],
  emp:['EMP charged. space, {n}. it takes them all down near us.'],
  half:['the defenders are holding. keep thinning them out.'],
  open:['that’s the opening. it’s clear. GO. GO.'],
  low:['hull’s breaking up. get us out of here.'],
  plugged:['the opening’s still full of them. clear it first.'],
};
let kit = null;

function css(){ const href = new URL('./hud.css', import.meta.url).href; if (![...document.styleSheets].some(s => s.href === href)){ const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href; document.head.appendChild(l); } }
async function preload(){
  css();
  return kit ??= (async () => {
    const THREE = await import('three');
    const [{GLTFLoader}, {DRACOLoader}, zion, fleet, pilot, foes, fx, use] = await Promise.all([
      import('three/addons/loaders/GLTFLoader.js'), import('three/addons/loaders/DRACOLoader.js'),
      import('./zion.js'), import('./fleet.js'), import('./pilot.js'), import('../siege-foes.js'), import('../siege-fx.js'), import('../../models/use.js')]);
    const draco = new DRACOLoader().setDecoderPath(CDN + 'examples/jsm/libs/draco/gltf/');
    const tl = new THREE.TextureLoader();
    const [gltf, s2, s4, s6, cockpit] = await Promise.all([new GLTFLoader().setDRACOLoader(draco).loadAsync(BASE + 'models/sentinel-far.glb'),
      ...['spark-2', 'spark-4', 'spark-6'].map(n => tl.loadAsync(BASE + 'textures/fx/' + n + '.webp')), use.model('cockpit')]);
    return {THREE, zion, fleet, pilot, foes, fx, use, gltf, sparks:[s2, s4, s6], cockpit};
  })().catch(e => { kit = null; throw e; });
}

const desktop = () => matchMedia('(min-width: 1000px) and (pointer: fine)').matches;
const webgl = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch (e) { return false; } };

async function start({name = 'stranger'} = {}){
  css();
  // a phone, or a machine that can't draw the dock: the crew flies you out, and the story goes on
  const small = !desktop();
  if (small || !webgl()){
    const m = document.createElement('div'); m.className = 'sg-phone'; m.setAttribute('role', 'alert');
    m.innerHTML = `<b>THE SIEGE</b><p>${small ? 'The machines are in the dock. Flying out of it takes a bigger screen and a mouse.' : 'The machines are in the dock, and this machine can’t draw it (no WebGL).'}</p><p class="sm">The crew got you out, ${name}. This time.</p>`;
    document.body.appendChild(m); requestAnimationFrame(() => m.classList.add('on'));
    await wait(5200); m.classList.remove('on'); await wait(600); m.remove();
    return 'skipped';
  }
  const K = await preload(), THREE = K.THREE, {makeFoes} = K.foes, FX = K.fx;
  // the overlay: the game's canvas and its HUD
  const root = document.createElement('div'); root.className = 'sg'; root.setAttribute('role', 'application'); root.setAttribute('aria-label', 'The siege of the Last City');
  root.innerHTML = `<canvas class="sg-cv"></canvas><canvas class="sg-rain"></canvas>
    <div class="sg-hud">
      <div class="sg-top"><span class="sg-title">NEBUCHADNEZZAR · HELM</span><span class="sg-kills">0 down</span></div>
      <div class="sg-bars"><label>HULL<i class="sg-hull"><s></s></i></label><label>EMP<i class="sg-emp"><s></s></i></label></div>
      <div class="sg-exit"><b>EXIT</b><span>· · ·</span></div>
      <i class="sg-arrow"></i>
      <div class="sg-cross"><i></i><i></i><i></i><i></i></div>
      <div class="sg-say" role="status" aria-live="polite"></div>
      <div class="sg-help">pointer: steer · hold click: fire · W: thrust · S: slow · space: EMP · esc: abandon</div>
      <i class="sg-hit"></i>
    </div>`;
  document.body.appendChild(root);
  document.documentElement.classList.add('sg-on');
  const cv = root.querySelector('.sg-cv'), $ = s => root.querySelector(s);
  const renderer = new THREE.WebGLRenderer({canvas:cv, antialias:false, powerPreference:'high-performance'});
  const W = innerWidth, H = innerHeight; renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x1c2530); scene.fog = new THREE.FogExp2(0x24303c, .0034);
  const Z = K.zion.buildZion(THREE, {reduce}); scene.add(Z.group);
  const P = K.pilot.buildPilot(THREE, {cockpit:K.cockpit}); scene.add(P.ship);
  // low in the dock, looking up at the opening: the swarm pours in through it in front of you (lookAt aims the ship's
  // +z; it flies down its -z)
  P.ship.position.set(0, 26, 150); P.ship.lookAt(0, 150, 0); P.ship.rotateY(Math.PI);
  P.camera.aspect = W / H; P.camera.updateProjectionMatrix();
  const fleet = await K.fleet.buildFleet(THREE, Z, K.use.model); scene.add(fleet.group);
  const sparks = FX.makeSparks(1400, 0); scene.add(sparks.mesh);
  const bolts = FX.makeBolts(24, 0x9fd0ff); scene.add(bolts.mesh);
  const F = makeFoes(K.gltf, K.sparks, scene, {reduce, count:12, size:6, hands:false});
  F.list.forEach(f => { f.max = 1; f.enterMs = 1600; });   // weaker here: one hit; through the opening and straight at you
  const post = FX.makePost(renderer, scene, P.camera, W, H);
  post.bloom.strength = .85;

  // ---------- state ----------
  const S = {t:0, kills:0, mine:0, emp:0, hull:1, bump:0, open:false, over:null, spawned:0, nextSpawn:2.5, said:new Set(), hitFlash:0, flash:0, firing:false, fireT:0};
  const OPEN_AT = 14, EMP_AT = 6, FOES_MAX = 10;
  const input = {mx:0, my:0, boost:false, slow:false};
  const camPos = new THREE.Vector3(), camProxy = {position:camPos};
  const want = new THREE.Vector3(), shipWas = new THREE.Vector3(), shipStep = new THREE.Vector3(), ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), muz = [new THREE.Vector3(), new THREE.Vector3()], tmp = new THREE.Vector3(), fwd = new THREE.Vector3();
  const breach = {at:Z.top.clone().add(new THREE.Vector3(0, 6, 0)), n:new THREE.Vector3(0, -1, 0)};
  const say = (key, extra) => { if (S.said.has(key) && !extra) return; S.said.add(key); const box = $('.sg-say'); const lines = LINES[key].map(l => l.replace('{n}', name)); (async () => { for (const l of lines){ box.textContent = ''; box.classList.add('on'); for (let i = 1; i <= l.length; i++){ box.textContent = l.slice(0, i); await wait(18); } await wait(2600); } box.classList.remove('on'); })(); };

  // ---------- input ----------
  const onMove = e => { input.mx = Math.max(-1, Math.min(1, (e.clientX / innerWidth) * 2 - 1)); input.my = Math.max(-1, Math.min(1, (e.clientY / innerHeight) * 2 - 1)); $('.sg-cross').style.transform = `translate(${e.clientX}px,${e.clientY}px)`; };
  const onDown = e => { if (e.button === 0){ S.firing = true; e.preventDefault(); } };
  const onUp = e => { if (e.button === 0) S.firing = false; };
  const onKey = (e, down) => {
    const k = e.key.toLowerCase();
    if (k === 'w' || k === 'shift' || k === 'arrowup') input.boost = down;
    if (k === 's' || k === 'arrowdown') input.slow = down;
    if (down && (k === ' ' || k === 'e')){ e.preventDefault(); empFire(); }
    if (down && k === 'escape'){ e.preventDefault(); S.over = S.over || 'aborted'; }
  };
  const kd = e => onKey(e, true), ku = e => onKey(e, false);
  root.addEventListener('pointermove', onMove); root.addEventListener('pointerdown', onDown); addEventListener('pointerup', onUp);
  addEventListener('keydown', kd, true); addEventListener('keyup', ku, true);
  root.addEventListener('contextmenu', e => e.preventDefault());

  // ---------- the Sentinels ----------
  const targets = F.list.map(f => ({f, pos:new THREE.Vector3(), get alive(){ return f.alive(); }}));
  function spawn(){
    const f = F.list.find(x => x.state === 'off'); if (!f) return;
    // in through the opening, then to a place round you to hunt from
    const hover = ahead(S.spawned, new THREE.Vector3());
    f.enter(breach, hover); f.hp = 1; S.spawned++;
    f.onStrike = () => { damage(.075); };
  }
  // where the i-th one hunts from: out in front of the ship, spread across the view, weaving, so you see them coming
  // at you (a few hang wide, at the edges, to keep you turning)
  const right = new THREE.Vector3(), upV = new THREE.Vector3(0, 1, 0);
  function ahead(i, out){
    P.forward(fwd); right.crossVectors(fwd, upV).normalize();
    const wide = i % 4 === 3, t = S.t, d = 24 + 10 * Math.sin(t * .35 + i * 1.7), x = (wide ? 1.6 : 1) * 16 * Math.sin(t * .42 + i * 2.3), y = 3 + 7 * Math.sin(t * .6 + i * 1.1);
    return out.copy(P.ship.position).addScaledVector(fwd, d).addScaledVector(right, x).addScaledVector(upV, y);
  }
  function kill(f, at){
    if (!f.alive()) return;
    if (f.struck(at) === 'dead'){
      S.kills++; S.emp = Math.min(1, S.emp + 1 / EMP_AT); $('.sg-kills').textContent = S.kills + ' down';
      sparks.emit(f.head(tmp), new THREE.Vector3(0, 1, 0), 60, {speed:9, spread:1, life:1.2, kind:1});
      if (S.emp >= 1) say('emp');
      if (S.kills === 7) say('half');
      if (!S.open && S.kills >= OPEN_AT){ S.open = true; say('open', true); root.classList.add('open'); }
    }
  }
  function empFire(){
    if (S.emp < 1 || S.over) return;
    S.emp = 0; S.flash = 1;
    F.list.forEach(f => { if (f.alive() && f.head(tmp).distanceTo(P.ship.position) < 90){ f.blast(); S.kills++; } });
    $('.sg-kills').textContent = S.kills + ' down';
    for (let k = 0; k < 10; k++) bolts.add(P.ship.position.clone().add(new THREE.Vector3(0, -2, -6)), P.ship.position.clone().add(new THREE.Vector3((Math.random() - .5) * 80, (Math.random() - .5) * 60, (Math.random() - .5) * 80)), {width:.2, life:.35, branches:3});
    if (!S.open && S.kills >= OPEN_AT){ S.open = true; say('open', true); root.classList.add('open'); }
  }
  function damage(k){
    if (S.over) return;
    S.hull = Math.max(0, S.hull - k); S.hitFlash = 1; P.st.shake = 1;
    root.classList.add('hit'); setTimeout(() => root.classList.remove('hit'), 160);
    if (S.hull < .35) say('low');
    if (S.hull <= 0) S.over = 'lost';
  }
  function shoot(){
    P.guns(muz);
    ndc.set(input.mx, -input.my); ray.setFromCamera(ndc, P.camera);
    let hitF = null, hd = 400;
    F.list.forEach(f => { if (!f.alive()) return; const h = ray.intersectObject(f.proxy, false)[0]; if (h && h.distance < hd){ hd = h.distance; hitF = f; } });
    const end = ray.ray.at(hitF ? hd : 260, new THREE.Vector3());
    const g = muz[S.fireT % 2]; S.fireT++;
    bolts.add(g, end, {width:.06, life:.12, rough:.14, branches:1});
    if (hitF){ const was = S.kills; kill(hitF, end); if (S.kills > was) S.mine++; }
  }

  window.__siege = {S, P, F, Z, input, empFire, kill, THREE, renderer, fleet, post, get res(){ return RES; }};   // for the tests
  // ---------- the loop ----------
  say('start'); setTimeout(() => say('how'), 6500);
  let last = performance.now(), fireCD = 0;
  // dynamic resolution: on a laptop's integrated graphics, draw fewer pixels rather than drop frames
  const RES = {scale:1, avg:1 / 60, slow:0, fast:0};
  const resize = k => { RES.scale = k; const w = Math.round(W * k), h = Math.round(H * k); renderer.setSize(w, h, false); post.setSize(w, h); };
  const pace = dt => {
    RES.avg += (dt - RES.avg) * .05;
    RES.slow = RES.avg > 1 / 42 ? RES.slow + dt : 0; RES.fast = RES.avg < 1 / 58 ? RES.fast + dt : 0;
    if (RES.slow > 1.2 && RES.scale > .6){ resize(Math.max(.6, RES.scale - .15)); RES.slow = 0; RES.avg = 1 / 50; }
    else if (RES.fast > 4 && RES.scale < 1){ resize(Math.min(1, RES.scale + .1)); RES.fast = 0; }
  };
  const result = await new Promise(resolve => {
    function frame(now){
      const dt = Math.min(.05, (now - last) / 1000); last = now; S.t += dt;
      if (S.over){ resolve(S.over); return; }
      pace(dt);
      shipWas.copy(P.ship.position);
      P.update(dt, input);
      shipStep.subVectors(P.ship.position, shipWas);
      // the dome holds you in; the opening is full of them until it's cleared
      // (a scrape costs hull once, then not again for a moment: grinding along the wall isn't instant death)
      S.bump = Math.max(0, S.bump - dt);
      const hit = Z.collide(P.ship.position, 5);
      if (hit > .5 && !S.bump){ damage(Math.min(.06, .02 + hit * .01)); S.bump = .6; }
      const hr = Math.hypot(P.ship.position.x, P.ship.position.z), nearTop = P.ship.position.y > Z.top.y - 18;
      if (nearTop && hr < HOLE + 6 && !S.open){ P.ship.position.y = Z.top.y - 18; if (!S.bump){ damage(.04); S.bump = .8; } say('plugged'); }
      if (S.open && P.ship.position.y > Z.top.y + 8 && hr < HOLE){ S.over = 'won'; }
      P.camera.getWorldPosition(camPos);
      // waves: they keep coming through the top
      S.nextSpawn -= dt;
      const alive = F.list.filter(f => f.alive()).length;
      if (S.nextSpawn <= 0 && alive < FOES_MAX){ spawn(); S.nextSpawn = S.open ? 3.5 : 1.1 + Math.random() * 1.4; }
      // each one hunts round you, and now and then winds up and comes at you
      let striking = F.list.filter(f => f.state === 'windup' || f.state === 'lunge').length;
      F.list.forEach((f, i) => {
        if (!f.alive()) return;
        const h = f.home || null;
        // once in, they keep pace with you (carried along with the ship, so the chase doesn't leave them trailing
        // behind it) and weave across the view in front
        if (f.state === 'enter'){ if (h) h.lerp(ahead(i, want), Math.min(1, dt * .6)); }
        else if (f.state !== 'dying' && f.state !== 'drop'){ f.pos.add(shipStep); if (h && f.state === 'hover') h.copy(ahead(i, want)); }
        // two at most come at you at once: the rest keep their distance
        if (f.state === 'hover' && striking < 2 && f.head(tmp).distanceTo(camPos) < 45 && Math.random() < dt * .3){ f.windup(); striking++; }
      });
      fireCD -= dt;
      if (S.firing && fireCD <= 0){ fireCD = .11; shoot(); }
      F.update(dt, S.t, camProxy);
      targets.forEach(x => { if (x.f.alive()) x.f.head(x.pos); });
      fleet.update(dt, S.t, targets, (x, at) => kill(x.f, at));
      sparks.update && sparks.update(dt);
      bolts.update(dt, P.camera);
      Z.update(dt, S.t);
      // HUD
      $('.sg-hull s').style.transform = `scaleX(${Math.min(1, S.hull).toFixed(3)})`; $('.sg-emp s').style.transform = `scaleX(${S.emp.toFixed(3)})`; root.classList.toggle('emp-ready', S.emp >= 1);
      const exitAt = Z.top.clone().add(new THREE.Vector3(0, 10, 0)), d = exitAt.distanceTo(P.ship.position);
      $('.sg-exit span').textContent = `${d | 0} m${S.open ? '' : ' · blocked'}`;
      const sp = exitAt.clone().project(P.camera), on = sp.z < 1 && Math.abs(sp.x) < .95 && Math.abs(sp.y) < .95, ar = $('.sg-arrow');
      const ax = on ? (sp.x + 1) / 2 * innerWidth : (Math.max(-.9, Math.min(.9, sp.z < 1 ? sp.x : -sp.x)) + 1) / 2 * innerWidth, ay = on ? (1 - sp.y) / 2 * innerHeight : (1 - Math.max(-.9, Math.min(.9, sp.z < 1 ? sp.y : -sp.y))) / 2 * innerHeight;
      ar.style.transform = `translate(${ax.toFixed(0)}px,${ay.toFixed(0)}px)`; ar.classList.toggle('edge', !on);
      post.U.uRed.value = Math.max(S.hitFlash, S.hull < .35 ? .25 + .15 * Math.sin(S.t * 6) : 0); S.hitFlash = Math.max(0, S.hitFlash - dt * 3);
      post.U.uFlash.value = S.flash; S.flash = Math.max(0, S.flash - dt * 2.5);
      post.draw(S.t);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  });

  // ---------- the end ----------
  root.classList.add('ending');
  if (result === 'lost'){
    const rc = root.querySelector('.sg-rain'), rain = FX.codeRain(rc); rc.classList.add('on');
    const t0 = performance.now();
    await new Promise(res => (function f(now){ const u = (now - t0) / 2600; rain(1 / 60, Math.min(.18, u * .2)); if (u < 1) requestAnimationFrame(f); else res(); })(t0));
  } else if (result === 'won'){
    S.flash = 1; root.classList.add('out');
    const t0 = performance.now();
    await new Promise(res => (function f(now){ const u = (now - t0) / 1600; post.U.uFlash.value = Math.min(1, u * 1.2); post.U.uFlashCol.value.setRGB(.86, .9, 1); P.update(1 / 60, {mx:0, my:-.4, boost:true}); post.draw(S.t += 1 / 60); if (u < 1) requestAnimationFrame(f); else res(); })(t0));
  }
  // tear down
  root.removeEventListener('pointermove', onMove); removeEventListener('pointerup', onUp); removeEventListener('keydown', kd, true); removeEventListener('keyup', ku, true);
  start.cleanup = () => { try { post.dispose(); F.dispose(); FX.disposeTree(scene); renderer.dispose(); } catch (e) {} root.remove(); document.documentElement.classList.remove('sg-on'); };
  if (result !== 'won') start.cleanup();
  return result;
}
// after 'won': the white of the break-out fades and everything is freed
async function release(){ const r = document.querySelector('.sg'); if (r){ r.classList.add('gone'); await wait(500); } if (start.cleanup) start.cleanup(); start.cleanup = null; }

window.SIEGE = {preload, start, release};
export {preload, start, release};
