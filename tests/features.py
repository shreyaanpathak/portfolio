"""Group 3: the DRAM picture and its painted cells, the Sentinel hints."""
import sys, time
from playwright.sync_api import sync_playwright
from pw import page, shot, check, done, BASE

ONLY = sys.argv[1:]
want = lambda k: not ONLY or k in ONLY
fails = []
with sync_playwright() as p:
  if want('dram'):
    for world in ('depth', 'mobil'):
        pg, errs = page(p, theme=world)
        pg.evaluate("() => scrollTo(0, 0)"); time.sleep(.6)
        # 3.1 the default picture: SHREYAAN / PATHAK (no photo yet), two lines, every letter clear of the edges
        d = pg.evaluate("() => SITE.dram.info()")
        check(d['words'] == ['SHREYAAN', 'PATHAK'] and d['lit'] > 200 and d['margin'] >= 2, f'{world}: the bank spells SHREYAAN / PATHAK ({d})', fails)
        # 3.2 painting: faint, and back to the default within a few seconds
        box = pg.evaluate("() => { const r = document.getElementById('dram').getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; }")
        at = pg.evaluate("() => SITE.dram.emptyCell()")   # a cell that's dark in the default picture, in canvas px
        pg.mouse.move(box[0] + at[0], box[1] + at[1]); pg.mouse.move(box[0] + at[0] + 3, box[1] + at[1] + 1); time.sleep(.3)
        lvl = pg.evaluate(f"() => SITE.dram.peekAt({at[0]}, {at[1]})")
        check(0 < lvl <= .4, f'{world}: a painted cell lights faintly ({lvl})', fails)
        pg.mouse.move(5, 5); time.sleep(3.6)
        lvl2 = pg.evaluate(f"() => SITE.dram.peekAt({at[0]}, {at[1]})")
        check(lvl2 == 0, f'{world}: and fades back to the default ({lvl2})', fails)
        shot(pg, f'dram_{world}')
        check(not errs, f'{world}: no errors {errs[:3]}', fails)
        pg.context.browser.close()
  if want('photo'):
    # 3.1 with a photo: the bank shows it (a white disc stands in for the face)
    import os
    b = p.chromium.launch(channel='chrome', headless=True); pg = b.new_page(viewport={'width': 1440, 'height': 900})
    pg.route('**/__mtime', lambda r: r.abort())
    pg.route('**/face-test.png', lambda r: r.fulfill(path=os.path.join(os.path.dirname(__file__), 'face-test.png'), content_type='image/png'))
    pg.add_init_script("Object.defineProperty(window, 'PORTFOLIO', {configurable: true, get(){ return this._pf; }, set(v){ v.photo = '/face-test.png'; this._pf = v; }})")
    pg.goto(BASE + '/main/?theme=depth', wait_until='load'); time.sleep(3)
    r = pg.evaluate("""() => { const i = SITE.dram.info(), cv = document.getElementById('dram').getBoundingClientRect();
      return {photo: i.photo, centre: SITE.dram.peekAt(cv.width / 2 + 31, cv.height / 2), corner: SITE.dram.peekAt(70, 16)}; }""")
    check(r['photo'] and r['centre'] > .3 and r['corner'] <= 0, f'with a photo the bank shows it ({r})', fails)
    pg.screenshot(path=os.path.join(os.path.dirname(__file__), 'shots', 'dram_photo.png'))
    b.close()
done(fails, 'features')
