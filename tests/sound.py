"""The site's sound (main/shared/sfx.js): on by default, nothing fetched before the first press (the page's own files come
first), the speaker turns it off (and nothing is fetched while off), remembered,
each page's speaker, and what plays where (the Matrix effects, the phone, the trolley on the 404, the terminal's keys, the
intro's cues and beds, each world's track of the score, held while a game has the sound).
What's played is read off window.SFX.play (the same object every module plays through); the music, off the <audio> elements
playing (MEDIA)."""
import sys, time
from playwright.sync_api import sync_playwright
from pw import check, done, chrome, tab, BASE

fails = []
ONLY = sys.argv[1:]          # run some parts only: python sound.py main trolley terminal music intro pages
want = lambda k: not ONLY or k in ONLY
SPY = "() => { window.__played = []; const p = window.SFX.play; window.SFX.play = (n, o) => { window.__played.push(n); return p(n, o); }; }"
ON = "localStorage.setItem('sound.v1', JSON.stringify('on'))"
FOUND = "localStorage.setItem('architect.v1', JSON.stringify({id:123456789, name:'Tester', visits:2, first:Date.now(), found:{fault:true}, deepest:'DRAM'}))"
played = lambda pg: pg.evaluate('() => window.__played')
MEDIA = "(() => { const p = HTMLMediaElement.prototype.play; window.__media = []; HTMLMediaElement.prototype.play = function () { window.__media.push(this); return p.call(this); }; })()"
playing = lambda pg, name: pg.evaluate(f"() => __media.some(e => !e.paused && e.src.includes('{name}'))")
fetched = lambda got: lambda r: got.append(r.url.rsplit('/', 1)[-1]) if '/main/sound/' in r.url else None

with sync_playwright() as p:
  if want('main'):
    b = chrome(p); pg, errs = tab(b)
    got = []; pg.on('request', lambda r: got.append(r.url) if '/main/sound/' in r.url else None)
    pg.goto(BASE + '/main/?theme=depth', wait_until='load'); time.sleep(3)
    pg.evaluate("() => { MATRIX.FX.sentinel = [99999, 99999]; MATRIX.state.busy = true; }")
    check(not got, f'main: nothing is fetched before the first press ({len(got)} files)', fails)
    btn = pg.locator('.nav-r .snd-btn')
    pg.mouse.click(5, 300); time.sleep(2.5)   # (a press: the browser lets the audio start)
    check(btn.count() == 1 and btn.get_attribute('aria-pressed') == 'true', 'main: a speaker in the nav, on by default', fails)
    names = [u.rsplit('/', 1)[-1] for u in got]
    check('names.json' in names and 'amb_depth.ogg' in names and 'amb_matrix.ogg' in names, f"main: the tunnels' ambience and the Matrix's under it load ({len(names)} files)", fails)
    check(not any(n.startswith(('amb_fields', 'amb_mobil', 'beam')) for n in names), 'main: only what the page plays is fetched', fails)
    pg.evaluate(SPY)
    for name in ('glitch', 'crack', 'rabbit'):
        pg.evaluate(f"() => MATRIX.fire.{name}()"); time.sleep(.3)
    check({'glitch', 'crack', 'rabbit'} <= set(played(pg)), f'main: the Matrix effects are heard ({played(pg)})', fails)
    pg.evaluate("() => document.querySelectorAll('.mx-crack, .mx-rabbit').forEach(e => e.remove())")
    pg.locator('#phone').scroll_into_view_if_needed(); pg.locator('#phone').click(); time.sleep(.3); pg.locator('#phone').click(); time.sleep(.3)
    check(['pickup', 'hangup'] == [n for n in played(pg) if n in ('pickup', 'hangup')], 'main: the phone picks up and hangs up', fails)
    pg.evaluate("() => { window.__played = []; }"); time.sleep(5)
    check('ring' in played(pg), f'main: the phone rings while it\'s on screen ({played(pg)})', fails)
    pg.locator('.nav-r .snd-btn').click(); time.sleep(.3)
    check(pg.evaluate("() => localStorage.getItem('sound.v1')") == '"off"' and not pg.evaluate('() => SFX.on'), 'main: the speaker turns it off, remembered', fails)
    got.clear(); pg.reload(wait_until='load'); time.sleep(2.5)
    check(pg.locator('.nav-r .snd-btn').get_attribute('aria-pressed') == 'false' and not got, f'main: still off after a reload, nothing fetched ({len(got)})', fails)
    pg.locator('.nav-r .snd-btn').click(); time.sleep(.3)
    check(pg.evaluate("() => localStorage.getItem('sound.v1')") == '"on"' and pg.evaluate('() => SFX.on'), 'main: and on again', fails)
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
  if want('music'):
    # a world's track of the score under it (SKIN.sound.music); while a game has the sound (SFX.hold) the page's beds and
    # music wait, a new one included, and come back after (waits through the page here, not time.sleep: requests are
    # only heard while Playwright is listening)
    b = chrome(p); pg, errs = tab(b); pg.add_init_script(ON + ';' + MEDIA)
    got = []; pg.on('request', fetched(got))
    pg.goto(BASE + '/main/?theme=fields', wait_until='load'); pg.wait_for_timeout(3000)
    pg.mouse.click(5, 300); pg.wait_for_timeout(2500)
    check(playing(pg, 'thats_gotta_hurt.m4a'), "music: the fields play That's gotta hurt", fails)
    got.clear(); pg.evaluate("() => { SFX.hold(true); SFX.bed('amb_white', {vol: .1}); SFX.music('oracle_cookies'); }"); pg.wait_for_timeout(1500)
    check(not playing(pg, '.m4a'), 'music: held, the track stops', fails)
    check('amb_white.ogg' not in got and 'oracle_cookies.m4a' not in got, f'music: held, a new bed or track waits ({got})', fails)
    pg.evaluate("() => SFX.hold(false)"); pg.wait_for_timeout(2500)
    check('amb_white.ogg' in got and playing(pg, 'oracle_cookies.m4a'), f'music: let go, they play ({got})', fails)
    check(not errs, f'music: no errors ({errs[:2]})', fails)
    b.close()
  if want('intro'):
    # the intro: nothing fetched while it waits (nothing could be heard), then a press and the Matrix's ambience on the
    # connect, the typing, then the progress screen's own sound under the query
    b = chrome(p); pg, errs = tab(b); pg.add_init_script(ON)
    got = []; pg.on('request', fetched(got))
    pg.goto(BASE + '/intro/', wait_until='load'); pg.wait_for_timeout(3000)
    check(not got, f'intro: nothing is fetched before the first press ({got})', fails)
    pg.evaluate(SPY); pg.mouse.click(640, 450)
    for _ in range(80):
        if 'amb_progress.ogg' in got and 'typewriter' in played(pg): break
        pg.wait_for_timeout(500)
    check('press' in played(pg) and 'amb_matrix.ogg' in got, f'intro: the connect presses, and the Matrix is heard ({played(pg)[:4]})', fails)
    check('typewriter' in played(pg), 'intro: the typing is heard', fails)
    check('amb_progress.ogg' in got, 'intro: the progress screen has its sound', fails)
    # on through the fall: each sound with the line being typed (or taken back) as it played
    pg.evaluate("() => { window.__heard = []; const p = window.SFX.play; window.SFX.play = (n, o) => { const t = document.querySelector('.ln.active .t'); window.__heard.push([n, t ? t.textContent : '']); return p(n, o); }; }")
    for _ in range(140):
        if any(n == 'whoosh' for n, _ in pg.evaluate('() => window.__heard')): break
        pg.wait_for_timeout(500)
    heard = pg.evaluate('() => window.__heard')
    lens = [len(t) for n, t in heard if n == 'typewriter' and t and 'Connection succeeded.'.startswith(t)]   # (that line, key by key)
    check(any(b < a for a, b in zip(lens, lens[1:])), f'intro: taking a line back is heard, a key at a time ({lens})', fails)
    names = [n for n, _ in heard]
    fall = names[names.index('warp'):names.index('whoosh')] if 'warp' in names and 'whoosh' in names else []
    glitches = sum(n in ('glitch', 'static', 'screen_glitch', 'error_glitch', 'fail') for n in fall)
    check(glitches >= 60, f'intro: every glitch of the fall is heard ({glitches} glitch and error sounds)', fails)
    check(not errs, f'intro: no errors ({errs[:2]})', fails)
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
