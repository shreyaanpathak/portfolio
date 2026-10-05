"""Task 3: walking the Mobil Ave platform sideways (main/themes/mobil/rail.js), behind ?rail=1."""
import time
from playwright.sync_api import sync_playwright
from pw import page, shot, check, done, BASE

LEFT = "id => Math.round(document.getElementById(id).getBoundingClientRect().left)"
# what Task 5's look promises: no wall painted on the bays but the tunnel's, a halo on every loose heading and lede
LOOK = """() => {
  const bg = [...document.querySelectorAll('main > section:not(#contact)')].filter(b => getComputedStyle(b).backgroundImage !== 'none').map(b => b.id);
  const bare = [...document.querySelectorAll('main > section:not(#contact) > .wrap')].filter(e => { const c = getComputedStyle(e); return (c.backdropFilter || c.webkitBackdropFilter || 'none') === 'none'; }).map(e => e.parentElement.id);
  const short = document.documentElement.classList.contains('mb-rail') ? [...document.querySelectorAll('main > section')].filter(b => Math.abs(b.clientHeight - innerHeight) > 1).map(b => b.id) : [];
  const bus = document.querySelector('.bus'), mbus = document.querySelector('.mbus');
  return {bg, bare, short, bus: bus ? getComputedStyle(bus).display : 'none', mbus: mbus ? getComputedStyle(mbus).display : 'none'};
}"""
fails = []
with sync_playwright() as p:
    pg, errs = page(p)
    pg.wait_for_function("() => window.MOBIL_RAIL && document.documentElement.classList.contains('mb-rail')", timeout=8000)
    on = pg.evaluate("() => document.documentElement.classList.contains('mb-rail') && !!window.MOBIL_RAIL")
    check(on, 'rail on at 1440', fails)
    d = pg.evaluate("() => ({events: (SKIN.events || []).map(e => e.name), old: document.querySelectorAll('.mb-plaque, .mb-strip, .mb-pillar, .mb-lip').length, scene: !!document.querySelector('.mb-scene')})")
    check(d['events'] == ['trolley'] and d['old'] == 0 and d['scene'], f"by default: the scene, the trolley scheduled, no old dressing ({d})", fails)
    L = pg.evaluate("() => MOBIL_RAIL.length()")
    check(pg.evaluate("() => document.documentElement.scrollHeight") == L + 900, f'document height is the path plus a screen ({L})', fails)
    # (the path is measured again once skills is made taller below)
    # a bay too tall to fit even at 60% is walked down: make skills one
    pg.evaluate("() => { const d = document.createElement('div'); d.style.height = '3000px'; d.id = 'tallTest'; document.querySelector('#skills > .wrap').appendChild(d); }"); time.sleep(.6)
    pg.evaluate("() => scrollTo(0, MOBIL_RAIL.offsetOf('skills'))"); time.sleep(.4)
    check(pg.evaluate(LEFT, 'skills') == 0, f"skills in view at its offset (left {pg.evaluate(LEFT, 'skills')})", fails)
    t0 = pg.evaluate("() => document.getElementById('skills').scrollTop")
    pg.evaluate("() => scrollBy(0, 300)"); time.sleep(.4)
    t1 = pg.evaluate("() => document.getElementById('skills').scrollTop")
    check(t1 - t0 == 300, f'300 px more scroll walks 300 px down inside skills ({t0} -> {t1})', fails)
    shot(pg, 'rail_skills')
    pg.evaluate("() => document.getElementById('tallTest').remove()"); time.sleep(.6)
    # a nav link
    pg.click('.nav a[href="#writing"]'); time.sleep(2.5)
    check(pg.evaluate(LEFT, 'writing') == 0, f"the nav's Writing link lands on writing (left {pg.evaluate(LEFT, 'writing')})", fails)
    # End reaches the tunnel
    pg.keyboard.press('End'); time.sleep(2.5)
    rl = pg.evaluate("() => Math.round(document.querySelector('.mb-runout').getBoundingClientRect().left)")
    check(rl == 0, f'End shows the tunnel (left {rl})', fails)
    # reload mid-path
    y = pg.evaluate("() => { const y = MOBIL_RAIL.offsetOf('experience') + 50; scrollTo(0, y); return y; }"); time.sleep(.6)
    pg.reload(wait_until='load'); pg.wait_for_function("() => window.MOBIL_RAIL && MOBIL_RAIL.length() > 0", timeout=8000); time.sleep(1)
    pg.evaluate("() => { MATRIX.FX.sentinel = [99999,99999]; MATRIX.state.busy = true; document.documentElement.style.scrollBehavior = 'auto'; }")
    off = y - pg.evaluate("() => MOBIL_RAIL.offsetOf('experience')")
    check(abs(pg.evaluate(LEFT, 'experience') + off) <= 1 and abs(pg.evaluate('() => scrollY') - y) < 2, f"reload keeps the exact place, {off} px past experience (left {pg.evaluate(LEFT, 'experience')}, y {pg.evaluate('() => scrollY')} vs {y})", fails)
    # FAQ grows: its bottom is still reachable
    pg.evaluate("() => scrollTo(0, MOBIL_RAIL.offsetOf('faq'))"); time.sleep(.5)
    pg.evaluate("() => { const q = document.querySelector('#faq .qa button, #faq .qa summary, #faq .qa'); q.click(); }"); time.sleep(1.2)
    pg.evaluate("() => scrollTo(0, MOBIL_RAIL.offsetOf('contact') - innerWidth)"); time.sleep(.5)
    fb = pg.evaluate("() => { const w = document.querySelector('#faq > .wrap'), r = w.getBoundingClientRect(); return [Math.round(r.bottom), innerHeight, Math.round(document.getElementById('faq').getBoundingClientRect().left)]; }")
    check(fb[2] == 0 and fb[0] <= fb[1], f'after an FAQ answer opens, the end of the FAQ leg shows its last line (bottom {fb[0]} of {fb[1]})', fails)
    # Tab into a bay off screen
    pg.evaluate("() => { scrollTo(0, MOBIL_RAIL.offsetOf('writing')); document.querySelector('.nav .brand').focus(); }"); time.sleep(.4)
    for _ in range(25):
        pg.keyboard.press('Tab'); time.sleep(.08)
        if pg.evaluate("() => !!document.activeElement.closest('#hero')"): break
    a = pg.evaluate("() => { const e = document.activeElement, r = e.getBoundingClientRect(); return [!!e.closest('#hero'), r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight]; }")
    time.sleep(.3)
    check(a[0] and a[1] and pg.evaluate(LEFT, 'hero') == 0, f'Tab into the hero brings it into view ({a})', fails)
    # a hash on arrival
    # the address's #section changing on the same page walks to that bay
    pg.evaluate("() => { location.hash = 'faq'; }"); time.sleep(.6)
    check(pg.evaluate(LEFT, 'faq') == 0, f"changing the address to #faq walks to it (left {pg.evaluate(LEFT, 'faq')})", fails)
    pg.goto('about:blank')
    pg.goto(BASE + '/main/?theme=mobil#writing', wait_until='load'); pg.wait_for_function("() => window.MOBIL_RAIL && MOBIL_RAIL.length() > 0", timeout=8000); time.sleep(1)
    check(pg.evaluate(LEFT, 'writing') == 0, f"arriving with #writing lands on it (left {pg.evaluate(LEFT, 'writing')})", fails)
    pg.evaluate("() => { MATRIX.FX.sentinel = [99999,99999]; MATRIX.state.busy = true; document.documentElement.style.scrollBehavior = 'auto'; scrollTo(0, 0); }"); time.sleep(.4)
    # walk the whole path: every reveal in every bay comes in
    total = pg.evaluate("() => MOBIL_RAIL.length()")
    for yy in range(0, total + 400, 350):
        pg.evaluate(f"() => scrollTo(0, {yy})"); time.sleep(.06)
    time.sleep(1)
    left = pg.evaluate("() => [...document.querySelectorAll('main .rv:not(.in)')].map(e => (e.closest('section') || {}).id + ' ' + e.tagName).slice(0, 5)")
    check(not left, f'every reveal on the path came in {left}', fails)
    check(pg.evaluate("() => document.documentElement.scrollWidth") == 1440, 'no sideways page overflow', fails)
    # narrower than 1200: the normal page, and back
    pg.set_viewport_size({'width': 900, 'height': 900}); time.sleep(.8)
    st = pg.evaluate("() => [document.documentElement.classList.contains('mb-rail'), getComputedStyle(document.querySelector('main')).position, !!document.getElementById('mbRailSpace')]")
    check(st == [False, 'relative', False], f'at 900 wide the page is a normal page again ({st})', fails)
    pg.set_viewport_size({'width': 1440, 'height': 900}); time.sleep(.8)
    check(pg.evaluate("() => document.documentElement.classList.contains('mb-rail')"), 'back at 1440 the rail is rebuilt', fails)
    check(not errs, f'1440: no errors {errs[:3]}', fails)
    pg.context.browser.close()
    # the look (Task 5): see-through bays, the text's halo, the platform strip instead of the bus, a shot of each bay
    pg, errs = page(p)
    pg.wait_for_function("() => window.MOBIL_RAIL && MOBIL_RAIL.length() > 0", timeout=8000)
    look = pg.evaluate(LOOK)
    check(not look['bg'], f"the bays are see-through (except the tunnel): {look['bg']}", fails)
    check(not look['bare'], f"every bay's content is on glass: {look['bare']}", fails)
    check(not look['short'], f"every bay is a full screen tall: {look['short']}", fails)
    check(look['bus'] == 'none' and look['mbus'] != 'none', f"the bus is hidden and the platform strip shown ({look['bus']}, {look['mbus']})", fails)
    for b in pg.evaluate("() => [...document.querySelectorAll('main > section, main > .mb-runout')].map(b => b.id || 'runout')"):
        pg.evaluate(f"() => scrollTo(0, MOBIL_RAIL.offsetOf('{b}'))"); time.sleep(.9)
        shot(pg, f'look_1440_{b}')
    pg.evaluate("() => scrollTo(0, 0)"); time.sleep(.6)
    pg.evaluate("async () => { const T = await import('/main/themes/mobil/trolley.js'); T.run({dir:-1, stop:true}); }"); time.sleep(5.5)
    check(pg.evaluate("() => document.documentElement.classList.contains('mb-trolley')"), 'a trolley behind the hero', fails)
    lbl = pg.evaluate("() => document.querySelector('.mb-mlbl').textContent")
    check(lbl == 'platform 01 · Home', f'the strip names the bay after a jump back to the hero ({lbl})', fails)
    shot(pg, 'look_1440_trolley')
    time.sleep(8.5)
    check(not errs, f'look 1440: no errors {errs[:3]}', fails)
    pg.context.browser.close()
    # the tiled look (plan 2): plaques on every section, no glass, the wall is the scene
    for w in (1440, 375):
        pg, errs = page(p, w=w, query='tiled=1')
        pg.wait_for_function("() => document.querySelector('.mb-scene') && document.querySelectorAll('.mb-plaque').length", timeout=8000)
        t = pg.evaluate("""() => ({
          glass: [...document.querySelectorAll('main > section > .wrap')].filter(e => { const c = getComputedStyle(e); return (c.backdropFilter || c.webkitBackdropFilter || 'none') !== 'none'; }).map(e => e.parentElement.id),
          plaques: [...document.querySelectorAll('main > section')].filter(s => s.querySelectorAll('.mb-plaque').length !== 1).map(s => s.id),
          bg: [...document.querySelectorAll('main > section:not(#contact)')].filter(b => getComputedStyle(b).backgroundImage !== 'none').map(b => b.id)})""")
        check(not t['glass'] and not t['plaques'] and not t['bg'], f'{w} tiled: no glass, one plaque per section, wall from the scene ({t})', fails)
        for b in pg.evaluate("() => [...document.querySelectorAll('main > section')].map(b => b.id)"):
            if w > 1200: pg.evaluate(f"() => scrollTo(0, MOBIL_RAIL.offsetOf('{b}'))")
            else: pg.evaluate(f"() => document.getElementById('{b}').scrollIntoView()")
            time.sleep(.8); shot(pg, f'tiled_{w}_{b}')
        pg.evaluate("() => scrollTo(0, 0)"); time.sleep(.5)
        pg.evaluate("async () => { const T = await import('/main/themes/mobil/trolley.js'); T.run({dir:-1, stop:true}); }"); time.sleep(5.5)
        shot(pg, f'tiled_{w}_trolley'); time.sleep(8.5)
        check(not errs, f'{w} tiled: no errors {errs[:3]}', fails)
        pg.context.browser.close()
    # phones: no rail, the station drifts
    pg, errs = page(p, w=375)
    check(not pg.evaluate("() => document.documentElement.classList.contains('mb-rail')"), '375: no rail', fails)
    pg.evaluate("() => scrollTo(0, 1000)"); time.sleep(.4)
    bx = pg.evaluate("() => getComputedStyle(document.querySelector('.mb-scene-art')).backgroundPositionX")
    check(bx == '-500px', f'375: the station drifts at half the scroll ({bx})', fails)
    look = pg.evaluate(LOOK)
    check(not look['bg'] and not look['bare'], f"375: see-through sections, content on glass ({look['bg']}, {look['bare']})", fails)
    for sec in pg.evaluate("() => [...document.querySelectorAll('main > section')].map(b => b.id)"):
        pg.evaluate(f"() => document.getElementById('{sec}').scrollIntoView()"); time.sleep(.7)
        shot(pg, f'look_375_{sec}')
    check(not errs, f'375: no errors {errs[:3]}', fails)
    pg.context.browser.close()
done(fails, 'rail')
