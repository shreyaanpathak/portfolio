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


GPU = ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist']   # the machine's own graphics chip
NOGL = ['--disable-3d-apis', '--disable-webgl']                           # a machine without WebGL


def chrome(p, args=()):
    """Chrome, headless (with GPU for the 3D pages)."""
    return p.chromium.launch(channel='chrome', headless=True, args=list(args))


def tab(b, console=None, w=None, h=900, **opts):
    """A page in b (a browser: it gets its own context; opts are the context's, has_touch, reduced_motion...) with the
    reload ping blocked. Returns (pg, errs): errs collects page errors, and console errors too when `console` is given
    (the text of the messages to let through, e.g. 'Failed to load resource')."""
    if w: opts['viewport'] = {'width': w, 'height': h}
    pg = b.new_page(**opts); pg.route('**/__mtime', lambda r: r.abort())
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
    if console: pg.on('console', lambda m: errs.append(m.text[:200]) if m.type == 'error' and console not in m.text else None)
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
