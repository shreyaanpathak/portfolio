"""Task 1: the Mobil Ave station scene (main/themes/mobil/scene.js)."""
from playwright.sync_api import sync_playwright
from pw import page, shot, check, done

fails = []
with sync_playwright() as p:
    for w in (1440, 375):
        pg, errs = page(p, w=w)
        r = pg.evaluate("""async () => {
          const m = await import('/main/themes/mobil/scene.js');
          m.mount(); m.mount();
          const art = document.querySelector('.mb-scene .mb-scene-art');
          m.setX(300);
          return {count: document.querySelectorAll('.mb-scene').length,
                  first: document.body.firstElementChild && document.body.firstElementChild.classList.contains('mb-scene'),
                  bg: art ? getComputedStyle(art).backgroundImage.slice(0, 22) : '',
                  x: art ? getComputedStyle(art).backgroundPositionX : '',
                  tubes: document.querySelectorAll('.mb-scene .mb-scene-lights .mb-tube').length,
                  layer: !!m.trainLayer() && m.trainLayer().closest('.mb-scene') !== null,
                  on: document.documentElement.classList.contains('mb-scene-on'),
                  track: Math.round(m.trackY()), h: innerHeight,
                  front: Math.round((document.querySelector('.mb-scene-front') || {getBoundingClientRect: () => ({top: -1})}).getBoundingClientRect().top),
                  order: !!document.querySelector('.mb-scene-train + .mb-scene-front')};
        }""")
        check(r['count'] == 1, f'{w}: one scene after two mounts ({r["count"]})', fails)
        check(r['first'], f'{w}: scene is the first child of body', fails)
        check(r['bg'].startswith('url("data:image/svg'), f'{w}: art is an svg data url ({r["bg"]})', fails)
        check(r['x'] == '-300px', f'{w}: setX(300) moves the art ({r["x"]})', fails)
        check(r['tubes'] > 0, f'{w}: strip lights in the scene ({r["tubes"]})', fails)
        check(r['layer'], f'{w}: train layer inside the scene', fails)
        check(r['on'], f'{w}: html.mb-scene-on set', fails)
        check(r['track'] == round(r['h'] * .97), f'{w}: trackY at 97% ({r["track"]})', fails)
        check(r['front'] == round(r['h'] * .86) and r['order'], f'{w}: the near edge in front of the trolley layer, from 86% ({r["front"]}, {r["order"]})', fails)
        check(not errs, f'{w}: no errors {errs[:3]}', fails)
        shot(pg, f'scene_{w}')
        pg.add_style_tag(content='main,footer,.nav,.mbus,.mb-runout,.bus-pkt{visibility:hidden!important} .mb-scene{z-index:100}')
        pg.evaluate('() => new Promise(r => setTimeout(r, 300))')
        shot(pg, f'scene_only_{w}')
        pg.context.browser.close()
done(fails, 'scene')
