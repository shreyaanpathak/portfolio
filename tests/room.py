"""Group 4: the Architect's room in the White Room look: the wall of monitors with him on the big screen in the middle,
saying his piece (typed out under it), you on one of the small ones; the two doors either side of the wall (below it
on a phone), labelled in sentence case."""
import time
from playwright.sync_api import sync_playwright
from pw import page, shot, check, done

fails = []
with sync_playwright() as p:
    for w in (1440, 375):
        pg, errs = page(p, theme='depth', w=w)
        pg.evaluate("() => MATRIX.room.open()"); time.sleep(1.2)
        r = pg.evaluate("() => ({doors: document.querySelectorAll('#architect .ar-door').length, bezel: getComputedStyle(document.querySelector('#architect .tv')).backgroundImage !== 'none'})")
        check(r['doors'] == 2 and r['bezel'], f'{w}: the room has its two doors and the White Room monitors ({r})', fails)
        L = pg.evaluate("""() => { const q = s => document.querySelector(s).getBoundingClientRect(), w = q('#tvWall'), l = q('#architect .ar-door.left'), r = q('#architect .ar-door.right'), b = getComputedStyle(document.querySelector('#architect .ar-door b'));
          return {beside:l.right <= w.left + 2 && r.left >= w.right - 2 && l.top < w.bottom && l.bottom > w.top && r.top < w.bottom && r.bottom > w.top, below:l.top >= w.bottom - 2 && r.top >= w.bottom - 2,
            big:document.querySelector('#tvWall .tv.big .cap').textContent, you:[...document.querySelectorAll('#tvWall .tv:not(.big) .cap')].some(c => /you/.test(c.textContent)),
            caps:b.textTransform + ' ' + b.letterSpacing, cap:getComputedStyle(document.querySelector('#tvWall .tv .cap')).textTransform}; }""")
        said0 = pg.evaluate("() => document.querySelector('#architect .ar-say .typed').textContent.length"); time.sleep(5); said = pg.evaluate("() => document.querySelector('#architect .ar-say .typed').textContent")
        check((L['beside'] if w > 900 else L['below']), f"{w}: the doors {'either side of the wall' if w > 900 else 'below the wall'} ({L})", fails)
        check('Architect' in L['big'] and L['you'], f"{w}: him on the big screen in the middle, you on a small one ({L['big']!r})", fails)
        check(said0 < len(said) and 'two doors' in said, f'{w}: his words typed out under the wall ({said0} -> {len(said)} characters)', fails)
        check(L['caps'] in ('none normal', 'none 0px') and L['cap'] == 'none', f"{w}: the doors' labels and the screens' captions in sentence case, not capitals ({L['caps']}, {L['cap']})", fails)
        shot(pg, f'room_{w}')
        # the right door: there is no portfolio, then the portal
        pg.click('#architect .ar-door.right'); time.sleep(6.5)
        ns = pg.evaluate("""() => { const n = document.querySelector('.ns'), a = n && n.querySelector('a.ns-portal');
          return {text: n ? n.textContent : '', href: a && a.href, target: a && a.target, rel: a && a.rel, free: a ? /free your mind/i.test(a.textContent) : false}; }""")
        check('There is no portfolio.' in ns['text'] and ns['free'] and ns['href'] == 'https://tilakpatell.com/' and ns['target'] == '_blank' and 'noopener' in (ns['rel'] or ''), f'{w}: the right door: no portfolio, then the portal ({ns})', fails)
        shot(pg, f'nospoon_{w}')
        pg.keyboard.press('Escape'); time.sleep(.8)
        check(pg.evaluate("() => !document.querySelector('.ns')"), f'{w}: Escape leaves the black screen', fails)
        check(not errs, f'{w}: no errors {errs[:3]}', fails)
        pg.context.browser.close()
    # the left door: back to the White Room's main page
    pg, errs = page(p, theme='depth')
    pg.evaluate("() => MATRIX.room.open()"); time.sleep(1.2)
    pg.click('#architect .ar-door.left')
    pg.wait_for_function("() => document.documentElement.dataset.theme === 'white'", timeout=12000)
    check(True, 'the left door leads to the White Room', fails)
    pg.context.browser.close()
done(fails, 'room')
