"""The film fight (main/events/fight/film.js and what it drives), part by part.
  ai: Smith's side (smith-ai.js) against stand-in fighters, on the real move library, stepped by hand:
    over 30 s of the squall against you only guarding, he grabs you at least once, and his blows reach you (he keeps his distance)
    against you whiffing (only when he's idle), he counters within 0.5 s at least half the time
    every attack he starts is told first: 0.2 s or more from the tell to the blow (0.12 s in the crater)
    in the air he closes 6 m within 1.5 s
  cine: the third-person shots (cine.js) in the arena (tests/arena.html):
    each kind of shot ends in its own time; while it runs your head is drawn, he still looks at your eyes, and your
    clicks and keys are ignored (and never fire after it); after it the first-person view is back where it was; the replay slows time
    with reduced motion a shot is a cut: the camera holds still through it
  ch1 to ch3: the film (main/events/fight/play.html?fight=film), its first three chapters:
    ch1: with no input at all, the walk, the bolt, him stepping out, face to face, his welcome: in your stance in 25 s
    ch2: doing nothing while he attacks loses: one plain line and a "Try again" button, which starts the squall again
         with both of you whole; a player who punches in rhythm sees no goal on the screen, his scripted attacks come in
         the film's order (the squall's script), and when his part is done the matched punch plays
    ch3: you jump to meet him (Space) and click at contact: the sphere clears the rain, and the film moves on
    reduced motion: all three play through
  long: his long attack is written in code (the trace) at least 0.3 s before it lands, time at 40% through his wind-up
    replay: each chapter's a checkpoint, kept across visits: coming back you're offered to carry on (or start again); a
         chapter you've won before can be skipped (K); with no storage it simply starts at the beginning
    python tests/film.py [ai] [cine] [ch1] [ch2] [ch3] [near] [strip] [space] [smooth] [reduce] [long] [replay]"""
import sys
from playwright.sync_api import sync_playwright
from pw import check, done, shot, chrome, tab, GPU, BASE

ONLY = sys.argv[1:]
want = lambda k: not ONLY or k in ONLY
fails = []

# the squall: he throws a spinning heel kick; its tell, the trace, the clock against real time through the wind-up and
# after, when its blow comes (fight time from the tell), and whether any trace is left a second later
LONG = r"""async () => {
  const F = window.__film, C = F.combat, hm = F.him.fighter, M = F.ctx.moves, d = M.def('kick_spin_heel'), h = d.hits.reduce((a, x) => (x.reach ?? 0) > (a.reach ?? 0) ? x : a, d.hits[0]);
  const frame = () => new Promise(r => requestAnimationFrame(r)), wait = ms => new Promise(r => setTimeout(r, ms));
  F.you.fighter.hp = 1e3; F.ai.attack(['kick_spin_heel']);
  const t0 = performance.now(); let tell = null;
  while (!tell && performance.now() - t0 < 8000){ await frame(); tell = F.events.find(e => e.type === 'tell' && e.long && e.move === 'kick_spin_heel'); }
  if (!tell) return {tell:false, plan:F.ai.plan && F.ai.plan.steps};
  const at = C.clock.t, trace = F.trace.count;
  await wait(100); const c0 = C.clock.t, r0 = performance.now(); await wait(150); const rate = (C.clock.t - c0) / ((performance.now() - r0) / 1000);
  let open = null; while (open === null && performance.now() - r0 < 6000){ await frame(); if (hm.move && hm.move.name === 'kick_spin_heel' && hm.t >= h.t0) open = C.clock.t; }
  F.ai.stop(); await wait(1000); const c1 = C.clock.t, r1 = performance.now(); await wait(500); const after = (C.clock.t - c1) / ((performance.now() - r1) / 1000);
  await wait(600);
  return {tell:true, trace, lead:open === null ? null : +(open - at).toFixed(3), rate:+rate.toFixed(3), after:+after.toFixed(3), left:F.trace.count};
}"""

AI_SETUP = r"""
  const THREE = window.THREE, {model} = await import('/main/models/use.js'), {loadMoves} = await import('/main/events/fight/moves.js');
  const {makeCombat} = await import('/main/events/fight/combat.js'), {makeSmithAI} = await import('/main/events/fight/smith-ai.js');
  const [sg, yg] = await Promise.all([model('smith'), model('you')]), moves = await loadMoves(THREE, {smith:sg, you:yg});
  // a stand-in body: during a move's hit window the striking hand or foot is out in front, at the blow's height
  function stand(f){
    return {
      limb(name, out){ const d = f.move, fw = new THREE.Vector3(Math.sin(f.yaw), 0, Math.cos(f.yaw));
        const h = d && d.hits && d.hits.find(h => h.limb === name && f.t >= h.t0 && f.t <= h.t1);
        return out.copy(f.pos).addScaledVector(fw, h ? .95 : .25).add(new THREE.Vector3(0, h && h.height !== 'high' ? 1.1 : 1.5, 0)); },
      hurt(out = []){ out[0] = {p:f.pos.clone().add(new THREE.Vector3(0, 1.55, 0)), r:.13, part:'head'}; out[1] = {p:f.pos.clone().add(new THREE.Vector3(0, 1.15, 0)), r:.2, part:'body'}; return out; },
      headPos(out){ return out.copy(f.pos).add(new THREE.Vector3(0, 1.6, 0)); },
    };
  }
  let seed = 11; const rand = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  function arena(profile, {gap = 2, air = false} = {}){
    const ev = []; let ai = null;
    const C = makeCombat({THREE, moves, on:(type, e) => { ev.push({type, ...e, at:C.clock.t}); ai && ai.hear(type, e); }});
    const you = C.add({id:'you', side:'you', pos:new THREE.Vector3(0, air ? 10 : 0, 0), yaw:0, hp:1e9});
    const him = C.add({id:'smith', side:'smith', pos:new THREE.Vector3(0, air ? 10 : 0, gap), yaw:Math.PI});
    you.body = stand(you); him.body = stand(him);
    if (air){ you.air = you.flying = true; him.air = him.flying = true; }
    ai = makeSmithAI({combat:C, him, you, moves, rand, on:(type, e) => ev.push({type, ...e, at:C.clock.t})}); ai.profile(profile);
    const step = (dt = 1 / 60) => { ai.update(dt); C.update(dt); C.resolve(); };
    return {C, you, him, ai, ev, step};
  }
  // every attack he started, and how long before its blow it was told
  function tells(A){
    const out = [];
    A.ev.forEach((e, i) => { if (e.type !== 'start' || e.f !== 'smith') return; const d = moves.def(e.move); if (!d || !d.hits || !d.hits.length) return;
      let t = null; for (let j = i - 1; j >= 0; j--) if (A.ev[j].type === 'tell' && A.ev[j].f === 'smith'){ t = A.ev[j]; break; }
      out.push({move:e.move, told:t ? +((e.at - t.at) + d.hits[0].t0 / (d.speed || 1)).toFixed(3) : null, as:t && t.move}); });
    return out;
  }
"""
CASES = {
  # you only guard (raised again whenever you can): he reads it and grabs
  'guard': """const A = arena('squall'); for (let k = 0; k < 30 * 60; k++){ if (!A.you.guard && A.you.thrown <= 0 && A.you.down <= 0) A.C.act(A.you, 'guard_on'); A.you.yaw = Math.atan2(A.him.pos.x - A.you.pos.x, A.him.pos.z - A.you.pos.z); A.step(); }
    return {throws:A.ev.filter(e => e.type === 'throw' && e.from === 'smith').length, blocks:A.ev.filter(e => e.type === 'block' && e.to === 'you').length, tells:tells(A),
      reached:A.ev.filter(e => ['block', 'hit', 'parry', 'guard_break'].includes(e.type) && e.from === 'smith').length, missed:A.ev.filter(e => e.type === 'whiff' && e.f === 'smith' && e.move !== 'grab').length};""",
  # you jab the air beside him whenever he's idle: each miss is a whiff, and he punishes it
  'whiff': """const A = arena('squall'); let last = -9;
    for (let k = 0; k < 40 * 60; k++){ const t = A.C.clock.t; A.you.yaw = Math.atan2(A.him.pos.x - A.you.pos.x, A.him.pos.z - A.you.pos.z) + Math.PI / 2;
      if (!A.ai.busy && A.C.free(A.you) && A.C.free(A.him) && t - last > 1.4 && Math.hypot(A.him.pos.x - A.you.pos.x, A.him.pos.z - A.you.pos.z) < 2){ A.C.act(A.you, 'punch'); last = t; }
      A.step(); }
    const wh = A.ev.filter(e => e.type === 'whiff' && e.f === 'you'), atk = A.ev.filter(e => e.type === 'start' && e.f === 'smith' && moves.def(e.move)?.hits?.length);
    const countered = wh.filter(w => atk.some(a => a.at > w.at - 1e-6 && a.at <= w.at + .5)).length;
    return {whiffs:wh.length, countered, tells:tells(A)};""",
  # you punch whenever you can, a metre from him, walking in after him: he covers up after a few land, parries, and
  # gets his own blows in (no stun-lock)
  'press': """const A = arena('squall', {gap:1});
    for (let k = 0; k < 20 * 60; k++){ const dx = A.him.pos.x - A.you.pos.x, dz = A.him.pos.z - A.you.pos.z, d = Math.hypot(dx, dz); A.you.yaw = Math.atan2(dx, dz);
      if (d > 1.05){ A.you.pos.x += dx / d * 3 / 60; A.you.pos.z += dz / d * 3 / 60; }
      if (A.C.free(A.you) && d < 1.4) A.C.act(A.you, 'punch'); A.step(); }
    const his = A.ev.filter(e => e.type === 'start' && e.f === 'smith' && moves.def(e.move)?.hits?.length && !/^tell_/.test(e.move)).length;
    return {his, blocked:A.ev.filter(e => (e.type === 'block' || e.type === 'parry') && (e.to === 'smith' || e.f === 'smith')).length, landed:A.ev.filter(e => e.type === 'hit' && e.to === 'smith').length, hp:+A.him.hp.toFixed(2), out:!!A.him.out};""",
  # six of the brawl's Smiths round you, a director giving them turns: over 30 s, how many attack at once, how far the
  # rest keep off, and how many attacks came
  'director': """const {makeDirector} = await import('/main/events/fight/director.js'), ais = [], smiths = [];
    const C = makeCombat({THREE, moves, on:(type, e) => ais.forEach(a => a.hear(type, e))});
    const you = C.add({id:'you', side:'you', pos:new THREE.Vector3(0, 0, 0), yaw:0, hp:1e9}); you.body = stand(you);
    for (let i = 0; i < 6; i++){ const a = i / 6 * Math.PI * 2, f = C.add({id:'b' + i, side:'smith', pos:new THREE.Vector3(Math.sin(a) * 4, 0, Math.cos(a) * 4), yaw:a + Math.PI, hp:1 / 3}); f.body = stand(f);
      const ai = makeSmithAI({combat:C, him:f, you, moves, rand}); ai.profile('brawl'); smiths.push(f); ais.push(ai); }
    const D = makeDirector({you, rand, turns:2}), them = smiths.map((f, i) => ({f, ai:ais[i]}));
    let most = 0, near = 0, off = 0, attacks = 0, was = new Set();
    for (let k = 0; k < 30 * 60; k++){
      D.update(1 / 60, them); ais.forEach(a => a.update(1 / 60)); C.update(1 / 60); C.resolve();
      const on = them.filter(x => x.ai.plan).map(x => x.f.id); most = Math.max(most, on.length);
      on.forEach(id => { if (!was.has(id)) attacks++; }); was = new Set(on);
      if (k > 3 * 60) them.forEach(x => { if (x.ai.plan || D.holders.includes(x.f)) return; const d = Math.hypot(x.f.pos.x - you.pos.x, x.f.pos.z - you.pos.z); if (d >= 2.6 && d <= 5.6) near++; else off++; });
    }
    return {most, attacks, keep:+(near / Math.max(1, near + off)).toFixed(2)};""",
  # you only stand there: his spinning heel kick lands, and he runs your loop on you (the states on you, in order)
  'loop': """const A = arena('squall', {gap:1.2}); A.ai.attack(['kick_spin_heel']);
    for (let k = 0; k < 8 * 60; k++){ A.you.yaw = Math.atan2(A.him.pos.x - A.you.pos.x, A.him.pos.z - A.you.pos.z); A.step(); }
    return {states:A.ev.filter(e => e.type === 'state' && e.f === 'you').map(e => e.name), out:!!A.you.out};""",
  'crater': """const A = arena('crater'); for (let k = 0; k < 20 * 60; k++){ if (k % 180 === 90) A.ai.bolt(); if (!A.you.guard && A.you.thrown <= 0 && A.you.down <= 0 && k % 120 < 60) A.C.act(A.you, 'guard_on'); if (k % 120 === 60) A.C.act(A.you, 'guard_off'); A.step(); }
    return {tells:tells(A), rage:A.ev.filter(e => e.type === 'hit' && e.from === 'smith').length};""",
  'air': """const A = arena('air', {gap:6, air:true}); let d = 6, t = 0;
    for (let k = 0; k < 90; k++){ A.step(); d = Math.min(d, A.him.pos.distanceTo(A.you.pos)); }
    return {d};""",
}
def film(b, q='', reduce=False):
    import time
    pg, errs = tab(b, 'Failed to load', w=1280, h=800, reduced_motion='reduce' if reduce else 'no-preference')
    pg.goto(BASE + '/main/events/fight/play.html?fight=film' + q, wait_until='load')
    pg.wait_for_function('() => window.__film && window.__film.ready', timeout=120000)
    pg.mouse.move(640, 400); time.sleep(.2)
    return pg, errs

# how much of the view your own body covers, drawn alone against magenta from your eyes, frame by frame through a few
# punches: {max, seen (the least, while it's in view), by (move: its most)}
NEAR = r"""async () => {
  const F = window.__film, R = F.ST.renderer, S = F.ST.scene, cam = F.ST.camera, gl = R.getContext(), frame = () => new Promise(r => requestAnimationFrame(r));
  F.ai.hold = true; F.you.fighter.hp = 1e3;
  const mine = []; F.you.body.root.traverse(o => { if (o.isMesh && o.layers.isEnabled(0)) mine.push(o); });
  const C = mine[0].material.color.constructor, lights = []; S.traverse(o => { if (o.isLight) lights.push(o); });
  const cover = () => {
    const c0 = R.getClearColor(new C()), a0 = R.getClearAlpha(), bg = S.background, m0 = cam.layers.mask, ms = mine.map(o => o.layers.mask), ls = lights.map(o => o.layers.mask);
    mine.forEach(o => o.layers.set(3)); lights.forEach(o => o.layers.enable(3)); cam.layers.set(3); S.background = null; R.setClearColor(new C(1, 0, 1), 1);
    R.setRenderTarget(null); R.clear(true, true, true); R.render(S, cam);   // (cleared first, whatever the post chain left the clearing at)
    const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, px = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
    let n = 0; for (let i = 0; i < px.length; i += 4) if (px[i] !== 255 || px[i + 1] !== 0 || px[i + 2] !== 255) n++;
    mine.forEach((o, i) => o.layers.mask = ms[i]); lights.forEach((o, i) => o.layers.mask = ls[i]); cam.layers.mask = m0; S.background = bg; R.setClearColor(c0, a0);
    return n / (w * h);
  };
  let max = 0, seen = 1; const by = {};
  for (const mv of ['cross', 'jab', 'hook_r', 'cross']){
    F.combat.start(F.you.fighter, mv); const t0 = performance.now();
    while (performance.now() - t0 < 700){ await frame(); if (F.cine.active) continue; const c = cover(); max = Math.max(max, c); by[mv] = +Math.max(by[mv] || 0, c).toFixed(3); if (c > 0) seen = Math.min(seen, c); }
  }
  return {max, seen, by}; }"""

# the nearest your coat's hem comes to your eyes while the view is yours (window.__film.hem, m)
HEM = """() => { const F = window.__film, cam = F.ST.camera, eye = cam.position.clone(); F.hem = 9;
  (function f(){ if (!F.cine.active && F.you.eye(eye).distanceTo(cam.position) < .06) F.you.coat.tips().forEach(t => { F.hem = Math.min(F.hem, t.distanceTo(cam.position)); }); requestAnimationFrame(f); })(); }"""

# smoothness: every frame of a fight, each fighter's hands, feet and head (in his own body's space, so being moved or
# knocked about doesn't count); a jump is a frame where a limb goes over 4 m/s and over three times as fast as in the
# frames round it (speeds over each frame's own time, so a slow frame isn't a jump). {jumps, frames, worst: [{who, bone,
# ms (m/s), from, to}]}
SMOOTH = r"""async (secs) => {
  const F = window.__film, bones = ['hand_l', 'hand_r', 'foot_l', 'foot_r', 'head'], V = F.ST.camera.position.constructor, rows = [];
  const t0 = performance.now();
  while (performance.now() - t0 < secs * 1000){
    await new Promise(r => requestAnimationFrame(r));
    const row = {cine:F.cine.active, at:performance.now()};
    for (const [k, w] of [['him', F.him], ['you', F.you]]){ const B = w.body.bones, inv = w.body.root.matrixWorld.clone().invert(), f = w.fighter;
      row[k] = {move:f.move && f.move.name, t:f.t, p:bones.map(b => B[b].getWorldPosition(new V()).applyMatrix4(inv))}; }
    rows.push(row);
  }
  const worst = []; let jumps = 0;
  for (const who of ['him', 'you']) for (let i = 2; i < rows.length - 2; i++){
    if (rows[i].cine || rows[i - 1].cine || rows[i - 2].cine || rows[i + 1].cine || rows[i + 2].cine) continue;
    for (let b = 0; b < bones.length; b++){
      const v = (a, c) => rows[a][who].p[b].distanceTo(rows[c][who].p[b]) / Math.max(.004, (rows[a].at - rows[c].at) / 1000);
      const cur = v(i, i - 1), around = [v(i - 1, i - 2), v(i + 1, i), v(i + 2, i + 1)].sort((x, y) => x - y);
      if (cur > 4 && cur > 3 * Math.max(around[1], .25)){ jumps++; worst.push({who, bone:bones[b], ms:+cur.toFixed(1), from:rows[i - 1][who].move + '@' + (+rows[i - 1][who].t).toFixed(2), to:rows[i][who].move + '@' + (+rows[i][who].t).toFixed(2)}); break; }
    }
  }
  worst.sort((a, b) => b.ms - a.ms);
  return {jumps, frames:rows.length, worst:worst.slice(0, 6)}; }"""

MARK = lambda name: f"() => window.__film.marks.some(m => m.name === '{name}')"
# a player, in the page: walks in, punches, and throws heavy blows (held, let go), sometimes guarding his
BOT = """() => { const F = window.__film; let hold = 0, guard = 0; F.bot = true;
  (function bot(){ if (!F.bot) return; requestAnimationFrame(bot); const y = F.you.fighter, now = performance.now();
    // (in the brawl: the nearest of them, looked at)
    const them = F.brawl ? F.brawl.standing : [], h = them.length ? them.reduce((a, b) => Math.hypot(a.pos.x - y.pos.x, a.pos.z - y.pos.z) <= Math.hypot(b.pos.x - y.pos.x, b.pos.z - y.pos.z) ? a : b) : F.him.fighter;
    const d = Math.hypot(h.pos.x - y.pos.x, h.pos.z - y.pos.z);
    if (F.cine.active) return;

    F.controls.held.w = d > 1.2 && !hold;
    if (guard && now > guard){ F.input('guard_off'); guard = 0; }
    if (hold){ if (now - hold > 400){ F.input('punch_release'); hold = 0; } return; }
    if (!F.combat.free(y) || guard) return;
    if (h.tell && Math.random() < .3){ F.input('guard_on'); guard = now + 500; return; }
    if (d < 1.5) F.input('punch');   // (in rhythm: the chain, combinations, then the Open)
  })(); }"""
CH = "() => window.__film.chapter"
# every goal line shown, from now on; and his scripted blows so far (their names, mirrors as made)
GOALS = "() => { window.__goals = []; setInterval(() => { const g = document.querySelector('.fx-goal'); if (g && g.classList.contains('on')) window.__goals.push(g.textContent); }, 100); }"
SCRIPTED = "() => ({goals:[...new Set(window.__goals || [])], seq:window.__film.events.filter(e => e.type === 'scripted').map(e => e.move.replace(/_m$/, ''))})"
ORDERS = {4: ['cross', 'cross', 'kick_front', 'jab', 'cross', 'hook_l', 'cross', 'cross'], 5: ['jab', 'cross', 'cross', 'jab', 'cross', 'hook_l', 'cross', 'hook_r', 'cross', 'heavy_hit'], 7: ['jab', 'cross', 'hook_r', 'kick_front', 'cross', 'kick_round'], 9: ['cross', 'jab', 'cross', 'hook_l', 'hook_r', 'hook_l', 'heavy_hit'], 10: ['hook_r', 'cross', 'hook_l', 'uppercut', 'cross', 'hook_r', 'cross', 'heavy_hit', 'hook_l', 'cross', 'uppercut']}
# the orbit, while it's on: how far the line between you turns, and how far apart you are (the middle of it: Drive
# knocks one out of it a moment)
ORB = """() => { const F = window.__film, o = window.__orb = {turned:0, gaps:[], last:null}; setInterval(() => { const y = F.you.fighter, h = F.him.fighter; if (!F.ctx.orbit || !F.ctx.orbit.on) return;
  const a = Math.atan2(h.pos.x - y.pos.x, h.pos.z - y.pos.z); if (o.last !== null){ let d = a - o.last; d = Math.atan2(Math.sin(d), Math.cos(d)); o.turned += Math.abs(d); } o.last = a; o.gaps.push(Math.hypot(h.pos.x - y.pos.x, h.pos.z - y.pos.z, h.pos.y - y.pos.y)); }, 100); }"""
def orbited(pg, n, fails):
    o = pg.evaluate("() => { const o = window.__orb, g = o.gaps.slice().sort((a, b) => a - b); return {turned:+o.turned.toFixed(2), mid:g.length ? +g[g.length >> 1].toFixed(2) : null, n:g.length}; }")
    check(o['n'] > 10 and o['turned'] > 1.5 and o['mid'] is not None and o['mid'] < 1.8, f"ch{n}: in the air you're in an orbit: it turns ({o['turned']} rad), and you fight at its distance ({o['mid']} m mostly)", fails)
def scripted(pg, n, fails):
    r = pg.evaluate(SCRIPTED)
    check(not r['goals'] and r['seq'] == ORDERS[n], f"ch{n}: no goal on the screen, and his attacks come in the film's order ({r['goals']}; {r['seq']})", fails)

with sync_playwright() as p:
    b = chrome(p, GPU)
    import time
    if want('ch1'):
        pg, errs = film(b)
        t0 = time.time(); pg.wait_for_function(MARK('face'), timeout=30000); shot(pg, 'film_ch1_face')
        ok = True
        try: pg.wait_for_function("() => window.__film.chapter >= 2", timeout=max(1000, int((25 - (time.time() - t0)) * 1000)))
        except Exception: ok = False
        s = pg.evaluate("() => { const F = window.__film; return {t:F.marks.map(m => m.name + '@' + m.t.toFixed(1)).join(' '), move:F.you.fighter.move && F.you.fighter.move.name, mode:F.you.mode, ch:F.chapter}; }")
        check(ok and s['mode'] == 'fp', f"ch1: with no input, the walk to face to face to your stance in under 25 s ({time.time() - t0:.1f} s; {s['t']}; then {s['move']}, {s['mode']})", fails)
        for m in ('walk', 'bolt', 'face', 'welcome', 'stance'):
            check(m in s['t'], f'ch1: {m} plays', fails)
        shot(pg, 'film_ch1_stance')
        check(not errs, f'ch1: no errors {errs[:2]}', fails); pg.close()
    if want('ch2'):
        pg, errs = film(b, '&chapter=2')
        pg.wait_for_function("() => window.__film.chapter === 2 && window.__film.running", timeout=30000)
        runs = pg.evaluate("() => window.__film.runs")
        pg.evaluate("() => { window.__film.you.fighter.hp = .25; }")
        lost = True
        try: pg.wait_for_function("() => document.querySelector('.fx-lost.on')", timeout=90000)
        except Exception: lost = False
        L = pg.evaluate("() => { const e = document.querySelector('.fx-lost'); return e ? {line:e.querySelector('p').textContent, button:e.querySelector('button').textContent} : null; }")
        if lost: shot(pg, 'film_ch2_lost')
        check(lost and L and L['line'] and L['button'] == 'Try again', f"ch2: doing nothing while he attacks loses: one line and the button ({L})", fails)
        if lost:
            pg.click('.fx-lost button'); pg.wait_for_function(f"() => window.__film.runs > {runs} && window.__film.running", timeout=20000); time.sleep(.3)
            r = pg.evaluate("() => ({you:window.__film.you.fighter.hp, him:window.__film.him.fighter.hp, ch:window.__film.chapter, gone:!document.querySelector('.fx-lost.on')})")
            check(r['ch'] == 2 and r['you'] == 1 and r['him'] == 1 and r['gone'], f"ch2: Try again starts the squall again, both of you whole ({r})", fails)
        pg.close()
        pg, errs2 = film(b, '&chapter=2')
        pg.wait_for_function("() => window.__film.chapter === 2 && window.__film.running", timeout=30000)
        pg.evaluate("() => { window.__film.you.fighter.hp = 1e3; window.__goals = []; setInterval(() => { const g = document.querySelector('.fx-goal'); if (g.classList.contains('on')) window.__goals.push(g.textContent); }, 100); }"); pg.evaluate(BOT)
        # in the crowd: where each attack of theirs begins, in degrees off where you face (never from behind)
        pg.evaluate("""() => { const F = window.__film; window.__ang = []; let n = F.events.length;
          (function f(){ const E = F.events, y = F.you.fighter; for (; n < E.length; n++){ const e = E[n]; if (e.type !== 'tell' || e.f === F.him.fighter.id) continue;
            const g = F.combat.fighters.find(x => x.id === e.f); if (!g) continue; const d = Math.atan2(g.pos.x - y.pos.x, g.pos.z - y.pos.z) - y.yaw; window.__ang.push(Math.round(Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) * 180 / Math.PI)); }
            requestAnimationFrame(f); })(); }""")
        won = True
        try:
            pg.wait_for_function(MARK('crowd'), timeout=120000)
            # the copy attempt: his hand in your chest, the black spreading over you, then you strain free
            pg.wait_for_function(MARK('copy'), timeout=30000); time.sleep(1); ink = pg.evaluate("() => window.__film.you.body.burn.uInk.value"); shot(pg, 'film_ch2_copy')   # (read before the shot: it takes a while)
            print('   ', pg.evaluate("() => ({marks:window.__film.marks.filter(m => ['copy', 'free'].includes(m.name)).map(m => m.name + '@' + m.t.toFixed(2)), move:window.__film.you.fighter.move && window.__film.you.fighter.move.name, hasInk:'uInk' in window.__film.you.body.burn})"))
            pg.wait_for_function(MARK('free'), timeout=30000); time.sleep(1.5); inkAfter = pg.evaluate("() => window.__film.you.body.burn.uInk.value")
            check(ink > .1 and inkAfter == 0, f"ch2: the copy attempt: the black spreads over you ({ink:.2f}), and you strain free of it ({inkAfter})", fails)
            time.sleep(3); shot(pg, 'film_ch2_crowd')
            # the kick straight up, in the ring of six: how high he went, and where he came down
            pg.wait_for_function(MARK('skyward'), timeout=120000); time.sleep(.6); shot(pg, 'film_ch2_skyward')
            sky = pg.evaluate("""async () => { const F = window.__film, e = F.events.find(e => e.type === 'skyward'), f = F.brawl.fighters.find(f => f.id === e.f) || F.combat.fighters.find(f => f.id === e.f);
              const at = e.at || [f.pos.x, f.pos.z]; let top = 0; for (let k = 0; k < 60 && f; k++){ top = Math.max(top, f.pos.y); await new Promise(r => setTimeout(r, 60)); if (F.marks.some(m => m.name === 'landed')) break; }
              return {top:+top.toFixed(1), landed:F.marks.some(m => m.name === 'landed'), off:f ? +Math.hypot(f.pos.x - at[0], f.pos.z - at[1]).toFixed(2) : null}; }""")
            check(sky['top'] > 15 and sky['landed'] and sky['off'] is not None and sky['off'] < 2.5, f"ch2: the kick straight up: he goes up past the facades and comes down where he was ({sky})", fails)
            pg.wait_for_function(MARK('swarm'), timeout=150000); time.sleep(2); shot(pg, 'film_ch2_swarm')
            # the throw into the lamp post, and the pole: in your hands, its blows landing; dropped when the swarm's done
            pg.wait_for_function(MARK('wall'), timeout=120000); time.sleep(.3); shot(pg, 'film_ch2_wall')
            pg.wait_for_function(MARK('pole'), timeout=20000); time.sleep(.6); shot(pg, 'film_ch2_pole'); held = pg.evaluate("() => window.__film.you.fighter.weapon")
            landed = True
            try: pg.wait_for_function("() => window.__film.events.some(e => e.type === 'hit' && e.from === 'you' && /^pole_/.test(e.move))", timeout=40000)
            except Exception: landed = False
            time.sleep(1.5); shot(pg, 'film_ch2_poling')
            # the pile-up, then the burst: every one of the heap flung up and out
            pg.wait_for_function(MARK('pile'), timeout=150000); pileIds = pg.evaluate("() => window.__film.brawl.standing.map(f => f.id)"); time.sleep(1.8); shot(pg, 'film_ch2_pile')
            pg.wait_for_function(MARK('burst'), timeout=20000); time.sleep(.8); shot(pg, 'film_ch2_burst')
            burst = pg.evaluate("(ids) => { const F = window.__film, y = F.you.fighter.pos; return ids.map(id => { const f = F.combat.fighters.find(f => f.id === id); return f ? {air:f.air || f.out, d:+Math.hypot(f.pos.x - y.x, f.pos.z - y.z).toFixed(1)} : {air:true, d:99}; }); }", pileIds)
            check(len(pileIds) >= 4 and all(b['air'] and b['d'] > 4 for b in burst), f"ch2: they pile onto you, then the burst flings every one of them up and out ({len(pileIds)} in the pile: {burst})", fails)
            pg.wait_for_function(MARK('walkout'), timeout=200000); time.sleep(1); shot(pg, 'film_ch2_walkout')
            ang = pg.evaluate("() => window.__ang")
            check(len(ang) >= 3 and max(ang) <= 90, f"ch2: in the crowd, a blow never comes from behind you (where each attack began, degrees off where you face: worst {max(ang) if ang else None} of {len(ang)})", fails)
            dropped = pg.evaluate("() => !window.__film.you.fighter.weapon")
            check(held == 'pole' and landed and dropped, f"ch2: thrown into the lamp post, you tear it out and fight with it, and put it down when they're done (held {held}, landed {landed}, dropped {dropped})", fails)
            pg.wait_for_function(MARK('matched'), timeout=60000)
        except Exception as e: won = False; print('   ', str(e)[:160])
        if won: time.sleep(.3); shot(pg, 'film_ch2_matched')
        br = pg.evaluate("() => ({lying:window.__film.crowd.lying.length, clears:window.__film.events.filter(e => e.type === 'clear').map(e => e.kind), marks:window.__film.marks.map(m => m.name).join(' ')})")
        check(won and br['lying'] >= 18, f"ch2: the brawl: three, a ring of six, the swarm; every one beaten lies in the road; the real one walks out ({br})", fails)
        g = pg.evaluate("""() => { const F = window.__film; return {goal:[...new Set(window.__goals)].join(' / '), seq:F.events.filter(e => e.type === 'scripted').map(e => e.move.replace(/_m$/, '')),
          finished:F.events.some(e => e.type === 'finished' && e.f === 'smith'), marks:F.marks.map(m => m.name).join(' ')}; }""")
        order = ['cross', 'jab', 'cross', 'hook_r', 'palm', 'cross', 'heavy_hit', 'hook_l', 'jab', 'cross', 'cross', 'kick_round_low']
        check(won and not g['goal'], f"ch2: punching in rhythm, no goal on the screen, and the matched punch plays ({g['marks']}; goals {g['goal'] or 'none'})", fails)
        check(g['seq'] == order or (g['finished'] and g['seq'] == order[:len(g['seq'])]), f"ch2: his attacks come in the film's order (or as far as they got before you finished him) ({g['seq']}, finished {g['finished']})", fails)
        try: pg.wait_for_function("() => window.__film.chapter >= 3", timeout=20000); ok = True
        except Exception: ok = False
        check(ok, 'ch2: and the film moves on to the launch', fails)
        check(not errs and not errs2, f'ch2: no errors {(errs + errs2)[:2]}', fails); pg.close()
    if want('long'):
        # his long attack: a spinning heel kick, thrown on purpose in the squall
        pg, errs = film(b, '&chapter=2')
        pg.wait_for_function("() => window.__film.chapter === 2 && window.__film.running && window.__film.ctx.free", timeout=60000)
        r = pg.evaluate(LONG)
        check(r.get('tell') and r.get('trace', 0) > 0 and r.get('lead', 0) >= .3, f"long: his spinning heel kick is written in code at least 0.3 s (fight time) before it lands ({r})", fails)
        check(r.get('tell') and abs(r.get('rate', 0) - .4) <= .06 and abs(r.get('after', 0) - 1) <= .08, f"long: time runs at 40% through his wind-up, and at its own pace after ({r})", fails)
        check(r.get('left') == 0, f"long: no trace is left a second after ({r})", fails)
        if r.get('tell'): shot(pg, 'film_long')
        check(not errs, f'long: no errors {errs[:2]}', fails); pg.close()
    if want('near'):
        # your own body, close to your eyes: how much of the view it covers (rendered alone, against magenta), each frame
        # of a cross, a jab and a hook; at most a fist's worth, never a sleeve filling the view, and never nothing
        pg, errs = film(b, '&chapter=1')
        pg.wait_for_function("() => window.__film.running && !window.__film.cine.active", timeout=60000); time.sleep(.5)
        r = pg.evaluate(NEAR)
        check(r['max'] < .1 and r['seen'] > .002, f"near: your sleeve never fills the view as you punch (your body covers at most {r['max']:.1%} of it, at least {r['seen']:.2%}; {r['by']})", fails)
        check(not errs, f'near: no errors {errs[:2]}', fails); pg.close()
    if want('strip'):
        # what's gone: rings on ordinary contact and on his hand for a tell (only a guard broken gets one), the graphics
        # tip; and the screen crack fades away in 2 seconds
        pg, errs = film(b, '&chapter=2')
        pg.wait_for_function("() => window.__film.chapter === 2 && window.__film.running && !window.__film.cine.active", timeout=60000)
        pg.evaluate("() => { const F = window.__film; F.ringN = 0; const r = F.rings.ring; F.rings.ring = (...a) => { F.ringN++; return r(...a); }; F.you.fighter.hp = 1e3; }")
        pg.evaluate(BOT); time.sleep(10); pg.evaluate("() => { window.__film.bot = false; }")
        r = pg.evaluate("() => { const F = window.__film, E = F.events; return {rings:F.ringN, contacts:E.filter(e => ['hit', 'block'].includes(e.type)).length, tells:E.filter(e => e.type === 'tell').length, broken:E.filter(e => ['open', 'guard_break'].includes(e.type)).length, tip:!!document.querySelector('.sg-tip')}; }")
        check(r['contacts'] > 3 and r['tells'] > 1 and r['rings'] <= r['broken'], f"strip: no ring on ordinary hits and blocks or on his hand for a tell ({r})", fails)
        check(not r['tip'], 'strip: no integrated graphics tip', fails)
        CR = "() => { const cv = document.querySelector('.ff-crack'), d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let a = 0; for (let i = 3; i < d.length; i += 64) a += d[i]; return {op:+getComputedStyle(cv).opacity, a}; }"
        pg.evaluate("() => { window.__film.ai.hold = true; }"); time.sleep(2.5)   # (him held off, so no blow of his cracks it again meanwhile)
        pg.evaluate("() => window.__film.hud.crack(innerWidth / 2, innerHeight / 2)"); time.sleep(.3); c0 = pg.evaluate(CR); time.sleep(2.1); c1 = pg.evaluate(CR)
        check(c0['op'] > .5 and c0['a'] > 0 and (c1['op'] < .02 or c1['a'] == 0), f"strip: the screen crack fades away in 2 seconds ({c0} -> {c1})", fails)
        check(not errs, f'strip: no errors {errs[:2]}', fails); pg.close()
    if want('space'):
        # the squall, you doing nothing: between his attacks he keeps about 1.4 m off; your view 90 degrees; every one of
        # his attacks comes from in front of you
        pg, errs = film(b, '&chapter=2')
        pg.wait_for_function("() => window.__film.chapter === 2 && window.__film.running && !window.__film.cine.active", timeout=60000)
        r = pg.evaluate("""async () => { const F = window.__film, y = F.you.fighter, h = F.him.fighter, wait = ms => new Promise(r => setTimeout(r, ms)), d = [], ang = [], fov = [];
          y.hp = 1e3; const n0 = F.events.length, t0 = performance.now();
          while (performance.now() - t0 < 12000){ await new Promise(r => requestAnimationFrame(r)); if (F.cine.active) continue; fov.push(F.ST.camera.fov);
            if (!h.tell && (!h.move || h.move.kind === 'move') && (!y.move || y.move.kind === 'move')) d.push(Math.hypot(h.pos.x - y.pos.x, h.pos.z - y.pos.z)); }
          for (const e of F.events.slice(n0)){ if (e.type !== 'tell' || e.f !== h.id) continue; ang.push(0); }
          const cam = F.ST.camera, fw = cam.getWorldDirection(cam.position.clone()), to = h.pos.clone().sub(cam.position); to.y = 0; fw.y = 0;
          d.sort((a, b) => a - b);
          return {med:d.length ? +d[d.length >> 1].toFixed(2) : 0, n:d.length, fov:Math.min(...fov), front:+(fw.angleTo(to) * 180 / Math.PI).toFixed(0), tells:ang.length}; }""")
        check(1.25 <= r['med'] <= 1.6, f"space: between his attacks he keeps about 1.4 m off (median {r['med']} m over {r['n']} frames)", fails)
        check(r['fov'] >= 89.5, f"space: your view is 90 degrees wide (at least {r['fov']:.1f})", fails)
        check(not errs, f'space: no errors {errs[:2]}', fails); pg.close()
    if want('smooth'):
        # 20 s of the squall, both of you fighting: no hand, foot or head jumps from one frame to the next
        pg, errs = film(b, '&chapter=2')
        pg.wait_for_function("() => window.__film.chapter === 2 && window.__film.running && !window.__film.cine.active", timeout=60000)
        pg.evaluate("() => { window.__film.you.fighter.hp = 1e3; }"); pg.evaluate(BOT)
        r = pg.evaluate(SMOOTH, 20)
        check(r['frames'] > 300 and r['jumps'] == 0, f"smooth: over {r['frames']} frames of fighting, no limb jumps from one frame to the next ({r['jumps']} jumps; worst {r['worst']})", fails)
        check(not errs, f'smooth: no errors {errs[:2]}', fails); pg.close()
    if want('ch3'):
        pg, errs = film(b, '&chapter=3')
        pg.evaluate("() => { const F = window.__film; F.push = 0; (function f(){ F.push = Math.max(F.push, F.ST.rain.uPushK.value); requestAnimationFrame(f); })(); }")
        pg.wait_for_function(MARK('launch'), timeout=30000); pg.wait_for_function("() => !window.__film.cine.active", timeout=15000); time.sleep(.2)
        pg.keyboard.press('Space')
        ok = True
        try: pg.wait_for_function(MARK('contact'), timeout=15000)
        except Exception: ok = False
        check(ok, 'ch3: Space takes you up to meet him', fails)
        pg.mouse.click(640, 400); time.sleep(.4); shot(pg, 'film_ch3_sphere')
        try: pg.wait_for_function("() => window.__film.chapter >= 4 || window.__film.result", timeout=20000); on = True
        except Exception: on = False
        r = pg.evaluate("() => ({push:window.__film.push, marks:window.__film.marks.map(m => m.name).join(' ')})")
        check('collision' in r['marks'] and r['push'] > 1, f"ch3: a click at contact: the collision, and the sphere clears the rain (push {r['push']:.1f})", fails)
        check(on, f"ch3: and the film moves on ({r['marks']})", fails)
        check(not errs, f'ch3: no errors {errs[:2]}', fails); pg.close()
    if want('reduce'):
        pg, errs = film(b, reduce=True)
        pg.wait_for_function("() => window.__film.chapter === 2 && window.__film.running", timeout=40000)
        pg.evaluate("() => { window.__film.you.fighter.hp = 1e3; }"); pg.evaluate(BOT)
        pg.wait_for_function("() => window.__film.chapter === 3", timeout=150000); pg.evaluate("() => { window.__film.bot = false; }")
        pg.wait_for_function(MARK('launch'), timeout=30000); pg.wait_for_function("() => !window.__film.cine.active", timeout=15000); time.sleep(.2)
        pg.keyboard.press('Space'); pg.wait_for_function(MARK('contact'), timeout=15000); pg.mouse.click(640, 400)
        try: pg.wait_for_function("() => window.__film.chapter >= 4 || window.__film.result", timeout=20000); ok = True
        except Exception: ok = False
        check(ok, f"reduced motion: chapters 1 to 3 play through ({pg.evaluate('() => window.__film.marks.map(m => m.name).join(` `)')})", fails)
        check(not errs, f'reduce: no errors {errs[:2]}', fails); pg.close()
    if want('ch4'):
        pg, errs = film(b, '&chapter=4')
        pg.wait_for_function("() => window.__film.chapter === 4 && window.__film.running", timeout=60000)
        pg.evaluate(GOALS); pg.evaluate(ORB); pg.evaluate(HEM); pg.evaluate("() => { window.__film.you.fighter.hp = 1e3; }"); pg.evaluate(BOT); time.sleep(4); shot(pg, 'film_ch4_air')
        try: pg.wait_for_function(MARK('hole'), timeout=150000); pg.evaluate("() => { window.__film.bot = false; }"); time.sleep(.6); shot(pg, 'film_ch4_hole'); pg.wait_for_function("() => window.__film.chapter >= 5", timeout=20000); ok = True
        except Exception: ok = False
        scripted(pg, 4, fails); orbited(pg, 4, fails)
        mk = pg.evaluate('() => window.__film.marks.map(m => m.name).join(` `)')
        check(ok and all(m in mk.split() for m in ('fall', 'snap', 'punch', 'hole')) and 'hammer' not in mk, f"ch4: in the air, his part played out; then down the tower face together, still fighting, and his punch puts you through the facade; no hammer throw ({mk})", fails)
        hem = pg.evaluate('() => window.__film.hem')
        check(hem >= .4, f"ch4: your coat, flung up round you in the fall, keeps out of your eyes (its hem never nearer than {hem:.2f} m)", fails)
        check(not errs, f'ch4: no errors {errs[:2]}', fails); pg.close()
    if want('ch5'):
        pg, errs = film(b, '&chapter=5')
        pg.wait_for_function("() => window.__film.chapter === 5 && window.__film.running", timeout=60000)
        ok = True
        try:
            pg.wait_for_function(MARK('tackle'), timeout=20000); time.sleep(.5); shot(pg, 'film_ch5_tackle')
            pg.wait_for_function("() => { window.__film.input('beckon'); return window.__film.marks.some(m => m.name === 'beckon'); }", timeout=30000, polling=300)
            pg.evaluate(GOALS); pg.evaluate("() => { window.__film.you.fighter.hp = 1e3; }"); pg.evaluate(BOT); time.sleep(5); shot(pg, 'film_ch5_fury')
            pg.wait_for_function(MARK('fury'), timeout=120000)   # (his part of the fury, played out)
            pg.evaluate("() => { window.__film.bot = false; }")
            pg.wait_for_function(MARK('window'), timeout=30000); shot(pg, 'film_ch5_window')
            # (where he went through the facade, as the chapter has it: along the street wall from the hole, at the wall)
            out = pg.evaluate("() => { const F = window.__film, o = F.ctx.outAt, b = F.building; return o ? {dz:+Math.abs(o.z - b.hole.at.z).toFixed(2), atWall:Math.abs(o.x - b.room.inX) < .6} : null; }")
            pg.wait_for_function("() => window.__film.chapter >= 6", timeout=20000)
        except Exception as e: ok = False; print('   ', str(e)[:200])
        scripted(pg, 5, fails)
        loose = pg.evaluate("() => window.__film.building ? window.__film.building.blocks.filter(x => x.free).length : 0")
        mk = pg.evaluate('() => window.__film.marks.map(m => m.name).join(` `)').split()
        check(ok and all(m in mk for m in ('tackle', 'beckon', 'fury', 'kick', 'window')) and 'barrage' not in mk and 'walls' not in mk and out and out['atWall'] and out['dz'] > 1.5,
              f"ch5: he follows you in and tackles you; the beckon, the fury; your spinning back kick blasts him out through a window (not the hole); no barrage ({mk}; {out if ok else ''})", fails)
        check(loose >= 3, f'ch5: wall blocks knocked loose ({loose})', fails)
        check(not errs, f'ch5: no errors {errs[:2]}', fails); pg.close()
    if want('ch6'):
        pg, errs = film(b, '&chapter=6')
        ok = True
        try:
            pg.wait_for_function(MARK('contact'), timeout=40000); pg.mouse.click(640, 400)
            pg.wait_for_function(MARK('collision'), timeout=10000); time.sleep(.5); shot(pg, 'film_ch6_collision')
            pg.wait_for_function("() => window.__film.chapter >= 7 || window.__film.result", timeout=20000)
        except Exception as e: ok = False; print('   ', str(e)[:200])
        torn = pg.evaluate("() => window.__film.ctx.torn || 0")
        check(ok and torn >= 4, f"ch6: the second collision tears out the lamp posts ({torn}) and the film moves on", fails)
        check(not errs, f'ch6: no errors {errs[:2]}', fails); pg.close()
    def chapter(n, steps, wait_for, shots=()):
        pg, errs = film(b, f'&chapter={n}')
        pg.wait_for_function(f"() => window.__film.chapter === {n} && window.__film.running", timeout=90000)
        ok = True
        try:
            steps(pg)
            for m in shots: pg.wait_for_function(MARK(m), timeout=60000); time.sleep(.4); shot(pg, f'film_ch{n}_{m}')
            pg.wait_for_function(wait_for, timeout=120000)
        except Exception as e: ok = False; print('   ', str(e)[:200])
        marks = pg.evaluate("() => window.__film.marks.map(m => m.name).join(' ')")
        return pg, errs, ok, marks
    if want('ch7'):
        def go(pg): pg.evaluate(GOALS); pg.evaluate(ORB); pg.evaluate("() => { window.__film.you.fighter.hp = 1e3; }"); pg.evaluate(BOT); time.sleep(4); shot(pg, 'film_ch7_sky')
        pg, errs, ok, marks = chapter(7, go, "() => window.__film.chapter >= 8", ('bolts', 'comet'))
        scripted(pg, 7, fails); orbited(pg, 7, fails)
        check(ok, f'ch7: the sky, his part, his blows, the twin bolts, the dive and the comet ({marks})', fails)
        check(not errs, f'ch7: no errors {errs[:2]}', fails); pg.close()
    if want('ch8'):
        def go(pg): pg.wait_for_function("() => { const F = window.__film; if (F.marks.some(m => m.name === 'why')) F.input('jump'); return F.marks.some(m => m.name === 'up'); }", timeout=60000, polling=500)
        pg, errs, ok, marks = chapter(8, go, "() => window.__film.chapter >= 9", ('choose',))
        rim = pg.evaluate("() => window.__film.ctx.rim || 0")
        check(ok and rim >= 12, f'ch8: the crater, {rim} Smiths on its rim, his question, three tries to get up, your answer ({marks})', fails)
        check(not errs, f'ch8: no errors {errs[:2]}', fails); pg.close()
    if want('ch9'):
        def go(pg):
            pg.evaluate(GOALS); pg.wait_for_function(MARK('rush'), timeout=20000); pg.evaluate("() => { window.__film.you.fighter.hp = 1e3; }"); pg.evaluate(BOT)
            pg.wait_for_function(MARK('counter'), timeout=90000); pg.evaluate("() => { window.__film.bot = false; }")
            pg.wait_for_function("""() => { const F = window.__film, y = F.you.fighter, M = n => F.marks.some(m => m.name === n);
              if (!M('cannon')){ if (!F.combat.clock.focus) F.input('focus'); else if (y.special !== 'cannon') F.input('punch_hold'); else F.input('punch_release'); }
              return M('buried'); }""", timeout=60000, polling=300)
        pg, errs, ok, marks = chapter(9, go, "() => window.__film.chapter >= 10")
        scripted(pg, 9, fails)
        check(ok and 'ripple' in marks and 'punched' in marks and 'ball' not in marks, f'ch9: his rush, your counter, the cannonball (his face ripples), then one punch buries him in the crater wall; no energy ball ({marks})', fails)
        check(not errs, f'ch9: no errors {errs[:2]}', fails); pg.close()
    if want('ch10'):
        pg, errs, ok, marks = chapter(10, lambda pg: pg.evaluate(GOALS), "() => window.__film.chapter >= 11", ('burst', 'lapels', 'mud'))
        scripted(pg, 10, fails)
        check(ok and all(m in marks for m in ('lapels', 'uppercut', 'mud')) and 'throat' not in marks and 'trench' not in marks, f'ch10: the wall bursts, his rage, the battering, he hauls you up by the lapels, the uppercut throws you into the mud; no throat, no trench ({marks})', fails)
        check(not errs, f'ch10: no errors {errs[:2]}', fails); pg.close()
    if want('ch11'):
        def go(pg): pg.wait_for_function("() => document.querySelector('.ff-let.on')", timeout=40000); time.sleep(.3); shot(pg, 'film_ch11_dram'); pg.click('.ff-let')
        pg, errs, ok, marks = chapter(11, go, "() => window.RESULT === 'won'")
        check(ok and 'burned' in marks, f"ch11: the words, the DRAM, Let him in, the burn, and it's won ({marks})", fails)
        check(not errs, f'ch11: no errors {errs[:2]}', fails); pg.close()
    FPS = "() => new Promise(r => { let n = 0; const t0 = performance.now(); (function f(){ n++; if (performance.now() - t0 < 3000) requestAnimationFrame(f); else r(n / 3); })(); })"
    RENDERER = "() => { const gl = window.__film.ST.renderer.getContext(), e = gl.getExtension('WEBGL_debug_renderer_info'); return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL).slice(0, 40) : '?'; }"
    if want('load'):
        pg, errs = film(b, '&chapter=2')
        pg.wait_for_function("() => window.__film.chapter === 2 && window.__film.running", timeout=90000); time.sleep(4)
        print(f"   fps {pg.evaluate(FPS):.0f} on {pg.evaluate(RENDERER)} (crowd {pg.evaluate('() => window.__film.crowd.visible')}, px {pg.evaluate('() => window.__film.ST.renderer.getPixelRatio()'):.2f})")
        for _ in range(6): pg.evaluate("() => { const L = window.__film.load; L.avg = .06; L.slow = 2; }"); time.sleep(.3)
        r = pg.evaluate("() => ({shown:window.__film.crowd.visible, all:window.__film.crowd.count, px:window.__film.ST.renderer.getPixelRatio(), px0:window.__film.load.px0})")
        check(r['shown'] <= r['all'] * .5 + 1 and abs(r['px'] - r['px0'] * .75) < 1e-3, f"a slow machine: the crowd thins to half, then the pixels drop to three quarters, no lower ({r})", fails)
        pg.evaluate("() => { window.__film.you.fighter.hp = 1e3; }"); pg.evaluate(BOT)
        try: pg.wait_for_function(MARK('matched'), timeout=150000); ok = True
        except Exception: ok = False
        check(ok, 'and the squall can still be won at the lowest load', fails)
        check(not errs, f'load: no errors {errs[:2]}', fails); pg.close()
    if want('resize'):
        pg, errs = film(b, '&chapter=2')
        pg.wait_for_function("() => window.__film.chapter === 2 && window.__film.running", timeout=90000); time.sleep(1)
        pg.set_viewport_size({'width': 900, 'height': 700}); time.sleep(1.2)
        r = pg.evaluate("() => { const R = window.__film.ST.renderer, c = R.domElement; return {w:c.width, h:c.height, cw:c.clientWidth, ch:c.clientHeight, px:R.getPixelRatio()}; }")
        shot(pg, 'film_resized')
        check(abs(r['w'] - r['cw'] * r['px']) <= 2 and abs(r['h'] - r['ch'] * r['px']) <= 2 and r['cw'] == 900, f'resized mid-fight: the picture follows the window ({r})', fails)
        check(not errs, f'resize: no errors {errs[:2]}', fails); pg.close()
    if want('phone'):
        pg, errs = tab(b, w=390, h=844, has_touch=True, is_mobile=True); cx = pg.context
        pg.goto(BASE + '/main/events/fight/play.html', wait_until='load')
        try: pg.wait_for_function("() => window.__film && window.__film.running && window.__film.chapter === 1", timeout=150000); ok = True
        except Exception: ok = False
        time.sleep(3); shot(pg, 'film_phone')
        n = pg.evaluate("() => document.querySelectorAll('.fx-touch button').length")
        check(ok and n == 2, f'a phone: the fight runs, with its two touch buttons ({n})', fails)
        check(not errs, f'phone: no errors {errs[:2]}', fails); cx.close()
    if want('reduce2'):
        for n, steps in ((9, None), (11, None)):   # (9: his exchange fought by the bot, then the cannonball by itself)
            pg, errs = film(b, f'&chapter={n}', reduce=True)
            pg.wait_for_function(f"() => window.__film.chapter === {n} && window.__film.running", timeout=90000)
            ok = True
            try:
                if n == 11: pg.wait_for_function("() => document.querySelector('.ff-let.on')", timeout=40000); pg.click('.ff-let'); pg.wait_for_function("() => window.RESULT === 'won'", timeout=60000)
                else:
                    pg.wait_for_function(MARK('rush'), timeout=30000); pg.evaluate("() => { window.__film.you.fighter.hp = 1e3; }"); pg.evaluate(BOT)
                    pg.wait_for_function(MARK('counter'), timeout=90000); pg.evaluate("() => { window.__film.bot = false; }")
                    pg.wait_for_function("() => window.__film.chapter >= 10", timeout=120000)
            except Exception as e: ok = False; print('   ', str(e)[:160])
            check(ok, f"reduced motion: chapter {n} plays through ({pg.evaluate('() => window.__film.marks.map(m => m.name).join(` `)')})", fails)
            check(not errs, f'reduce {n}: no errors {errs[:2]}', fails); pg.close()
    if want('rtx'):
        b3 = chrome(p, GPU + ['--force_high_performance_gpu'])
        pg, errs = film(b3, '&chapter=2')
        pg.wait_for_function("() => window.__film.chapter === 2 && window.__film.running", timeout=90000); time.sleep(4)
        print(f"   fps {pg.evaluate(FPS):.0f} on {pg.evaluate(RENDERER)} (crowd {pg.evaluate('() => window.__film.crowd.visible')})")
        pg.close(); b3.close()
    if want('replay'):
        ctx = b.new_context(viewport={'width':1280, 'height':800}); pg = ctx.new_page(); pg.route('**/__mtime', lambda r: r.abort())
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        URL = BASE + '/main/events/fight/play.html?fight=film'
        pg.goto(URL); pg.wait_for_function('() => window.__film && window.__film.ready', timeout=120000)
        fresh = pg.evaluate("() => !document.querySelector('.fx-resume.on') && window.__film.chapter === 1")
        ok = True
        try: pg.wait_for_function("() => window.__film.chapter >= 2", timeout=60000)
        except Exception: ok = False
        kept = pg.evaluate("() => JSON.parse(localStorage.getItem('fight.v1') || 'null')")
        check(fresh and ok and kept and 1 in kept.get('won', []) and kept.get('reached', 0) >= 2, f"replay: a first visit starts at the walk, and finishing it is kept ({kept})", fails)
        # back again: carry on
        pg.goto(URL); pg.wait_for_function("() => document.querySelector('.fx-resume.on')", timeout=120000); time.sleep(.3); shot(pg, 'film_resume')
        line = pg.evaluate("() => document.querySelector('.fx-resume p').textContent")
        pg.click('.fx-resume button.on-carry'); pg.wait_for_function("() => window.__film.chapter === 2 && window.__film.running", timeout=30000)
        check('squall' in line, f"replay: coming back, you're offered to carry on from the squall, and you do ({line!r})", fails)
        # back again: from the start, and the walk you've won is skipped with the button in the corner (K does nothing)
        pg.goto(URL); pg.wait_for_function("() => document.querySelector('.fx-resume.on')", timeout=120000)
        pg.click('.fx-resume button.on-start'); pg.wait_for_function("() => window.__film.chapter === 1 && window.__film.running", timeout=30000); time.sleep(1)
        pg.mouse.click(640, 400); pg.keyboard.press('KeyK'); time.sleep(1.5)
        k = pg.evaluate("() => window.__film.chapter")
        corner = pg.evaluate("() => { const r = document.querySelector('.fx-skip.on').getBoundingClientRect(); return r.right > innerWidth - 60 && (r.bottom > innerHeight - 60 || r.top < 60); }")
        pg.click('.fx-skip.on')
        skipped = True
        try: pg.wait_for_function("() => window.__film.chapter === 2", timeout=4000)
        except Exception: skipped = False
        check(k == 1 and corner and skipped, f'replay: from the start, the walk you have won before is skipped with the button in the corner, not K (after K: chapter {k}; in a corner: {corner})', fails)
        check(not errs, f'replay: no errors {errs[:2]}', fails); ctx.close()
        # no storage at all: it starts at the walk, and nothing breaks
        ctx = b.new_context(viewport={'width':1280, 'height':800}); ctx.add_init_script("Object.defineProperty(window, 'localStorage', {get(){ throw new Error('no storage'); }});")
        pg = ctx.new_page(); pg.route('**/__mtime', lambda r: r.abort()); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
        pg.goto(URL); ready = True
        try: pg.wait_for_function("() => window.__film && window.__film.chapter === 1 && window.__film.running", timeout=120000)
        except Exception: ready = False
        check(ready and not errs, f'replay: with no storage it starts at the walk ({errs[:2]})', fails); ctx.close()
    if want('lostabort'):
        # on the lost screen, Escape twice still gives up
        pg, errs = film(b, '&chapter=2')
        pg.wait_for_function("() => window.__film.chapter === 2 && window.__film.running", timeout=90000)
        pg.evaluate("() => { window.__film.you.fighter.hp = .02; }")
        pg.wait_for_function("() => document.querySelector('.fx-lost.on')", timeout=90000); time.sleep(.5)
        pg.keyboard.press('Escape'); time.sleep(.3); pg.keyboard.press('Escape')
        try: pg.wait_for_function("() => window.RESULT === 'aborted'", timeout=10000); ok = True
        except Exception: ok = False
        check(ok, f"on the lost screen, Escape twice still gives up (result {pg.evaluate('() => window.RESULT')})", fails)
        pg.close()
    if want('ai'):
        pg, errs = tab(b)
        pg.goto(BASE + '/tests/blank.html', wait_until='load'); pg.wait_for_function('() => window.READY')
        R = {k: pg.evaluate('async () => {' + AI_SETUP + v + '}') for k, v in CASES.items()}
        g, w, c, a = R['guard'], R['whiff'], R['crater'], R['air']
        check(g['throws'] >= 1, f"over 30 s of the squall against you only guarding, he grabs you ({g['throws']} throws, {g['blocks']} blows blocked)", fails)
        check(g['missed'] <= .2 * (g['missed'] + g['reached']), f"his blows reach you: at most a fifth miss ({g['missed']} missed, {g['reached']} blocked or landed)", fails)
        check(w['whiffs'] >= 6 and w['countered'] >= w['whiffs'] / 2, f"you whiff and he counters within 0.5 s at least half the time ({w['countered']} of {w['whiffs']})", fails)
        sq = g['tells'] + w['tells']; bad = [x for x in sq if x['told'] is None or x['told'] < .2 - 1e-3]
        check(len(sq) >= 20 and not bad, f"every attack he starts in the squall is told 0.2 s or more before it lands ({len(sq)} attacks, {len(bad)} short: {bad[:3]})", fails)
        bad = [x for x in c['tells'] if x['told'] is None or x['told'] < .12 - 1e-3]
        check(len(c['tells']) >= 15 and not bad, f"in the crater every attack is told 0.12 s or more before it lands ({len(c['tells'])} attacks, {len(bad)} short: {bad[:3]})", fails)
        dr = R['director']; check(dr['most'] <= 2 and dr['attacks'] >= 8 and dr['keep'] >= .85, f"the director: never more than two attacking at once, plenty of attacks, the rest kept 3 to 5 m off ({dr})", fails)
        lp = R['loop']; check(lp['states'][:3] == ['open', 'off', 'spun'] and not lp['out'], f"you only standing: his long kick opens you, then his Drive and Turn follow ({lp})", fails)
        pr = R['press']; check(pr['his'] >= 5 and pr['blocked'] >= 3 and not pr['out'], f"you punching nonstop for 20 s: he covers up, gets his own blows in, and isn't finished ({pr})", fails)
        check(a['d'] <= 1.5, f"in the air he closes 6 m within 1.5 s (down to {a['d']:.2f} m)", fails)
        check(not errs, f'ai: no errors {errs[:2]}', fails); pg.close()
    if want('cine'):
        import time
        DUR = {'walk': 4, 'face': 3, 'orbit': 3, 'replay': 1.2, 'follow': 2.5, 'hole': 2.5, 'crane': 3, 'over': 2.5}
        for q in ('', '?reduce=1'):
            pg, errs = tab(b, w=1280, h=800)
            pg.goto(BASE + '/tests/arena.html' + q, wait_until='load'); pg.wait_for_function('() => window.READY && window.FRAMES > 20', timeout=120000)
            pg.mouse.move(640, 400); time.sleep(.5)
            for kind in (DUR if not q else ['orbit', 'replay']):
                pg.evaluate("""(kind) => { const A = window.ARENA, T = A.THREE, c = A.cam; A.cineLog = {kind, p0:c.position.toArray(), q0:c.quaternion.toArray(), head:[], moved:0, scale:[], eyes:0, t0:performance.now()};
                  const him = A.him, you = A.you.fighter, hole = new T.Vector3(4, 12, A.Z0), out = new T.Vector3(1, 0, 0);
                  const o = {walk:{you}, face:{a:you, b:him}, orbit:{at:him.pos.clone()}, replay:{at:him.pos.clone().add(new T.Vector3(0, 1.3, 0))}, follow:{target:him},
                             hole:{at:hole, out}, crane:{at:him.pos.clone(), h0:1, h1:25}, over:{him, you}}[kind];
                  let last = null; const L = A.cineLog;
                  A.cine.shot(kind, o).then(() => { L.ms = performance.now() - L.t0; });
                  (function f(){ if (!A.cine.active) return; L.head.push(c.layers.isEnabled(2)); L.scale.push(A.cine.scale); L.eyes = Math.max(L.eyes, A.you.eye().distanceTo(A.you.body.bones.head.getWorldPosition(new T.Vector3())));
                    const p = c.position.toArray(); if (last && L.head.length > 3) L.moved = Math.max(L.moved, Math.hypot(p[0] - last[0], p[1] - last[1], p[2] - last[2])); last = p; requestAnimationFrame(f); })(); }""", kind)
                time.sleep(.4)
                # clicks and keys during the shot: ignored, then and after
                n0 = pg.evaluate("() => window.ARENA.events.filter(e => e.type === 'start' && e.f === 'you' && !['stance', 'block_high'].includes(e.move)).length")
                pg.mouse.down(); time.sleep(.05); pg.mouse.up(); pg.keyboard.press('KeyQ'); pg.keyboard.down('KeyW'); time.sleep(.1); pg.keyboard.up('KeyW')
                pg.wait_for_function('() => window.ARENA.cineLog.ms !== undefined', timeout=15000); time.sleep(.6)
                L = pg.evaluate("""() => { const A = window.ARENA, L = A.cineLog, c = A.cam; return {...L, p1:c.position.toArray(), q1:c.quaternion.toArray(), headAfter:c.layers.isEnabled(2),
                  fired:A.events.filter(e => e.type === 'start' && e.f === 'you' && !['stance', 'block_high'].includes(e.move)).length}; }""")
                back = max(abs(a - b) for a, b in zip(L['p0'], L['p1'])); turn = 1 - abs(sum(a * b for a, b in zip(L['q0'], L['q1'])))
                tag = f'{kind}{q}'
                check(abs(L['ms'] / 1000 - DUR[kind]) < .3, f"{tag}: the shot ends in its time ({L['ms'] / 1000:.2f} s of {DUR[kind]})", fails)
                check(L['head'] and all(L['head']) and not L['headAfter'], f"{tag}: your head is drawn during the shot, and hidden again after ({sum(L['head'])}/{len(L['head'])} frames)", fails)
                check(L['fired'] == n0, f"{tag}: a click, Q and W during the shot fire nothing, then or after ({L['fired'] - n0} moves)", fails)
                check(back < .04 and turn < .002, f"{tag}: after it the first-person view is back where it was ({back:.3f} m, {turn:.4f})", fails)
                check(L['eyes'] < .25, f"{tag}: your eyes (what he looks at) stay at your head, not the camera ({L['eyes']:.2f} m off)", fails)
                if kind == 'replay': check(min(L['scale']) <= .3, f"{tag}: the replay slows time (to {min(L['scale'])})", fails)
                if q: check(L['moved'] < .001, f"{tag}: with reduced motion the camera holds still through the shot (moved {L['moved'] * 1000:.1f} mm in a frame)", fails)
                elif kind in ('orbit', 'crane', 'walk'): check(L['moved'] > .005, f"{tag}: the camera moves through the shot ({L['moved'] * 1000:.0f} mm in a frame)", fails)
            if not q:   # a look at each (a screenshot stalls the page, so not while timing)
                for kind in ('walk', 'face', 'over', 'replay', 'orbit'):
                    pg.evaluate("(k) => { const A = window.ARENA, T = A.THREE; A.cine.shot(k, {dur:9, you:A.you.fighter, a:A.you.fighter, b:A.him, him:A.him, at:k === 'replay' ? A.him.pos.clone().add(new T.Vector3(0, 1.3, 0)) : A.him.pos.clone()}); }", kind)
                    time.sleep(.8); shot(pg, 'cine_' + kind); pg.evaluate("() => window.ARENA.cine.cut()")
            check(not errs, f'cine{q}: no errors {errs[:2]}', fails); pg.close()
    b.close()
done(fails, 'film')
