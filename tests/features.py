"""Group 3: the DRAM picture and its painted cells, the Sentinel hints."""
import sys, time
from playwright.sync_api import sync_playwright
from pw import page, shot, check, done, chrome, tab, BASE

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
        # 3.2 writing: a cell you write lights like the picture's, then leaks like it; but the refresh never reaches it
        box = pg.evaluate("() => { const r = document.getElementById('dram').getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; }")
        at = pg.evaluate("() => SITE.dram.emptyCell()")   # a cell that's dark in the default picture, in canvas px
        pg.mouse.move(box[0] + at[0], box[1] + at[1]); pg.mouse.move(box[0] + at[0] + 3, box[1] + at[1] + 1); time.sleep(.3)
        lvl = pg.evaluate(f"() => SITE.dram.peekAt({at[0]}, {at[1]})")
        check(lvl > .6, f'{world}: a written cell lights like the picture does ({lvl})', fails)
        pg.mouse.move(5, 5); time.sleep(1.5)
        a = pg.evaluate(f"() => SITE.dram.peekAt({at[0]}, {at[1]})")
        pg.evaluate("() => document.getElementById('hero').dispatchEvent(new Event('bus:arrive'))"); time.sleep(2)   # (a refresh pass, top to bottom)
        b = pg.evaluate(f"() => SITE.dram.peekAt({at[0]}, {at[1]})")
        check(b < a and b < lvl, f'{world}: it leaks, and the refresh passes it by ({lvl} -> {a} -> after the refresh {b})', fails)
        # 3.2b a quick stroke is one unbroken line (the pointer's whole path, not one dot a frame), with a thinner brush
        at = pg.evaluate("() => SITE.dram.emptyCell()"); cell = pg.evaluate("() => SITE.dram.info().cell")
        pg.evaluate(f"""() => {{ const cv = document.getElementById('dram'), r = cv.getBoundingClientRect(), mv = x => cv.dispatchEvent(new PointerEvent('pointermove', {{clientX:r.left + x, clientY:r.top + {at[1]}, bubbles:true}}));
          mv({at[0] - 4 * cell}); mv({at[0] + 4 * cell}); }}"""); time.sleep(.12)
        along = pg.evaluate(f"() => [-4, -3, -2, -1, 0, 1, 2, 3, 4].map(k => SITE.dram.peekAt({at[0]} + k * {cell}, {at[1]}))")
        check(min(along) > .6, f'{world}: a quick stroke leaves no gaps ({[round(v, 2) for v in along]})', fails)
        off = pg.evaluate(f"() => SITE.dram.peekAt({at[0]}, {at[1]} + 4 * {cell})")
        check(off <= 0, f'{world}: the brush is thin: 3.5 cells off the stroke stays dark ({off})', fails)
        pg.mouse.move(5, 5)
        shot(pg, f'dram_{world}')
        check(not errs, f'{world}: no errors {errs[:3]}', fails)
        pg.context.browser.close()
  if want('photo'):
    # 3.1 with a photo: the bank shows it (a white disc stands in for the face)
    import os
    b = chrome(p); pg, _ = tab(b, w=1440)
    pg.route('**/face-test.png', lambda r: r.fulfill(path=os.path.join(os.path.dirname(__file__), 'face-test.png'), content_type='image/png'))
    pg.add_init_script("Object.defineProperty(window, 'PORTFOLIO', {configurable: true, get(){ return this._pf; }, set(v){ v.photo = '/face-test.png'; this._pf = v; }})")
    pg.goto(BASE + '/main/?theme=depth', wait_until='load'); time.sleep(3)
    r = pg.evaluate("""() => { const i = SITE.dram.info(), cv = document.getElementById('dram').getBoundingClientRect();
      return {photo: i.photo, centre: SITE.dram.peekAt(cv.width / 2 + 31, cv.height / 2), corner: SITE.dram.peekAt(70, 16)}; }""")
    check(r['photo'] and r['centre'] > .3 and r['corner'] <= 0, f'with a photo the bank shows it ({r})', fails)
    pg.screenshot(path=os.path.join(os.path.dirname(__file__), 'shots', 'dram_photo.png'))
    b.close()
  if want('hints'):
    # 3.3 the Fields: no transmission after the pod; it comes with the first Sentinel, whose attack waits while you read
    pg, errs = page(p, theme='fields', hold=False)
    pg.evaluate("() => { MATRIX.FX.sentinel = [99999, 99999]; STATE.story.patch(v => { v.shotOnce = false; }); }")
    pg.evaluate("() => { window._pod = POD.play(); }"); time.sleep(1)
    for _ in range(6): pg.mouse.click(720, 450); time.sleep(.25)
    time.sleep(6)
    check(pg.evaluate("() => !document.querySelector('.nav-chart[open]') && STATE.story.load().fieldsWarn === true"), 'Fields: no transmission straight after the pod, one waiting for the first Sentinel', fails)
    pg.evaluate("() => { new MutationObserver(() => { if (document.querySelector('.mx-scan')) window.__scanned = true; }).observe(document.body, {childList:true, subtree:true}); MATRIX.fire.sentinel(); }")   # (whether it scans you: only in the tunnels)
    for _ in range(40):
        time.sleep(.25)
        if pg.evaluate("() => !!document.querySelector('.nav-chart[open]')"): break
    time.sleep(4)   # the operator types the lines out
    said = pg.evaluate("() => (document.querySelector('.nav-chart .nc-say') || {}).textContent || ''")
    check('get out' in said.lower() and 'tunnel' in said.lower(), f'Fields: the first Sentinel brings the transmission ({said[:80]})', fails)
    hint = pg.evaluate("() => { const h = document.querySelector('.mx-shoot-hint'); return !!h && h.getBoundingClientRect().width > 0 && /click/i.test(h.textContent); }")
    check(hint, 'the Sentinel carries a "click it to shoot it" label', fails)
    e0 = pg.evaluate("() => MATRIX.hunter && MATRIX.hunter.elapsed ? MATRIX.hunter.elapsed() : -1"); time.sleep(2)
    e1 = pg.evaluate("() => MATRIX.hunter && MATRIX.hunter.elapsed ? MATRIX.hunter.elapsed() : -1")
    check(e0 >= 0 and e1 == e0, f'its attack waits while the chart is open ({e0} -> {e1})', fails)
    check(not pg.evaluate("() => !!window.__scanned"), 'Fields: it sees you without scanning (no red scan down the screen)', fails)
    pg.evaluate("() => CHART.close()"); time.sleep(.5)
    pg.evaluate("() => MATRIX.fire.shoot()"); time.sleep(.5)
    check(pg.evaluate("() => !document.querySelector('.mx-shoot-hint') && STATE.story.load().shotOnce === true"), 'after the first hit the label is gone for good', fails)
    shot(pg, 'hints_fields')
    pg.context.browser.close()
    # the tunnels: it can't find you, but you can bring it down while it looks; no label once you've shot one
    pg, errs = page(p, theme='depth', hold=False)
    pg.evaluate("() => { MATRIX.FX.sentinel = [99999, 99999]; STATE.story.patch(v => { v.shotOnce = true; }); STATE.themes.save(Object.assign(STATE.themes.load(), {unlocked: ['depth']})); new MutationObserver(() => { if (document.querySelector('.mx-scan')) window.__scanned = true; }).observe(document.body, {childList:true, subtree:true}); MATRIX.fire.sentinel(); }")
    for _ in range(40):
        time.sleep(.25)
        if pg.evaluate("() => !!(MATRIX.hunter && MATRIX.hunter.head)"): break
    time.sleep(1.2)
    check(pg.evaluate("() => !document.querySelector('.mx-shoot-hint')"), 'tunnels: no label once one has been shot', fails)
    hits = []
    for _ in range(14):
        hits.append(pg.evaluate("() => { const h = MATRIX.hunter; return h && h.head ? (h.dying ? 'dying' : 'alive') : 'gone'; }")); pg.evaluate("() => MATRIX.fire.shoot()"); time.sleep(.4)
    print('   tunnels hunter states:', ' '.join(hits))
    check(pg.evaluate("() => !!window.__scanned"), "tunnels: it scans for you (Broadcast Depth: it can't see you)", fails)
    time.sleep(3)
    check(pg.evaluate("() => STATE.themes.has('lastcity')"), 'tunnels: a Sentinel shot down while it scans unlocks the Last City', fails)
    check(not errs, f'no errors {errs[:3]}', fails)
    pg.context.browser.close()
done(fails, 'features')
