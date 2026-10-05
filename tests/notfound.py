"""Group 2, Task 2.4: the 404 is Mobil Ave's tiled platform (the same scene and trolley), and it unlocks Mobil Ave."""
import time, sys
from playwright.sync_api import sync_playwright
from pw import check, done, BASE, SHOTS

fails = []
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True)
    for w, h in ((1440, 900), (375, 812)):
        pg = b.new_page(viewport={'width': w, 'height': h}); pg.route('**/__mtime', lambda r: r.abort())
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:200])); pg.on('console', lambda m: errs.append(m.text[:200]) if m.type == 'error' and 'Failed to load resource' not in m.text else None)
        r = pg.goto(BASE + '/no/such/page', wait_until='load'); time.sleep(2)
        st = pg.evaluate("""() => ({tiled: document.documentElement.classList.contains('mb-tiled'), scene: !!document.querySelector('.mb-scene .mb-scene-art'),
          tubes: document.querySelectorAll('.mb-scene .mb-tube').length, plaque: !!document.querySelector('.mb-plaque'), cork: !!document.querySelector('.mb-cork-board'),
          back: !!document.querySelector('a[href="main/"], a[href$="/main/"]'), mobil: STATE.themes.has('mobil'), w: document.documentElement.scrollWidth})""")
        check(r.status == 404, f'{w}: served as a 404', fails)
        check(st['tiled'] and st['scene'] and st['tubes'] >= 3 and st['plaque'] and st['cork'] and st['back'], f'{w}: the tiled platform ({st})', fails)
        check(st['mobil'] and st['w'] == w, f'{w}: Mobil Ave unlocked, no overflow', fails)
        pg.evaluate("async () => { const T = await import('/main/themes/mobil/trolley.js'); window._t = T.run({dir:-1, stop:true}); }"); time.sleep(5.5)
        check(pg.evaluate("() => !!document.querySelector('.mb-lrv')"), f'{w}: a trolley can come in', fails)
        pg.screenshot(path=f'{SHOTS}/notfound_{w}.png')
        check(not errs, f'{w}: no errors {errs[:3]}', fails)
        pg.close()
    b.close()
done(fails, 'notfound')
