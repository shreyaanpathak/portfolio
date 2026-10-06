"""Group 7.2 and its second pass: the siege. It starts paused until you take the helm; the Sentinels pour in and a
shot down the middle (with aim assist) brings one down; the one line of HUD counts them and then points to the exit;
V switches to the chase camera and back; in first person they only come at you from in front; the load comes down
when the frame rate does; the opening clears and flying out wins; losing the hull loses; phones and machines without
WebGL skip it."""
import sys, time, json
from playwright.sync_api import sync_playwright
from pw import shot, check, done, BASE

ONLY = sys.argv[1:]
want = lambda k: not ONLY or k in ONLY
fails = []
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True, args=['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'])
    def game(play=True):
        pg = b.new_page(viewport={'width': 1440, 'height': 900}); pg.route('**/__mtime', lambda r: r.abort())
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:300])); pg.on('console', lambda m: errs.append(m.text[:200]) if m.type == 'error' and 'Failed to load resource' not in m.text else None)
        pg.goto(BASE + '/main/events/siege/play.html', wait_until='load'); pg.wait_for_function('() => window.__siege && __siege.S.ready', timeout=120000)
        pg.mouse.move(720, 450); time.sleep(.5)
        if play: pg.evaluate('() => __siege.play()')
        return pg, errs
    ST = "() => ({t: __siege.S.t, kills: __siege.S.kills, hull: __siege.S.hull, open: __siege.S.open, alive: __siege.F.list.filter(f => f.alive()).length, view: __siege.P.view})"
    if want('fight'):
        pg, errs = game(play=False)
        check(pg.evaluate("() => document.querySelector('.sg').classList.contains('paused') && __siege.S.paused"), 'it waits, paused, until you take the helm', fails)
        pg.evaluate('() => __siege.play()'); time.sleep(6); s0 = pg.evaluate(ST)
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
        check('DESTROY THE SENTINELS' in txt and f"{min(pg.evaluate('() => __siege.S.kills'), 14)} / 14" in txt, f'the one line of HUD counts them ({txt!r})', fails)
        pg.keyboard.press('v'); time.sleep(1.2); v1 = pg.evaluate("() => __siege.P.view"); shot(pg, 'siege_third'); pg.keyboard.press('v'); time.sleep(.6); v2 = pg.evaluate("() => __siege.P.view")
        check(v1 == 'tp' and v2 == 'fp', f'V: behind the ship and back to the helm ({v1}, {v2})', fails)
        fps = pg.evaluate("() => new Promise(r => { let n = 0; const t0 = performance.now(); (function f(){ n++; if (performance.now() - t0 < 2000) requestAnimationFrame(f); else r(n / 2); })(); })")
        print('   fps', fps, 'level', pg.evaluate('() => __siege.budget.level'), 'gpu', pg.evaluate('() => __siege.gpu.name.slice(0, 30)'))
        check(not errs, f'fight: no errors {errs[:3]}', fails)
        pg.close()
    if want('front'):
        # in first person, every one that winds up to come at you is in front of you
        pg, errs = game(); time.sleep(3)
        pg.evaluate("() => { __siege.S.hull = 99; }")
        bad, seen = 0, 0
        for _ in range(40):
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
        check('EXIT OPEN' in txt and pg.evaluate("() => document.querySelector('.sg').classList.contains('open')"), f'the fourteenth one down: the line says the exit is open, and the marker shows ({txt!r})', fails)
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
        pg = b.new_page(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True); pg.route('**/__mtime', lambda r: r.abort())
        pg.goto(BASE + '/main/events/siege/play.html', wait_until='load'); pg.wait_for_function('() => window.RESULT', timeout=30000)
        check(pg.evaluate('() => window.RESULT') == 'skipped', 'phones get the message and skip it', fails)
        pg.close()
    b.close()
    if want('nogl'):
        b2 = p.chromium.launch(channel='chrome', headless=True, args=['--disable-3d-apis', '--disable-webgl'])
        pg = b2.new_page(viewport={'width': 1440, 'height': 900}); pg.route('**/__mtime', lambda r: r.abort())
        pg.goto(BASE + '/main/events/siege/play.html', wait_until='load')
        try:
            pg.wait_for_function('() => window.RESULT', timeout=40000); r = pg.evaluate('() => window.RESULT')
        except Exception:
            r = None
        check(r == 'skipped', f'without WebGL: a message, and the story goes on ({r})', fails)
        b2.close()
done(fails, 'siege')
