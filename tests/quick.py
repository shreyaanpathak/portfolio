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
done(fails, 'quick')
