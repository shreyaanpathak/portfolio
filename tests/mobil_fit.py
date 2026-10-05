"""Plan 2, Task 4: on a wide screen every Mobil Ave bay fits one screen (walking is purely sideways), scaled no
smaller than 0.6."""
import time
from playwright.sync_api import sync_playwright
from pw import page, shot, check, done

LEGS = """() => { const ids = [...document.querySelectorAll('main > section, main > .mb-runout')].map(b => b.id || 'runout');
  const o = ids.map(id => MOBIL_RAIL.offsetOf(id)), L = MOBIL_RAIL.length();
  return ids.map((id, i) => { const leg = (i + 1 < ids.length ? o[i + 1] - innerWidth : L) - o[i];
    const w = document.querySelector(id === 'runout' ? '.mb-runout' : '#' + id + ' > .wrap');
    return {id, leg, zoom: w ? +(w.style.zoom || 1) : 1}; }); }"""
fails = []
with sync_playwright() as p:
    for w, h in ((1440, 900), (1920, 1080), (1366, 768), (1280, 720)):
        pg, errs = page(p, w=w, h=h, query='tiled=1')
        pg.wait_for_function("() => window.MOBIL_RAIL && MOBIL_RAIL.length() > 0 && document.querySelectorAll('.mb-plaque').length", timeout=8000)
        time.sleep(1)
        legs = pg.evaluate(LEGS)
        print(f'  {w}x{h}: ' + ', '.join(f"{l['id']} {l['zoom']:.2f}" + (f" +{l['leg']}" if l['leg'] else '') for l in legs))
        check(all(l['leg'] == 0 for l in legs), f'{w}x{h}: every bay fits (no walking down)', fails)
        check(all(l['zoom'] >= .6 for l in legs), f'{w}x{h}: nothing scaled below 0.6', fails)
        if (w, h) in ((1440, 900), (1280, 720)):
            for l in legs:
                pg.evaluate(f"() => scrollTo(0, MOBIL_RAIL.offsetOf('{l['id']}'))"); time.sleep(3 if l['id'] == 'experience' else .7)   # the log replays as you arrive
                shot(pg, f'fit_{w}x{h}_{l["id"]}')
        # an FAQ answer opening still fits
        pg.evaluate("() => scrollTo(0, MOBIL_RAIL.offsetOf('faq'))"); time.sleep(.5)
        pg.evaluate("() => { const q = document.querySelector('#faq .qa button, #faq .qa summary, #faq .qa'); q.click(); }"); time.sleep(1.4)
        faq = [l for l in pg.evaluate(LEGS) if l['id'] == 'faq'][0]
        check(faq['leg'] == 0, f"{w}x{h}: the FAQ still fits with an answer open (zoom {faq['zoom']:.2f})", fails)
        check(not errs, f'{w}x{h}: no errors {errs[:3]}', fails)
        pg.context.browser.close()
    pg, errs = page(p, w=900, query='tiled=1'); time.sleep(1)
    z = pg.evaluate("() => [...document.querySelectorAll('main > section > .wrap')].filter(w => w.style.zoom).length")
    check(z == 0, f'900 wide: no bay is scaled ({z})', fails)
    pg.context.browser.close()
done(fails, 'fit')
