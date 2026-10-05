"""Group 1, quick fixes: the name, the footer, the intro's own look, the packet highlight, effects not waiting on each
other, the nav's Résumé link and location icon."""
import re, sys, time
from playwright.sync_api import sync_playwright
from pw import page, check, done, BASE

OLD = re.compile(r'Shrey(?!aan)')
fails = []
with sync_playwright() as p:
    # 1.1 the name everywhere, no footer on the main page
    b = p.chromium.launch(channel='chrome', headless=True)
    for path in ['/', '/intro/', '/main/', '/terminal/', '/resume/', '/simulation/', '/nowhere/at/all']:
        pg = b.new_page(); pg.route('**/__mtime', lambda r: r.abort())
        pg.goto(BASE + path, wait_until='load'); time.sleep(1.2)
        txt = pg.evaluate("() => document.title + ' ' + (document.querySelector('meta[name=description]') || {content:''}).content + ' ' + document.documentElement.innerHTML")
        m = OLD.findall(txt)
        check(not m, f'{path}: no "Shrey" without "aan" ({len(m)})', fails)
        pg.close()
    b.close()
    pg, errs = page(p, theme='depth')
    check(pg.evaluate("() => !document.querySelector('body > footer')"), 'main: no footer', fails)
    pg.context.browser.close()
    # 1.2 the intro's hidden copy of the main page is always the default world, whatever world is current
    b = p.chromium.launch(channel='chrome', headless=True); pg = b.new_page(); pg.route('**/__mtime', lambda r: r.abort())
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
    own = pg.evaluate("() => [...document.querySelectorAll('link[rel=stylesheet]')].map(l => l.href).filter(h => new URL(h).origin === location.origin)")
    check(not own, f"intro: none of the main page's stylesheets are copied into the intro ({own})", fails)
    b.close()
done(fails, 'quick')
