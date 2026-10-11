"""Group 1, quick fixes: the name, the footer, the intro's own look, the packet highlight, effects not waiting on each
other, the nav's Résumé link and location icon."""
import re, sys, time
from playwright.sync_api import sync_playwright
from pw import page, check, done, chrome, tab, BASE

OLD = re.compile(r'Shrey(?!aan)')
fails = []
ONLY = sys.argv[1:]          # run some parts only: python quick.py names intro packets
want = lambda k: not ONLY or k in ONLY
with sync_playwright() as p:
  if want('names'):
    # 1.1 the name everywhere, no footer on the main page
    b = chrome(p)
    for path in ['/', '/intro/', '/main/', '/terminal/', '/resume/', '/simulation/', '/nowhere/at/all']:
        pg, _ = tab(b)
        pg.goto(BASE + path, wait_until='load'); time.sleep(1.2)
        txt = pg.evaluate("() => document.title + ' ' + (document.querySelector('meta[name=description]') || {content:''}).content + ' ' + document.documentElement.innerHTML")
        m = OLD.findall(txt)
        check(not m, f'{path}: no "Shrey" without "aan" ({len(m)})', fails)
        pg.close()
    b.close()
    pg, errs = page(p, theme='depth')
    check(pg.evaluate("() => !document.querySelector('body > footer')"), 'main: no footer', fails)
    pg.context.browser.close()
  if want('scrollbars'):
    # no scroll bar is drawn anywhere: the pages and anything inside them that scrolls still scroll, without the bar
    b = chrome(p)
    for path in ('/intro/', '/main/?theme=depth', '/main/?theme=white', '/terminal/', '/resume/', '/simulation/', '/no/such/page'):
        pg, _ = tab(b, w=1280, h=700); pg.goto(BASE + path, wait_until='load'); time.sleep(2)
        # (headless Chrome never draws bars, so what's checked is that every box that can scroll asks for none)
        r = pg.evaluate("""() => { const none = e => getComputedStyle(e).scrollbarWidth === 'none';
          const boxes = [document.documentElement, document.body, ...document.querySelectorAll('*')].filter(e => /auto|scroll/.test(getComputedStyle(e).overflowY + getComputedStyle(e).overflowX) || e === document.documentElement);
          return {page:none(document.documentElement), bars:boxes.filter(e => !none(e)).map(e => e.id || e.className || e.tagName).slice(0, 4)}; }""")
        check(r['page'] and not r['bars'], f'{path}: no scroll bar drawn ({r})', fails)
        pg.close()
    b.close()
  if want('hover'):
    # single buttons grow a little under the pointer, on every page
    b = chrome(p)
    for path, sels in (('/main/?theme=depth', ['.nav-go', '#hero .btn', '#phone']), ('/resume/', ['#print', '#back']), ('/simulation/', ['.ways a']), ('/no/such/page', ['.note .btn'])):
        pg, _ = tab(b); pg.goto(BASE + path, wait_until='load'); time.sleep(2)
        for sel in sels:
            el = pg.locator(sel).first; el.scroll_into_view_if_needed(); el.hover(force=True); time.sleep(.45)
            sc = pg.evaluate(f"() => getComputedStyle(document.querySelector({sel!r})).scale")
            check(sc not in ('none', '1', '') and float(sc.split()[0]) > 1.01, f'{path} {sel}: grows under the pointer ({sc})', fails)
        pg.close()
    b.close()
  if want('return'):
    # the front door: a first visit goes to the intro; a returning visitor back to the page they were on last
    b = chrome(p); pg, _ = tab(b)
    pg.goto(BASE + '/', wait_until='load'); pg.wait_for_url('**/intro/**', timeout=10000)
    check('/intro/' in pg.url, f'a first visit starts at the intro ({pg.url})', fails)
    for page_ in ('terminal', 'resume', 'main', 'simulation'):
        pg.goto(BASE + f'/{page_}/', wait_until='load'); time.sleep(.8)
        pg.goto(BASE + '/', wait_until='load'); time.sleep(.8)
        check(f'/{page_}/' in pg.url, f'coming back, the front door takes you to the {page_} again ({pg.url})', fails)
    pg.evaluate("() => STATE.forget()"); pg.goto(BASE + '/', wait_until='load'); time.sleep(.8)
    check('/intro/' in pg.url, f'and after a reset, to the intro ({pg.url})', fails)
    b.close()
  if want('intro'):
    # 1.2 the intro's hidden copy of the main page is always the default world, whatever world is current
    b = chrome(p); pg, _ = tab(b)
    pg.add_init_script("""localStorage.setItem('themes.v1', JSON.stringify({unlocked:['depth','fields','city'], current:'fields', pending:[]}));
      if (window.top !== window) document.addEventListener('DOMContentLoaded', () => { try { top._worlds = (top._worlds || []).concat(document.documentElement.dataset.theme); } catch (e) {} });""")
    pg.goto(BASE + '/intro/', wait_until='load'); time.sleep(2.5)
    pg.mouse.click(720, 522)   # click to connect: the fall harvests the main page in a hidden frame
    for _ in range(60):
        time.sleep(.5)
        if pg.evaluate("() => (window._worlds || []).length"): break
    time.sleep(3)
    worlds = pg.evaluate("() => window._worlds || []")
    check(worlds and all(w == 'depth' for w in worlds), f'intro: the main page inside it is the default world ({worlds})', fails)
    own = pg.evaluate("() => [...document.querySelectorAll('link[rel=stylesheet]')].map(l => l.href).filter(h => new URL(h).origin === location.origin && !h.endsWith('/shared/page.css'))")   # (page.css: every page's own, no scrollbars)
    check(not own, f"intro: none of the main page's stylesheets are copied into the intro ({own})", fails)
    b.close()
  if want('tree'):
    # the plan tree says what each step does, in plain words about me (intro.config.js planSays), under its name
    b = chrome(p); pg, errs = tab(b)
    pg.goto(BASE + '/intro/', wait_until='load'); time.sleep(1.5)
    says = pg.evaluate("() => [...document.querySelectorAll('#vz-tree .vn')].map(n => [n.querySelector('b').textContent, (n.querySelector('.say') || {}).textContent || '', (n.querySelector('span') || {}).textContent || ''])")
    plain = all(s[1] and not any(w in s[1] for w in ('Scan', 'Loop', 'Aggregate', 'Sort ')) for s in says)
    me = next((s[1] for s in says if s[2].startswith('profiles')), '')
    root = says[0][1] if says else ''
    check(len(says) >= 5 and plain and me == 'Finding me' and root.startswith('Me'), f'intro: every step of the plan says what it does for me ({says})', fails)
    # click to connect: the box presses down and springs back (a pop) before it goes
    pg.evaluate("() => { window._scales = []; new MutationObserver(() => { const m = /scale\(([\d.]+)/.exec(document.querySelector('#connect').style.transform); if (m) _scales.push(+m[1]); }).observe(document.querySelector('#connect'), {attributes:true, attributeFilter:['style']}); }")
    pg.mouse.click(640, 450); time.sleep(.6)
    sc = pg.evaluate("() => _scales")
    check(sc and min(sc) < .95 and max(sc) >= .99, f'intro: click to connect presses down and springs back ({[round(x, 2) for x in sc[:12]]})', fails)
    check(not errs, f'tree: no errors {errs[:2]}', fails)
    b.close()
  if want('packets'):
    # 1.3 a packet arriving lights its component, and only it, in every world; the first arrival too
    ARRIVE = """id => { const sec = document.getElementById(id), sig = sec.querySelector('.traces .sig[data-k="0"]'); if (!sig) return 'no trace';
      sig.dispatchEvent(new AnimationEvent('animationiteration', {bubbles: true, animationName: 'signal'}));
      const ring = [...sec.querySelectorAll('.rx-ring')], lit = [...sec.querySelectorAll('.rx')].map(e => e.tagName + '.' + (e.className.baseVal ?? e.className));
      const T = {hero:'.bank', now:'#simd', projects:'.card.a', skills:'#ice', experience:'.wal-wrap .intro h2', writing:'.ann', faq:'.pool'};
      const t = sec.querySelector(T[id]).getBoundingClientRect(), text = sec.querySelectorAll('.rx-text').length, head = !!sec.querySelector('h2.rx-text');
      const r = ring[0] && ring[0].getBoundingClientRect();
      return {rings: ring.length, text, head, lit, fits: r ? Math.abs(r.left - t.left) < 3 && Math.abs(r.top - t.top) < 3 && Math.abs(r.width - t.width) < 3 && Math.abs(r.height - t.height) < 3 : null}; }"""
    for world in ('depth', 'city', 'white'):
        pg, errs = page(p, theme=world)
        for sid in ('hero', 'now', 'projects', 'skills', 'experience', 'writing', 'faq'):
            pg.evaluate(f"() => document.getElementById('{sid}').scrollIntoView()"); time.sleep(.5)
            r = pg.evaluate(ARRIVE, sid)
            # a boxed component gets a ring that fits it; an unboxed one (or a heading) lights the section's heading
            ok = r != 'no trace' and not r['lit'] and ((r['rings'] == 1 and r['fits'] and r['text'] == 0) or (r['rings'] == 0 and r['head'] and r['text'] == 1))
            if sid == 'experience': ok = ok and r['rings'] == 0
            check(ok, f'{world} {sid}: the arrival lights only its component ({r})', fails)
        # the first real arrival after scrolling to a section lights it
        pg.evaluate("() => { document.getElementById('writing').scrollIntoView(); window._rings = 0; new MutationObserver(ms => ms.forEach(m => { m.addedNodes.forEach(n => { if (n.classList && n.classList.contains('rx-ring')) _rings++; }); if (m.type === 'attributes' && m.target.classList.contains('rx-text')) _rings++; })).observe(document.getElementById('writing'), {childList: true, subtree: true, attributes: true, attributeFilter: ['class']}); }")
        time.sleep(9.5)
        check(pg.evaluate("() => _rings") >= 1, f'{world}: the first real arrival lights the component', fails)
        pg.context.browser.close()
  if want('effects'):
    # 1.4 effects don't wait for each other; one held screen (a hunt, an event) still pauses them
    pg, errs = page(p, theme='depth', hold=False)
    pg.evaluate("() => { MATRIX.FX.sentinel = [99999, 99999]; window._st = []; const slow = n => () => { _st.push(n); return new Promise(r => setTimeout(r, 3000)); }; MATRIX.every('ta', [.2, .2], slow('a')); MATRIX.every('tb', [.2, .2], slow('b')); }")
    time.sleep(1.2)
    st = pg.evaluate("() => _st")
    check('a' in st and 'b' in st, f'two effects due together both start ({st})', fails)
    pg.evaluate("() => { MATRIX.state.busy = true; _st = []; }"); time.sleep(4.5)
    check(pg.evaluate("() => _st.length") == 0, 'a held screen still pauses them', fails)
    pg.context.browser.close()
  if want('nav'):
    # 1.5 Résumé in the nav of every world, gold during the takeover; the Navigate button shows where you are
    for world in ('depth', 'fields', 'white', 'mobil', 'city', 'source'):
        pg, errs = page(p, theme=world)
        r = pg.evaluate("""() => { const a = [...document.querySelectorAll('.nav a')].find(a => /sum/.test(a.textContent) && /resume/.test(a.getAttribute('href')));
          const icon = document.querySelector('.nav-go .nc-mark svg, .nav-go svg.nc-mark'), want = window.CHART && CHART.mark(THEMES.current);
          return {link: !!a, visible: !!a && a.getBoundingClientRect().width > 0, gold: !!a && a.classList.contains('gold'), icon: (() => { if (!icon || !want) return false; const t = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); t.innerHTML = want; return icon.innerHTML === t.innerHTML && icon.children.length > 0; })(), swatch: !!document.querySelector('.nav-go .th-sw')}; }""")
        check(r['link'] and r['visible'] and not r['gold'], f'{world}: Résumé in the nav ({r})', fails)
        check(r['icon'] and not r['swatch'], f"{world}: the Navigate button shows this world's mark ({r})", fails)
        pg.context.browser.close()
    pg, errs = page(p, theme='depth')
    pg.evaluate("() => { const v = STATE.story.load(); v.smith = Object.assign(v.smith || {}, {act: 3}); STATE.story.save(v); }")
    pg.reload(wait_until='load'); time.sleep(2.5)
    check(pg.evaluate("() => { const a = [...document.querySelectorAll('.nav a')].find(a => /resume/.test(a.getAttribute('href'))); return !!a && a.classList.contains('gold'); }"), 'during the takeover the Résumé link is gold', fails)
    pg.evaluate("() => { const v = STATE.story.load(); v.smith = {}; STATE.story.save(v); }")
    pg.context.browser.close()
done(fails, 'quick')
