"""The fight (main/events/fight/film.js, called in by call.js), in the Agent Smith world, on the main page:
    quiet   before the mainframe there's no fight
    fight   after it, the street comes up over the page and the film's first chapter runs (the frame rate is printed)
    end     from its last chapter: the DRAM, the one button, the burn, and on to The Source, no world left his
    abort   Escape twice gives up: he isn't beaten, and he waits for you next time
    after   once he's beaten, the tunnels are clean and his world keeps his remains, with no fight
    look    the HUD has no capitals by transform and no wide letter spacing; nothing on screen says "Neo"
    nogl    without WebGL: his words, the button, the burn, and on to The Source
    python tests/fight.py [quiet] [fight] [end] [abort] [after] [look] [nogl]"""
import sys, time
from playwright.sync_api import sync_playwright
from pw import check, done, shot, BASE

ONLY = sys.argv[1:]
want = lambda k: not ONLY or k in ONLY
fails = []
ARGS = ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist']
WORLDS = {'depth': ['hero', 'now'], 'fields': ['hero'], 'room303': ['hero']}
READY = {'smith': {'act': 6, 'worlds': WORLDS, 'clock': 0, 'next': 0}, 'siege': 'won', 'mainframe': 'done'}


def visit(b, story, world='smith', chapter=None):
    ctx = b.new_context(viewport={'width': 1440, 'height': 900})
    pg = ctx.new_page(); pg.route('**/__mtime', lambda r: r.abort())
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
    pg.goto(BASE + '/main/', wait_until='load')
    pg.evaluate("""([story, world, ch]) => { localStorage.clear(); localStorage.setItem('architect.v1', JSON.stringify({id:0x3FA2 << 16, name:'Shreyaan', visits:4, deepest:'hero', found:[]}));
      localStorage.setItem('themes.v1', JSON.stringify({unlocked:['depth', 'fields', 'room303', 'lastcity', 'city', 'smith'], current:world, pending:[]}));
      localStorage.setItem('story.v1', JSON.stringify(story)); if (ch) sessionStorage.setItem('fight.from', String(ch)); }""", [story, world, chapter])
    pg.goto(BASE + '/main/', wait_until='load')
    return pg, errs, ctx


def up(pg, s=150):
    try: pg.wait_for_function('() => window.__film && window.__film.running && document.querySelector(".ff.on")', timeout=s * 1000); return True
    except Exception: return False


def source(pg):
    try:
        pg.wait_for_function("() => window.STATE && STATE.themes.current() === 'source' && document.documentElement.dataset.enter", timeout=90000); return True
    except Exception: return False


with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True, args=ARGS)
    if want('quiet'):
        pg, errs, ctx = visit(b, {'smith': {'act': 4, 'worlds': WORLDS}, 'siege': 'won'})
        time.sleep(14); check(not pg.evaluate("() => !!document.querySelector('.ff')"), 'before the mainframe, no fight in his world', fails)
        ctx.close()
    if want('fight'):
        pg, errs, ctx = visit(b, READY)
        ok = up(pg); check(ok and pg.evaluate("() => window.__film.chapter") == 1, 'after the mainframe, the street comes up and the first chapter runs', fails)
        if ok:
            fps = pg.evaluate("() => new Promise(r => { let n = 0; const t0 = performance.now(); (function f(){ n++; if (performance.now() - t0 < 3000) requestAnimationFrame(f); else r(n / 3); })(); })")
            print(f'   fps {fps:.0f}'); shot(pg, 'fight_walk')
        check(not errs, f'fight: no errors {errs[:3]}', fails); ctx.close()
    if want('end'):
        pg, errs, ctx = visit(b, READY, chapter=11)
        ok = up(pg) and pg.evaluate("() => window.__film.chapter") == 11
        try: pg.wait_for_selector('.ff-let.on', timeout=60000); shot(pg, 'fight_end'); pg.mouse.move(900, 380); pg.locator('.ff-let').click()
        except Exception: ok = False
        there = ok and source(pg)
        st = pg.evaluate("() => ({theme: STATE.themes.current(), act: STATE.story.load().smith.act, worlds: STATE.story.load().smith.worlds, source: STATE.themes.has('source')})")
        check(there and st['act'] == 'done' and not any(st['worlds'].values()) and st['source'], f'the end: let him in, he burns, and it ends in The Source with no world left his ({st})', fails)
        ctx.close()
    if want('abort'):
        pg, errs, ctx = visit(b, READY)
        if up(pg):
            time.sleep(1); pg.keyboard.press('Escape'); time.sleep(.3); pg.keyboard.press('Escape')
            try: pg.wait_for_function("() => !document.querySelector('.ff')", timeout=15000); gone = True
            except Exception: gone = False
            st = pg.evaluate("() => STATE.story.load().smith.act")
            check(gone and st != 'done', f'Escape twice gives up, and he is not beaten ({st})', fails)
            pg.reload(wait_until='load')
            check(up(pg), 'he waits for you next time', fails)
        else: check(False, 'abort: the fight came up', fails)
        ctx.close()
    if want('after'):
        DONE = {'smith': {'act': 'done', 'worlds': {}}, 'siege': 'won', 'mainframe': 'done', 'fight': 'won'}
        pg, errs, ctx = visit(b, DONE, 'depth'); time.sleep(4)
        r = pg.evaluate("() => ({here: window.SMITH && SMITH.here, on: document.documentElement.classList.contains('sm-on')})")
        check(not r['here'] and not r['on'], f'the tunnels are clean afterwards ({r})', fails); ctx.close()
        pg, errs, ctx = visit(b, DONE, 'smith'); time.sleep(4)
        r = pg.evaluate("() => ({remains: window.SMITH && SMITH.remains, fight: !!document.querySelector('.ff')})")
        check(r['remains'] and not r['fight'], f'his own world keeps his remains, and no fight ({r})', fails); ctx.close()
    if want('look'):
        pg, errs, ctx = visit(b, READY, chapter=2)
        if up(pg):
            time.sleep(2)
            r = pg.evaluate("""() => { const bad = []; document.querySelectorAll('.ff *').forEach(e => { const s = getComputedStyle(e), ls = parseFloat(s.letterSpacing) || 0, fs = parseFloat(s.fontSize) || 16;
                if (s.textTransform === 'uppercase' || ls / fs > .05) bad.push((e.className || e.tagName) + ' ' + s.textTransform + ' ' + s.letterSpacing); });
              return {bad, neo:/\\bNeo\\b/.test(document.querySelector('.ff').innerText)}; }""")
            shot(pg, 'fight_hud')
            check(not r['bad'], f"the HUD: no capitals by transform, no wide letter spacing ({r['bad'][:4]})", fails)
            check(not r['neo'], 'nothing on screen says "Neo"', fails)
        else: check(False, 'look: the fight came up', fails)
        ctx.close()
    b.close()
    if want('nogl'):
        b2 = p.chromium.launch(channel='chrome', headless=True, args=['--disable-3d-apis', '--disable-webgl'])
        pg, errs, ctx = visit(b2, READY)
        try:
            pg.wait_for_selector('.ff-let.on', timeout=60000); pg.locator('.ff-let').click(); ok = source(pg)
        except Exception: ok = False
        check(ok, 'without WebGL: his words, the button, the burn, and on to The Source', fails)
        ctx.close(); b2.close()
done(fails, 'fight')
