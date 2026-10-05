"""Task 4: the Matrix effects stay with what they cover while the Mobil Ave platform is walked (rail on)."""
import time
from playwright.sync_api import sync_playwright
from pw import page, check, done

OVERLAYS = '.mx-crack, .mx-imp, .mx-swap, .mx-truth, .mx-src, .mb-dead, .mb-deadcode, [class^="mx-"], [class*=" mx-"]'
SNAP = """sel => { window._before = new Set(document.querySelectorAll(sel)); }"""
NEW = """sel => { const n = [...document.querySelectorAll(sel)].filter(e => !window._before.has(e) && getComputedStyle(e).position === 'absolute' && e.getBoundingClientRect().width > 4);
  if (!n.length) return null; const e = n[0], r = e.getBoundingClientRect(), ref = document.querySelector('#skills > .wrap').getBoundingClientRect();
  return {cls: String(e.className.baseVal ?? e.className).slice(0, 40), top: r.top, left: r.left, ref: ref.top, refl: ref.left, parent: e.parentElement.tagName + '#' + e.parentElement.id}; }"""
fails = []
with sync_playwright() as p:
    pg, errs = page(p)
    pg.wait_for_function("() => window.MOBIL_RAIL && MOBIL_RAIL.length() > 0", timeout=8000)
    for fx in ['glitch', 'crack', 'impossible', 'wrongPanel', 'rabbit']:
        # 200 px above the bottom of the skills bay: the next 200 px walk down it, the 200 after walk sideways
        pg.evaluate("() => scrollTo(0, MOBIL_RAIL.offsetOf('experience') - innerWidth - 200)"); time.sleep(.5)
        pg.evaluate(SNAP, OVERLAYS)
        pg.evaluate(f"() => {{ MATRIX.fire.{fx}(); }}")
        a = None
        for _ in range(30):
            time.sleep(.1); a = pg.evaluate(NEW, OVERLAYS)
            if a: break
        time.sleep(1.6); a = pg.evaluate(NEW, OVERLAYS) or a   # let an entrance animation settle
        if not a:
            print(f'  --   {fx}: placed no overlay on this bay (nothing to follow)'); continue
        for leg in ('down', 'sideways'):
            pg.evaluate("() => scrollBy(0, 200)"); time.sleep(.4)
            b = pg.evaluate(NEW, OVERLAYS)
            if not b:
                print(f'  --   {fx}: overlay ended before walking {leg}'); break
            dy, ry, dx, rx = b['top'] - a['top'], b['ref'] - a['ref'], b['left'] - a['left'], b['refl'] - a['refl']
            check(abs(dy - ry) <= 4 and abs(dx - rx) <= 4, f"{fx}: {a['cls']} moves with the bay walking {leg} (overlay {dx:.0f},{dy:.0f}; bay {rx:.0f},{ry:.0f}; in {a['parent']})", fails)
            a = b
        time.sleep(3)
    # the impossible shape wants room: try it in the hero, then walk sideways out of it
    pg.evaluate("() => scrollTo(0, 0)"); time.sleep(.5)
    pg.evaluate(SNAP, OVERLAYS); pg.evaluate("() => { MATRIX.fire.impossible(); }")
    a = None
    for _ in range(30):
        time.sleep(.1); a = pg.evaluate(NEW.replace('#skills > .wrap', '#hero > .wrap'), OVERLAYS)
        if a: break
    time.sleep(.8); a = pg.evaluate(NEW.replace('#skills > .wrap', '#hero > .wrap'), OVERLAYS) or a
    check(a is not None, 'impossible: placed in the hero', fails)
    if a:
        pg.evaluate("() => scrollBy(0, 200)"); time.sleep(.4)
        b = pg.evaluate(NEW.replace('#skills > .wrap', '#hero > .wrap'), OVERLAYS)
        if b:
            dx, rx, dy, ry = b['left'] - a['left'], b['refl'] - a['refl'], b['top'] - a['top'], b['ref'] - a['ref']
            check(abs(dx - rx) <= 4 and abs(dy - ry) <= 4, f"impossible: moves with the hero (overlay {dx:.0f},{dy:.0f}; bay {rx:.0f},{ry:.0f}; in {a['parent']})", fails)
    check(not errs, f'rail: no errors {errs[:3]}', fails)
    pg.context.browser.close()
    # without the rail (narrower than 1200 px), over() still puts overlays on the body
    pg, errs = page(p, w=900)
    pg.evaluate("() => scrollTo(0, document.getElementById('skills').offsetTop + 200)"); time.sleep(.5)
    pg.evaluate(SNAP, OVERLAYS); pg.evaluate("() => { MATRIX.fire.crack(); }")
    a = None
    for _ in range(30):
        time.sleep(.1); a = pg.evaluate(NEW, OVERLAYS)
        if a: break
    check(a is not None and a['parent'] == 'BODY#', f'900 wide, no rail: the overlay sits on the body ({a and a["parent"]})', fails)
    check(not errs, f'no rail: no errors {errs[:3]}', fails)
    pg.context.browser.close()
done(fails, 'effects')
