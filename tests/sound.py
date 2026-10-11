"""The site's sound (main/shared/sfx.js): silent and fetching nothing until the speaker turns it on, remembered after,
each page's speaker, and what plays where (the Matrix effects, the phone, the trolley on the 404, the terminal's keys).
What's played is read off window.SFX.play (the same object every module plays through)."""
import sys, time
from playwright.sync_api import sync_playwright
from pw import check, done, chrome, tab, BASE

fails = []
ONLY = sys.argv[1:]          # run some parts only: python sound.py main trolley terminal pages
want = lambda k: not ONLY or k in ONLY
SPY = "() => { window.__played = []; const p = window.SFX.play; window.SFX.play = (n, o) => { window.__played.push(n); return p(n, o); }; }"
ON = "localStorage.setItem('sound.v1', JSON.stringify('on'))"
FOUND = "localStorage.setItem('architect.v1', JSON.stringify({id:123456789, name:'Tester', visits:2, first:Date.now(), found:{fault:true}, deepest:'DRAM'}))"
played = lambda pg: pg.evaluate('() => window.__played')

with sync_playwright() as p:
  if want('main'):
    b = chrome(p); pg, errs = tab(b)
    got = []; pg.on('request', lambda r: got.append(r.url) if '/main/sound/' in r.url else None)
    pg.goto(BASE + '/main/?theme=depth', wait_until='load'); time.sleep(3)
    pg.evaluate("() => { MATRIX.FX.sentinel = [99999, 99999]; MATRIX.state.busy = true; }")
    btn = pg.locator('.nav-r .snd-btn')
    check(btn.count() == 1 and btn.get_attribute('aria-pressed') == 'false', 'main: a speaker in the nav, off', fails)
    check(not got, f'main: nothing fetched while sound is off ({len(got)})', fails)
    btn.click(); time.sleep(2.5)
    check(btn.get_attribute('aria-pressed') == 'true' and pg.evaluate("() => localStorage.getItem('sound.v1')") == '"on"', 'main: the speaker turns sound on, remembered', fails)
    names = [u.rsplit('/', 1)[-1] for u in got]
    check('names.json' in names and 'amb_depth.ogg' in names and 'hum_data.ogg' in names, f'main: the tunnels\' ambience and the hum load once it\'s on ({len(names)} files)', fails)
    check(not any(n.startswith(('amb_fields', 'amb_mobil', 'punch')) for n in names), 'main: only what the page plays is fetched', fails)
    pg.evaluate(SPY)
    for name in ('glitch', 'crack', 'rabbit'):
        pg.evaluate(f"() => MATRIX.fire.{name}()"); time.sleep(.3)
    check({'glitch', 'crack', 'rabbit'} <= set(played(pg)), f'main: the Matrix effects are heard ({played(pg)})', fails)
    pg.evaluate("() => document.querySelectorAll('.mx-crack, .mx-rabbit').forEach(e => e.remove())")
    pg.locator('#phone').scroll_into_view_if_needed(); pg.locator('#phone').click(); time.sleep(.3); pg.locator('#phone').click(); time.sleep(.3)
    check(['pickup', 'hangup'] == [n for n in played(pg) if n in ('pickup', 'hangup')], 'main: the phone picks up and hangs up', fails)
    pg.evaluate("() => { window.__played = []; }"); time.sleep(5)
    check('ring' in played(pg), f'main: the phone rings while it\'s on screen ({played(pg)})', fails)
    pg.reload(wait_until='load'); time.sleep(2)
    check(pg.locator('.nav-r .snd-btn').get_attribute('aria-pressed') == 'true', 'main: still on after a reload', fails)
    pg.locator('.nav-r .snd-btn').click(); time.sleep(.3)
    check(pg.evaluate("() => localStorage.getItem('sound.v1')") == '"off"' and not pg.evaluate('() => SFX.on'), 'main: and off again', fails)
    check(not errs, f'main: no errors ({errs[:2]})', fails)
    b.close()
  if want('trolley'):
    # the 404's train: braking in, its doors, the bell, the doors closing, pulling out
    b = chrome(p); pg, errs = tab(b); pg.add_init_script(ON)
    pg.goto(BASE + '/no/such/page', wait_until='load'); time.sleep(1)
    check(pg.locator('.note .row .snd-btn').get_attribute('aria-pressed') == 'true', '404: a speaker beside the way out, on', fails)
    pg.mouse.click(5, 5); pg.evaluate(SPY)
    pg.evaluate("() => MOBIL.fire.trolley({stop:true, dwell:2000})"); time.sleep(13)
    seq = [n for n in played(pg) if n.startswith(('tram', 'doors'))]
    check(seq[:5] == ['tram_in', 'doors_open', 'tram_bell', 'doors_close', 'tram_out'], f'404: the train is heard in order ({seq})', fails)
    check(not errs, f'404: no errors ({errs[:2]})', fails)
    b.close()
  if want('terminal'):
    b = chrome(p); pg, errs = tab(b); pg.add_init_script(ON + ';' + FOUND)   # (a visitor who's found the crack: the console talks)
    pg.goto(BASE + '/terminal/', wait_until='load'); time.sleep(2)
    check(pg.locator('.snd-btn').count() == 1, 'terminal: a speaker', fails)
    pg.evaluate(SPY); pg.locator('#in').focus()
    pg.keyboard.type('help'); time.sleep(.3)
    check(played(pg).count('key') == 4, f'terminal: a click a key ({played(pg)})', fails)
    pg.evaluate("() => { document.getElementById('screen').classList.remove('on'); document.getElementById('screen').classList.add('off'); }"); time.sleep(.2)
    check('crt_off' in played(pg), 'terminal: the screen switching off is heard', fails)
    check(not errs, f'terminal: no errors ({errs[:2]})', fails)
    b.close()
  if want('pages'):
    # every other page has its speaker; inside a frame (the intro reads the main page in one) there's none to hear
    b = chrome(p)
    for path, sel in (('/intro/', 'body > .snd-btn'), ('/resume/', '.bar nav .snd-btn')):
        pg, errs = tab(b); pg.goto(BASE + path, wait_until='load'); time.sleep(1.5)
        check(pg.locator(sel).count() == 1, f'{path}: a speaker', fails)
        check(not errs, f'{path}: no errors ({errs[:2]})', fails); pg.close()
    b.close()

done(fails, 'sound')
