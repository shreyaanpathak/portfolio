"""The fight's street (main/themes/smith/street.js and road.js): the road is one wet surface with water standing in its
dips, done the way games do it (Lagarde's wet surfaces), and nothing glitches on it.
    road: over 60 frames of a shaking view (drawn plain, and through the fight's post chain), no pixel row of the road comes out dark across most of the screen (the old
          glitch); the puddles mirror the lamps (where a lamp's bulb would be seen reflected, the road is bright); the
          mirror's target follows the window's size; and it runs at 45 fps or better.
    storm: a strike lights the street (the sky light and the environment up within a frame), and its thunder comes when
           sound would bring it (distance / 340 m/s, within 50 ms)
    code:  with code in the rain, its green fills the view; a ring of code from an impact draws
    crowd: the Smiths watching (crowd.js): 120 or more on integrated graphics, 300 or more on a dedicated card; thin(0)
           halves them; the burn takes the nearest first; 45 fps or better with them all there
    python tests/street.py [road] [storm] [code] [crowd]"""
import sys, time, io, json
from playwright.sync_api import sync_playwright
from pw import check, done, shot, BASE
from PIL import Image

ONLY = sys.argv[1:]
want = lambda k: not ONLY or k in ONLY
fails = []
ARGS = ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist']


def streaks(png):
    """rows of the road (the lower 45% of the view) where over 40% of the pixels are under a tenth of the rows two
    above and two below"""
    im = Image.open(io.BytesIO(png)).convert('L'); w, h = im.size; px = im.load(); bad = 0
    for y in range(int(h * .55) + 2, h - 2, 1):
        n = 0
        for x in range(0, w, 2):
            v, a, b = px[x, y], px[x, y - 2], px[x, y + 2]
            if (a + b) / 2 > 12 and v < .1 * (a + b) / 2: n += 1
        if n > .4 * (w / 2): bad += 1
    return bad


MIRROR = r"""() => { const ST = window.ST, T = window.THREE, cam = ST.camera, out = [];
  ST.lamps.forEach(l => { const b = l.bulb || l.group?.children.find(c => c.geometry?.parameters?.width === .55); if (!b) return;
    const p = b.getWorldPosition(new T.Vector3()), m = p.clone(); m.y = -p.y;
    const s = p.clone().project(cam), r = m.clone().project(cam);
    if (Math.abs(s.x) < .95 && Math.abs(s.y) < .95 && s.z < 1 && Math.abs(r.x) < .95 && Math.abs(r.y) < .95 && r.z < 1)
      out.push([(s.x + 1) / 2 * innerWidth, (1 - s.y) / 2 * innerHeight, (r.x + 1) / 2 * innerWidth, (1 - r.y) / 2 * innerHeight]); });
  return out; }"""


def lum(im, x, y, r):
    best = 0
    for yy in range(max(0, int(y - r)), min(im.size[1], int(y + r))):
        for xx in range(max(0, int(x - r)), min(im.size[0], int(x + r))):
            best = max(best, im.getpixel((xx, yy)))
    return best


with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True, args=ARGS)
    if want('road'):
        pg = b.new_page(viewport={'width': 1440, 'height': 900}); pg.route('**/__mtime', lambda r: r.abort())
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:300])); pg.on('console', lambda m: errs.append(m.text[:200]) if m.type == 'error' and 'Failed to load' not in m.text else None)
        for mode in ('?post=1', ''):
            pg.goto(BASE + '/tests/street.html' + mode, wait_until='load'); pg.wait_for_function('() => window.READY', timeout=90000)
            pg.wait_for_function('() => window.FRAMES > 30', timeout=60000)
            worst = 0
            for i in range(8):
                time.sleep(.3); s = pg.screenshot(); n = streaks(s); worst = max(worst, n)
                if n: open(f'tests/shots/street_streak{mode[1:5]}.png', 'wb').write(s)
            check(worst == 0, f"no dark streaks across the road over a shaking view, {'through the post chain' if mode else 'drawn plain'} ({worst} rows)", fails)
        # the lamps in the water
        pts = pg.evaluate(MIRROR); pg.evaluate("() => { window.ST.rain.uAlpha.value = 0; }"); time.sleep(.4)
        im = Image.open(io.BytesIO(pg.screenshot())).convert('L'); shot(pg, 'street_road')
        ratios = [lum(im, rx, ry, 26) / max(1, lum(im, sx, sy, 6)) for sx, sy, rx, ry in pts]
        check(ratios and max(ratios) >= .25, f'the puddles mirror the lamps ({[round(r, 2) for r in ratios]})', fails)
        pg.evaluate("() => { window.ST.rain.uAlpha.value = 1; }")
        fps = pg.evaluate("() => new Promise(r => { const f0 = window.FRAMES, t0 = performance.now(); setTimeout(() => r((window.FRAMES - f0) / ((performance.now() - t0) / 1000)), 3000); })")
        print(f'   fps {fps:.1f}')
        check(fps >= 45, f'45 fps or better ({fps:.1f})', fails)
        # the mirror follows the window
        pg.set_viewport_size({'width': 1000, 'height': 700}); time.sleep(.6)
        r = pg.evaluate("() => { const m = window.ST.road && window.ST.road.mirror; if (!m) return null; const s = window.ST.renderer.getDrawingBufferSize(new window.THREE.Vector2()); return [m.target.width, m.target.height, s.x, s.y, m.share]; }")
        check(r is not None and r[4] in (.5, 1 / 3) and abs(r[0] - r[2] * r[4]) <= 2 and abs(r[1] - r[3] * r[4]) <= 2, f'the mirror keeps its share of the view (a half, a third on integrated graphics), after a resize too ({r})', fails)
        check(not errs, f'no errors {errs[:2]}', fails)
        pg.close()
    if want('storm'):
        pg = b.new_page(viewport={'width': 1440, 'height': 900}); pg.route('**/__mtime', lambda r: r.abort())
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
        pg.goto(BASE + '/tests/street.html?shake=0', wait_until='load'); pg.wait_for_function('() => window.READY && window.FRAMES > 20', timeout=90000)
        pg.evaluate("() => window.ST.storm.level(0)")
        pg.wait_for_function("() => window.ST.storm.flash === 0 && window.ST.storm.bolts.length === 0", timeout=20000); time.sleep(.2)
        r = pg.evaluate("""() => new Promise(res => { const ST = window.ST, T = window.THREE, S = ST.storm;
          const hemi = ST.scene.children.find(o => o.isHemisphereLight), h0 = hemi.intensity, e0 = ST.scene.environmentIntensity;
          const at = ST.camera.position.clone().add(new T.Vector3(40, 0, -165)), d = ST.camera.position.distanceTo(at), t0 = performance.now();
          let lit = null; S.onThunder(th => { if (th.at.distanceTo(at) < 1) res({delay:(performance.now() - t0) / 1000, want:d / 340, lit, h0, e0}); });
          S.strike({at, power:1});
          requestAnimationFrame(() => requestAnimationFrame(() => { lit = [hemi.intensity, ST.scene.environmentIntensity, S.bolts.length]; }));
          setTimeout(() => res({timeout:true, lit}), 4000); })""")
        check(not r.get('timeout') and r['lit'] and r['lit'][0] > r['h0'] * 1.5 and r['lit'][1] > r['e0'] * 2 and r['lit'][2] >= 1,
              f"a strike lights the street within a frame, and its bolt comes down ({r.get('lit')}, from {r.get('h0')}, {r.get('e0')})", fails)
        check(not r.get('timeout') and abs(r['delay'] - r['want']) < .05, f"its thunder comes {r.get('want', 0):.2f} s later, as sound would ({r.get('delay', 0):.3f} s)", fails)
        pg.evaluate("() => window.ST.storm.strike({at:window.ST.camera.position.clone().add(new window.THREE.Vector3(-30, 40, -60)), power:1, twin:true})"); time.sleep(.12); shot(pg, 'street_bolt')
        check(not errs, f'storm: no errors {errs[:2]}', fails)
        pg.close()
    if want('code'):
        pg = b.new_page(viewport={'width': 1440, 'height': 900}); pg.route('**/__mtime', lambda r: r.abort())
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
        pg.goto(BASE + '/tests/street.html?shake=0', wait_until='load'); pg.wait_for_function('() => window.READY && window.FRAMES > 20', timeout=90000)
        pg.evaluate("() => window.ST.storm.level(0)")
        def green():
            # pixels clearly the code's green (the rain is a pale grey-green), over four frames
            n = 0
            for _ in range(4):
                im = Image.open(io.BytesIO(pg.screenshot())).convert('RGB'); w, h = im.size; px = im.load()
                for y in range(0, int(h * .6), 2):
                    for x in range(0, w, 2):
                        r, g, bb = px[x, y]
                        if g > 70 and g > 1.45 * r and g > 1.25 * bb: n += 1
                time.sleep(.15)
            return n / 4
        time.sleep(.6); g0 = green()
        pg.evaluate("() => window.ST.code.share(.4)"); time.sleep(.6); g1 = green(); shot(pg, 'street_code')
        check(g1 > g0 * 3 + 40, f'with code in the rain, the view is full of its green ({g0:.0f} -> {g1:.0f} green pixels a frame)', fails)
        r = pg.evaluate("""async () => { const {makeCodeRing} = await import('/main/themes/smith/code.js'); const ST = window.ST, T = window.THREE;
          const R = makeCodeRing(T, ST.scene), at = ST.camera.position.clone().add(new T.Vector3(0, -1.72, -6)); R.ring(at, {size:6, life:2});
          let n = 0; await new Promise(res => { (function f(){ R.update(1 / 60); if (++n < 30) requestAnimationFrame(f); else res(); })(); });
          return ST.scene.children.filter(o => o.isGroup && o.children.some(c => c.material && c.material.uniforms && c.material.uniforms.tGlyph)).length; }""")
        time.sleep(.1); shot(pg, 'street_codering')
        check(r >= 1, f'a ring of code from an impact draws ({r})', fails)
        check(not errs, f'code: no errors {errs[:2]}', fails)
        pg.close()
    if want('crowd'):
        pg = b.new_page(viewport={'width': 1440, 'height': 900}); pg.route('**/__mtime', lambda r: r.abort())
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:300])); pg.on('console', lambda m: errs.append(m.text[:200]) if m.type == 'error' and 'Failed to load' not in m.text else None)
        pg.goto(BASE + '/tests/street.html?crowd=1&shake=0', wait_until='load'); pg.wait_for_function('() => window.READY && window.CROWD && window.FRAMES > 30', timeout=120000)
        time.sleep(1.5); shot(pg, 'street_crowd')
        r = pg.evaluate("() => ({count:CROWD.count, dedicated:GPU.dedicated, name:GPU.name.slice(0, 28), figures:CROWD.figures ? CROWD.figures.count : 0})")
        want_n = 300 if r['dedicated'] else 120
        check(r['count'] >= want_n, f"{r['count']} Smiths line the street on {r['name']} ({want_n} wanted), {r['figures']} more in the windows", fails)
        fps = pg.evaluate("() => new Promise(res => { const f0 = window.FRAMES, t0 = performance.now(); setTimeout(() => res((window.FRAMES - f0) / ((performance.now() - t0) / 1000)), 3000); })")
        print(f'   fps {fps:.1f}')
        check(fps >= 45, f'45 fps or better with them all there ({fps:.1f})', fails)
        v = pg.evaluate("() => { const a = CROWD.visible; CROWD.thin(0); const b = CROWD.visible; CROWD.thin(1); return [a, b]; }")
        check(abs(v[1] - v[0] / 2) <= 1, f'thinned for a slow machine, half of them stay ({v})', fails)
        r = pg.evaluate("""() => { const C = window.CROWD, cam = window.ST.camera.position, ab = C.meshes[0].geometry.attributes.aBurn.array, ids = [];
          for (let i = 0; i < C.visible; i++){ const m = C.meshes[0].instanceMatrix.array; ids.push([i, Math.hypot(m[i * 16 + 12] - cam.x, m[i * 16 + 14] - cam.z)]); }
          ids.sort((a, b) => a[1] - b[1]); const near = ids[0], far = ids[ids.length - 1];
          C.burnFrame(.25 + near[1] * .18 + .4 + .3, cam);
          return {near:[near[1], ab[near[0] * 2 + 1]], far:[far[1], ab[far[0] * 2 + 1]]}; }""")
        check(r['near'][1] > 0 and r['far'][1] == 0, f"the burn takes the nearest first (glow {r['near'][1]:.2f} at {r['near'][0]:.0f} m, {r['far'][1]:.2f} at {r['far'][0]:.0f} m)", fails)
        check(not errs, f'crowd: no errors {errs[:2]}', fails)
        pg.close()
    b.close()
done(fails, 'street')
