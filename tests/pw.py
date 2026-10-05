"""Shared helpers for the Playwright checks in tests/: a Chrome page on the local server with the live-reload ping
blocked, the Sentinel and the Matrix's scheduled effects held off, and the page's errors collected."""
import os, sys, time
BASE = os.environ.get('SITE', 'http://localhost:5173')
SHOTS = os.path.join(os.path.dirname(__file__), 'shots')
os.makedirs(SHOTS, exist_ok=True)


def page(p, theme='mobil', w=1440, query='', path='/main/', hold=True, h=None):
    """Open the main page in a world. Returns (pg, errs): errs collects page errors, console errors and any
    response of 400 or more (the reload ping and the favicon aside)."""
    b = p.chromium.launch(channel='chrome', headless=True)
    pg = b.new_page(viewport={'width': w, 'height': h or (900 if w > 500 else 812)})
    pg.route('**/__mtime', lambda r: r.abort())
    errs = []
    pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)[:300]))
    pg.on('console', lambda m: errs.append('console: ' + m.text[:300]) if m.type == 'error' and 'Failed to load resource' not in m.text else None)
    pg.on('response', lambda r: errs.append(f'{r.status} {r.url}') if r.status >= 400 and '__mtime' not in r.url and 'favicon' not in r.url else None)
    q = f'?theme={theme}' + (('&' + query) if query else '')
    pg.goto(BASE + path + q, wait_until='load')
    time.sleep(3)
    pg.evaluate("() => { document.documentElement.style.scrollBehavior = 'auto'; }")
    if hold:
        pg.evaluate("() => { if (window.MATRIX){ MATRIX.FX.sentinel = [99999, 99999]; MATRIX.state.busy = true; } }")
    return pg, errs


def shot(pg, name):
    pg.screenshot(path=os.path.join(SHOTS, name + '.png'))


def check(ok, msg, fails):
    print(('  ok   ' if ok else '  FAIL ') + msg)
    if not ok:
        fails.append(msg)


def done(fails, name):
    print(f'{name}: ' + ('ok' if not fails else f'{len(fails)} failed'))
    sys.exit(1 if fails else 0)
