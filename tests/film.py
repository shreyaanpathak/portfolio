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
    python tests/film.py [ai] [cine]"""
import sys
from playwright.sync_api import sync_playwright
from pw import check, done, shot, BASE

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
    if want('cine'):
        import time
        DUR = {'walk': 4, 'face': 3, 'orbit': 3, 'replay': 1.2, 'follow': 2.5, 'hole': 2.5, 'crane': 3, 'over': 2.5}
        for q in ('', '?reduce=1'):
            pg = b.new_page(viewport={'width': 1280, 'height': 800}); pg.route('**/__mtime', lambda r: r.abort())
            errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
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
