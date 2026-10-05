"""Task 2: the Green Line trolley (main/themes/mobil/lrv.js, trolley.js), running in the scene behind the page."""
import time
from playwright.sync_api import sync_playwright
from pw import page, shot, check, done

# the sections see-through (Task 5 makes this the look) so the trolley is visible behind the text
CLEAR = 'main > section{background:none!important} main > section::before{display:none!important}'
ON_TOP = """() => { const t = document.querySelector('.mb-lrv'); if (!t) return 'no trolley';
  t.style.pointerEvents = 'auto'; t.querySelectorAll('*').forEach(e => e.style.pointerEvents = 'auto');
  const h = document.querySelector('#hero h1'), r = h.getBoundingClientRect(), e = document.elementFromPoint(r.left + 20, r.top + r.height / 2);
  t.style.pointerEvents = ''; t.querySelectorAll('*').forEach(e => e.style.pointerEvents = '');
  return h.contains(e) ? 'h1' : e.tagName + '.' + (e.className.baseVal ?? e.className); }"""
fails = []
with sync_playwright() as p:
    for w in (1440, 375):
        pg, errs = page(p, w=w)
        pg.add_style_tag(content=CLEAR)
        pg.evaluate("async () => { (await import('/main/themes/mobil/scene.js')).mount(); window.T = await import('/main/themes/mobil/trolley.js'); }")
        # through
        pg.evaluate("() => { window._p = T.run({dir:-1, stop:false}); }")
        time.sleep(.3); x0 = pg.evaluate("() => { const c = document.querySelector('.mb-lrv-cars'); return c ? c.getBoundingClientRect().left : null; }")
        time.sleep(.6); x1 = pg.evaluate("() => { const c = document.querySelector('.mb-lrv-cars'); return c ? c.getBoundingClientRect().left : null; }")
        check(x0 is not None and x1 is not None and x1 < x0 - 50, f'{w}: through: trolley present and moving left ({x0} -> {x1})', fails)
        check(pg.evaluate("() => document.documentElement.classList.contains('mb-trolley')"), f'{w}: html.mb-trolley while it runs', fails)
        time.sleep(.5); on = pg.evaluate(ON_TOP)
        check(on == 'h1', f'{w}: the headline stays on top during the shake ({on})', fails)
        wh = pg.evaluate("""() => { const t = document.querySelector('.mb-lrv'); if (!t) return 'no trolley';
          t.style.pointerEvents = 'auto'; t.querySelectorAll('*').forEach(e => e.style.pointerEvents = 'auto');
          const f = document.querySelector('.mb-scene-front'); f.style.pointerEvents = 'auto';
          const ui = [...document.querySelectorAll('main, .nav, .mbus')]; ui.forEach(e => e.style.visibility = 'hidden');
          const e = document.elementFromPoint(innerWidth / 2, innerHeight - 30);   // just below the platform edge line
          ui.forEach(e => e.style.visibility = ''); f.style.pointerEvents = ''; t.style.pointerEvents = ''; t.querySelectorAll('*').forEach(e => e.style.pointerEvents = '');
          return f.contains(e) ? 'front' : e.tagName + '.' + (e.className.baseVal ?? e.className); }""")
        check(wh == 'front', f'{w}: the near edge covers the wheels ({wh})', fails)
        wl = pg.evaluate("""async () => { const m = await import('/main/themes/mobil/scene.js'), f = m.frontY();
          const wheels = [...document.querySelectorAll('.mb-lrv circle.wheel')], body = [...document.querySelectorAll('.mb-lrv path[fill-rule="evenodd"]')];
          const top = Math.min(...wheels.map(c => c.getBoundingClientRect().top)), low = Math.max(...body.map(b => b.getBoundingClientRect().bottom));
          return {f: Math.round(f), wheelTop: Math.round(top), bodyBottom: Math.round(low)}; }""")
        check(wl['wheelTop'] >= wl['f'] - 1 and abs(wl['bodyBottom'] - wl['f']) <= 6, f'{w}: wheels below the track, the body sliding on the platform edge ({wl})', fails)
        shot(pg, f'trolley_pass_{w}')
        time.sleep(2.2)
        gone = pg.evaluate("() => !document.querySelector('.mb-lrv') && !document.documentElement.classList.contains('mb-trolley')")
        check(gone, f'{w}: through: gone and cleared by 3.6 s', fails)
        # stop
        # log when the doors open and close, in the page's own time
        pg.evaluate("""() => { window._doors = []; const t0 = performance.now();
          new MutationObserver(ms => ms.forEach(m => { if (m.target.classList && m.target.classList.contains('mb-lrv')) window._doors.push([Math.round(performance.now() - t0), m.target.classList.contains('open')]); }))
            .observe(document.querySelector('.mb-scene-train'), {attributes: true, subtree: true, attributeFilter: ['class']});
          window._p = T.run({dir:1, stop:true}); }""")
        time.sleep(5.2); o1 = pg.evaluate("() => !!document.querySelector('.mb-lrv.open')")
        on = pg.evaluate(ON_TOP)
        shot(pg, f'trolley_open_{w}')
        # the windows: light glass, with nothing of the car behind them (the wall shows through)
        win = pg.evaluate("""() => { const t = document.querySelector('.mb-lrv'); if (!t) return 'no trolley';
          const panes = [...t.querySelectorAll('.pane')], side = panes.filter(p => !p.classList.contains('door-pane')); if (!side.length) return 'no panes';
          const heavy = panes.filter(p => +(p.getAttribute('fill-opacity') || 1) > .3).length;
          const on = side.filter(p => { const r = p.getBoundingClientRect(); return Math.min(r.right, innerWidth - 4) - Math.max(r.left, 4) > 8 && r.top > 0 && r.bottom < innerHeight; });
          if (!on.length) return innerWidth < 500 ? {heavy, hitPane: true, behind: 'scene', note: 'phone: the stopped car shows only its door'} : 'no pane on screen';
          const ui = [...document.querySelectorAll('main, .nav, .mbus')]; ui.forEach(e => e.style.visibility = 'hidden');
          t.querySelectorAll('svg *').forEach(e => e.style.pointerEvents = 'auto');   // the shapes, not the svg's box
          const r = on[0].getBoundingClientRect(), x = (Math.max(r.left, 4) + Math.min(r.right, innerWidth - 4)) / 2, y = r.top + r.height / 2;
          const a = document.elementFromPoint(x, y);
          panes.forEach(p => p.style.visibility = 'hidden');
          const b = document.elementFromPoint(x, y);
          panes.forEach(p => p.style.visibility = ''); ui.forEach(e => e.style.visibility = ''); t.style.pointerEvents = ''; t.querySelectorAll('*').forEach(e => e.style.pointerEvents = '');
          return {heavy, hitPane: a.classList.contains('pane'), behind: t.contains(b) ? 'trolley ' + (b.getAttribute('class') || b.tagName) + ' ' + (b.getAttribute('fill') || '') + ' ' + (b.getAttribute('x') || '') : 'scene'}; }""")
        check(isinstance(win, dict) and win['heavy'] == 0 and win['hitPane'] and win['behind'] == 'scene', f'{w}: see-through windows ({win})', fails)
        time.sleep(2.6)
        check(on == 'h1', f'{w}: the headline stays on top while it waits ({on})', fails)
        dc = pg.evaluate("""() => { const d = document.querySelector('.mb-lrv .door-mid'); if (!d) return null; const r = d.getBoundingClientRect(); return Math.round(r.left + r.width / 2 - innerWidth / 2); }""")
        check(dc is not None and abs(dc) < 24, f'{w}: stop: the middle door rests at the centre ({dc} px off)', fails)
        time.sleep(5.7)
        d = pg.evaluate("() => window._doors")
        op = [t for t, o in d if o]; cl = [t for t, o in d if not o]
        ok = bool(op) and bool(cl) and op[0] <= 5000 and cl[0] >= 8000 and cl[0] - op[0] >= 4900
        check(ok, f'{w}: stop: doors open by 5 s and stay open past 8 s ({d})', fails)
        check(pg.evaluate("() => !document.querySelector('.mb-lrv')"), f'{w}: stop: gone by 13.5 s', fails)
        # never while the chart is open
        pg.evaluate("() => { THEMES.navigate(); }"); time.sleep(.5)
        check(pg.evaluate("() => T.canRun()") is False, f'{w}: canRun() false with the chart open', fails)
        pg.evaluate("() => CHART.close()"); time.sleep(.5)
        check(pg.evaluate("() => T.canRun()") is True, f'{w}: canRun() true on the platform', fails)
        check(not errs, f'{w}: no errors {errs[:3]}', fails)
        pg.context.browser.close()
    # on its own: a trolley every 10 s (counted from the last one leaving), never while the Matrix is busy
    pg, errs = page(p, hold=False)
    pg.evaluate("() => { MATRIX.FX.sentinel = [99999, 99999]; MATRIX.state.busy = false; window._runs = [];"
                " new MutationObserver(() => { const t = document.querySelector('.mb-lrv'); if (t && !t._seen){ t._seen = 1; _runs.push(Math.round(performance.now() / 1000)); } })"
                ".observe(document.body, {childList: true, subtree: true}); }")
    time.sleep(36)
    runs = pg.evaluate("() => _runs")
    check(len(runs) >= 2, f'trains come on their own about every 10 s after the last one ({runs})', fails)
    pg.evaluate("() => { MATRIX.state.busy = true; _runs = []; }"); time.sleep(14)
    check(pg.evaluate("() => _runs.length") == 0, 'no train while the Matrix is busy', fails)
    check(pg.evaluate("() => (SKIN.events || []).every(e => e.name !== 'trolley')"), 'the trolley is not in the Matrix queue (it has its own timer)', fails)
    pg.context.browser.close()
done(fails, 'trolley')
