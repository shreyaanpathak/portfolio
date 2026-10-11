"""Group 7.2 and its second pass: the siege. It starts paused until you take the helm; the Sentinels pour in and a
shot down the middle (with aim assist) brings one down; the one line of HUD counts them and then points to the exit;
V switches to the chase camera and back; in first person they only come at you from in front; the load comes down
when the frame rate does; the opening clears and flying out wins; losing the hull loses; phones get it too, machines
without WebGL skip it."""
import sys, time, json
from playwright.sync_api import sync_playwright
from pw import shot, check, done, chrome, tab, GPU, NOGL, BASE

ONLY = sys.argv[1:]
want = lambda k: not ONLY or k in ONLY
fails = []
with sync_playwright() as p:
    b = chrome(p, GPU)
    def game(play=True):
        pg, errs = tab(b, 'Failed to load resource', w=1440)
        pg.goto(BASE + '/main/events/siege/play.html', wait_until='load'); pg.wait_for_function('() => window.__siege && __siege.S.ready', timeout=120000)
        pg.mouse.move(720, 450); time.sleep(.5)
        if play: pg.evaluate('() => { __siege.play(); __siege.skip(); }')   # (past the opening: the 'opening' part plays it)
        return pg, errs
    ST = "() => ({t: __siege.S.t, kills: __siege.S.kills, hull: __siege.S.hull, open: __siege.S.open, alive: __siege.F.list.filter(f => f.alive()).length, view: __siege.P.view})"
    if want('fight'):
        pg, errs = game(play=False)
        check(pg.evaluate("() => document.querySelector('.sg').classList.contains('paused') && __siege.S.paused"), 'it waits, paused, until you take the helm', fails)
        pg.evaluate('() => { __siege.play(); __siege.skip(); }'); time.sleep(6); s0 = pg.evaluate(ST)
        check(s0['alive'] >= 1, f'Sentinels pour in through the opening ({s0})', fails)
        shot(pg, 'siege_fight')
        # face one and hold the trigger: the crosshair is the middle of the view, the ship follows your eyes
        hit = False
        for _ in range(30):
            ok = pg.evaluate("() => { const f = __siege.F.list.find(f => f.alive() && f.state !== 'enter'); if (!f) return false; __siege.P.face(f.head(new __siege.THREE.Vector3())); return true; }")
            if ok:
                pg.mouse.down(); time.sleep(.4); pg.mouse.up()
                if pg.evaluate("() => __siege.S.mine") > 0: hit = True; break
            time.sleep(.25)
        check(hit, f'a Sentinel in the middle of the view goes down to the emitters ({pg.evaluate(ST)})', fails)
        txt = pg.evaluate("() => document.querySelector('.sg-obj').textContent")
        check('Take them down.' in txt and f"{min(pg.evaluate('() => __siege.S.kills'), 14)} of 14" in txt, f'the one line of HUD counts them ({txt!r})', fails)
        pg.keyboard.press('v'); time.sleep(1.2); v1 = pg.evaluate("() => __siege.P.view"); shot(pg, 'siege_third'); pg.keyboard.press('v'); time.sleep(.6); v2 = pg.evaluate("() => __siege.P.view")
        check(v1 == 'fp' and v2 == 'tp', f'V: to the helm and back behind the ship ({v1}, {v2})', fails)
        fps = pg.evaluate("() => new Promise(r => { let n = 0; const t0 = performance.now(); (function f(){ n++; if (performance.now() - t0 < 2000) requestAnimationFrame(f); else r(n / 2); })(); })")
        print('   fps', fps, 'level', pg.evaluate('() => __siege.budget.level'), 'gpu', pg.evaluate('() => __siege.gpu.name.slice(0, 30)'))
        check(not errs, f'fight: no errors {errs[:3]}', fails)
        pg.close()
    if want('view'):
        pg, errs = game(play=False)
        check(pg.evaluate("() => __siege.P.view") == 'tp', 'it starts behind the ship (third person)', fails)
        box = pg.evaluate("() => { const f = __siege.F.list[0], T = __siege.THREE; f.rig.visible = true; f.rig.updateMatrixWorld(true); const b = new T.Box3().setFromObject(f.body); f.rig.visible = false; return b.getSize(new T.Vector3()).toArray(); }")
        check(max(box) >= 12, f'the hunters are huge (about 15 m: {[round(x, 1) for x in box]})', fails)
        pg.close()
    if want('latch'):
        pg, errs = game(); time.sleep(4)
        pg.evaluate("() => { __siege.S.hull = 99; }")
        # one comes at the hull: it grabs on, shakes the ship, and stays outside it
        r = pg.evaluate("""() => new Promise(res => { const s = __siege, T = s.THREE, f = s.F.list.find(x => x.alive() && x.state !== 'enter') || s.F.list[0]; f.rig.visible = true; f.eyeLevel = 1;
          s.P.ship.updateMatrixWorld(); const at = new T.Vector3(4, 1, -2).applyMatrix4(s.P.ship.matrixWorld); f.state = 'lunge'; f.pos.copy(at); f.rig.position.copy(at); f.rig.updateMatrixWorld(true);
          let closest = 99; const t0 = performance.now();
          (function g(){ if (s.latch.list.length){ const d = f.head(new T.Vector3()).applyMatrix4(s.P.ship.matrixWorld.clone().invert()); closest = Math.min(closest, Math.hypot(d.x / 5, d.y / 3.6, d.z / 11.5)); }
            if (performance.now() - t0 < 1500) requestAnimationFrame(g); else res({n:s.latch.list.length, shake:s.latch.shake, closest, state:f.state}); })(); })""")
        shot(pg, 'siege_latched_tp')
        check(r['n'] == 1 and r['shake'] > 0, f"a Sentinel at the hull grabs on and shakes the ship ({r})", fails)
        check(r['closest'] >= .95, f"and it stays outside the hull ({r['closest']:.2f} of the hull's size)", fails)
        pg.evaluate("() => { __siege.S.emp = 1; __siege.empFire(); }"); time.sleep(.3)
        check(pg.evaluate("() => __siege.latch.list.length") == 0, 'the EMP frees it', fails)
        # one on the right: a double tap of D flings it off
        pg.evaluate("""() => { const s = __siege, T = s.THREE, f = s.F.list.find(x => x.state !== 'latched'); f.rig.visible = true; f.eyeLevel = 1; s.P.ship.updateMatrixWorld(); s.latch.try(f, new T.Vector3(5, 0, 0).applyMatrix4(s.P.ship.matrixWorld)); }""")
        n1 = pg.evaluate("() => __siege.latch.list.length")
        pg.keyboard.press('KeyD'); time.sleep(.1); pg.keyboard.press('KeyD'); time.sleep(.4)
        check(n1 == 1 and pg.evaluate("() => __siege.latch.list.length") == 0, 'a hard roll (D twice) flings off the one on that side', fails)
        # first person: the one that grabs you is on the windows
        pg.keyboard.press('v'); time.sleep(.6)
        pg.evaluate("""() => { const s = __siege, T = s.THREE, f = s.F.list.find(x => x.state !== 'latched'); f.rig.visible = true; f.eyeLevel = 1; s.P.ship.updateMatrixWorld(); s.latch.glass(true); s.latch.try(f, new T.Vector3(0, 2, -9).applyMatrix4(s.P.ship.matrixWorld)); }""")
        time.sleep(.6); shot(pg, 'siege_latched_fp')
        check(not errs, f'latch: no errors {errs[:3]}', fails)
        pg.close()
    if want('opening'):
        pg, errs = game(play=False)
        SH = "() => { const p = __siege.P.ship.position; return [p.x, p.y, p.z, __siege.S.phase]; }"
        # the bays: every one has a ship on it but yours, a mix of dropships and copies of the Nebuchadnezzar
        B = pg.evaluate("""() => { const s = __siege, me = s.P.ship.position;
          const mine = s.Z.docks.reduce((b, d, i) => d.pos.distanceTo(me) < s.Z.docks[b].pos.distanceTo(me) ? i : b, 0);
          const on = s.Z.docks.map(d => s.fleet.docked.filter(x => Math.hypot(x.group.position.x - d.pos.x, x.group.position.z - d.pos.z) < 8).map(x => x.kind));
          return {mine, on}; }""")
        others = [k for i, k in enumerate(B['on']) if i != B['mine']]
        kinds = {k for ks in others for k in ks}
        check(not B['on'][B['mine']] and all(len(k) == 1 for k in others) and kinds == {'dropship', 'neb'}, f"every bay but yours has a ship, dropships and Nebuchadnezzars both ({B})", fails)
        # the drill: watched from start to floor, it comes down through the opening at the top
        pg.evaluate("""() => { const s = __siege; s.drill = []; (function f(){ const b = s.dig.ball; if (b.visible) s.drill.push([b.position.x, b.position.y, b.position.z]); if (!s.dig.done) requestAnimationFrame(f); })(); }""")
        s0 = pg.evaluate(SH); pg.evaluate('() => __siege.play()'); time.sleep(1.5)
        pg.keyboard.press('KeyW'); time.sleep(1); s1 = pg.evaluate(SH)
        moved = sum((a - b) ** 2 for a, b in zip(s0[:3], s1[:3])) ** .5
        check(s0[3] == 'docked' and moved < .05, f'it starts on the pad, still, and W does nothing yet (moved {moved:.2f} m, {s1[3]})', fails)
        time.sleep(5); shot(pg, 'siege_open_dust')
        fps = pg.evaluate("() => new Promise(r => { let n = 0; const t0 = performance.now(); (function f(){ n++; if (performance.now() - t0 < 2000) requestAnimationFrame(f); else r(n / 2); })(); })")
        print(f'   fps during the dust {fps:.0f}')
        time.sleep(2.5); shot(pg, 'siege_open_teeth')
        ok = True
        try: pg.wait_for_function("() => __siege.S.phase === 'ready'", timeout=20000)
        except Exception: ok = False
        check(ok, f"the digger breaks through and it's done within 20 s ({pg.evaluate('() => __siege.dig.t').__round__(1)} s)", fails)
        shot(pg, 'siege_open_hole')
        D = pg.evaluate("""() => { const s = __siege, d = s.drill, top = s.Z.top.y, first = d[0] || [0, 0, 0], last = d[d.length - 1] || [0, 0, 0];
          return {n:d.length, top, first:first.map(v => +v.toFixed(1)), firstR:+Math.hypot(first[0], first[2]).toFixed(1), last:last.map(v => +v.toFixed(1)), hole:[s.dig.hole.at.y, s.dig.hole.n.y].map(v => +v.toFixed(2))}; }""")
        check(D['n'] > 20 and D['first'][1] > D['top'] - 30 and D['firstR'] < 20 and D['last'][1] < 12 and D['hole'][0] > D['top'] - 30 and D['hole'][1] < -.9, f"the drill comes in from the top, through the opening, and falls to the floor; they come in after it ({D})", fails)
        try: pg.wait_for_function("() => __siege.F.list.some(f => f.alive() && f.pos.distanceTo(__siege.dig.hole.at) < 60)", timeout=12000); out = True
        except Exception: out = False
        check(out, 'then the Sentinels come out of the hole', fails)
        pg.keyboard.press('KeyW'); time.sleep(1); s2 = pg.evaluate(SH)
        check(s2[3] == 'flight' and sum((a - b) ** 2 for a, b in zip(s1[:3], s2[:3])) ** .5 > 3, f'after the go, W lifts off ({s2[3]})', fails)
        check(not errs, f'opening: no errors {errs[:3]}', fails)
        pg.close()
    if want('ui'):
        pg, errs = game(play=False); time.sleep(.5)
        LOOK = """() => { const bad = []; document.querySelectorAll('.sg, .sg *').forEach(e => { const s = getComputedStyle(e), ls = parseFloat(s.letterSpacing) || 0, fs = parseFloat(s.fontSize) || 16;
            if (s.textTransform === 'uppercase' || ls / fs > .05) bad.push((e.className || e.tagName) + ' ' + s.textTransform + ' ' + s.letterSpacing); });
          return {bad, kbd:document.querySelectorAll('.sg kbd').length, job:document.querySelector('.sg-obj b').textContent, count:document.querySelector('.sg-obj span').textContent,
            pause:document.querySelector('.sg-pause').innerText.trim(), caps:[...document.querySelectorAll('.sg *')].filter(e => e.children.length === 0 && /[A-Z]{4,}/.test(e.textContent.replace(/EMP/g, ''))).map(e => e.textContent.slice(0, 30))}; }"""
        r = pg.evaluate(LOOK); shot(pg, 'siege_ui_pause')
        import re
        check(not r['bad'] and not r['kbd'], f"plain: no capitals by transform, no wide letter spacing, no key pills ({r['bad'][:3]}, {r['kbd']} kbd)", fails)
        check(not r['caps'], f"no words shouted in capitals ({r['caps'][:3]})", fails)
        check(re.fullmatch(r"[A-Z][^A-Z]*[.]", r['job'] or '') is not None and re.fullmatch(r"\d+ of 14", r['count']) is not None, f"the job reads as the operator's line, the count as n of 14 ({r['job']!r}, {r['count']!r})", fails)
        check(len(re.findall(r"[.!?](\s|$)", r['pause'])) == 1, f"the pause is one sentence ({r['pause']!r})", fails)
        pg.evaluate("() => { __siege.play(); __siege.skip(); }"); time.sleep(2); shot(pg, 'siege_ui')
        check(not errs, f'ui: no errors {errs[:3]}', fails)
        pg.close()
    if want('reduce'):
        pg, _ = tab(b, w=1440, reduced_motion='reduce'); cx = pg.context
        pg.goto(BASE + '/main/events/siege/play.html', wait_until='load'); pg.wait_for_function('() => window.__siege && __siege.S.ready', timeout=120000)
        pg.evaluate('() => __siege.play()'); t0 = time.time()
        try: pg.wait_for_function("() => __siege.S.phase === 'ready'", timeout=15000); ok = True
        except Exception: ok = False
        check(ok and pg.evaluate('() => __siege.dig.t') <= 5, f"reduced motion: the opening is over in about 4 s ({pg.evaluate('() => __siege.dig.t'):.1f} s of its own clock)", fails)
        seen = pg.evaluate("() => getComputedStyle(document.querySelector('.sg')).opacity")
        check(seen == '1', f'reduced motion: the siege is on screen, only still ({seen})', fails)
        cx.close()
    if want('ready'):
        # the EMP charged: its "ready" shows beside the bar
        pg, errs = game()
        pg.evaluate('() => { __siege.S.emp = 1; }'); time.sleep(.8)
        r = pg.evaluate("() => ({cls:document.querySelector('.sg').classList.contains('emp-ready'), seen:+getComputedStyle(document.querySelector('.sg-bars small')).opacity, text:document.querySelector('.sg-bars small').textContent})")
        check(r['cls'] and r['seen'] > .3 and r['text'] == 'ready', f'the EMP charged: "ready" shows ({r})', fails)
        check(not errs, f'ready: no errors {errs[:3]}', fails)
        pg.close()
    if want('front'):
        # in first person, every one that winds up to come at you is in front of you
        pg, errs = game(); pg.evaluate("() => { __siege.P.setView('fp'); }"); time.sleep(6)   # (they take a few seconds to come in and settle)
        pg.evaluate("() => { __siege.S.hull = 99; }")
        bad, seen = 0, 0
        for _ in range(70):
            r = pg.evaluate("""() => { const s = __siege, T = s.THREE, c = s.P.camera.getWorldPosition(new T.Vector3()), f = s.P.forward(new T.Vector3()); let b = 0, n = 0;
              s.F.list.forEach(x => { if (x.state !== 'windup') return; n++; const d = x.head(new T.Vector3()).sub(c).normalize(); if (d.dot(f) < Math.cos(.8)) b++; }); s.P.look(18, 0); return [b, n]; }""")
            bad += r[0]; seen += r[1]; time.sleep(.2)
        check(seen > 0 and bad == 0, f'first person: they only come at you from in front (windups seen {seen}, out of view {bad})', fails)
        pg.close()
    if want('budget'):
        # the load follows the frame rate: slow frames bring the level down
        pg, errs = game(play=False)
        r = pg.evaluate("""async () => { const {budget} = await import('/main/events/siege/budget.js'); const B = budget([{n:1}, {n:2}, {n:3}], 2); const l0 = B.level;
          for (let i = 0; i < 200; i++) B.pace(1 / 25); const l1 = B.level; for (let i = 0; i < 900; i++) B.pace(1 / 60); return [l0, l1, B.level]; }""")
        check(r[0] == 2 and r[1] < 2 and r[2] > r[1], f'a struggling machine gets fewer Sentinels, a fast one more ({r})', fails)
        pg.close()
    if want('win'):
        pg, errs = game(); time.sleep(1)
        pg.evaluate("() => { const S = __siege.S; S.kills = 14; S.open = true; document.querySelector('.sg').classList.add('open'); const P = __siege.P, top = __siege.Z.top.y; P.ship.position.set(0, top - 22, 0); P.face(new __siege.THREE.Vector3(0, top + 80, .01)); }")
        time.sleep(.6); txt = pg.evaluate("() => document.querySelector('.sg-obj').textContent")
        pg.wait_for_function('() => window.RESULT', timeout=30000)
        check(pg.evaluate('() => window.RESULT') == 'won', f"flying out through the opening wins ({pg.evaluate('() => window.RESULT')})", fails)
        pg.close()
    if want('open'):
        pg, errs = game()
        pg.wait_for_function("() => __siege.F.list.some(f => f.alive())", timeout=30000)
        # the fourteenth one down opens it
        pg.evaluate("() => { const s = __siege; s.S.kills = 13; const f = s.F.list.find(x => x.alive()); s.kill(f, f.head(new s.THREE.Vector3())); }")
        time.sleep(.5); txt = pg.evaluate("() => document.querySelector('.sg-obj').textContent")
        check('The way out is open' in txt and pg.evaluate("() => document.querySelector('.sg').classList.contains('open')"), f'the fourteenth one down: the line says the exit is open, and the marker shows ({txt!r})', fails)
        shot(pg, 'siege_open')
        pg.close()
    if want('lose'):
        pg, errs = game()
        pg.evaluate("() => { __siege.S.hull = .01; }")
        pg.evaluate("() => __siege.F.list.forEach(f => { if (f.alive() && f.onStrike) f.onStrike(f); })")
        pg.evaluate("() => { if (__siege.S.hull > 0) __siege.S.over = 'lost'; }")
        pg.wait_for_function('() => window.RESULT', timeout=30000)
        check(pg.evaluate('() => window.RESULT') == 'lost' and pg.evaluate("() => !document.querySelector('.sg')"), 'losing the hull loses, and the overlay is gone', fails)
        pg.close()
    if want('phone'):
        pg, _ = tab(b, w=390, h=844, has_touch=True, is_mobile=True)
        pg.goto(BASE + '/main/events/siege/play.html', wait_until='load'); time.sleep(6)
        check(not pg.evaluate('() => window.RESULT') and pg.evaluate("() => /take the helm/i.test(document.body.innerText)"), 'phones get the siege too (game.js: for every device)', fails)
        pg.close()
    b.close()
    if want('nogl'):
        b2 = chrome(p, NOGL)
        pg, _ = tab(b2, w=1440)
        pg.goto(BASE + '/main/events/siege/play.html', wait_until='load')
        try:
            pg.wait_for_function('() => window.RESULT', timeout=40000); r = pg.evaluate('() => window.RESULT')
        except Exception:
            r = None
        check(r == 'skipped', f'without WebGL: a message, and the story goes on ({r})', fails)
        b2.close()
done(fails, 'siege')
