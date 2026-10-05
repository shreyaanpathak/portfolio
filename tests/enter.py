"""Group 5: every load of a world plays that world's entrance, which ends with the page showing and nothing left over;
leaving is a short fade."""
import sys, time
from playwright.sync_api import sync_playwright
from pw import shot, check, done, BASE

WORLDS = sys.argv[1:] or ['depth', 'fields', 'lastcity', 'room303', 'white', 'mobil', 'city', 'smith', 'source']
fails = []
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True, args=['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'])
    for world in WORLDS:
        pg = b.new_page(viewport={'width': 1440, 'height': 900}); pg.route('**/__mtime', lambda r: r.abort())
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200])); pg.on('console', lambda m: errs.append(m.text[:200]) if m.type == 'error' and 'Failed to load resource' not in m.text else None)
        pg.add_init_script("try { localStorage.setItem('story.v1', JSON.stringify({pod: false})); } catch (e) {} document.addEventListener('readystatechange', () => { if (document.readyState === 'interactive') window._cov = document.documentElement.classList.contains('redpill'); });")
        t0 = time.time()
        pg.goto(BASE + f'/main/?theme={world}', wait_until='domcontentloaded')
        covered = pg.evaluate("() => window._cov === true")
        time.sleep(.9); shot(pg, f'enter_{world}_a')
        time.sleep(.7); shot(pg, f'enter_{world}_b')
        pg.wait_for_function("() => document.documentElement.dataset.enter === 'done'", timeout=9000)
        took = time.time() - t0
        st = pg.evaluate("""() => ({by: document.documentElement.dataset.enterBy, cover: document.documentElement.classList.contains('redpill'),
          left: [...document.querySelectorAll('body > *')].filter(e => { const c = getComputedStyle(e); return c.position === 'fixed' && e.getBoundingClientRect().width >= innerWidth * .9 && e.getBoundingClientRect().height >= innerHeight * .9 && c.display !== 'none' && c.visibility !== 'hidden' && +c.opacity > .05 && (parseInt(c.zIndex) || 0) >= 50; }).map(e => e.tagName + '.' + e.className)})""")
        check(covered, f'{world}: the page is covered until the entrance starts', fails)
        check(st['by'] == world, f"{world}: its own entrance played ({st['by']})", fails)
        check(not st['cover'] and not st['left'] and took < 6, f"{world}: done in {took:.1f}s, nothing left over ({st})", fails)
        check(not errs, f'{world}: no errors {errs[:2]}', fails)
        pg.close()
    # leaving: a short fade, then the next world's entrance
    pg = b.new_page(viewport={'width': 1440, 'height': 900}); pg.route('**/__mtime', lambda r: r.abort())
    pg.goto(BASE + '/main/?theme=depth', wait_until='load'); pg.wait_for_function("() => document.documentElement.dataset.enter === 'done'", timeout=9000)
    pg.evaluate("() => { STATE.themes.unlock('mobil'); history.replaceState(null, '', location.pathname); THEMES.go('mobil'); }"); time.sleep(.25)
    fade = pg.evaluate("() => !!document.querySelector('.th-fade')")
    check(fade, 'leaving: a short fade', fails)
    pg.wait_for_function("() => document.documentElement.dataset.theme === 'mobil' && document.documentElement.dataset.enter === 'done'", timeout=12000)
    check(pg.evaluate("() => document.documentElement.dataset.enterBy") == 'mobil', 'and the next world enters its own way', fails)
    b.close()
done(fails, 'enter')
