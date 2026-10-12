"""The text the owner had taken off (docs/removed-text.md, "Still removed"): in every world, the vectorization panel has
no lane ruler ("lane 3 · systems 255:192" ...) and no "4 × ALU", and a SIMD run ends on its count, without "· 4 lanes
per add" (the scalar loop keeps its line); the navigation chart has no colour word under the places, no "operator
channel", no "you are in" pill, no count of worlds found and no legend. Everything else the cleanup took off is back:
the latency panel, the DRAM's readouts, the write-ahead log's labels, the memory panel and the rest.
    python tests/clutter.py [worlds] [panel] [chart]"""
import sys, time
from playwright.sync_api import sync_playwright
from pw import check, done, chrome, tab, BASE

sys.stdout.reconfigure(encoding='utf-8', errors='replace')   # (the page's middots, printed)
fails = []
ONLY = sys.argv[1:]
want = lambda k: not ONLY or k in ONLY
WORLDS = ['depth', 'fields', 'lastcity', 'room303', 'white', 'mobil', 'city', 'smith', 'source']
# still taken off in every world, and still there (a sample of what came back)
GONE = ['#ruler', '.ruler', '.alurow .nm']
BACK = ['#lat', '#dAddr', '.bank-f', '#walReplay', '.ice-res .path', '.tiers', '#mem', '.pool-h', '.kvstat']
TEXT = "() => document.querySelector('#simd').innerText"

with sync_playwright() as p:
  b = chrome(p)
  if want('worlds'):
    for world in WORLDS:
        pg, errs = tab(b); pg.set_viewport_size({'width': 1440, 'height': 900})
        pg.goto(BASE + f'/main/?theme={world}', wait_until='load'); time.sleep(3)
        gone = pg.evaluate("(s) => s.filter(x => document.querySelector(x))", GONE)
        check(not gone, f'{world}: no lane ruler and no ALU label ({gone})', fails)
        missing = pg.evaluate("(s) => s.filter(x => !document.querySelector(x))", BACK)
        check(not missing, f'{world}: everything else is back ({missing} missing)', fails)
        simd = pg.evaluate(TEXT)
        check('255:192' not in simd and '× ALU' not in simd and 'lane 3 ·' not in simd, f'{world}: none of their words in the panel', fails)
        check(not errs, f'{world}: no errors ({errs[:2]})', fails); pg.close()
  if want('panel'):
    # a SIMD run counts up and stops on its count; the scalar loop still ends on its line; the writing search finds
    # something (its walk looks a node ahead)
    pg, errs = tab(b); pg.set_viewport_size({'width': 1440, 'height': 900})
    pg.goto(BASE + '/main/?theme=depth', wait_until='load'); time.sleep(3)
    pg.evaluate("() => { MATRIX.FX.sentinel = [99999, 99999]; MATRIX.state.busy = true; }")
    pg.locator('#now').scroll_into_view_if_needed(); time.sleep(1)
    pg.locator('#run').click(); time.sleep(4)
    line = pg.locator('#cycles').inner_text().strip()
    check(line == '4 instructions retired', f'panel: a SIMD run ends on its count ({line!r})', fails)
    pg.locator('[data-m=scalar]').click(); pg.locator('#run').click(); time.sleep(9)
    line = pg.locator('#cycles').inner_text().strip()
    check('24 instructions retired · 1 lane per add. SIMD did it in 4.' in line, f'panel: the scalar loop keeps its line ({line!r})', fails)
    pg.locator('#writing').scroll_into_view_if_needed(); time.sleep(1); pg.locator('#annForm button[type=submit]').click(); time.sleep(6)
    hits = pg.locator('#hits li').count()
    check(hits > 0 and 'Nothing close' not in pg.locator('#hits').inner_text(), f'panel: the pre-filled search finds something ({hits})', fails)
    check(not errs, f'panel: no errors ({errs[:2]})', fails); pg.close()
  if want('chart'):
    pg, errs = tab(b); pg.set_viewport_size({'width': 1440, 'height': 900})
    pg.add_init_script("localStorage.setItem('themes.v1', JSON.stringify({unlocked:['depth','fields','lastcity'], current:'depth', pending:[]}))")
    pg.goto(BASE + '/main/?theme=depth', wait_until='load'); time.sleep(3)
    pg.evaluate("() => { CHART.open({}); }"); time.sleep(2)
    text = pg.evaluate("() => document.querySelector('dialog.nav-chart').innerText.toLowerCase()")
    check('operator channel' not in text and 'channel 01' not in text and 'worlds found' not in text and 'you are in' not in text,
          'chart: no operator channel, no channel header, no count, no "you are in"', fails)
    check(not pg.evaluate("() => !!document.querySelector('.nc-legend, .nc-count, .nc-here, .nc-op-h')"), 'chart: no legend, count, pill or channel header', fails)
    smalls = pg.evaluate("() => [...document.querySelectorAll('.nc-place .nc-label small')].map(s => s.textContent)")
    check(smalls == ['you are here'], f'chart: no colour under the names (only "you are here": {smalls})', fails)
    kept = pg.evaluate("() => [...document.querySelectorAll('.nc-board text')].map(t => t.textContent).join(' ')")
    check('°' in kept and 'km' in kept and 'storm wall' in kept, 'chart: its coordinates, depths and the storm wall are back', fails)
    check(not errs, f'chart: no errors ({errs[:2]})', fails); pg.close()
  b.close()

done(fails, 'clutter')
