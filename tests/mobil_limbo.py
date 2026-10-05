"""Plan 2, Task 5: panel shuffling while walking sideways (main/themes/mobil/limbo.js)."""
import time
from playwright.sync_api import sync_playwright
from pw import page, shot, check, done

fails = []
with sync_playwright() as p:
    pg, errs = page(p, query='tiled=1')
    pg.wait_for_function("() => window.MOBIL_RAIL && MOBIL_RAIL.length() > 0 && window.MOBIL && MOBIL.fire && MOBIL.fire.limbo", timeout=8000)
    pg.evaluate("() => { MATRIX.state.busy = false; }")   # the shuffle waits for the Matrix to be free
    # walk from the start to the fourth bay: the next one in is a copy of one already passed
    pg.evaluate("() => scrollTo(0, MOBIL_RAIL.offsetOf('projects'))"); time.sleep(.6)
    pg.evaluate("() => MOBIL.fire.limbo()")
    target = pg.evaluate("() => MOBIL_RAIL.offsetOf('skills')")
    for y in range(pg.evaluate("() => scrollY"), target + 1, 120):
        pg.evaluate(f"() => scrollTo(0, {y})"); time.sleep(.05)
    pg.evaluate(f"() => scrollTo(0, {target})"); time.sleep(1.8)
    r = pg.evaluate("""() => { const c = document.querySelector('.mb-limbo-bay'); if (!c) return null;
      const r = c.getBoundingClientRect(), s = document.getElementById('skills').getBoundingClientRect();
      return {over: Math.abs(r.left - s.left) < 2 && Math.abs(r.width - s.width) < 2, name: c.querySelector('.mb-plaque .mb-name').textContent,
              plat: (c.querySelector('.mb-plaque small') || {}).textContent, inert: c.inert}; }""")
    check(r is not None, 'walking into skills, a copy covers it', fails)
    if r:
        check(r['over'], 'the copy sits exactly over the skills bay', fails)
        check(r['name'] == 'LIMBO', f"its sign reads LIMBO ({r['name']})", fails)
        check(r['plat'] and int(r['plat'].split()[1]) < 4, f"it is a bay already passed ({r['plat']})", fails)
        check(r['inert'], 'the copy is inert', fails)
        shot(pg, 'limbo_1440')
    pg.evaluate("() => scrollTo(0, MOBIL_RAIL.offsetOf('experience'))"); time.sleep(1.2)
    check(pg.evaluate("() => !document.querySelector('.mb-limbo-bay')"), 'walking on, the copy is gone', fails)
    # never on the contact bay or the tunnel
    pg.evaluate("() => MOBIL.fire.limbo()")
    pg.evaluate("() => scrollTo(0, MOBIL_RAIL.offsetOf('contact'))"); time.sleep(1.5)
    check(pg.evaluate("() => !document.querySelector('.mb-limbo-bay')"), 'no copy on the contact bay', fails)
    check(not errs, f'no errors {errs[:3]}', fails)
    pg.context.browser.close()
done(fails, 'limbo')
