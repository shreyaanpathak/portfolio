/* THE FIGHT (Act 7): the last fight in the rain, after Revolutions. Full screen over the Agent Smith world, in the
   street from the world behind the page (themes/smith/street.js, at high quality), first person: you against him.
   Because you connected to the mainframe, the machines can reach him through you.
     the crowd     Smiths line the pavements in the downpour, watching. He's in the middle of the street.
     the duel      click him to strike: each blow staggers him, water bursting off his suit, a ring through the rain.
                   Between your blows he comes at you (catch him while he winds up and you're faster); a blow that
                   lands shakes the view and cracks the glass.
     the flurry    strike and block, too fast to follow, spray off every impact.
     the hooks     both of you throw a right at once: the hit stops time for a beat, and both of you are thrown back
                   down the street, his heels scoring the asphalt. He goes down; two of the crowd step out.
     the guns      they draw and fire, and time all but stops: the rounds crawl at you through the hanging rain, their
                   wakes rippling. Click to stop them (or bend back under them).
     the words     "Why, <name>? Why do you persist?" "Because I choose to."
     the air       you both leap; the clash in midair (click) stops time again, the shockwave blows the rain back and
                   the windows in, and you fall. The crater: you lie in it, and the Smiths gather at its rim.
     the brawl     they're everywhere now, closing in; one tears up a sign pole and swings it.
     the end       they surround you. The DRAM: IT ENDS NOW, SHREYAAN. One button: Let him in. (burn.js)
   window.FIGHT = {start({name}) -> Promise<'won' | 'aborted'>}. Escape abandons it (it waits for you next time).
   Without WebGL there's no street: his words, the button, and the burn of the page itself.
   Smith: main/models/agent_smith.glb (CC BY 4.0, see rig.js). */
import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {makeSmith} from './rig.js';
import {makeFX} from './fx.js';
import {makeHUD} from './hud.js';
import {pistol, sign, bullet} from './props.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const R = ms => reduce ? Math.min(ms, 220) : ms;   // reduced motion: every beat still happens, shorter
const wait = ms => new Promise(r => setTimeout(r, R(ms)));
const ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const rnd = (a, b) => a + Math.random() * (b - a);
const webgl = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch (e) { return false; } };
function css(){ const href = new URL('./fight.css', import.meta.url).href; if (![...document.styleSheets].some(s => s.href === href)){ const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href; document.head.appendChild(l); } }

const FINAL = `
  uniform sampler2D tDiffuse; uniform float uFlash, uRed, uAb, uSlow, uDark, uGold; varying vec2 vUv;
  void main(){
    vec2 d = vUv - .5; vec3 c;
    if (uAb > .002){ vec2 o = d * uAb * .035; c = vec3(texture2D(tDiffuse, vUv + o).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - o).b); }
    else c = texture2D(tDiffuse, vUv).rgb;
    float l = dot(c, vec3(.299, .587, .114));
    c = mix(c, vec3(l) * vec3(.82, 1.06, .9), uSlow * .65);              // bullet time: drained, his green
    c = mix(c, c * vec3(1.25, 1.0, .62) + vec3(.06, .03, 0.) * l, uGold); // the burn: everything goes gold
    c *= 1. - .55 * smoothstep(.22, .78, length(d * vec2(1., .82)));
    c += uRed * vec3(.5, .02, 0.) * smoothstep(.08, .5, length(d));
    c = mix(c, vec3(1.), clamp(uFlash, 0., 1.));
    c *= 1. - uDark;
    gl_FragColor = vec4(c, 1.);
  }`;

export async function start({name = 'stranger'} = {}){
  css();
  const small = matchMedia('(max-width: 700px), (pointer: coarse)').matches;
  const root = document.createElement('div'); root.className = 'ff'; root.setAttribute('role', 'application'); root.setAttribute('aria-label', 'The fight with Agent Smith. Click him to strike.');
  root.innerHTML = `<canvas class="ff-cv"></canvas><canvas class="ff-crack"></canvas><canvas class="ff-burn"></canvas><i class="ff-red"></i><i class="ff-flash"></i>
    <div class="ff-hud"><div class="ff-help" role="status"></div><div class="ff-count" aria-hidden="true"></div><canvas class="ff-dram" role="img"></canvas><div class="ff-say" role="status" aria-live="polite"></div>
    <button type="button" class="ff-let" disabled>Let him in</button></div>`;
  document.body.appendChild(root); document.documentElement.classList.add('ff-on');
  requestAnimationFrame(() => root.classList.add('on'));
  const H = makeHUD(root, {reduce});
  const NAME = name, UP = name.toUpperCase();
  const gl = webgl();
  let gltf = null;
  if (gl){ try { const use = await import('../../models/use.js'); gltf = await use.model('agent_smith'); } catch (e){ console.warn('fight: no Smith model', e); } }
  if (!gl || !gltf) return plain(root, H, NAME);

  /* ---------- the street, the post, the people in it ---------- */
  const {createStreet} = await import('../../themes/smith/street.js');
  const cv = root.querySelector('.ff-cv');
  const ST = createStreet({canvas:cv, quality:small ? 'low' : 'high', agents:0});
  const {renderer, scene, camera} = ST;
  camera.fov = 58; camera.far = 260; camera.updateProjectionMatrix();
  await Promise.race([ST.ready, new Promise(r => setTimeout(r, 3000))]);
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  // the puddles' reflection leaves the odd pixel that isn't a number, and bloom would smear it over everything:
  // zero those, and cap the brightest highlights, before the glow
  composer.addPass(new ShaderPass({uniforms:{tDiffuse:{value:null}}, vertexShader:'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader:'uniform sampler2D tDiffuse; varying vec2 vUv; void main(){ vec4 c = texture2D(tDiffuse, vUv); if (any(isnan(c)) || any(isinf(c))) c = vec4(0.); gl_FragColor = min(c, vec4(6.)); }'}));
  const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), .55, .4, .82); composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const fin = new ShaderPass({uniforms:{tDiffuse:{value:null}, uFlash:{value:0}, uRed:{value:0}, uAb:{value:0}, uSlow:{value:0}, uDark:{value:0}, uGold:{value:0}},
    vertexShader:'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader:FINAL});
  composer.addPass(fin);
  const U = fin.uniforms;
  const PX = renderer.getPixelRatio();
  const resize = () => { ST.resize(); composer.setSize(innerWidth, innerHeight); };
  addEventListener('resize', resize); resize();
  const FX = makeFX(THREE, scene, {reduce});
  // the puddles' reflection is a second render of the street: every other frame is enough for water
  { const r = ST.reflector, before = r.onBeforeRender; let n = 0; r.onBeforeRender = function(...a){ if ((n++ & 1) === 0) before.apply(this, a); }; }

  // Smiths. Each: the rig, where he is, which way he faces, what he's doing
  const ALL = [], V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const proxyGeo = new THREE.CapsuleGeometry(.3, 1.05, 4, 8), headGeo = new THREE.SphereGeometry(.17, 10, 8), proxyMat = new THREE.MeshBasicMaterial({visible:false});
  function spawn(at, {near = true, yaw = null, mode = 'fight', pose = 'stance'} = {}){
    const s = makeSmith(THREE, gltf, {near});
    s.root.traverse(o => { if (o.isMesh) o.castShadow = near; });
    const body = new THREE.Mesh(proxyGeo, proxyMat); body.position.y = .95; s.root.add(body);
    const head = new THREE.Mesh(headGeo, proxyMat); head.position.y = 1.68; s.root.add(head);
    const e = {s, pos:at.clone(), yaw:yaw ?? 0, mode, t:0, goal:at.clone(), vel:V(), gun:null, pole:null, id:ALL.length, near, walkPh:Math.random() * 6, still:false, body, head, wp:{...s.poses.idle}};
    body.userData.e = head.userData.e = e;
    s.snap(pose); scene.add(s.root); ALL.push(e); place(e); s.update(1 / 60, 0);
    return e;
  }
  const place = e => { e.s.root.position.copy(e.pos); e.s.root.rotation.y = e.yaw; };
  const camPos = V(), tmp = V(), tmp2 = V(), fwd = V();
  const faceYaw = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);

  /* ---------- you: the camera, first person ---------- */
  const Z0 = -26;   // the fight is in the middle of the street, lamps and towers on every side
  const me = {pos:V(0, 0, Z0 + 7.2), yaw:0, pitch:0, eye:1.72, roll:0, shake:0, lean:0, duck:0, mx:0, my:0, fovKick:0, yawGoal:0, dash:null, y:0, track:null, trackPitch:false};
  const pointer = {x:innerWidth / 2, y:innerHeight / 2};
  function camera_(dt){
    me.shake = Math.max(0, me.shake - dt * 2.2); me.fovKick *= Math.exp(-dt * 9); me.roll *= Math.exp(-dt * 4);
    if (me.track){ me.track.s.headPos(tmp2); look(tmp2); if (me.trackPitch) me.pitch += (Math.atan2(tmp2.y - (me.y + me.eye), Math.hypot(tmp2.x - me.pos.x, tmp2.z - me.pos.z)) * .8 - me.pitch) * Math.min(1, dt * 4); }
    let d = me.yawGoal - me.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); me.yaw += d * Math.min(1, dt * 7);
    if (me.dash){ const k = Math.min(1, (performance.now() - me.dash.t0) / me.dash.ms); me.pos.lerpVectors(me.dash.from, me.dash.to, ease(k)); if (k >= 1) me.dash = null; }
    const sh = reduce ? 0 : me.shake * me.shake;
    camera.position.set(me.pos.x + rnd(-1, 1) * sh * .06, me.y + me.eye - me.duck + rnd(-1, 1) * sh * .05, me.pos.z);
    camera.rotation.set(me.pitch + me.lean + me.my * -.07 + rnd(-1, 1) * sh * .02, me.yaw - me.mx * .1, me.roll + rnd(-1, 1) * sh * .03, 'YXZ');
    camera.fov = 58 - me.fovKick * 6; camera.updateProjectionMatrix();
    camera.getWorldPosition(camPos);
  }
  // looking at a point: me.yaw is the direction you face (0 is down the street, toward -z)
  const look = at => { me.yawGoal = Math.atan2(-(at.x - me.pos.x), -(at.z - me.pos.z)); };
  me.yawGoal = me.yaw = 0;

  /* ---------- the clock: slow motion and the hit-stops ---------- */
  const T = {t:0, scale:1, goal:1, freeze:0};
  const slow = (k, ms = 250) => { T.goal = k; T.ease = ms; };
  const hitStop = s => { if (!reduce) T.freeze = Math.max(T.freeze, s); };

  /* ---------- the state of the fight ---------- */
  const B = {phase:'intro', hits:0, ai:false, striking:0, maxStrike:1, nextAttack:2.4, want:null, done:false, aborted:false, counter:0, total:10, bullets:[], pushT:-1, pushC:V(), towers:[]};
  const fighters = () => ALL.filter(e => ['fight', 'wind', 'strike', 'stagger'].includes(e.mode));
  const click = () => new Promise(r => { B.want = r; });

  // a blow of yours lands on him
  async function strike(e){
    if (B.done || !e || ['down', 'flown', 'rim', 'hold'].includes(e.mode) || !B.canStrike) return false;
    me.track = e;
    const dist = Math.hypot(e.pos.x - me.pos.x, e.pos.z - me.pos.z);
    if (dist > 2.3){   // too far: you're on him in a blink
      const dir = tmp.set(e.pos.x - me.pos.x, 0, e.pos.z - me.pos.z).normalize();
      me.dash = {from:me.pos.clone(), to:V().copy(e.pos).addScaledVector(dir, -1.45), t0:performance.now(), ms:R(170)};
      await wait(170);
    }
    const counter = e.mode === 'wind';
    const kind = Math.random() < .62 ? 'head' : 'body', side = Math.random() < .5 ? 1 : -1;
    e.s.hit(kind, side); e.mode = 'stagger'; e.t = counter ? .9 : .55;
    const at = kind === 'head' ? e.s.face(V()) : e.s.headPos(V()).add(tmp.set(0, -.5, 0));
    const away = V().subVectors(at, camPos).normalize();
    FX.spray(at, away.clone().add(tmp.set(0, .4, 0)), counter ? 220 : 140);
    FX.ring(at, {size:counter ? 3 : 1.8, life:.4});
    e.pos.addScaledVector(tmp.set(away.x, 0, away.z).normalize(), counter ? .9 : .32);
    me.fovKick = 1; hitStop(counter ? .12 : .05); H.flash(counter ? .45 : .18, 260); U.uAb.value = counter ? 1 : .5;
    if (counter){ B.counter++; H.help('faster'); setTimeout(() => H.help(null), 700); }
    B.hits++; H.count(B.hits, B.total);
    return true;
  }
  // his blow lands on you
  function struck(from){
    me.shake = 1; me.roll += rnd(-.12, .12); H.red(.85, 600); H.flash(.12, 200); U.uAb.value = 1.2; hitStop(.04);
    const r = Math.min(innerWidth, innerHeight) * .32;
    H.crack(innerWidth / 2 + rnd(-r, r), innerHeight / 2 + rnd(-r * .7, r * .5));
    if (from){ tmp.set(me.pos.x - from.x, 0, me.pos.z - from.z).normalize(); me.pos.addScaledVector(tmp, .22); }
  }
  // he winds up and comes at you; catch him in the windup and you're faster
  async function attack(e){
    B.striking++; e.mode = 'wind'; e.s.set('windR', 12);
    await wait(rnd(420, 620));
    if (e.mode !== 'wind'){ B.striking--; return; }
    e.mode = 'strike'; e.s.set('punchR', 22); e.s.punch('R', camPos);
    await wait(120);
    if (e.mode === 'strike' && !B.done){ struck(e.pos); FX.spray(V().lerpVectors(e.s.hand('R', V()), camPos, .6), tmp.set(0, .3, 0).add(fwd.subVectors(camPos, e.pos).normalize()), 40); }
    await wait(380);
    if (e.mode === 'strike') { e.mode = 'fight'; e.s.set('stance', 8); }
    B.striking--;
  }

  /* ---------- input ---------- */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function pick(x, y){
    ndc.set(x / innerWidth * 2 - 1, -(y / innerHeight * 2 - 1)); ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects(ALL.flatMap(e => [e.body, e.head]), false);
    return hits.length ? hits[0].object.userData.e : null;
  }
  const onMove = e => { pointer.x = e.clientX; pointer.y = e.clientY; me.mx += ((e.clientX / innerWidth * 2 - 1) - me.mx) * .5; me.my += ((e.clientY / innerHeight * 2 - 1) - me.my) * .5; };
  const onDown = e => {
    if (e.target.closest('.ff-let')) return;
    pointer.x = e.clientX; pointer.y = e.clientY;
    if (B.want){ const w = B.want; B.want = null; w(); return; }
    const hit = pick(e.clientX, e.clientY);
    if (hit) strike(hit);
  };
  const onKey = e => { if (e.key === 'Escape' && !B.done){ e.preventDefault(); B.aborted = true; } };
  root.addEventListener('pointermove', onMove); root.addEventListener('pointerdown', onDown); addEventListener('keydown', onKey, true);

  /* ---------- the people ---------- */
  const main = spawn(V(0, 0, Z0), {near:true, mode:'hold', pose:'idle'});
  // the crowd on the pavements, watching (the copies that step out come from them first)
  const crowd = [];
  const CROWD = small ? 4 : 6;
  camera.layers.enable(1);
  const farLayer = (e, far) => e.s.root.traverse(o => { if (far) o.layers.set(1); else o.layers.set(0); });
  for (let i = 0; i < CROWD; i++){
    const side = i % 2 ? 1 : -1, z = Z0 + 6 - (i >> 1) * 5.5 - rnd(0, 2), x = side * rnd(15.4, 17.2);
    const c = spawn(V(x, .16, z), {near:false, mode:'watch', pose:'idle'}); c.yaw = faceYaw(c.pos, V(0, 0, Z0 + 4)); place(c); c.s.look(V(0, 1.7, Z0 + 5)); c.still = true; farLayer(c, true); crowd.push(c);
  }
  // towers by the clash, for the windows it blows in
  ST.towers.children.forEach(t => { if (Math.abs(t.position.z - Z0) < 34) B.towers.push(t); });

  // walking: feet stepping, arms swinging, a slight forward lean
  function walkPose(e, dt){
    e.walkPh += dt * 5.6; const s = Math.sin(e.walkPh), c = Math.cos(e.walkPh), p = e.wp;
    p.fL = [.12, Math.max(0, s) * .1, .28 * c]; p.fR = [-.12, Math.max(0, -s) * .1, -.28 * c];
    p.hL = [.24, .9, -.16 * c]; p.hR = [-.24, .9, .16 * c]; p.drop = .02 + Math.abs(s) * .02; p.lean = .08; p.turn = .05 * c; p.tilt = 0; p.fist = .4; p.elbow = 1;
    e.s.set(p, 30);
  }
  // copies step out of the crowd (or the rain, when the crowd's spent) and come for you
  function stepOut(n, {ring = false} = {}){
    const out = [];
    for (let i = 0; i < n; i++){
      let e = crowd.find(c => c.mode === 'watch');
      if (!e){ const a = rnd(0, Math.PI * 2); e = spawn(V(me.pos.x + Math.sin(a) * 16, 0, me.pos.z - 14 + Math.cos(a) * 6), {near:false, mode:'walk', pose:'idle'}); }
      e.still = false; e.mode = 'walk'; farLayer(e, false);
      const k = ALL.filter(x => x.mode === 'walk' || x.mode === 'fight').length;
      const a = ring ? (k * 2.39996) : rnd(-.9, .9) + (i % 2 ? .5 : -.5), r = ring ? rnd(2.2, 3.4) : rnd(2.6, 3.6);
      e.goal.set(me.pos.x - Math.sin(a + me.yaw) * r, 0, me.pos.z - Math.cos(a + me.yaw) * r);
      out.push(e);
    }
    return out;
  }

  /* ---------- the bullets ---------- */
  const bulletProto = bullet(THREE);
  // the muzzle flashes' light: two lights kept in the scene and only turned up for a moment (a light added or taken
  // away changes how many there are, and every material on the street would be rebuilt mid-fight)
  const flashes = [0, 1].map(() => { const l = new THREE.PointLight(0xffc070, 0, 8, 2); scene.add(l); return l; }); let flashN = 0;
  function fire(e, target){
    if (!e.gun) return;
    const m = e.gun.localToWorld(e.gun.userData.muzzle.clone());
    const dir = V().subVectors(target, m).normalize();
    const b = bulletProto.clone(); b.scale.setScalar(3); b.position.copy(m); b.lookAt(m.clone().add(dir)); scene.add(b);
    B.bullets.push({o:b, v:dir.multiplyScalar(90), last:m.clone(), stopped:false, fall:false});
    FX.ring(m, {size:.5, life:.3, color:0xffd9a0}); FX.sparks(m, dir, 12);
    const fl = flashes[flashN++ % flashes.length]; fl.position.copy(m); fl.intensity = 30; setTimeout(() => { fl.intensity = 0; }, 60);
  }
  function bullets(dt){
    for (let i = B.bullets.length - 1; i >= 0; i--){
      const b = B.bullets[i];
      if (b.stopped && !b.fall){ b.o.position.x += rnd(-1, 1) * .002; b.o.rotation.z += dt * 2; continue; }
      if (b.fall){ b.v.y -= 9.8 * dt; b.v.x *= .98; b.v.z *= .98; }
      b.o.position.addScaledVector(b.v, dt);
      if (!b.fall) b.o.lookAt(tmp.copy(b.o.position).add(b.v));
      // the wake: a ripple in the air every few centimetres it travels
      if (!b.fall && b.o.position.distanceTo(b.last) > .35){ b.last.copy(b.o.position); const r = FX.ring(b.o.position, {size:.12, life:1.4, color:0xcfe9d8, opacity:.35, thin:true}); r.quaternion.setFromUnitVectors(tmp.set(0, 0, 1), tmp2.copy(b.v).normalize()); r.userData.fixed = true; }
      if (b.o.position.y < .02 || b.o.position.distanceTo(camPos) > 60){ if (b.o.position.y < .02) FX.sparks(b.o.position, V(0, 1, 0), 4); scene.remove(b.o); B.bullets.splice(i, 1); }
    }
  }

  /* ---------- the loop ---------- */
  const RES = {k:1, avg:1 / 60, slow:0, fast:0};
  const pace = dt => {
    RES.avg += (dt - RES.avg) * .05; RES.slow = RES.avg > 1 / 40 ? RES.slow + dt : 0; RES.fast = RES.avg < 1 / 57 ? RES.fast + dt : 0;
    const set = k => { RES.k = k; renderer.setPixelRatio(PX * k); composer.setPixelRatio(PX * k); resize(); };
    if (RES.slow > 1.5 && RES.k > .55){ set(Math.max(.55, RES.k - .15)); RES.slow = 0; RES.avg = 1 / 50; }
    else if (RES.fast > 5 && RES.k < 1){ set(Math.min(1, RES.k + .1)); RES.fast = 0; }
  };
  let last = performance.now(), alive = true;
  function frame(now){
    if (!alive) return;
    const real = Math.min(.05, (now - last) / 1000); last = now;
    pace(real);
    T.scale += (T.goal - T.scale) * Math.min(1, real * (1000 / (T.ease || 250)) * 2.2);
    let dt = real * T.scale; if (T.freeze > 0){ T.freeze -= real; dt = 0; }
    T.t += dt;
    camera_(real);
    U.uAb.value *= Math.exp(-real * 5); U.uSlow.value += ((T.goal < .5 ? 1 : 0) - U.uSlow.value) * Math.min(1, real * 6);
    // the Smiths
    for (const e of ALL){
      if (e.still){ continue; }
      if (e.mode === 'walk'){
        tmp.subVectors(e.goal, e.pos); tmp.y = 0; const d = tmp.length();
        if (d < .15){ e.mode = 'fight'; e.s.set('stance', 6); }
        else { e.pos.addScaledVector(tmp.normalize(), Math.min(d, 1.5 * dt)); e.yaw = faceYaw(e.pos, d > 2 ? e.goal : me.pos); e.pos.y = Math.max(0, e.pos.y - dt); walkPose(e, dt); }
      } else if (e.mode === 'fight' || e.mode === 'wind' || e.mode === 'strike' || e.mode === 'hold' || e.mode === 'rim'){
        e.yaw += (Math.atan2(Math.sin(faceYaw(e.pos, me.pos) - e.yaw), Math.cos(faceYaw(e.pos, me.pos) - e.yaw))) * Math.min(1, dt * 6);
        if (e.mode === 'fight'){ const d = Math.hypot(e.pos.x - me.pos.x, e.pos.z - me.pos.z); if (d > 2.4){ tmp.set(me.pos.x - e.pos.x, 0, me.pos.z - e.pos.z).normalize(); e.pos.addScaledVector(tmp, Math.min(d - 2.2, 1.6 * dt)); } }
      } else if (e.mode === 'stagger'){
        e.t -= dt; if (e.t <= 0){ e.mode = 'fight'; e.s.set('stance', 7); }
      } else if (e.mode === 'flown'){
        e.vel.y -= 14 * dt; e.pos.addScaledVector(e.vel, dt);
        if (e.pos.y <= 0){ e.pos.y = 0; e.vel.y = 0; e.vel.multiplyScalar(Math.exp(-dt * 3.2)); if (e.vel.lengthSq() > .5){ FX.sparks(e.pos.clone().add(tmp.set(0, .05, 0)), V(0, 1, 0).sub(e.vel.clone().normalize()), 3); if (Math.random() < .5) FX.spray(e.pos.clone().add(tmp.set(0, .1, 0)), V(0, 1, 0), 8); } else { e.mode = 'down'; e.s.set('down', 6); if (e.onDown) e.onDown(); } }
      }
      if (e.pole && e.mode !== 'swing'){ e.s.hand('R', e.pole.position); e.pole.quaternion.setFromEuler(new THREE.Euler(0, e.yaw, .2)); }
      if (e.gun){ e.s.hand('R', e.gun.position); e.gun.lookAt(camPos); }
      place(e);
      e.s.look(camPos);
      e.s.update(dt, T.t);
    }
    // they come at you
    if (B.ai && !B.done){
      B.nextAttack -= dt;
      if (B.nextAttack <= 0 && B.striking < B.maxStrike){
        const near = fighters().filter(e => e.mode === 'fight' && Math.hypot(e.pos.x - me.pos.x, e.pos.z - me.pos.z) < 3.2);
        if (near.length){ attack(near[Math.random() * near.length | 0]); B.nextAttack = rnd(1.5, 2.6) / Math.max(1, B.maxStrike * .8); } else B.nextAttack = .5;
      }
    }
    bullets(dt);
    // the shockwave pushing the rain back
    if (B.pushT >= 0){ B.pushT += real; const u = B.pushT / 1.2; ST.rain.uPushC.value.copy(B.pushC); ST.rain.uPushR.value = u * 36; ST.rain.uPushK.value = 4 * (1 - u); if (u >= 1){ B.pushT = -1; ST.rain.uPushK.value = 0; } }
    B.towers.forEach(t => { if (t.userData.flash){ t.userData.flash = Math.max(0, t.userData.flash - real * 1.5); t.material.emissiveIntensity = t.userData.base * (1 + t.userData.flash * 5); } });
    FX.update(dt || real * .02, camera);
    ST.update(T.t + 1000, dt, false);
    if (B.burnFrame) B.burnFrame(real);
    composer.render();
    requestAnimationFrame(frame);
  }
  // every shader built now, before it fades in (for the post-processing's buffer, everything shown and nothing culled,
  // the props they'll pick up included), so the first beats don't stall while they're compiled
  {
    const props = [pistol(THREE), sign(THREE), bulletProto.clone()]; props.forEach((o, i) => { o.position.set(i * 2, -40, 0); scene.add(o); });
    const hidden = [], culled = []; scene.traverse(o => { if (!o.visible && !o.isLight){ hidden.push(o); o.visible = true; } if ((o.isMesh || o.isPoints || o.isLine) && o.frustumCulled){ culled.push(o); o.frustumCulled = false; } });
    renderer.setRenderTarget(composer.readBuffer);
    try { await renderer.compileAsync(scene, camera); } catch (e) { try { renderer.compile(scene, camera); } catch (x) {} }
    renderer.setRenderTarget(null);
    composer.render();
    hidden.forEach(o => { o.visible = false; }); culled.forEach(o => { o.frustumCulled = true; }); props.forEach(o => scene.remove(o));
  }
  requestAnimationFrame(frame);
  window.__fight = {B, ALL, me, T, ST, composer, camera, U, strike:i => strike(ALL[i]), main, clickNow:() => { if (B.want){ const w = B.want; B.want = null; w(); } }, fighters};

  /* ---------- the beats ---------- */
  const run = async () => {
    // the crowd watching; he waits in the middle of the street, then comes to you
    H.help(null); me.yawGoal = 0; main.yaw = faceYaw(main.pos, me.pos); place(main); main.s.look(camPos); me.track = main;
    await wait(1400);
    await H.say(`${NAME}. Welcome back. We missed you.`, {ms:1400});
    main.mode = 'walk'; main.goal.set(0, 0, me.pos.z - 1.9);
    while (main.mode === 'walk' && !B.aborted) await wait(100);
    main.s.set('stance', 6);
    // the duel
    B.phase = 'duel'; B.canStrike = true; B.ai = true; B.maxStrike = 1; B.nextAttack = 2.6;
    H.help('click him to strike'); setTimeout(() => H.help(null), 4200);
    while (B.hits < 2 && !B.aborted) await wait(100);
    // the flurry: strike and block, too fast to follow
    B.ai = false; B.canStrike = false; B.phase = 'flurry'; while (B.striking) await wait(50);
    for (let k = 0; k < (reduce ? 2 : 8) && !B.aborted; k++){
      const his = k % 2 === 0, side = Math.random() < .5 ? 'L' : 'R';
      if (his){ main.s.set(side === 'R' ? 'punchR' : 'punchL', 26); main.s.punch(side, camPos); await wait(110); me.shake = .5; me.roll += rnd(-.06, .06); FX.spray(V().lerpVectors(main.s.hand(side, V()), camPos, .4), V(0, .5, 0), 50); FX.ring(V().lerpVectors(main.s.face(V()), camPos, .55), {size:.9, life:.3}); }
      else { main.s.set('block', 26); main.s.hit(Math.random() < .5 ? 'head' : 'body', side === 'L' ? 1 : -1); await wait(90); const at = main.s.hand(side, V()); FX.spray(at, V().subVectors(at, camPos).normalize().add(tmp.set(0, .3, 0)), 60); me.fovKick = .5; }
      await wait(rnd(120, 170));
    }
    // the hooks: both rights at once
    B.phase = 'hooks'; main.s.set('windR', 16); await wait(320);
    main.s.set('punchR', 30); main.s.punch('R', camPos); me.roll = -.25; await wait(110);
    hitStop(.18); H.flash(1, 600); U.uAb.value = 1.6; const mid = V().lerpVectors(main.s.face(V()), camPos, .5);
    FX.ring(mid, {size:5, life:.7}); FX.spray(mid, V(0, .6, 0), 260); main.s.hit('head', 1); B.hits++; H.count(B.hits, B.total);
    await wait(180);
    const from = main.pos.clone(); main.mode = 'flown'; main.vel.set(0, 1.5, -10); main.onDown = () => { FX.gouge(from, main.pos.clone()); main.onDown = null; };
    me.dash = {from:me.pos.clone(), to:me.pos.clone().add(V(0, 0, 4.2)), t0:performance.now(), ms:R(800)}; me.eye = 1.45; me.shake = 1.2;
    const skid = setInterval(() => FX.sparks(V(me.pos.x, .05, me.pos.z - .6), V(0, 1, -1), 6), 40); setTimeout(() => clearInterval(skid), R(800));
    await wait(1100); me.eye = 1.72;
    while (main.mode === 'flown') await wait(80);
    // he gets up; two of the crowd step out
    await wait(500); main.mode = 'fight'; main.s.set('stance', 3); main.goal.copy(main.pos);
    const pair = stepOut(2);
    // they take their places a few paces off, either side of him, and only then draw
    pair.forEach((e, i) => { e.goal.set(me.pos.x + (i ? 2.6 : -2.6) - Math.sin(me.yaw) * 6.5, 0, me.pos.z - Math.cos(me.yaw) * 6.5); });
    for (let k = 0; k < 60 && pair.some(e => e.mode === 'walk'); k++) await wait(100);
    // the guns: they draw, and time all but stops
    B.phase = 'guns'; me.track = pair[0];
    pair.forEach(e => { e.mode = 'hold'; e.gun = pistol(THREE); scene.add(e.gun); e.s.set('aim', 9); });
    await wait(700);
    slow(.04, 260);
    pair.forEach((e, i) => { for (let k = 0; k < 3; k++) setTimeout(() => fire(e, camPos.clone().add(tmp.set(rnd(-.25, .25), rnd(-.12, .2), 0))), i * 90 + k * 140); });
    await wait(700);
    H.help('click to stop them');
    const stopped = await Promise.race([click().then(() => true), new Promise(r => setTimeout(() => r(false), R(3200)))]);
    B.want = null; H.help(null);
    if (stopped){
      // the bullets stop in the air in front of you, and drop
      B.bullets.forEach(b => b.stopped = true); FX.ring(camPos.clone().addScaledVector(camera.getWorldDirection(tmp), 1.5), {size:2.2, life:1.2, color:0xdff7e6, opacity:.5, thin:true});
      await wait(900); slow(1, 400); B.bullets.forEach(b => { b.fall = true; b.v.set(rnd(-.2, .2), 0, rnd(-.2, .2)); });
    } else {
      // bend back under them
      const l0 = me.lean; me.lean = .75; me.duck = .5; me.roll = .2; await wait(1100); slow(1, 400); struck(null); await wait(500); me.lean = l0; me.duck = 0;
    }
    await wait(600);
    pair.forEach(e => { const g = e.gun; e.gun = null; const v = V(rnd(-1, 1), 2, rnd(-1, 1)); const t0 = performance.now(); (function f(){ const k = (performance.now() - t0) / 1000; g.position.addScaledVector(v, 1 / 60); v.y -= 9.8 / 60; g.rotation.x += .2; if (g.position.y > .03 && k < 2) requestAnimationFrame(f); else setTimeout(() => scene.remove(g), 1500); })(); e.mode = 'fight'; e.s.set('stance', 6); });
    // the duel again, all three
    B.phase = 'duel2'; B.canStrike = true; B.ai = true; B.maxStrike = 1; me.track = null;
    while (B.hits < 6 && !B.aborted) await wait(100);
    // the words
    B.ai = false; B.canStrike = false; B.phase = 'words'; while (B.striking) await wait(50);
    fighters().forEach(e => { e.mode = 'hold'; e.s.set('stance', 4); });
    main.s.set('idle', 3); me.track = main;
    await H.say(`Why, ${NAME}? Why do you persist?`, {ms:1300});
    await H.say('Because I choose to.', {you:true, ms:1100});
    // the air
    B.phase = 'air'; main.s.set('down', 8); me.duck = .35; await wait(450);
    const C = V(me.pos.x * .5 + main.pos.x * .5, 11, me.pos.z * .5 + main.pos.z * .5);
    ST.strike();
    const lift = {t0:performance.now(), from:main.pos.clone()};
    main.mode = 'air'; main.s.set('fly', 10); me.trackPitch = true;
    me.duck = 0;
    const climb = async () => { const t0 = performance.now(), ms = R(1200); while (true){ const k = Math.min(1, (performance.now() - t0) / ms); me.y = 9.5 * (1 - Math.pow(1 - k, 3)); main.pos.lerpVectors(lift.from, tmp.copy(C).add(V(0, -1.6, -1.6)), 1 - Math.pow(1 - k, 2)); me.pitch = .12 * k; if (k >= 1) break; await new Promise(r => requestAnimationFrame(r)); } };
    await climb();
    H.help('now'); await Promise.race([click(), new Promise(r => setTimeout(r, R(2000)))]); B.want = null; H.help(null);
    // the clash
    main.s.punch('R', camPos); hitStop(.22); H.flash(1, 900); U.uAb.value = 2;
    B.pushC.copy(C); B.pushT = 0; FX.ring(C, {size:16, life:1.2, opacity:.7, thin:true}); FX.ring(C, {size:9, life:.8, opacity:.5}); FX.spray(C, V(0, 0, 1), 300);
    B.towers.forEach(t => { if (Math.abs(t.position.z - C.z) < 22){ t.userData.base ??= t.material.emissiveIntensity; t.userData.flash = 1; const sx = Math.sign(t.position.x), face = t.position.x - sx * (t.geometry.parameters.width / 2); FX.shards(V(face, rnd(7, 15), t.position.z + rnd(-3, 3)), small ? 60 : 140, V(-sx, .2, 0)); } });
    B.hits++; H.count(B.hits, B.total);
    await wait(260);
    // you both fall: him down the street, you into the road
    main.mode = 'flown'; main.vel.set(0, -4, -9); me.track = null; me.trackPitch = false;
    const fall = async () => { const t0 = performance.now(), ms = R(650), y0 = me.y; while (true){ const k = Math.min(1, (performance.now() - t0) / ms); me.y = y0 * (1 - k * k); me.pitch = .12 + k * .5; if (k >= 1) break; await new Promise(r => requestAnimationFrame(r)); } };
    await fall();
    FX.crater(me.pos); FX.dust(V(me.pos.x, .1, me.pos.z)); me.shake = 1.6; H.flash(.5, 500); me.eye = .45; me.pitch = .42; me.y = 0; me.track = null;
    // the crater: they gather at its rim
    B.phase = 'crater';
    await wait(500);
    const rim = [main, ...pair, ...stepOut(3)];
    rim.forEach((e, i) => { const a = i / rim.length * Math.PI * 2 + .4; e.mode = 'rim'; e.vel.set(0, 0, 0); e.pos.set(me.pos.x + Math.sin(a) * 3.7, .12, me.pos.z + Math.cos(a) * 3.7); e.s.snap('idle'); e.s.set('idle', 4); });
    await wait(2600);
    // up again, and they're everywhere
    const rise = async () => { const t0 = performance.now(), ms = R(1000); while (true){ const k = Math.min(1, (performance.now() - t0) / ms); me.eye = .45 + (1.72 - .45) * ease(k); me.pitch = .42 * (1 - ease(k)); if (k >= 1) break; await new Promise(r => requestAnimationFrame(r)); } };
    await rise();
    rim.forEach((e, i) => { e.pos.y = 0; e.mode = 'fight'; e.s.set('stance', 5); });
    stepOut(small ? 1 : 3, {ring:true});
    B.phase = 'brawl'; B.canStrike = true; B.ai = true; B.maxStrike = 2; B.nextAttack = 1.2;
    // the sign pole: one of them tears it up and swings it at your head
    (async () => {
      await wait(2200); if (B.aborted || B.phase !== 'brawl') return;
      const e = fighters().find(x => x !== main) || main; e.mode = 'hold';
      e.pole = sign(THREE); scene.add(e.pole); e.s.set('windR', 8); await wait(900);
      e.mode = 'swing'; e.s.set('swing', 16);
      const t0 = performance.now(); me.duck = .65; me.lean = .15;
      while (performance.now() - t0 < R(450)){ const k = (performance.now() - t0) / R(450); e.pole.position.copy(e.s.hand('R', tmp)); e.pole.quaternion.setFromEuler(new THREE.Euler(0, e.yaw - 1.4 + k * 3.2, 1.45)); await new Promise(r => requestAnimationFrame(r)); }
      FX.ring(V(me.pos.x, 1.9, me.pos.z), {size:2.5, life:.4}); await wait(350); me.duck = 0; me.lean = 0;
      const p = e.pole; e.pole = null; p.position.y = .05; p.quaternion.setFromEuler(new THREE.Euler(Math.PI / 2, rnd(0, 3), 0)); setTimeout(() => scene.remove(p), 4000);
      e.mode = 'fight'; e.s.set('stance', 6);
    })();
    while (B.hits < B.total && !B.aborted) await wait(100);
    // the end: they surround you
    B.ai = false; B.canStrike = false; B.phase = 'end'; while (B.striking) await wait(50);
    const ringOf = ALL.filter(e => !e.still);
    ringOf.forEach((e, i) => { const a = i / ringOf.length * Math.PI * 2; e.mode = 'walk'; e.goal.set(me.pos.x + Math.sin(a) * (1.6 + (i % 2) * .7), 0, me.pos.z + Math.cos(a) * (1.6 + (i % 2) * .7)); });
    crowd.filter(c => c.mode === 'watch').forEach(c => { c.still = false; c.mode = 'walk'; const a = rnd(0, Math.PI * 2); c.goal.set(me.pos.x + Math.sin(a) * 3.4, 0, me.pos.z + Math.cos(a) * 3.4); });
    await wait(1800);
    ALL.forEach(e => { if (e.mode !== 'walk') return; e.mode = 'hold'; e.s.set('idle', 4); });
    me.track = main;
    H.dram(`IT ENDS NOW, ${UP === 'STRANGER' ? 'SHREYAAN' : UP}`);
    await wait(1200);
    await H.say(`Everything that has a beginning has an end, ${NAME}.`, {ms:900});
    await H.letIn();
    B.done = true; H.help(null); H.count(0);
    // he takes you, and everything burns (burn.js)
    const {burn} = await import('./burn.js');
    await burn({THREE, root, H, U, scene, camera, ST, FX, ALL, me, pointer, reduce, B, name:NAME});
    return 'won';
  };
  let result;
  try { result = await Promise.race([run(), new Promise(r => { const t = setInterval(() => { if (B.aborted){ clearInterval(t); r('aborted'); } }, 120); })]); }
  catch (e){ console.error('fight: failed', e); result = 'aborted'; }
  // tear down
  alive = false; B.done = true;
  root.removeEventListener('pointermove', onMove); root.removeEventListener('pointerdown', onDown); removeEventListener('keydown', onKey, true); removeEventListener('resize', resize);
  start.cleanup = () => { try { ALL.forEach(e => e.s.dispose()); composer.dispose?.(); bloom.dispose(); ST.dispose(); H.dispose(); } catch (e) {} root.remove(); document.documentElement.classList.remove('ff-on'); };
  if (result !== 'won') start.cleanup();
  return result;
}

// no WebGL: no street, but his words, the button, and the page burns all the same
async function plain(root, H, NAME){
  root.insertAdjacentHTML('beforeend', `<p class="ff-msg">He's here, ${NAME}. This machine can't draw the street, but it doesn't need to.</p>`);
  await wait(1600);
  H.dram(`IT ENDS NOW, ${NAME.toUpperCase() === 'STRANGER' ? 'SHREYAAN' : NAME.toUpperCase()}`);
  await H.say(`Everything that has a beginning has an end, ${NAME}.`, {ms:900});
  await H.letIn();
  const {burn} = await import('./burn.js');
  await burn({root, H, reduce, plain:true, pointer:{x:innerWidth / 2, y:innerHeight / 2}, name:NAME});
  start.cleanup = () => { root.remove(); document.documentElement.classList.remove('ff-on'); };
  return 'won';
}
// after 'won': the overlay goes (the page underneath has burned gold by then)
async function release(){ const r = document.querySelector('.ff'); document.documentElement.classList.remove('ff-on'); if (r){ r.classList.remove('on'); await new Promise(x => setTimeout(x, 900)); } if (start.cleanup) start.cleanup(); start.cleanup = null; }

window.FIGHT = {start, release};
export {release};
