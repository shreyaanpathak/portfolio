"""The film fight (main/events/fight/film.js and what it drives), part by part.
  ai: Smith's side (smith-ai.js) against stand-in fighters, on the real move library, stepped by hand:
    over 30 s of the squall against you only guarding, he grabs you at least once, and his blows reach you (he keeps his distance)
    against you whiffing (only when he's idle), he counters within 0.5 s at least half the time
    every attack he starts is told first: 0.2 s or more from the tell to the blow (0.12 s in the crater)
    in the air he closes 6 m within 1.5 s
    python tests/film.py [ai]"""
import sys
from playwright.sync_api import sync_playwright
from pw import check, done, BASE

ONLY = sys.argv[1:]
want = lambda k: not ONLY or k in ONLY
fails = []
ARGS = ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist']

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
  'crater': """const A = arena('crater'); for (let k = 0; k < 20 * 60; k++){ if (k % 180 === 90) A.ai.bolt(); if (!A.you.guard && A.you.thrown <= 0 && A.you.down <= 0 && k % 120 < 60) A.C.act(A.you, 'guard_on'); if (k % 120 === 60) A.C.act(A.you, 'guard_off'); A.step(); }
    return {tells:tells(A), rage:A.ev.filter(e => e.type === 'hit' && e.from === 'smith').length};""",
  'air': """const A = arena('air', {gap:6, air:true}); let d = 6, t = 0;
    for (let k = 0; k < 90; k++){ A.step(); d = Math.min(d, A.him.pos.distanceTo(A.you.pos)); }
    return {d};""",
}
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True, args=ARGS)
    if want('ai'):
        pg = b.new_page(); pg.route('**/__mtime', lambda r: r.abort())
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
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
        check(a['d'] <= 1.5, f"in the air he closes 6 m within 1.5 s (down to {a['d']:.2f} m)", fails)
        check(not errs, f'ai: no errors {errs[:2]}', fails); pg.close()
    b.close()
done(fails, 'film')
