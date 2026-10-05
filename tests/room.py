"""Group 4: the Architect's room in the White Room look, with its two doors."""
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
