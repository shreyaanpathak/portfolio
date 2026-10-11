"""Group 7.3: the mainframe, on the résumé. Before Smith it's just the résumé. During the takeover it's gold and
glowing, nothing black round it; before the siege is won the port says the machines are out of reach. After it: click
the gold name, the card tears apart (one jagged line, the same on both halves) to a port in the light of the gap; hold
it about 4 s (letting go drains it); type the anomaly tag the gold flicker spells; the Deus Ex Machina comes out of the
gap's light and asks what you want, and the only answer is "hire me"; it reads the résumé, and "go back" takes you to
the Agent Smith world with the story at the fight."""
import sys, time, json
from playwright.sync_api import sync_playwright
from pw import check, done, shot, chrome, tab, GPU, NOGL, BASE

ONLY = sys.argv[1:]
want = lambda k: not ONLY or k in ONLY
fails = []
ID = 0x3FA2 << 16   # STATE.tag -> 0x3FA2


def visit(b, story, w=1440, mobile=False, reduce=False, args=None):
    pg, errs = tab(b, 'Failed to load resource', w=w, h=900 if w > 500 else 812, has_touch=mobile, is_mobile=mobile, reduced_motion='reduce' if reduce else 'no-preference'); ctx = pg.context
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
    b = chrome(p, GPU)
    if want('plain'):
        pg, errs, ctx = visit(b, None)
        name(pg)
        check(not pg.evaluate("() => document.documentElement.classList.contains('mf-on')") and pg.locator('.mf-port').count() == 0, 'before Smith it is only the résumé: no gold takeover, no port', fails)
        check(not errs, f'plain: no errors {errs[:3]}', fails); ctx.close()
    if want('early'):
        pg, errs, ctx = visit(b, TAKEN)
        check(pg.evaluate("() => document.documentElement.classList.contains('mf-on') && !document.querySelector('.mf-ooze')"), 'during the takeover the résumé is gold, nothing black round it', fails)
        shot(pg, 'mainframe_gold')
        name(pg)
        txt = pg.evaluate("() => (document.querySelector('.mf-port') || {}).textContent || ''")
        check('out of reach' in txt, f'before the siege is won the port says the machines are out of reach ({txt[:80]!r})', fails)
        check(not errs, f'early: no errors {errs[:3]}', fails); ctx.close()
    if want('tear'):
        # the split is the résumé torn apart: one jagged line, the same edge on both halves, the crack running down it in
        # gold light; light in the gap; the port drawn in gold code (no pins of CSS), sitting in the gap
        pg, errs, ctx = visit(b, WON)
        pg.locator('#doc h1').click(); time.sleep(.15)
        T = pg.evaluate("""() => { const pts = s => (s.match(/-?[\d.]+px -?[\d.]+px/g) || []).map(q => q.split(' ').map(parseFloat));
          const l = document.querySelector('.sheet.mf-l'), r = document.querySelector('.sheet.mf-r');
          const L = pts(getComputedStyle(l).clipPath), R = pts(getComputedStyle(r).clipPath);
          const edge = L.filter(([x]) => x > 0), xs = edge.map(([x]) => x);
          return {poly:getComputedStyle(l).clipPath.startsWith('polygon') && getComputedStyle(r).clipPath.startsWith('polygon'), n:edge.length,
            shared:edge.every(([x, y]) => R.some(([a, b]) => Math.abs(a - x) < .5 && Math.abs(b - y) < .5)), jag:Math.max(...xs) - Math.min(...xs),
            edges:document.querySelectorAll('.sheet .mf-edge').length, same:Math.abs(r.querySelector('.doc').getBoundingClientRect().top - l.querySelector('.doc').getBoundingClientRect().top) < 2}; }""")
        check(T['poly'] and T['n'] >= 8 and T['shared'] and T['jag'] > 6 and T['edges'] == 2, f'the card tears along one jagged line, the same edge on both halves, glowing ({T})', fails)
        check(T['same'], 'both halves are the same page: the text lines up across the tear', fails)
        time.sleep(1.4)
        G = pg.evaluate("""() => { const l = document.querySelector('.sheet.mf-l').getBoundingClientRect(), r = document.querySelector('.sheet.mf-r').getBoundingClientRect(),
            gap = document.querySelector('.mf-gap'), sock = document.querySelector('.mf-port .sock').getBoundingClientRect(), mid = sock.left + sock.width / 2;
          return {gap:!!gap && getComputedStyle(gap).opacity > .3, canvas:!!document.querySelector('.mf-port .sock canvas'), pins:document.querySelectorAll('.mf-port .pin, .mf-port svg.ring').length,
            centred:Math.abs(mid - (l.left + l.width / 2 + r.left + r.width / 2) / 2) < 30}; }""")
        check(G['gap'] and G['canvas'] and not G['pins'] and G['centred'], f'light in the gap, and the port in it drawn in gold code ({G})', fails)
        shot(pg, 'mainframe_tear')
        hold(pg, 4.6); pg.locator('.mf-tag input').fill('3fa2'); pg.keyboard.press('Enter'); time.sleep(1.4)
        F = pg.evaluate("() => ({through:document.documentElement.classList.contains('mf-through'), gap:document.querySelector('.mf-gap') && document.querySelector('.mf-gap').getBoundingClientRect().width})")
        check(F['through'] and (F['gap'] or 0) > 600, f'connecting, the gap floods with its light and the Deus comes out of it ({F})', fails)
        check(not errs, f'tear: no errors {errs[:3]}', fails); ctx.close()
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
            pg, _ = tab(b, w=1440); ctx = pg.context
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
        b2 = chrome(p, NOGL)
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
