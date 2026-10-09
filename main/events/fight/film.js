/* THE FIGHT, the film: the last fight of the trilogy, you against him in the rain, chapter by chapter (the spec's eleven
   beats). It runs full screen over the Agent Smith world, in the street from the world behind the page
   (themes/smith/street.js), first person while you fight and third-person shots for the set pieces (cine.js).
     you         your body, your controls (you.js, controls.js)
     him         his body (him.js) and his side of it (smith-ai.js)
     the combat  combat.js keeps the clock and says what lands; this draws what it says: water off every blow, a ring
                 of code through the rain, the view knocked, the glass cracking, the lightning
     chapters    async functions (chapters/*.js), each its own checkpoint: lose one (your health gone) and one plain
                 line and a "Try again" button start it again, both of you whole
   window.FIGHT = {start({name, from}) -> Promise<'won' | 'aborted'>, release()}. Escape, then Escape again, abandons it
   (it waits for you next time). window.__film: the director's state, for the tests.
   Without WebGL there's no street: his words, the button, and the burn of the page itself. */
import * as THREE from 'three';
import {makePost} from './post.js';
import {makeHUD} from './hud.js';
import {makeFX} from './fx.js';
import {loadMoves} from './moves.js';
import {makeCombat, RULES} from './combat.js';
import {makeAutoBlock} from './blocks.js';
import {makeTrace} from './trace.js';
import {store} from '../../matrix/visitor.js';
import {mainHit} from './moves.js';
import {makeYou} from './you.js';
import {makeHim} from './him.js';
import {makeSmithAI} from './smith-ai.js';
import {makeControls} from './controls.js';
import {makeCine} from './cine.js';
import {makeCrowd} from './crowd.js';
import {makeBrawl} from './brawl.js';
import {makePole} from './pole.js';
import {makeOrbit} from './orbit.js';
import {CHAPTERS as STREET} from './chapters/street.js';
import {CHAPTERS as AIR} from './chapters/air.js';
import {CHAPTERS as BUILDING} from './chapters/building.js';
import {CHAPTERS as SKY} from './chapters/sky.js';
import {CHAPTERS as CRATER} from './chapters/crater.js';
import {CHAPTERS as END} from './chapters/end.js';

// 1 the walk, 2 the squall, 3 the launch, 4 the air, 5 the building, 6 the second collision, 7 the sky,
// 8 the crater, 9 the counterattack, 10 his rage, 11 the end
const CHAPTERS = [...STREET, ...AIR, ...BUILDING, ...SKY, ...CRATER, ...END];
// checkpoints across visits (browser storage, guarded: it may be unavailable): the furthest chapter begun, and those won
const SAVE = 'fight.v1';
const saved = {
  load(){ try { const v = JSON.parse(localStorage.getItem(SAVE) || 'null') || {}; return {reached:v.reached || 1, won:Array.isArray(v.won) ? v.won : []}; } catch (e){ return {reached:1, won:[]}; } },
  put(v){ try { localStorage.setItem(SAVE, JSON.stringify(v)); } catch (e){} },
};
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const webgl = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch (e) { return false; } };
const STOP = Symbol('stop');
// a chapter cut short (lost, given up, skipped) unwinds by rejecting its waits with STOP; one nobody was awaiting yet
// (a shot begun, to be awaited later) isn't an error
const quiet = e => { if (e.reason === STOP) e.preventDefault(); };
// the glass cracks when you're knocked down or thrown a long way (a set piece's throw), or when one of his big
// wound-up attacks lands because you didn't get out of its way: never for an ordinary blow, you're too strong for that
const THROWN = new Set(['knockdown', 'hammer_thrown']), LONG = new Set(['heavy_hit', 'kick_spin_heel', 'kick_jump_spin', 'kick_jump_front', 'kick_axe', 'cannon_hit', 'ball_slam']);
// what you press that the combat hears (the rest the chapters or the director take)
const ACTS = new Set(['punch', 'kick', 'kick_W', 'kick_S', 'kick_A', 'kick_D', 'kick_C', 'guard_on', 'guard_off', 'dodge_l', 'dodge_r', 'grab', 'jump', 'focus']);
function css(){ const href = new URL('./fight.css', import.meta.url).href; if (![...document.styleSheets].some(s => s.href === href)){ const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href; document.head.appendChild(l); } }

export async function start({name = 'stranger', from} = {}){   // (from: a chapter to start at; left out, the checkpoint's)
  addEventListener('unhandledrejection', quiet);
  css();
  const small = matchMedia('(max-width: 700px), (pointer: coarse)').matches;
  const root = document.createElement('div'); root.className = 'ff'; root.setAttribute('role', 'application'); root.setAttribute('aria-label', 'The fight with Agent Smith.');
  root.innerHTML = `<canvas class="ff-cv"></canvas><canvas class="ff-crack"></canvas><canvas class="ff-burn"></canvas><i class="ff-red"></i><i class="ff-flash"></i>
    <div class="ff-hud"><div class="ff-help" role="status"></div><div class="ff-count" aria-hidden="true"></div><canvas class="ff-dram" role="img"></canvas><div class="ff-say" role="status" aria-live="polite"></div>
    <button type="button" class="ff-let" disabled>Let him in</button></div>
    <div class="fx-bars" aria-hidden="true"><div class="fx-bar you"><span></span><b><i></i></b><b class="fx-focus"><i></i></b></div><div class="fx-bar him"><span>Smith</span><b><i></i></b></div></div>
    <p class="fx-goal" role="status"></p>
    <div class="fx-lost" role="alertdialog" aria-label="You lost this round"><p>He beat you this time.</p><button type="button">Try again</button></div>
    <div class="fx-lost fx-resume" role="dialog" aria-label="Carry on"><p></p><div><button type="button" class="on-carry">Carry on</button> <button type="button" class="on-start">From the start</button></div></div>
    <button type="button" class="fx-skip" aria-label="Skip this part">Skip</button>`;
  document.body.appendChild(root); document.documentElement.classList.add('ff-on');
  requestAnimationFrame(() => root.classList.add('on'));
  const H = makeHUD(root, {reduce});
  // you: the visitor, by the name the site gave them (passed in; or as this browser keeps it; or a stranger)
  const NAME = name !== 'stranger' ? name : ((store.load() || {}).name || 'stranger');
  root.querySelector('.fx-bar.you span').textContent = NAME;
  const $ = s => root.querySelector(s);
  let smithG = null, youG = null;
  if (webgl()){ try { const {model} = await import('../../models/use.js'); [smithG, youG] = await Promise.all([model('smith'), model('you')]); } catch (e){ console.warn('fight: no models', e); } }
  if (!smithG || !youG) return plain(root, H, NAME);

  /* ---------- the street, the post, the crowd ---------- */
  const {createStreet} = await import('../../themes/smith/street.js'), {makeCodeRing} = await import('../../themes/smith/code.js'), {gpu, tip} = await import('../siege/budget.js');
  const ST = createStreet({canvas:$('.ff-cv'), quality:small ? 'low' : 'high', agents:0});
  const {renderer, scene, camera} = ST;
  camera.fov = 70; camera.far = 300; camera.updateProjectionMatrix();
  await Promise.race([ST.ready, new Promise(r => setTimeout(r, 3000))]);
  const post = makePost(THREE, renderer, scene, camera), U = post.U;
  const resize = () => { ST.resize(); post.resize(); };
  addEventListener('resize', resize); resize();
  const FX = makeFX(THREE, scene, {reduce}), rings = makeCodeRing(THREE, scene);
  const Z0 = -26, G = gpu(renderer);
  tip(root, G);   // (on integrated graphics: how to give the browser the faster card, once)
  const crowd = makeCrowd(THREE, scene, smithG, {count:small ? 90 : G.integrated ? 140 : 360, towers:ST.towers, W:14, z0:Z0 + 30, z1:Z0 - 56});

  /* ---------- the two of you, and the fight between you ---------- */
  const moves = await loadMoves(THREE, {smith:smithG, you:youG});
  const events = [], marks = [], ear = [];
  let ai = null, brawl = null, orbit = null, ft = 0, rt = 0;   // (the fight's clock and the real one; see below)
  const combat = makeCombat({THREE, moves, on:(type, e) => { events.push({type, ...e, t:ft}); if (ai) ai.hear(type, e); if (brawl) brawl.hear(type, e); if (orbit) orbit.hear(type, e); react(type, e); ear.slice().forEach(x => x.type === type && x.fn(e)); }});
  const controls = makeControls(root, {touch:small});
  const STREETB = f => { f.pos.x = Math.max(-12.5, Math.min(12.5, f.pos.x)); f.pos.z = Math.max(Z0 - 40, Math.min(Z0 + 32, f.pos.z)); if (f.flying) f.pos.y = Math.max(1, Math.min(40, f.pos.y)); };
  const you = makeYou(THREE, scene, youG, moves, combat, {camera, controls, reduce, bounds:f => ctx.bounds && ctx.bounds(f)});
  you.fighter.autoBlock = makeAutoBlock({moves, chance:RULES.autoBlock});   // most of his ordinary blows, blocked for you (kung fu)
  you.fighter.stepIn = true;   // and your blows step you in to him (freeflow)
  you.fighter.cats = true;     // and a right click is your choice: drive, turn, lift, take him down
  const him = makeHim(THREE, scene, smithG, moves, combat, {look:out => you.eye(out)});
  ai = makeSmithAI({combat, him:him.fighter, you:you.fighter, moves, on:(type, e) => { events.push({type, ...e, t:ft}); if (type === 'tell') tellFX(e); ear.slice().forEach(x => x.type === type && x.fn(e)); }});
  const trace = makeTrace(THREE, scene, {reduce});
  ai.stop();
  you.lock(him.fighter);
  const cine = makeCine(THREE, camera, {reduce, you, controls});
  const pole = makePole(THREE, scene);
  orbit = makeOrbit({combat, a:you.fighter, b:him.fighter});   // (an exchange in the air: the chapters turn it on)   // (the lamp post you tear out of the road in the brawl)
  // the brawl's Smiths (chapter 2's crowd): their bodies, their AIs, the director's turns
  brawl = makeBrawl(THREE, scene, smithG, moves, combat, crowd, {look:out => you.eye(out), you, hp:.05,
    ai:f => makeSmithAI({combat, him:f, you:you.fighter, moves, on:(type, e) => events.push({type, ...e, t:ft})})});

  /* ---------- time: the fight's clock (slowed, for bullet time and the set pieces) and the chapters' waits ---------- */
  let slowK = 1, slowGoal = 1, slowRate = 4, shakeK = 0, pushT = -1;
  const pushC = new THREE.Vector3(), timers = [], tickers = [];
  let token = null, chapter = 0, runs = 0, running = false, result = null, aborted = false, abortFn = null, skipFn = null;
  const alive = t => { if (!t || t.dead) throw STOP; };
  function wait(s, {real = false} = {}){
    const t = token; alive(t);
    return new Promise((resolve, reject) => timers.push({at:(real ? rt : ft) + s, real, resolve, reject, t}));
  }
  async function until(pred, {timeout = Infinity, step = 0} = {}){
    const t = token, end = rt + timeout;
    while (!pred()){ alive(t); if (rt >= end) return false; await new Promise((res, rej) => timers.push({at:rt + step, real:true, resolve:res, reject:rej, t})); }
    alive(t); return true;
  }
  const waiters = [];
  function input(names, {timeout = Infinity} = {}){
    const t = token; alive(t);
    return new Promise((resolve, reject) => { const w = {names:new Set(names), resolve, reject, t}; waiters.push(w);
      if (timeout < Infinity) timers.push({at:rt + timeout, real:true, resolve:() => { const i = waiters.indexOf(w); if (i >= 0){ waiters.splice(i, 1); resolve(null); } }, reject, t}); });
  }

  /* ---------- what you press ---------- */
  function press(a){
    const w = waiters.filter(x => x.names.has(a)); w.forEach(x => { waiters.splice(waiters.indexOf(x), 1); x.resolve(a); });
    if (a === 'abort'){ aborted = true; abortFn && abortFn(); return; }
    if (a === 'skip'){ if (skipFn) skipFn(); return; }
    if (!ctx.free || !running) return;
    const f = you.fighter, focus = combat.clock.focus && combat.clock.focusBy === f;
    if (focus && a === 'kick_hold'){ combat.act(f, 'special_barrage'); controls.hint('barrage'); return; }
    if (focus && a === 'punch_hold'){ combat.act(f, 'special_cannon'); return; }
    if (focus && a === 'both_hold'){ combat.act(f, 'special_ball'); return; }
    if ((a === 'punch_release' || a === 'both_release') && f.special){ combat.act(f, 'special_release'); return; }
    if (a === 'beckon'){ combat.beckon(f); return; }
    if (ACTS.has(a)) combat.act(f, a);
  }
  controls.on(a => press(a));

  /* ---------- what the blows look like ---------- */
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), tmp = V(), up = V(0, 1, 0);
  const towers = ST.towers.children.filter(t => Math.abs(t.position.z - Z0) < 40);
  const shown = {};   // how many times each state's hint has been said
  function crack(){ if (you.mode !== 'fp') return; const r = Math.min(innerWidth, innerHeight) * .3; H.crack(innerWidth / 2 + (Math.random() * 2 - 1) * r, innerHeight / 2 + (Math.random() * 2 - 1) * r * .7); }
  function react(type, e){
    if (type === 'hit'){
      const p = e.point || him.body.chest(V()), k = Math.sqrt(e.force || 1);
      FX.spray(p, tmp.copy(e.dir || up).add(V(0, .45, 0)).normalize(), Math.round((small ? 60 : 120) * k));
      rings.ring(p, {size:.9 + k * .7, life:.35 + k * .08});
      if (e.to === you.fighter.id){ H.red(Math.min(1, .45 + k * .25), 520); U.uAb.value = Math.max(U.uAb.value, .8 + k * .3); shake(.5 + k * .3); you.kick(e.point, e.force, e.part);
        if (LONG.has(String(e.move).replace(/_m$/, ''))) crack(); }
      else { U.uAb.value = Math.max(U.uAb.value, .35 * k); shake(.15 * k); }
    } else if (type === 'block'){
      const p = e.point || him.body.chest(V()); FX.spray(p, up, small ? 25 : 50); rings.ring(p, {size:.7, life:.25});
    } else if (type === 'parry'){ slow(.35, 3); setTimeout(() => slow(1, 3), reduce ? 200 : 520); if (e.point) rings.ring(e.point, {size:1.6, life:.45}); controls.hint('dodge');
    } else if (type === 'guard_break'){ H.flash(.25, 260); if (e.point) rings.ring(e.point, {size:2.2, life:.5}); shake(.3);
    } else if (type === 'state' && e.f === 'you' && ['open', 'off', 'spun'].includes(e.name)){ shown.st_you = (shown.st_you || 0) + 1; if (shown.st_you <= 3) controls.hint('st_you', true);   // (his loop on you: how to get out)
    } else if (type === 'state' && e.f === him.fighter.id){ const n = 'st_' + e.name; shown[n] = (shown[n] || 0) + 1; if (shown[n] <= 3) controls.hint(n, true);   // the strong next, said three times at most
    } else if (type === 'open'){ const g = e.to === him.fighter.id ? him : null; if (g) rings.ring(g.body.chest(V()), {size:1.1, life:.45}); H.flash(.18, 220); slow(.5, 10); setTimeout(() => slow(1, 4), reduce ? 150 : 300);
    } else if (type === 'perfect_dodge'){ slow(.3, 3); setTimeout(() => slow(1, 3), reduce ? 200 : 600);
    } else if (type === 'finished' && e.f === him.fighter.id){ if (!ctx.finishes) setTimeout(() => { if (him.fighter.out && running) combat.revive(him.fighter); }, 3000);
    } else if (type === 'down'){ const f = e.f === you.fighter.id ? you.fighter : him.fighter; FX.dust(V(f.pos.x, .1, f.pos.z)); FX.spray(V(f.pos.x, .2, f.pos.z), up, 90);
    } else if (type === 'focus_on'){ U.uSlow.value = 1; } else if (type === 'focus_off'){ U.uSlow.value = 0;
    } else if (type === 'start' && e.f === 'you' && THROWN.has(e.move)) crack();   // (by id: this hears your first moves before you exist)
  }
  // his tell: the rain pushed back from the hand or foot about to come at you
  function tellFX(e){
    if (e.long) longTell(e);
    const b = him.body.bones[{hL:'hand_l', hR:'hand_r', fL:'ball_l', fR:'ball_r', both:'hand_r'}[e.limb] || 'hand_r'];
    if (b) rings.ring(b.getWorldPosition(V()), {size:.45, life:Math.max(.15, e.dur)});
  }
  // his long attack being wound up: the path his hand or foot will take, written in code (trace.js), and time slowed
  // for you to read it; the trace is used up as the blow comes through it, or fades if he's stopped
  const LIMB = {hL:'hand_l', hR:'hand_r', fL:'ball_l', fR:'ball_r', both:'hand_r'};
  let long = null;
  function longTell(e){
    if (long) endLong(.15);
    const p = e.move && moves.path(e.move, him.body), b = him.body.bones[LIMB[e.limb]];
    let tr = null;
    if (p){ him.body.root.updateMatrixWorld(true); const pts = p.points.map(q => q.clone().applyMatrix4(him.body.root.matrixWorld)); if (b) pts.unshift(b.getWorldPosition(V())); tr = trace.show(pts, {grow:e.dur * .85, life:e.dur + 3}); }
    long = {tr, move:e.move, struck:false}; slow(RULES.windSlow, 16);   // (a quick dip: about 60 ms to settle)
    // your eyes go to it: between the middle of its path and his chest, so he stays in sight too
    you.perceive(1, p ? p.points[Math.floor(p.points.length * .55)].clone().applyMatrix4(him.body.root.matrixWorld).lerp(him.body.chest(V()), .35) : him.body.chest(V()));
  }
  function endLong(fade = .25){ if (!long) return; if (long.tr) long.tr.fade(fade); long = null; slow(1, 6); you.perceive(0); }
  function stepLong(){
    if (!long) return;
    const hm = him.fighter.move;
    if (!long.struck && hm && hm.name === long.move){ long.struck = true; slow(1, 6); you.perceive(0); const d = moves.def(long.move), m = mainHit(d); if (long.tr && m) long.tr.consume(Math.max(.1, (m.land - m.from) / (d.speed || 1) * .8)); }
    else if (!long.struck && !him.fighter.tell) endLong(.25);   // cut short (hit, thrown, or a grab that's now a throw)
    else if (long.struck && (!hm || hm.name !== long.move)) long = null;
  }
  function slow(k, rate = 4){ slowGoal = k; slowRate = rate; }
  function shake(k){ if (!reduce) shakeK = Math.min(1.6, Math.max(shakeK, k)); }
  function push(at, {r = 36, k = 4} = {}){ pushC.copy(at); pushT = 0; push.r = r; push.k = k; }
  function bolt(o = {}){ const b = ST.storm.strike(o); ai.bolt(); return b; }

  /* ---------- the sets, made when a chapter first needs them: Rapier, the building ---------- */
  let physics = null, building = null, sky = null, crater = null;
  const getPhysics = async () => { if (!physics){ const {makePhysics} = await import('./physics.js'); physics = await makePhysics(THREE); physics.ground(0); } return physics; };
  async function getBuilding(){
    if (building) return building;
    const {makeBuilding} = await import('./sets/building.js'), ph = await getPhysics();
    const tower = ST.towers.children.filter(t => t.position.x < 0 && t.geometry.parameters.depth > 12).sort((a, b) => Math.abs(a.position.z - (Z0 - 8)) - Math.abs(b.position.z - (Z0 - 8)))[0];
    building = makeBuilding(THREE, scene, ph, {tower, HQ:!small});
    // (the figures in the windows round where it breaks open go when it does)
    const open = building.open; building.open = () => { open(); const F = crowd.figures; if (!F) return; const m = new THREE.Matrix4(), p = V(), z = new THREE.Matrix4().makeScale(0, 0, 0);
      for (let i = 0; i < F.count; i++){ F.getMatrixAt(i, m); p.setFromMatrixPosition(m); if (p.distanceTo(building.hole.at) < building.hole.r + 2.5) F.setMatrixAt(i, z); } F.instanceMatrix.needsUpdate = true; };
    try { await renderer.compileAsync(scene, camera); } catch (e) {}
    return building;
  }

  async function getSky(){
    if (sky) return sky;
    const {makeSky} = await import('./sets/sky.js'); sky = makeSky(THREE, scene, {HQ:!small, around:V(0, 0, Z0)});
    try { await renderer.compileAsync(scene, camera); } catch (e) {}
    return sky;
  }
  async function getCrater(){
    if (crater) return crater;
    const {makeCrater} = await import('./sets/crater.js'), ph = await getPhysics();
    crater = makeCrater(THREE, scene, ST.road, ph, {at:V(0, 0, Z0), r:7, fx:FX});
    try { await renderer.compileAsync(scene, camera); } catch (e) {}
    return crater;
  }
  // where the cursor is (the burn starts there)
  const pointer = {x:innerWidth / 2, y:innerHeight / 2};
  root.addEventListener('pointermove', e => { pointer.x = e.clientX; pointer.y = e.clientY; });

  /* ---------- the chapters' world ---------- */
  const bars = {el:$('.fx-bars'), you:$('.fx-bar.you b i'), focus:$('.fx-focus i'), him:$('.fx-bar.him b i')};
  const ctx = {
    THREE, ST, scene, camera, renderer, reduce, small, name:NAME, Z0, V,
    combat, moves, you, him, ai, brawl, pole, orbit, cine, controls, H, FX, rings, crowd, U, towers,
    free:true, bounds:STREETB, streetBounds:STREETB, physics:getPhysics, building:getBuilding, sky:getSky, crater:getCrater, pointer, root, burnB:null,
    sets:{get building(){ return building; }, get sky(){ return sky; }, get crater(){ return crater; }},
    wait, until, input,
    real:s => wait(s, {real:true}),
    on(type, fn){ const t = token, x = {type, fn:e => { if (!t.dead) fn(e); }}; ear.push(x); t.ears.push(x); },
    tick(fn){ const t = token, x = {fn, t}; tickers.push(x); return () => { const i = tickers.indexOf(x); if (i >= 0) tickers.splice(i, 1); }; },
    mark(n){ marks.push({name:n, t:rt}); },
    shot(kind, o){ alive(token); const t = token; return cine.shot(kind, o).then(() => alive(t)); },
    say(text, o){ alive(token); const t = token; return H.say(text, o).then(() => alive(t)); },
    hint:(n, force) => controls.hint(n, force),
    goal(text){ const g = $('.fx-goal'); g.textContent = text || ''; g.classList.toggle('on', !!text); },
    bars(on){ bars.el.classList.toggle('on', on); },
    slow, shake, push, bolt,
    flash:(k, ms) => H.flash(k, ms),
    // both of you whole again, standing, nothing in hand
    reset(){
      for (const f of [you.fighter, him.fighter]){
        Object.assign(f, {hp:f.maxHp ?? 1, poise:1, down:0, stun:0, thrown:0, iframes:0, counter:0, guard:false, queue:null, air:false, flying:false, rage:false, tell:null, special:null, barrage:null, scripted:false, lift:0, burst:0, floor:null, scale:1, out:false, state:null, snaps:0, openAt:null});
        f.vel.set(0, 0, 0); combat.start(f, 'stance');
      }
      combat.clock.focus = false; combat.clock.focusBy = null; combat.clock.stop = 0; you.fighter.focus = 0;
      U.uSlow.value = 0; U.uRed.value = 0; U.uDark.value = 0; U.uAb.value = 0; slowK = slowGoal = 1; shakeK = 0; trace.clear(); long = null;
      ctx.free = true; ctx.finishes = false; ctx.bounds = STREETB; ctx.goal(null);
      // (the brawl over: its Smiths gone, the real one back, you back in your own eyes)
      brawl.clear(); you.hold(null); orbit.on = false; orbit.fall = 0; him.fighter.alive = true; him.body.root.visible = true; Object.assign(you.fighter, {crowd:false, pressure:0, heldBy:null, target:null}); if (you.mode === 'over') you.view('fp');
    },
  };

  /* ---------- each frame ---------- */
  let last = performance.now(), live = true, frames = 0;
  // a slow machine: fewer of them watching first, then fewer pixels (never below three quarters); the fight itself
  // (the moves, the chapters' goals) never changes
  const LOAD = {avg:1 / 60, slow:0, crowd:1, px0:renderer.getPixelRatio(), px:renderer.getPixelRatio(), t:0};
  function pace(real){
    LOAD.t += real; if (LOAD.t < 3) return;   // (not while the first frames settle)
    LOAD.avg += (real - LOAD.avg) * .05; LOAD.slow = LOAD.avg > 1 / 40 ? LOAD.slow + real : 0;
    if (LOAD.slow < 1.5) return;
    LOAD.slow = 0; LOAD.avg = 1 / 50;
    if (LOAD.crowd > 0){ LOAD.crowd = Math.max(0, LOAD.crowd - .5); crowd.thin(LOAD.crowd); }
    else if (LOAD.px > LOAD.px0 * .75 + 1e-3){ LOAD.px = Math.max(LOAD.px0 * .75, LOAD.px - LOAD.px0 * .125); renderer.setPixelRatio(LOAD.px); resize(); }
  }
  // where each frame's time goes (ms, averaged): window.__film.prof
  const PROF = {think:0, combat:0, pose:0, resolve:0, ticks:0, world:0, street:0, render:0, cpu:0, frame:0}, pt = {t:0};
  const lap = k => { const t = performance.now(); PROF[k] += (t - pt.t - PROF[k]) * .05; pt.t = t; };
  function frame(now){
    if (!live) return;
    const t0 = pt.t = performance.now(); PROF.frame += (Math.min(250, now - last) - PROF.frame) * .05;
    const real = Math.max(0, Math.min(.05, (now - last) / 1000)); last = now; frames++;   // (a frame's stamp can be earlier than the first `last`)
    if (!controls.paused){
      rt += real; pace(real);
      slowK += (slowGoal - slowK) * Math.min(1, real * slowRate * (reduce ? 3 : 1));
      const k = slowK * cine.scale, dt = real * k; ft += dt;
      for (let i = timers.length - 1; i >= 0; i--){ const x = timers[i]; if (x.t && x.t.dead){ timers.splice(i, 1); x.reject(STOP); continue; } if ((x.real ? rt : ft) >= x.at){ timers.splice(i, 1); x.resolve(); } }
      if (running){
        ai.update(dt); brawl.think(dt); orbit.update(dt);
        if (ctx.free) you.update(dt, real);
        lap('think'); combat.update(dt); lap('combat');
        if (ctx.bounds) ctx.bounds(him.fighter);
        him.pose(dt); brawl.update(dt); you.pose(dt); stepLong(); lap('pose');
        combat.resolve(); lap('resolve');
      }
      tickers.slice().forEach(x => { if (x.t.dead) tickers.splice(tickers.indexOf(x), 1); else x.fn(dt, real); });
      cine.update(real); lap('ticks');
      // the view knocked about (first person only)
      if (shakeK > 0){ shakeK = Math.max(0, shakeK - real * 2.4); if (you.mode === 'fp' && !cine.active){ const s = shakeK * shakeK; camera.position.x += (Math.random() - .5) * s * .07; camera.position.y += (Math.random() - .5) * s * .06; camera.rotateZ((Math.random() - .5) * s * .05); } }
      U.uAb.value *= Math.exp(-real * 5);
      // the shockwave pushing the rain back
      if (pushT >= 0){ pushT += real; const u = pushT / 1.2; ST.rain.uPushC.value.copy(pushC); ST.rain.uPushR.value = u * push.r; ST.rain.uPushK.value = push.k * (1 - u); if (u >= 1){ pushT = -1; ST.rain.uPushK.value = 0; } }
      towers.forEach(t => { if (t.userData.flash){ t.userData.flash = Math.max(0, t.userData.flash - real * 1.5); t.material.emissiveIntensity = t.userData.base * (1 + t.userData.flash * 5); } });
      if (physics) physics.step(dt); if (building) building.update(dt, rt); if (sky) sky.update(rt, real, camera); if (crater) crater.update(dt, rt);
      if (ctx.burnB && ctx.burnB.burnFrame) ctx.burnB.burnFrame(real);
      { const inside = building && building.inside(camera.position) ? 0 : 1; ST.rain.uAlpha.value += (inside - ST.rain.uAlpha.value) * Math.min(1, real * 8); }   // no rain indoors
      FX.update(dt || real * .02, camera); rings.update(real); crowd.update(real, camera.position); trace.update(dt);
      // the bars
      if (bars.el.classList.contains('on')){ bars.you.style.width = Math.max(0, you.fighter.hp) * 100 + '%'; bars.him.style.width = Math.max(0, him.fighter.hp / (him.fighter.maxHp || 1)) * 100 + '%'; bars.focus.style.width = you.fighter.focus * 100 + '%'; }
    }
    lap('world');
    ST.update(performance.now() / 1000, real, false); lap('street');
    post.render(); lap('render'); PROF.cpu += (performance.now() - t0 - PROF.cpu) * .05;
    requestAnimationFrame(frame);
  }
  // every shader built before the fight starts: compiled, then drawn for real through the post chain from a few places
  // (the puddles' mirror and the shadows need their own versions of every material, which only a real frame makes)
  async function warm(){
    const p0 = camera.position.clone(), q0 = camera.quaternion.clone();
    camera.layers.enable(2); renderer.setRenderTarget(null);
    try { await renderer.compileAsync(scene, camera); } catch (e) { try { renderer.compile(scene, camera); } catch (x) {} }
    you.at(V(0, 0, Z0 + 3), Math.PI); him.at(V(0, 0, Z0), 0); you.pose(0); him.pose(0);
    FX.spray(V(0, 1.5, Z0 + 1), up, 4); rings.ring(V(0, 1.5, Z0 + 1), {size:.3, life:.05});
    for (const [p, l] of [[V(0, 1.7, Z0 + 3.2), V(0, 1.5, Z0)], [V(3.5, 1.2, Z0 + 1.5), V(0, 1.3, Z0 + 1.5)], [V(0, 13, Z0 + 9), V(0, 9, Z0 - 8)]]){
      camera.position.copy(p); camera.lookAt(l); camera.updateMatrixWorld();
      FX.update(1 / 60, camera); rings.update(1 / 60); crowd.update(1 / 60, camera.position); ST.update(performance.now() / 1000, 1 / 60, false); post.render();
      await new Promise(r => setTimeout(r, 0));
    }
    camera.layers.disable(2); camera.position.copy(p0); camera.quaternion.copy(q0);
  }
  await warm();
  requestAnimationFrame(frame);

  /* ---------- the chapters, one after another ---------- */
  const lostEl = $('.fx-lost'), lostBtn = lostEl.querySelector('button');
  function lose(){
    return new Promise(resolve => {
      ai.stop(); cine.cut(); controls.hold(true); ctx.bars(false); ctx.goal(null); U.uDark.value = .35;
      try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) {}
      lostEl.classList.add('on'); setTimeout(() => lostBtn.focus(), 50);
      lostBtn.onclick = () => { lostEl.classList.remove('on'); controls.hold(false); U.uDark.value = 0; resolve(); };
      abortFn = () => { lostEl.classList.remove('on'); resolve(); };   // (Escape twice gives up here too)
      if (aborted) abortFn();
    });
  }
  // coming back: carry on from the furthest chapter you'd begun, or start again
  const resumeEl = $('.fx-resume'), skipEl = $('.fx-skip');
  function resume(){
    const v = saved.load(); if (v.reached <= 1 || v.reached > CHAPTERS.length) return Promise.resolve(1);
    return new Promise(resolve => {
      controls.hold(true); resumeEl.querySelector('p').textContent = `You got as far as ${CHAPTERS[v.reached - 1].name}.`;
      resumeEl.classList.add('on'); setTimeout(() => resumeEl.querySelector('.on-carry').focus(), 50);
      const done = n => { resumeEl.classList.remove('on'); controls.hold(false); resolve(n); };
      resumeEl.querySelector('.on-carry').onclick = () => done(v.reached); resumeEl.querySelector('.on-start').onclick = () => done(1);
      abortFn = () => { resumeEl.classList.remove('on'); resolve(1); };
    });
  }
  async function play(n){
    const ch = CHAPTERS[n - 1];
    const t = token = {dead:false, n, ears:[]}; chapter = n; runs++; running = false;
    { const v = saved.load(); if (n > v.reached){ v.reached = n; saved.put(v); } }
    ctx.reset(); cine.cut();
    await ch.setup(ctx);
    running = true;
    let lostR; const lost = new Promise(r => { lostR = r; });
    ctx.on('lost', () => lostR('lost'));
    const abort = new Promise(r => { abortFn = () => r('aborted'); if (aborted) r('aborted'); });
    // a chapter you've won before can be skipped (K, or the button)
    const seen = saved.load().won.includes(n);
    const skip = new Promise(r => { skipFn = seen ? () => r('done') : null; });
    skipEl.classList.toggle('on', seen); skipEl.onclick = () => { if (skipFn) skipFn(); }; if (seen) controls.hint('skip', true);
    const playing = ch.play(ctx).then(() => 'done', e => { if (e === STOP) return 'stopped'; console.error('fight: chapter', n, e); return 'done'; });
    const out = await Promise.race([playing, lost, abort, skip]);
    t.dead = true; running = out === 'done'; skipFn = null; skipEl.classList.remove('on');
    t.ears.forEach(x => { const i = ear.indexOf(x); if (i >= 0) ear.splice(i, 1); });
    waiters.splice(0).forEach(w => w.reject(STOP));
    return out;
  }
  async function run(){
    if (from === undefined) from = await resume();
    if (aborted) return 'aborted';
    for (let n = Math.max(1, Math.min(CHAPTERS.length, from)); n <= CHAPTERS.length; n++){
      while (true){
        const r = await play(n);
        if (r === 'aborted') return 'aborted';
        if (r === 'done'){ const v = saved.load(); if (!v.won.includes(n)) v.won.push(n); saved.put(v); break; }
        await lose();
        if (aborted) return 'aborted';
      }
    }
    chapter = CHAPTERS.length + 1; result = 'won';
    { const v = saved.load(); v.reached = 1; saved.put(v); }   // (all of it won: next time from the start, the won ones skippable)
    return 'won';
  }
  window.__film = {get chapter(){ return chapter; }, get running(){ return running; }, get runs(){ return runs; }, get result(){ return result; },
    get building(){ return building; }, load:LOAD, prof:PROF, post, events, marks, ctx, you, him, ai, brawl, combat, cine, controls, ST, U, crowd, trace, input:press, ready:true};
  let out;
  try { out = await run(); } catch (e){ console.error('fight: failed', e); out = 'aborted'; }
  live = out === 'won';
  removeEventListener('resize', resize); removeEventListener('unhandledrejection', quiet);
  start.cleanup = () => { live = false; try { controls.dispose(); crowd.dispose(); you.dispose(); him.dispose(); post.dispose(); ST.dispose(); H.dispose(); } catch (e) {} root.remove(); document.documentElement.classList.remove('ff-on'); };
  if (out !== 'won') start.cleanup();
  return out;
}

// no WebGL: no street, but his words, the button, and the page burns all the same
async function plain(root, H, NAME){
  root.insertAdjacentHTML('beforeend', `<p class="ff-msg">He's here, ${NAME}. This machine can't draw the street, but it doesn't need to.</p>`);
  await new Promise(r => setTimeout(r, reduce ? 200 : 1600));
  H.dram(`IT ENDS NOW, ${NAME.toUpperCase()}`);
  await H.say(`Everything that has a beginning has an end, ${NAME}.`, {ms:900});
  await H.letIn();
  const {burn} = await import('./burn.js');
  await burn({root, H, reduce, plain:true, pointer:{x:innerWidth / 2, y:innerHeight / 2}, name:NAME});
  start.cleanup = () => { root.remove(); document.documentElement.classList.remove('ff-on'); };
  return 'won';
}
async function release(){ const r = document.querySelector('.ff'); document.documentElement.classList.remove('ff-on'); if (r){ r.classList.remove('on'); await new Promise(x => setTimeout(x, 900)); } if (start.cleanup) start.cleanup(); start.cleanup = null; }

window.FIGHT = {start, release};
export {release};
