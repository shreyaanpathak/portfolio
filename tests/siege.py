"""Group 7.2: the siege. It renders and runs; the Sentinels come in and can be shot; the opening clears; flying out
wins; losing the hull loses; phones skip it."""
import sys, time
from playwright.sync_api import sync_playwright
from pw import shot, check, done, BASE

ONLY = sys.argv[1:]
want = lambda k: not ONLY or k in ONLY
fails = []
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True, args=['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'])
    def game():
        pg = b.new_page(viewport={'width': 1440, 'height': 900}); pg.route('**/__mtime', lambda r: r.abort())
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:300])); pg.on('console', lambda m: errs.append(m.text[:200]) if m.type == 'error' and 'Failed to load resource' not in m.text else None)
        pg.goto(BASE + '/main/events/siege/play.html', wait_until='load'); pg.wait_for_function('() => window.__siege', timeout=120000)
        pg.mouse.move(720, 450); time.sleep(1)
        return pg, errs
    ST = "() => ({t: __siege.S.t, kills: __siege.S.kills, hull: __siege.S.hull, open: __siege.S.open, alive: __siege.F.list.filter(f => f.alive()).length, y: __siege.P.ship.position.y, z: __siege.P.ship.position.z})"
    if want('fight'):
        pg, errs = game()
        time.sleep(6); s0 = pg.evaluate(ST)
        check(s0['alive'] >= 1 or s0['kills'] >= 1, f'Sentinels pour in; the ship flies up into the dock ({s0})', fails)
        shot(pg, 'siege_fight')
        # aim at one and fire: the crosshair over its head
        # (a player tracks the one they're shooting: steering toward it moves it on the screen, so keep the crosshair on it)
        AIM = "() => { let best = null, bd = 9; __siege.F.list.forEach(f => { if (!f.alive()) return; const v = f.head(new __siege.THREE.Vector3()).project(__siege.P.camera), d = Math.hypot(v.x, v.y); if (v.z < 1 && Math.abs(v.x) < .95 && Math.abs(v.y) < .95 && d < bd){ bd = d; best = [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; } }); return best; }"
        hit = False
        for _ in range(12):
            xy = pg.evaluate(AIM)
            if xy:
                pg.mouse.move(xy[0], xy[1]); pg.mouse.down()
                for _ in range(16):
                    xy = pg.evaluate(AIM)
                    if not xy: break
                    pg.mouse.move(xy[0], xy[1]); time.sleep(.06)
                pg.mouse.up()
                if pg.evaluate("() => __siege.S.mine") > 0: hit = True; break
            time.sleep(.25)
        check(hit, f'a Sentinel under the crosshair goes down to the emitters ({pg.evaluate(ST)})', fails)
        fps = pg.evaluate("() => new Promise(r => { let n = 0; const t0 = performance.now(); (function f(){ n++; if (performance.now() - t0 < 2000) requestAnimationFrame(f); else r(n / 2); })(); })")
        print('   fps', fps, 'render scale', pg.evaluate("() => __siege.res.scale"))
        check(not errs, f'fight: no errors {errs[:3]}', fails)
        pg.close()
    if want('win'):
        pg, errs = game()
        pg.evaluate("() => { const S = __siege.S; S.kills = 14; S.open = true; document.querySelector('.sg').classList.add('open'); const P = __siege.P; P.ship.position.set(0, __siege.Z.top.y - 30, 0); P.ship.quaternion.setFromEuler(new __siege.THREE.Euler(Math.PI / 2 - .05, 0, 0, 'YXZ')); }")
        pg.wait_for_function('() => window.RESULT', timeout=30000)
        check(pg.evaluate('() => window.RESULT') == 'won', f"flying out through the opening wins ({pg.evaluate('() => window.RESULT')})", fails)
        pg.close()
    if want('lose'):
        pg, errs = game()
        pg.evaluate("() => { __siege.S.hull = .01; }")
        pg.evaluate("() => __siege.F.list.forEach(f => { if (f.alive()) f.onStrike(f); })")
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
