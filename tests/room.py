"""Group 4: the Architect's room in the White Room look: the wall of monitors with him on the big screen in the middle,
saying his piece (typed out under it), you on one of the small ones; the two doors either side of the wall (below it
on a phone), labelled in sentence case. And the wall shared between visitors: a hosted table (a stand-in at wall.test
here) puts the others on the screens; what they sent is shown as text, never markup; your own record goes up with a
secret that never rides in the record; with the table down, the room is still yours. In the White Room the room is
the top of its page: the left door pans down to the rest of it, the rabbit back up, and the overlay's left door from
another world lands there too. The wall shows everyone the table returns.
    python room.py [overlay shared white many]   (some parts only)"""
import json, sys, time
from playwright.sync_api import sync_playwright
from pw import page, shot, check, done, chrome, tab, BASE

fails = []
ONLY = sys.argv[1:]
want = lambda k: not ONLY or k in ONLY
HOSTED = "export const HOSTED = {url:'https://wall.test', key:'sb_publishable_test'};"
CORS = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'apikey, authorization, content-type', 'Access-Control-Allow-Methods': 'POST, GET, OPTIONS'}
WHITE = "localStorage.setItem('themes.v1', JSON.stringify({unlocked:['depth','white'], current:'white', pending:[]}))"
# where the page (not the room) starts, and how far it's scrolled
AT_PAGE = "() => { const m = document.querySelector('main').getBoundingClientRect().top, n = document.querySelector('.nav').getBoundingClientRect().height; return Math.abs(m - n) < 40; }"
AT_ROOM = "() => { const r = document.querySelector('#architect').getBoundingClientRect(); return r.top > -40 && r.top < 120; }"
def table(rows):
    """a stand-in for the hosted table: the wall answers with rows, a visit is taken"""
    def api(r, *_):
        q = r.request
        if q.method == 'OPTIONS': return r.fulfill(status=204, headers=CORS)
        if q.url.endswith('/rest/v1/rpc/wall'): return r.fulfill(status=200, headers=CORS, content_type='application/json', body=json.dumps(rows))
        r.fulfill(status=204, headers=CORS)
    return api
with sync_playwright() as p:
  if want('white'):
    # the White Room: the room is the top of its page, in the flow; the left door pans down to the rest of it
    for w in (1440, 375):
        b = chrome(p); pg, errs = tab(b, w=w, h=900 if w > 500 else 812); pg.add_init_script(WHITE)
        pg.goto(BASE + '/main/', wait_until='load'); time.sleep(4)
        R = pg.evaluate("""() => { const r = document.querySelector('#architect'), m = document.querySelector('main');
          return {before:!!(r.compareDocumentPosition(m) & Node.DOCUMENT_POSITION_FOLLOWING), shown:!r.hidden && getComputedStyle(r).display !== 'none',
            flow:getComputedStyle(r).position !== 'fixed', dialog:r.getAttribute('role') === 'dialog', tvs:document.querySelectorAll('#tvWall .tv').length,
            x:getComputedStyle(document.querySelector('#roomX')).display, top:Math.round(r.getBoundingClientRect().top)}; }""")
        check(R['before'] and R['shown'] and R['flow'] and not R['dialog'] and R['tvs'] > 5 and R['x'] == 'none' and R['top'] < 120,
              f"{w}: in the White Room the Architect's room is the top of the page, its wall built ({R})", fails)
        pg.evaluate("() => { window.__bloom = false; new MutationObserver(() => { if (document.querySelector('.ar-pan')) window.__bloom = true; }).observe(document.body, {childList:true}); }")
        pg.locator('#architect .ar-door.left').click(); time.sleep(2.6)
        check(pg.evaluate(AT_PAGE) and pg.evaluate('() => window.__bloom'), f'{w}: the left door cues its transition and pans down to the page', fails)
        pg.evaluate("() => MATRIX.follow()"); time.sleep(2.6)
        check(pg.evaluate(AT_ROOM), f'{w}: following the rabbit here pans back up to the room', fails)
        check(not errs, f'{w}: no errors {errs[:3]}', fails)
        b.close()
    # from another world, the room's left door travels to the White Room and lands on its page, past the room
    pg, errs = page(p, theme='depth')
    pg.evaluate("() => MATRIX.room.open()"); time.sleep(1.2)
    pg.click('#architect .ar-door.left')
    pg.wait_for_function("() => document.documentElement.dataset.theme === 'white'", timeout=12000); time.sleep(4.5)
    check(pg.evaluate(AT_PAGE), "from another world, the left door lands on the White Room's page, past the room", fails)
    pg.context.browser.close()
  if want('hair'):
    # nobody on the wall is bald: above every head there's hair, standing out from the screen behind it
    pg, errs = page(p, theme='depth')
    r = pg.evaluate("""async () => { const m = await import('/main/matrix/room.js'), out = [];
      const patch = (c, x, y) => { const d = c.getImageData(x - 3, y - 3, 7, 7).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i]; return s / (d.length / 4); };
      for (let i = 0; i < 24; i++){ const cv = document.createElement('canvas'); m.portrait(cv, {id:((i + 1) * 2654435761) >>> 0}, 'you', 200, 150);
        const c = cv.getContext('2d'), k = cv.width / 200, S = 150 / 150, cx = 100 * k, cy = 150 * .47 * k;
        out.push(Math.round(Math.abs(patch(c, cx, cy + -38 * S * k) - patch(c, cx + 48 * S * k, cy + -38 * S * k)))); }   // (the hair against the screen beside it, at the same height)
      return out; }""")
    bald = [i for i, d in enumerate(r) if d < 25]
    check(not bald, f'every face on the wall has hair that shows ({len(bald)} of 24 bald: {r})', fails)
    check(not errs, f'hair: no errors {errs[:3]}', fails)
    pg.context.browser.close()
  if want('many'):
    # everyone the table returns is on the wall (more screens as more come), you among them
    rows = [{'id': 1000 + i, 'record': {'name': f'Visitor{chr(65 + i)}', 'visits': 1, 'deepest': 'DRAM'}} for i in range(20)]
    for w in (1440, 375):
        b = chrome(p); pg, errs = tab(b, 'Failed to load resource', w=w, h=900 if w > 500 else 812)
        pg.route('**/main/matrix/hosted.js', lambda r: r.fulfill(status=200, content_type='text/javascript', body=HOSTED))
        pg.route('https://wall.test/**', table(rows))
        pg.goto(BASE + '/main/?theme=depth', wait_until='load'); pg.wait_for_timeout(3000)
        pg.evaluate("() => MATRIX.room.open()"); pg.wait_for_timeout(2500)
        caps = pg.evaluate("() => [...document.querySelectorAll('#tvWall .tv .cap')].map(c => c.textContent)")
        shown = sum(f'Visitor{chr(65 + i)}' in caps for i in range(20))
        mine = pg.evaluate("() => MATRIX.me().name") in caps   # (each screen says only its visitor's name)
        check(shown == 20 and mine, f'{w}: all 20 others on the wall, and you ({shown})', fails)
        check(not errs, f'{w}: no errors {errs[:3]}', fails)
        b.close()
  if want('overlay'):
    for w in (1440, 375):
        pg, errs = page(p, theme='depth', w=w)
        pg.evaluate("() => MATRIX.room.open()"); time.sleep(1.2)
        r = pg.evaluate("() => ({doors: document.querySelectorAll('#architect .ar-door').length, bezel: getComputedStyle(document.querySelector('#architect .tv')).backgroundImage !== 'none'})")
        check(r['doors'] == 2 and r['bezel'], f'{w}: the room has its two doors and the White Room monitors ({r})', fails)
        L = pg.evaluate("""() => { const q = s => document.querySelector(s).getBoundingClientRect(), w = q('#tvWall'), l = q('#architect .ar-door.left'), r = q('#architect .ar-door.right'), b = getComputedStyle(document.querySelector('#architect .ar-door b'));
          return {beside:l.right <= w.left + 2 && r.left >= w.right - 2 && l.top < w.bottom && l.bottom > w.top && r.top < w.bottom && r.bottom > w.top, below:l.top >= w.bottom - 2 && r.top >= w.bottom - 2,
            big:document.querySelector('#tvWall .tv.big .cap').textContent, you:[...document.querySelectorAll('#tvWall .tv:not(.big) .cap')].some(c => c.textContent === MATRIX.me().name),
            caps:b.textTransform + ' ' + b.letterSpacing, cap:getComputedStyle(document.querySelector('#tvWall .tv .cap')).textTransform}; }""")
        said0 = pg.evaluate("() => document.querySelector('#architect .ar-say .typed').textContent.length"); time.sleep(5); said = pg.evaluate("() => document.querySelector('#architect .ar-say .typed').textContent")
        check((L['beside'] if w > 900 else L['below']), f"{w}: the doors {'either side of the wall' if w > 900 else 'below the wall'} ({L})", fails)
        check('Architect' in L['big'] and L['you'], f"{w}: him on the big screen in the middle, you on a small one ({L['big']!r})", fails)
        check(said0 < len(said) and 'two doors' in said, f'{w}: his words typed out under the wall ({said0} -> {len(said)} characters)', fails)
        check(L['caps'] in ('none normal', 'none 0px') and L['cap'] == 'none', f"{w}: the doors' labels and the screens' captions in sentence case, not capitals ({L['caps']}, {L['cap']})", fails)
        shot(pg, f'room_{w}')
        # the right door: there is no portfolio, then the portal
        pg.click('#architect .ar-door.right'); time.sleep(6.5)
        ns = pg.evaluate("""() => { const n = document.querySelector('.ns'), a = n && n.querySelector('a.ns-portal');
          return {text: n ? n.textContent : '', href: a && a.href, target: a && a.target, rel: a && a.rel, free: a ? /free your mind/i.test(a.textContent) : false}; }""")
        check('There is no portfolio.' in ns['text'] and ns['free'] and ns['href'] == 'https://tilakpatell.com/' and ns['target'] == '_blank' and 'noopener' in (ns['rel'] or ''), f'{w}: the right door: no portfolio, then the portal ({ns})', fails)
        shot(pg, f'nospoon_{w}')
        pg.keyboard.press('Escape'); time.sleep(.8)
        check(pg.evaluate("() => !document.querySelector('.ns')"), f'{w}: Escape leaves the black screen', fails)
        check(not errs, f'{w}: no errors {errs[:3]}', fails)
        pg.context.browser.close()
    # the left door: back to the White Room's main page
    pg, errs = page(p, theme='depth')
    pg.evaluate("() => MATRIX.room.open()"); time.sleep(1.2)
    pg.click('#architect .ar-door.left')
    pg.wait_for_function("() => document.documentElement.dataset.theme === 'white'", timeout=12000)
    check(True, 'the left door leads to the White Room', fails)
    pg.context.browser.close()

  if want('shared'):
    # the shared wall
    OTHERS = [{'id': 4022250974, 'record': {'name': 'Kestrel', 'first': 1700000000000, 'visits': 3, 'deepest': 'GPU'}, 'last_seen': '2026-10-09T00:00:00Z'},
              {'id': 12345, 'record': {'name': '<img src=x onerror="window.__pwned=1">', 'visits': 'many'}, 'last_seen': '2026-10-08T00:00:00Z'},
              {'id': 'nope', 'record': None}, None]
    for down in (False, True):
        b = chrome(p); pg, errs = tab(b, 'Failed to load resource', w=1440); sent = []
        pg.route('**/main/matrix/hosted.js', lambda r: r.fulfill(status=200, content_type='text/javascript', body=HOSTED))
        def api(r, *_, sent=sent, down=down):   # (keyword-only: Playwright hands a two-argument handler the request too)
            q = r.request
            if q.method == 'OPTIONS': return r.fulfill(status=204, headers=CORS)
            if down: return r.fulfill(status=503, headers=CORS, body='down')
            if q.url.endswith('/rest/v1/rpc/wall'): return r.fulfill(status=200, headers=CORS, content_type='application/json', body=json.dumps(OTHERS))
            if q.url.endswith('/rest/v1/rpc/visit'): sent.append({'body': q.post_data_json, 'key': q.headers.get('apikey')}); return r.fulfill(status=204, headers=CORS)
            r.fulfill(status=404, headers=CORS)
        pg.route('https://wall.test/**', api)
        # (waits that serve the stand-in table: a sleep would hold its answers back)
        pg.goto(BASE + '/main/?theme=depth', wait_until='load'); pg.wait_for_timeout(3000)
        pg.evaluate("() => MATRIX.room.open()"); pg.wait_for_timeout(2500)
        W = pg.evaluate("""() => ({caps:[...document.querySelectorAll('#tvWall .tv .cap')].map(c => c.textContent), markup:document.querySelectorAll('#tvWall img').length, pwned:!!window.__pwned,
          id:JSON.parse(localStorage.getItem('architect.v1')).id, local:!!localStorage.getItem('architect.v1'), me:MATRIX.me().name})""")
        caps = ' | '.join(W['caps'])
        if not down:
            check('Kestrel' in caps and 'Anomaly' in caps, f'the others on the wall come from the hosted table ({caps[:160]})', fails)
            check(not W['markup'] and not W['pwned'] and '<' not in caps, f'what another visitor sent is shown as text, never markup ({W})', fails)
            mine = [x for x in sent if x['body'] and x['body'].get('p_id') == W['id']]
            ok = mine and len(mine[-1]['body'].get('p_secret') or '') >= 32 and 'secret' not in json.dumps(mine[-1]['body'].get('p_record')) and mine[-1]['body']['p_record'].get('name') and mine[-1]['key'] == 'sb_publishable_test'
            check(ok, f'your record goes up with your secret, the secret not in the record ({mine[-1:] if mine else sent})', fails)
            shot(pg, 'room_shared')
        else:
            check(W['local'] and W['me'] in W['caps'], f'with the table down, the room is still yours ({caps[:120]})', fails)
        check(not errs, f"{'down' if down else 'up'}: no errors {errs[:3]}", fails)
        b.close()
done(fails, 'room')
