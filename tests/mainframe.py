"""Group 7.3: the mainframe, on the résumé. Before Smith it's just the résumé. During the takeover it's gold and
glowing with his ooze at the edges; before the siege is won the port says the machines are out of reach. After it:
click the gold name, the card splits to a port; hold it about 4 s (letting go drains it); type the anomaly tag the gold
flicker spells; the Deus Ex Machina asks what you want, and the only answer is "hire me"; it reads the résumé, and
"go back" takes you to the Agent Smith world with the story at the fight."""
import sys, time, json
from playwright.sync_api import sync_playwright
from pw import check, done, shot, BASE

ONLY = sys.argv[1:]
want = lambda k: not ONLY or k in ONLY
fails = []
ID = 0x3FA2 << 16   # STATE.tag -> 0x3FA2


def visit(b, story, w=1440, mobile=False, reduce=False, args=None):
    ctx = b.new_context(viewport={'width': w, 'height': 900 if w > 500 else 812}, has_touch=mobile, is_mobile=mobile, reduced_motion='reduce' if reduce else 'no-preference')
    pg = ctx.new_page(); pg.route('**/__mtime', lambda r: r.abort())
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
    pg.on('console', lambda m: errs.append(m.text[:200]) if m.type == 'error' and 'Failed to load resource' not in m.text else None)
    pg.goto(BASE + '/resume/', wait_until='load')
    pg.evaluate("""([story, id]) => { localStorage.clear(); localStorage.setItem('architect.v1', JSON.stringify({id, name:'Neo', visits:3, deepest:'hero', found:[]}));
      localStorage.setItem('themes.v1', JSON.stringify({unlocked:['depth', 'lastcity', 'city', 'smith'], current:'city', pending:[]}));
      if (story) localStorage.setItem('story.v1', JSON.stringify(story)); }""", [story, ID])
    pg.goto(BASE + '/resume/', wait_until='load'); time.sleep(2.5)
    return pg, errs, ctx


def name(pg):
    pg.locator('#doc h1').click(); time.sleep(1.2)


def hold(pg, s):
    if not pg.locator('.mf-port .sock').count():
        return
    box = pg.locator('.mf-port .sock').bounding_box()
    pg.mouse.move(box['x'] + box['width'] / 2, box['y'] + box['height'] / 2); pg.mouse.down(); time.sleep(s); pg.mouse.up()


TAKEN = {'smith': {'act': 3, 'worlds': {'depth': ['hero']}, 'clock': 0, 'next': 0}}
WON = dict(TAKEN, siege='won')

with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True, args=['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'])
    if want('plain'):
        pg, errs, ctx = visit(b, None)
        name(pg)
        check(not pg.evaluate("() => document.documentElement.classList.contains('mf-on')") and pg.locator('.mf-port').count() == 0, 'before Smith it is only the résumé: no gold takeover, no port', fails)
        check(not errs, f'plain: no errors {errs[:3]}', fails); ctx.close()
    if want('early'):
        pg, errs, ctx = visit(b, TAKEN)
        check(pg.evaluate("() => document.documentElement.classList.contains('mf-on') && !!document.querySelector('.mf-ooze')"), 'during the takeover the résumé is gold, his ooze at its edges', fails)
        shot(pg, 'mainframe_gold')
        name(pg)
        txt = pg.evaluate("() => (document.querySelector('.mf-port') || {}).textContent || ''")
        check('out of reach' in txt, f'before the siege is won the port says the machines are out of reach ({txt[:80]!r})', fails)
        check(not errs, f'early: no errors {errs[:3]}', fails); ctx.close()
    if want('connect'):
        pg, errs, ctx = visit(b, WON)
        name(pg)
        check(pg.locator('.mf-port').count() == 1 and pg.evaluate("() => document.querySelector('.sheet').classList.contains('mf-split')"), 'clicking the gold name splits the card to a port', fails)
        shot(pg, 'mainframe_port')
        hold(pg, 1.6); p1 = pg.evaluate("() => +document.querySelector('.mf-port').dataset.p"); time.sleep(.8); p2 = pg.evaluate("() => +document.querySelector('.mf-port').dataset.p")
        check(p1 > .2 and p2 < p1, f'holding fills it, letting go drains it ({p1:.2f} -> {p2:.2f})', fails)
        hold(pg, 4.6)
        check(pg.locator('.mf-tag input').count() == 1 and pg.locator('.mf-tag input').is_visible(), 'held long enough: it asks for the anomaly tag', fails)
        pg.locator('.mf-tag input').fill('0x1234'); pg.keyboard.press('Enter'); time.sleep(.6)
        check(pg.locator('.mf-deus').count() == 0, 'a wrong tag is refused', fails)
        pg.locator('.mf-tag input').fill('3fa2'); pg.keyboard.press('Enter')
        try:
            pg.wait_for_selector('.mf-deus .mf-ask', timeout=20000); asked = True
        except Exception:
            asked = False
        time.sleep(3)
        btns = pg.evaluate("() => [...document.querySelectorAll('.mf-deus button')].filter(b => b.offsetParent).map(b => b.textContent.trim())")
        check(asked and btns == ['hire me'], f'the Deus Ex Machina asks; the only answer is "hire me" ({btns})', fails)
        shot(pg, 'mainframe_deus')
        if btns: pg.locator('.mf-deus button', has_text='hire me').click()
        time.sleep(3); lifted = pg.evaluate("() => document.querySelectorAll('.ln.mf-read').length"); shot(pg, 'mainframe_read')
        check(lifted >= 3, f'it reads the résumé: its lines lift off into its eyes ({lifted} so far)', fails)
        try:
            pg.wait_for_selector('.mf-deus .mf-back', state='visible', timeout=40000); back = True
        except Exception:
            back = False
        st = pg.evaluate("() => STATE.story.load()")
        check(back and st.get('mainframe') == 'done', f'"…accepted. go back." and the story remembers it ({st.get("mainframe")})', fails)
        shot(pg, 'mainframe_back')
        if back:
            pg.locator('.mf-deus .mf-back').click()
            try:
                pg.wait_for_url('**/main/**', timeout=20000); time.sleep(2); there = pg.evaluate("() => STATE.themes.current()")
            except Exception:
                there = None
            check(there == 'smith', f'"go back" takes you to the Agent Smith world ({there})', fails)
        check(not errs, f'connect: no errors {errs[:3]}', fails); ctx.close()
    if want('revisit'):
        pg, errs, ctx = visit(b, dict(WON, mainframe='done'))
        name(pg)
        check(pg.locator('.mf-port.lit').count() == 1 and pg.locator('.mf-port a, .mf-port button', has_text='go back').count() == 1, 'connected already: the port is lit and offers "go back"', fails)
        ctx.close()
    if want('reduce'):
        pg, errs, ctx = visit(b, WON, reduce=True)
        name(pg); hold(pg, 4.4)
        pg.locator('.mf-tag input').fill('0x3FA2'); pg.keyboard.press('Enter')
        try:
            pg.wait_for_selector('.mf-deus button:has-text("hire me")', timeout=20000); pg.locator('.mf-deus button', has_text='hire me').click()
            pg.wait_for_selector('.mf-deus .mf-back', state='visible', timeout=25000); ok = True
        except Exception:
            ok = False
        check(ok, 'reduced motion: the whole sequence still completes', fails)
        check(not errs, f'reduce: no errors {errs[:3]}', fails); ctx.close()
    if want('phone'):
        pg, errs, ctx = visit(b, WON, w=375, mobile=True)
        pg.locator('#doc h1').tap(); time.sleep(1.2)
        shot(pg, 'mainframe_port_phone')
        check(pg.locator('.mf-port').count() == 1, 'on a phone the port opens too', fails)
        ctx.close()
    if want('hint'):
        def main(story, world):
            ctx = b.new_context(viewport={'width': 1440, 'height': 900}); pg = ctx.new_page(); pg.route('**/__mtime', lambda r: r.abort())
            pg.goto(BASE + '/main/', wait_until='load')
            pg.evaluate("([story, world]) => { localStorage.clear(); localStorage.setItem('themes.v1', JSON.stringify({unlocked:['depth', 'lastcity', 'city', 'smith'], current:world, pending:[]})); localStorage.setItem('story.v1', JSON.stringify(story)); }", [story, world])
            pg.goto(BASE + '/main/', wait_until='load'); time.sleep(7)
            r = pg.evaluate("() => ({call: !!document.querySelector('.nav a[href*=\"resume\"].call'), btn: !!document.querySelector('#resumeBtn.call'), hint: (document.querySelector('.th-hint') || {}).textContent || ''})")
            return r, pg, ctx
        r, pg, ctx = main(WON, 'city')
        check(r['call'] and r['btn'] and 'résumé' in r['hint'].lower(), f'in 01 Machine City the résumé glows yellow and a hint says to go there ({r})', fails)
        shot(pg, 'mainframe_hint_01'); ctx.close()
        r, pg, ctx = main(WON, 'lastcity'); check(not r['call'] and not r['hint'], f'not in the other worlds ({r})', fails); ctx.close()
        r, pg, ctx = main(dict(WON, mainframe='done'), 'city'); check(not r['call'] and not r['hint'], f'and not once connected ({r})', fails); ctx.close()
    b.close()
    if want('nogl'):
        b2 = p.chromium.launch(channel='chrome', headless=True, args=['--disable-3d-apis', '--disable-webgl'])
        pg, errs, ctx = visit(b2, WON)
        name(pg); hold(pg, 4.4)
        pg.locator('.mf-tag input').fill('0x3FA2'); pg.keyboard.press('Enter')
        try:
            pg.wait_for_selector('.mf-deus button:has-text("hire me")', timeout=20000); pg.locator('.mf-deus button', has_text='hire me').click()
            pg.wait_for_selector('.mf-deus .mf-back', state='visible', timeout=40000); ok = True
        except Exception:
            ok = False
        check(ok, 'without WebGL the Deus speaks without its face, and the story goes on', fails)
        ctx.close(); b2.close()
done(fails, 'mainframe')
