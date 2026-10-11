"""Group 7.1: Smith's takeover. root -> the tunnels, corrupted to 80% -> the urgent call to the Last City; every world
infected but Mobil Ave, the Last City and 01; the chart shows which; cured when he's beaten."""
import sys, time
from playwright.sync_api import sync_playwright
from pw import shot, check, done, chrome, tab, BASE

ONLY = sys.argv[1:]
want = lambda k: not ONLY or k in ONLY
SEED = "localStorage.setItem('architect.v1', JSON.stringify({id: 123456789, name: 'Neo', visits: 2, first: Date.now(), found: {fault: true}, deepest: 'DRAM'})); localStorage.setItem('themes.v1', JSON.stringify({unlocked: ['depth','fields','room303','white','mobil','lastcity'], current: 'depth', pending: []}));"
fails = []
with sync_playwright() as p:
    b = chrome(p)
    def fresh(w=1440, h=900, seed=SEED):
        pg, errs = tab(b, w=w, h=h); ctx = pg.context
        pg.goto(BASE + '/terminal/', wait_until='load'); pg.evaluate(f"() => {{ localStorage.clear(); {seed} }}")
        return ctx, pg, errs
    if want('root'):
        ctx, pg, errs = fresh()
        pg.goto(BASE + '/terminal/', wait_until='load'); time.sleep(3)
        pg.focus('#in'); pg.keyboard.type('root'); pg.keyboard.press('Enter'); time.sleep(1.5)
        pg.keyboard.type('y'); pg.keyboard.press('Enter')
        pg.wait_for_url('**/main/**', timeout=40000); time.sleep(1)
        check(pg.evaluate("() => document.documentElement.dataset.theme") == 'depth', 'root returns you to the tunnels', fails)
        pg.evaluate("() => { MATRIX.FX.sentinel = [99999, 99999]; }")
        taken = []
        for _ in range(60):
            time.sleep(.5); taken.append(pg.evaluate("() => document.querySelectorAll('main > section.sm-copy').length"))
            if pg.evaluate("() => !!document.querySelector('.nav-chart[open]')"): break
        time.sleep(4)
        said = pg.evaluate("() => (document.querySelector('.nav-chart .nc-say') || {}).textContent || ''").lower()
        n = pg.evaluate("() => document.querySelectorAll('main > section.sm-copy').length")
        check(n == 6, f'you watch the tunnels taken section by section to 80% ({taken[::4]} -> {n})', fails)
        check('last city' in said and ('urgent' in said or 'help' in said), f'then the urgent call to the Last City ({said[:90]})', fails)
        check(pg.evaluate("() => STATE.themes.has('lastcity') && document.querySelector('.nav-chart .nc-place.sel').dataset.id === 'lastcity'"), 'the chart points to the Last City', fails)
        marks = pg.evaluate("() => [...document.querySelectorAll('.nav-chart .nc-place')].filter(b => b.classList.contains('infected')).map(b => b.dataset.id).sort()")
        check('depth' in marks and 'fields' in marks and not any(m in marks for m in ('mobil', 'lastcity', 'city')), f'the chart marks the infected worlds ({marks})', fails)
        shot(pg, 'takeover_call')
        check(not errs, f'root: no errors {errs[:3]}', fails)
        ctx.close()
    if want('keys'):
        # with the terminal his (act 4): keymaker still opens everything (and ends him); reset is his to refuse, but
        # keymaker reset still erases everything
        ctx, pg, errs = fresh(seed=SEED + "localStorage.setItem('story.v1', JSON.stringify({smith:{act:4, worlds:{depth:['about']}, taken:[]}}));")
        pg.goto(BASE + '/terminal/', wait_until='load'); time.sleep(2.5)
        his = pg.evaluate("() => document.body.classList.contains('smith')")
        pg.focus('#in'); pg.keyboard.type('keymaker'); pg.keyboard.press('Enter'); time.sleep(1)
        k = pg.evaluate("() => ({all:STATE.themes.load().unlocked.length, act:STATE.story.load().smith.act})")
        check(his and k['all'] == 9 and k['act'] == 'done', f'with the terminal his, keymaker still opens every world and door ({his}, {k})', fails)
        ctx.close()
        ctx, pg, errs = fresh(seed=SEED + "localStorage.setItem('story.v1', JSON.stringify({smith:{act:4, worlds:{depth:['about']}, taken:[]}}));")
        pg.goto(BASE + '/terminal/', wait_until='load'); time.sleep(2.5)
        pg.focus('#in'); pg.keyboard.type('reset'); pg.keyboard.press('Enter'); time.sleep(2.5)
        kept = pg.evaluate("() => ['architect.v1', 'themes.v1', 'story.v1'].filter(k => localStorage.getItem(k)).length") == 3 and '/terminal/' in pg.url
        check(kept, 'with the terminal his, reset is refused: nothing is erased', fails)
        pg.keyboard.type('keymaker reset'); pg.keyboard.press('Enter')
        gone = True
        try: pg.wait_for_url('**/intro/**', timeout=15000)
        except Exception: gone = False
        left = pg.evaluate("() => ['architect.v1', 'themes.v1', 'story.v1'].filter(k => localStorage.getItem(k))")
        check(gone and not left, f'with the terminal his, keymaker reset still erases everything and starts you again ({gone}, left: {left})', fails)
        check(not errs, f'keys: no errors {errs[:3]}', fails)
        ctx.close()
        # keymaker smith / siege: straight to the fight, or to the siege (each world open and you in it, its event due)
        for what, world, due in (('smith', 'smith', "s.mainframe === 'done' && typeof s.smith.act === 'number'"), ('siege', 'lastcity', "typeof s.smith.act === 'number' && s.smith.act >= 2 && s.siege !== 'won'")):
            ctx, pg, errs = fresh()
            pg.goto(BASE + '/terminal/', wait_until='load'); time.sleep(2.5)
            pg.focus('#in'); pg.keyboard.type('keymaker ' + what); pg.keyboard.press('Enter')
            went = True
            try: pg.wait_for_url('**/main/**', timeout=20000)
            except Exception: went = False
            time.sleep(1); r = pg.evaluate(f"() => {{ const s = STATE.story.load(); return {{theme:document.documentElement.dataset.theme, due:!!({due})}}; }}")
            check(went and r['theme'] == world and r['due'], f'keymaker {what}: to {world}, its event due ({went}, {r})', fails)
            check(not errs, f'keymaker {what}: no errors {errs[:3]}', fails)
            ctx.close()
    if want('worlds'):
        story = "localStorage.setItem('story.v1', JSON.stringify({pod: true, smith: {act: 3, worlds: {depth: ['hero','now','projects','skills','experience','writing']}, at: Date.now(), started: Date.now()}}));"
        for world, infected in (('fields', True), ('white', True), ('mobil', False), ('lastcity', False)):
            ctx, pg, errs = fresh(seed=SEED + story)
            pg.goto(BASE + f'/main/?theme={world}', wait_until='load'); time.sleep(6)
            st = pg.evaluate("() => ({on: document.documentElement.classList.contains('sm-on'), copies: document.querySelectorAll('main > section.sm-copy').length, gold: !!document.querySelector('.nav a.gold')})")
            ok = (st['on'] and st['copies'] >= 1) if infected else (not st['on'] and st['copies'] == 0)
            check(ok and st['gold'], f"{world}: {'infected' if infected else 'clean'} ({st})", fails)
            check(not errs, f'{world}: no errors {errs[:2]}', fails)
            ctx.close()
    if want('cure'):
        story = "localStorage.setItem('story.v1', JSON.stringify({pod: true, smith: {act: 'done', worlds: {}, at: Date.now()}}));"
        ctx, pg, errs = fresh(seed=SEED + story)
        pg.goto(BASE + '/main/?theme=depth', wait_until='load'); time.sleep(4)
        st = pg.evaluate("() => ({on: document.documentElement.classList.contains('sm-on'), copies: document.querySelectorAll('main > section.sm-copy').length, gold: !!document.querySelector('.nav a.gold')})")
        check(not st['on'] and st['copies'] == 0 and not st['gold'], f'cured: the tunnels are clean again ({st})', fails)
        ctx.close()
        # and where he was, a thin gold scar down the bus, in every world, for good (fight/call.js's cure records it)
        for world in ('depth', 'white'):
            won = "localStorage.setItem('story.v1', JSON.stringify({pod: true, fight: 'won', scar: true, smith: {act: 'done', worlds: {}, at: Date.now()}}));"
            ctx, pg, errs = fresh(seed=SEED + won)
            pg.goto(BASE + f'/main/?theme={world}', wait_until='load'); time.sleep(4)
            sc = pg.evaluate("() => { const l = document.querySelector('main > .sm-scar-line'), bus = document.querySelector('.bus'); return {cls:document.documentElement.classList.contains('sm-scar'), line:!!l, at:l && bus ? Math.abs(l.getBoundingClientRect().left - (bus.getBoundingClientRect().left + bus.offsetWidth / 2)) : null, tall:l ? l.offsetHeight > innerHeight : false}; }")
            check(sc['cls'] and sc['line'] and sc['tall'] and sc['at'] is not None and sc['at'] < 8, f'{world}: the gold scar runs down the bus ({sc})', fails)
            check(not errs, f'{world}: scar: no errors {errs[:2]}', fails)
            ctx.close()
    b.close()
done(fails, 'takeover')
