"""Group 2, Task 2.4: the 404 is Mobil Ave's tiled platform (the same scene and trolley), and it unlocks Mobil Ave; a train
stops there, and stepping through its open door takes you back to the site."""
import time, sys
from playwright.sync_api import sync_playwright
from pw import check, done, BASE, SHOTS, chrome, tab

fails = []
with sync_playwright() as p:
    b = chrome(p)
    for w, h in ((1440, 900), (375, 812)):
        pg, errs = tab(b, 'Failed to load resource', w=w, h=h)
        r = pg.goto(BASE + '/no/such/page', wait_until='load'); time.sleep(2)
        st = pg.evaluate("""() => ({tiled: document.documentElement.classList.contains('mb-tiled'), scene: !!document.querySelector('.mb-scene .mb-scene-art'),
          tubes: document.querySelectorAll('.mb-scene .mb-tube').length, plaque: !!document.querySelector('.mb-plaque'), cork: !!document.querySelector('.mb-cork-board'),
          back: !!document.querySelector('a[href="main/"], a[href$="/main/"]'), mobil: STATE.themes.has('mobil'), w: document.documentElement.scrollWidth})""")
        check(r.status == 404, f'{w}: served as a 404', fails)
        check(st['tiled'] and st['scene'] and st['tubes'] >= 3 and st['plaque'] and st['cork'] and st['back'], f'{w}: the tiled platform ({st})', fails)
        check(st['mobil'] and st['w'] == w, f'{w}: Mobil Ave unlocked, no overflow', fails)
        # a train comes in soon, stops, and its open door can be stepped through: back to the site
        try: pg.wait_for_selector('.mb-board', timeout=14000); board = True
        except Exception: board = False
        time.sleep(.5); pg.screenshot(path=f'{SHOTS}/notfound_{w}.png')
        check(board and pg.evaluate("() => !!document.querySelector('.mb-lrv.open')"), f'{w}: a train comes in, stops and opens its doors, one you can step through', fails)
        if board:
            # (where the doorway shows, past the note: the note keeps its own clicks)
            pt = pg.evaluate("""() => { const b = document.querySelector('.mb-board'), r = b.getBoundingClientRect();
              for (let y = r.top + 6; y < r.bottom; y += 12) for (let x = r.left + 6; x < r.right; x += 12) if (document.elementFromPoint(x, y) === b || b.contains(document.elementFromPoint(x, y))) return [x, y];
              return null; }""")
            check(pt is not None, f'{w}: some of the open doorway shows past the note', fails)
            if pt: pg.mouse.click(pt[0], pt[1])
            try: pg.wait_for_url('**/main/**', timeout=15000); went = True
            except Exception: went = False
            check(went, f'{w}: stepping on takes you back to the site', fails)
        check(not errs, f'{w}: no errors {errs[:3]}', fails)
        pg.close()
    b.close()
done(fails, 'notfound')
