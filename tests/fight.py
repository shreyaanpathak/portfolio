"""Group 7.4: the fight and the burn, in the Agent Smith world. Before the mainframe there's no fight. After it, the
street comes up over the page: clicking him registers hits, copies multiply, at the end the one button appears, and
letting him in burns everything and ends in The Source with no infected worlds left; his own world keeps his remains.
Escape abandons it (it comes back); without WebGL, and on a phone, the story still gets through."""
import sys, time, json
from playwright.sync_api import sync_playwright
from pw import check, done, shot, BASE

ONLY = sys.argv[1:]
want = lambda k: not ONLY or k in ONLY
fails = []
ARGS = ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist']
WORLDS = {'depth': ['hero', 'now'], 'fields': ['hero'], 'room303': ['hero']}


def visit(b, story, world='smith', w=1440, mobile=False):
    ctx = b.new_context(viewport={'width': w, 'height': 900 if w > 500 else 844}, has_touch=mobile, is_mobile=mobile)
    pg = ctx.new_page(); pg.route('**/__mtime', lambda r: r.abort())
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
    pg.goto(BASE + '/main/', wait_until='load')
    pg.evaluate("""([story, world]) => { localStorage.clear(); localStorage.setItem('architect.v1', JSON.stringify({id:0x3FA2 << 16, name:'Neo', visits:4, deepest:'hero', found:[]}));
      localStorage.setItem('themes.v1', JSON.stringify({unlocked:['depth', 'fields', 'room303', 'lastcity', 'city', 'smith'], current:world, pending:[]}));
      localStorage.setItem('story.v1', JSON.stringify(story)); }""", [story, world])
    pg.goto(BASE + '/main/', wait_until='load')
    return pg, errs, ctx


def fight_up(pg, s=60):
    try:
        pg.wait_for_function('() => window.__fight && document.querySelector(".ff.on")', timeout=s * 1000); return True
    except Exception:
        return False


def forward(pg, until, s=200):
    """play it through: answer every prompt, strike whoever's there"""
    t0 = time.time()
    while time.time() - t0 < s:
        if pg.evaluate(until): return True
        pg.evaluate("() => { const F = __fight; F.clickNow(); const f = F.fighters().find(e => e.mode === 'fight' || e.mode === 'wind'); if (f && F.B.canStrike) F.strike(F.ALL.indexOf(f)); }")
        time.sleep(.45)
    return False


def face_xy(pg):
    return pg.evaluate("""() => { const F = __fight, v = F.main.s.face(new F.camera.position.constructor()).project(F.camera);
      return v.z < 1 && Math.abs(v.x) < .95 && Math.abs(v.y) < .95 ? [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight] : null; }""")


READY = {'smith': {'act': 6, 'worlds': WORLDS, 'clock': 0, 'next': 0}, 'siege': 'won', 'mainframe': 'done'}

with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True, args=ARGS)
    if want('quiet'):
        pg, errs, ctx = visit(b, {'smith': {'act': 4, 'worlds': WORLDS}, 'siege': 'won'})
        check(not fight_up(pg, 14), 'before the mainframe, no fight in his world', fails)
        ctx.close()
    if want('fight'):
        pg, errs, ctx = visit(b, READY)
        up = fight_up(pg); check(up, 'after the mainframe, the street comes up over his world', fails)
        if up:
            pg.wait_for_function("() => __fight.B.phase === 'duel'", timeout=40000); time.sleep(1)
            shot(pg, 'fight_duel')
            hit = False
            for _ in range(20):
                xy = face_xy(pg)
                if xy:
                    pg.mouse.click(xy[0], xy[1]); time.sleep(.5)
                    if pg.evaluate('() => __fight.B.hits') >= 1: hit = True; break
                time.sleep(.3)
            check(hit, 'clicking him lands a blow', fails)
            fps = pg.evaluate("() => new Promise(r => { let n = 0; const t0 = performance.now(); (function f(){ n++; if (performance.now() - t0 < 2000) requestAnimationFrame(f); else r(n / 2); })(); })")
            print('   fps', fps)
            n0 = pg.evaluate("() => __fight.ALL.filter(e => e.mode !== 'watch').length")
            forward(pg, "() => __fight.B.phase === 'brawl'")
            time.sleep(2); n1 = pg.evaluate("() => __fight.ALL.filter(e => e.mode !== 'watch').length")
            shot(pg, 'fight_brawl')
            check(n1 >= n0 + 4, f'each time he goes down more of him step out ({n0} -> {n1})', fails)
            got = forward(pg, "() => !!document.querySelector('.ff-let.on')")
            shot(pg, 'fight_end')
            check(got and pg.evaluate("() => document.querySelector('.ff-dram').classList.contains('on')"), 'surrounded: the DRAM says it, and the one button appears: Let him in', fails)
            if got:
                pg.mouse.move(900, 380); pg.locator('.ff-let').click()
                time.sleep(6); shot(pg, 'fight_burning')
                try:
                    pg.wait_for_url('**/main/**', timeout=60000)
                    pg.wait_for_function("() => STATE.themes.current() === 'source' && document.documentElement.dataset.enter", timeout=60000); there = True
                except Exception:
                    there = False
                st = pg.evaluate("() => ({theme: STATE.themes.current(), act: STATE.story.load().smith.act, worlds: STATE.story.load().smith.worlds, source: STATE.themes.has('source')})")
                check(there and st['act'] == 'done' and not any(st['worlds'].values()) and st['source'], f'he burns, and it ends in The Source: no world left his ({st})', fails)
                time.sleep(3); shot(pg, 'fight_source')
        check(not errs, f'fight: no errors {errs[:3]}', fails)
        ctx.close()
    if want('after'):
        DONE = {'smith': {'act': 'done', 'worlds': {}}, 'siege': 'won', 'mainframe': 'done', 'fight': 'won'}
        pg, errs, ctx = visit(b, DONE, 'depth'); time.sleep(4)
        r = pg.evaluate("() => ({here: window.SMITH && SMITH.here, on: document.documentElement.classList.contains('sm-on')})")
        check(not r['here'] and not r['on'], f'the tunnels are clean afterwards ({r})', fails); ctx.close()
        pg, errs, ctx = visit(b, DONE, 'smith'); time.sleep(4)
        r = pg.evaluate("() => ({remains: window.SMITH && SMITH.remains, fight: !!document.querySelector('.ff')})")
        check(r['remains'] and not r['fight'], f'his own world keeps his remains, and no fight ({r})', fails); ctx.close()
    if want('abort'):
        pg, errs, ctx = visit(b, READY)
        if fight_up(pg):
            time.sleep(2); pg.keyboard.press('Escape')
            try:
                pg.wait_for_function("() => !document.querySelector('.ff')", timeout=15000); gone = True
            except Exception:
                gone = False
            st = pg.evaluate("() => STATE.story.load().smith.act")
            check(gone and st != 'done', f'Escape abandons it, and he is not beaten ({st})', fails)
            pg.reload(wait_until='load')
            check(fight_up(pg), 'he waits for you next time', fails)
        else:
            check(False, 'abort: the fight came up', fails)
        ctx.close()
    if want('reduce'):
        ctx = b.new_context(viewport={'width': 1440, 'height': 900}, reduced_motion='reduce'); pg = ctx.new_page(); pg.route('**/__mtime', lambda r: r.abort())
        pg.goto(BASE + '/main/', wait_until='load')
        pg.evaluate("""(story) => { localStorage.clear(); localStorage.setItem('architect.v1', JSON.stringify({id:0x3FA2 << 16, name:'Neo', visits:4, deepest:'hero', found:[]}));
          localStorage.setItem('themes.v1', JSON.stringify({unlocked:['depth', 'lastcity', 'city', 'smith'], current:'smith', pending:[]})); localStorage.setItem('story.v1', JSON.stringify(story)); }""", READY)
        pg.goto(BASE + '/main/', wait_until='load')
        ok = fight_up(pg) and forward(pg, "() => !!document.querySelector('.ff-let.on')")
        if ok:
            pg.locator('.ff-let').click()
            try:
                pg.wait_for_function("() => STATE.themes.current() === 'source' && STATE.story.load().smith.act === 'done'", timeout=60000)
            except Exception:
                ok = False
        check(ok, 'reduced motion: the whole fight and the burn still complete', fails)
        ctx.close()
    if want('phone'):
        pg, errs, ctx = visit(b, READY, w=390, mobile=True)
        up = fight_up(pg); check(up, 'on a phone the street comes up too', fails)
        if up:
            got = forward(pg, "() => !!document.querySelector('.ff-let.on')")
            shot(pg, 'fight_phone_end')
            check(got, 'and it plays through to the button', fails)
        ctx.close()
    b.close()
    if want('nogl'):
        b2 = p.chromium.launch(channel='chrome', headless=True, args=['--disable-3d-apis', '--disable-webgl'])
        pg, errs, ctx = visit(b2, READY)
        try:
            pg.wait_for_selector('.ff-let.on', timeout=60000); pg.locator('.ff-let').click()
            pg.wait_for_function("() => STATE.themes.current() === 'source'", timeout=60000); ok = True
        except Exception:
            ok = False
        check(ok, 'without WebGL: his words, the button, the burn, and on to The Source', fails)
        ctx.close(); b2.close()
done(fails, 'fight')
