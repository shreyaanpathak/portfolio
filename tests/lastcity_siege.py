"""Group 7.2: the siege, in the Last City. After root (Smith's act 2 or later) the Last City sounds the alarm a few
seconds in and the siege starts. Winning (or a phone skipping it) marks it won, unlocks 01 Machine City and takes you
there; losing leaves you in the Last City, and the alarm sounds again next time. Before root, nothing happens."""
import sys, time, json
from playwright.sync_api import sync_playwright
from pw import check, done, chrome, tab, GPU, BASE

ONLY = sys.argv[1:]
want = lambda k: not ONLY or k in ONLY
fails = []
WIN = "() => { const S = __siege.S; S.kills = 14; S.open = true; document.querySelector('.sg').classList.add('open'); const P = __siege.P, top = __siege.Z.top.y; P.ship.position.set(0, top - 22, 0); P.face(new __siege.THREE.Vector3(0, top + 80, .01)); }"
STATE = "() => ({theme: STATE.themes.current(), unlocked: STATE.themes.load().unlocked, siege: STATE.story.load().siege || null})"


def visit(b, act, w=1440, mobile=False):
    pg, errs = tab(b, w=w, h=900 if w > 500 else 844, has_touch=mobile, is_mobile=mobile)
    pg.goto(BASE + '/main/', wait_until='load')
    pg.evaluate("""act => { STATE.forget(); localStorage.setItem('themes.v1', JSON.stringify({unlocked:['depth', 'lastcity'], current:'lastcity', pending:[]}));
      localStorage.setItem('story.v1', JSON.stringify({smith:{act, worlds:{}, clock:0, next:0}})); }""", act)
    pg.goto(BASE + '/main/', wait_until='load')
    return pg, errs


def started(pg, s=90):
    try:
        pg.wait_for_function('() => window.__siege && __siege.S.ready && document.querySelector(".sg")', timeout=s * 1000)
        pg.evaluate('() => { __siege.play(); __siege.skip(); }'); return True   # (take the helm, past the opening)
    except Exception:
        return False


def appears(pg, sel, s):
    try:
        pg.wait_for_selector(sel, state='attached', timeout=s * 1000); return True
    except Exception:
        return False


with sync_playwright() as p:
    b = chrome(p, GPU)
    if want('quiet'):
        pg, errs = visit(b, 0)
        check(not appears(pg, '.lc-siege, .sg', 14), 'before root the Last City is quiet: no alarm, no siege', fails)
        pg.close()
    if want('win'):
        pg, errs = visit(b, 2)
        check(appears(pg, '.lc-siege', 16), 'after root the alarm sounds a few seconds in', fails)
        go = started(pg); check(go, 'then the siege starts', fails)
        if go: time.sleep(1); pg.evaluate(WIN)
        try:
            pg.wait_for_function("() => STATE.themes.current() === 'city' && document.documentElement.dataset.enter", timeout=40000); arrived = True
        except Exception:
            arrived = False
        s = pg.evaluate(STATE)
        check(arrived and s['siege'] == 'won' and 'city' in s['unlocked'], f'winning marks it won, unlocks 01 Machine City and takes you there ({s})', fails)
        check(not errs, f'win: no errors {errs[:3]}', fails)
        pg.close()
    if want('lose'):
        pg, errs = visit(b, 2)
        go = started(pg); check(go, 'the siege starts', fails)
        if go: pg.evaluate("() => { __siege.S.over = 'lost'; }")
        try:
            pg.wait_for_function("() => !document.querySelector('.sg')", timeout=20000); gone = True
        except Exception:
            gone = False
        time.sleep(1); s = pg.evaluate(STATE)
        check(go and gone and s['theme'] == 'lastcity' and s['siege'] != 'won' and 'city' not in s['unlocked'], f'losing leaves you in the Last City, the siege not won ({s})', fails)
        pg.reload(wait_until='load')
        check(appears(pg, '.lc-siege', 16), 'and the alarm sounds again on the next visit', fails)
        check(not errs, f'lose: no errors {errs[:3]}', fails)
        pg.close()
    if want('laptop'):
        # a laptop at 150% display scaling: a window 853 browser pixels wide, with a mouse: the siege, not the phone's message
        pg, errs = visit(b, 2, w=853)
        go = started(pg)
        check(go and not pg.query_selector('.sg-phone'), 'a laptop window narrower than 1000 px, with a mouse, gets the siege', fails)
        check(not errs, f'laptop: no errors {errs[:3]}', fails)
        pg.close()
    if want('phone'):
        pg, errs = visit(b, 2, w=390, mobile=True)
        check(appears(pg, '.sg-phone', 40), 'a phone gets the message instead', fails)
        try:
            pg.wait_for_function("() => STATE.themes.current() === 'city'", timeout=30000); went = True
        except Exception:
            went = False
        s = pg.evaluate(STATE)
        check(went and s['siege'] == 'won' and 'city' in s['unlocked'], f'and it counts as won: on to 01 Machine City ({s})', fails)
        pg.close()
    b.close()
done(fails, 'lastcity siege')
