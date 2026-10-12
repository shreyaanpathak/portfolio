"""The site's text without its clutter (docs/text-clutter.md): in every world, none of the readouts and captions that
meant nothing to a visitor (frame times, hex addresses, counters, status words, repeated captions), while the location
stamps, the hex scroll packet, the chip captions and the vectorization panel's own parts stay; the sections that still
explain themselves do it in a sentence; the panels in sentence case; and the navigation chart and the Architect's room
trimmed the same way.
    python tests/clutter.py [worlds] [panels] [chart] [room]"""
import re, sys, time
from playwright.sync_api import sync_playwright
from pw import check, done, chrome, tab, BASE

sys.stdout.reconfigure(encoding='utf-8', errors='replace')   # (the page's arrows and middots, printed)
fails = []
ONLY = sys.argv[1:]
want = lambda k: not ONLY or k in ONLY
WORLDS = ['depth', 'fields', 'lastcity', 'room303', 'white', 'mobil', 'city', 'smith', 'source']
SECTIONS = ['hero', 'now', 'projects', 'skills', 'experience', 'writing', 'faq', 'contact']

# the page's text as it's drawn: every text node in an element that's showing, and the text CSS puts before or after one
TEXT = """() => {
  const out = [], seen = el => el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden';
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = w.nextNode());) { const p = n.parentElement; if (p && n.data.trim() && seen(p) && !p.closest('script,style')) out.push(n.data.trim()); }
  for (const el of document.body.querySelectorAll('*')) for (const ps of ['::before', '::after']) {
    const c = getComputedStyle(el, ps).content; if (c && c !== 'none' && c !== 'normal' && /[A-Za-z0-9]/.test(c) && seen(el)) out.push(c.replace(/^"|"$/g, '')); }
  return out.join('\\n');
}"""
# walks every section into view (Mobil Ave by its rail), so whatever is drawn on arrival is drawn
WALK = """async (ids) => { for (const id of ids) { const el = document.getElementById(id); if (!el) continue;
  if (window.MOBIL_RAIL) scrollTo(0, MOBIL_RAIL.offsetOf(id)); else el.scrollIntoView({block: 'center'});
  await new Promise(r => setTimeout(r, 700)); } }"""

# gone from every world: the readouts and captions, and each world's own versions of them
GONE = [r'\bthis tab\b', r'\brequests\b.*\bms\b', r'\b\d+ frames\b', r'latency, live', r'power draw', r'frame time',
        r'\bREF row\b', r'\bWR row\b', r'HARVEST row', r'SWEEP 0x', r'refresh address', r'bits holding', r'bits leaking',
        r'refresh period', r'harvest(er)? row', r'pods (holding|fading|lit|dimming)', r'harvest period', r'waiting for the bus',
        r'core refresh', r'refresh stream', r'\bvertical sweep\b',
        r'\blane \d\b', r'\b(255:192|191:128|127:64|63:0)\b', r'\b4 × ALU\b', r'lanes per add',
        r'lookup starts', r'starts at the (surface|gate)', r'\d+ (blocks|racks) × \d+ (slots|pods)', r'two choices, emptier',
        r'\b(block|bin) \d+ · \d+/\d+', r'∅', r'surface →',
        r'\bLSN \d', r'fsync', r'\bCHECKPOINT\b', r'records durable', r'Replay the log', r'REPLAY THE VERSIONS',
        r'one SSD read each', r'Compared in RAM', r'Query latency', r'Memory hierarchy', r'this query', r'PQ codes',
        r'^read \d+$', r'^research · \d', r'Grid console', r'Signal box', r'LINE MAP', r'DRAWING 06',
        r'KV (block|pod) pool', r'KV pod rack', r'^#\d\d$', r'^free$', r'cache hits', r'tokens reused', r'\bevictions\b', r'pods drained',
        r'block table', r'^prefill:', r'^decode: token', r'^generated \d+ tokens',
        r'Connected \d+:\d+', r'in gold code', r'Feed attached']
# each world's own
OWN = {'fields': [r'MANIFEST', r'harvesting', r'waiting for the harvest'],
       'lastcity': [r'DOCK COMMS', r'dock clearance', r'gate sealed', r'draining', r'waiting for the core'],
       'room303': [r'decaying', r'· still$'],
       'white': [r'test card', r'\bobserving\b', r'PROGRAM · CH', r'ON RECORD', r'scale model ·', r'1 : 100', r'SCALE 1:1', r'\bREV 6\b',
                 r'\bINCOMING\b', r'\bLINE 1\b', r'the (left|right) door', r'lookup monitor', r'version 6', r'anomaly 0x',
                 r'\bfar tail\b', r'in the reflection', r'700 units', r'being written'],
       'mobil': [r'Arrivals', r'ON TIME', r'DELAYED', r'CANCELLED', r'Trains only beyond', r'runs in a loop', r'STOP \d{4}',
                 r'\b20:\d\d\b', r'Departures ·', r'tubes striking', r'waiting for the train', r'END OF THE LINE'],
       'city': [r'DEUS EX MACHINA', r'\bLISTENING\b', r'Sky · CPU', r'awaiting the harvester', r'CHECKPOINT · THE GATE'],
       'source': [r'\bcooling\b']}
# what stays in every world
KEEP = {'#busPkt': 'the hex scroll packet', '.bank-h b': "the bank's name", '.bank-hint': 'the hint to write on the name',
        '#asm': "the panel's program", '#alus': 'the ALU cells', '.regrow .nm': 'the register names'}
# the panels and labels that read in sentence case now
CASED = ['.kicker', '.cl-label', '.side-h', '.btn', '.nav a']
UPPER = """(sels) => sels.flatMap(s => [...document.querySelectorAll(s)]).filter(el => el.getClientRects().length && el.textContent.trim())
  .filter(el => { const cs = getComputedStyle(el); return cs.textTransform === 'uppercase' || (parseFloat(cs.letterSpacing) > 0.12 * parseFloat(cs.fontSize) && el.textContent === el.textContent.toUpperCase()); })
  .map(el => el.textContent.trim().slice(0, 30))"""

def hits(text, pats):
    return sorted({m.group(0) for p in pats for line in text.split('\n') for m in [re.search(p, line)] if m})

with sync_playwright() as p:
  b = chrome(p)
  if want('worlds'):
    # every world, walked from the top to the phone: nothing on the list left, the stamps and the panel's parts still there
    for world in WORLDS:
        pg, errs = tab(b); pg.set_viewport_size({'width': 1440, 'height': 900})
        pg.goto(BASE + f'/main/?theme={world}', wait_until='load'); time.sleep(3)
        pg.evaluate(WALK, SECTIONS); time.sleep(1)
        text = pg.evaluate(TEXT)
        left = hits(text, GONE + OWN.get(world, []))
        check(not left, f'{world}: none of the clutter is left ({left[:8]})', fails)
        kept = {what: pg.locator(sel).count() > 0 for sel, what in KEEP.items()}
        check(all(kept.values()), f'{world}: the stamps and the panel stay ({[w for w, k in kept.items() if not k]} missing)', fails)
        gone = pg.evaluate("() => ['#lat', '#dAddr', '.bank-h .live', '.bank-f', '#ruler', '.alurow .nm', '#walReplay', '.ice-res .path', '.tiers', '#mem', '.pool-h', '.kvstat', '.rec .sync', '.card .kind'].filter(s => document.querySelector(s))")
        check(not gone, f'{world}: the readout elements are gone ({gone})', fails)
        years = pg.evaluate("() => [...document.querySelectorAll('.rec:not(.ckpt) .lsn')].map(e => e.textContent.trim())")
        check(all(re.fullmatch(r'(19|20)\d\d', y) for y in years), f'{world}: each record shows its year ({years[:3]})', fails)
        caps = pg.evaluate(UPPER, CASED)
        check(not caps, f'{world}: the kickers, labels, buttons and nav in sentence case ({caps[:5]})', fails)
        check(not errs, f'{world}: no errors ({errs[:2]})', fails); pg.close()
  if want('panels'):
    # the default world's panels at work: the vectorization panel run both ways, a skill looked up, a search, an answer
    # opened, the phone picked up
    pg, errs = tab(b); pg.set_viewport_size({'width': 1440, 'height': 900})
    pg.goto(BASE + '/main/?theme=depth', wait_until='load'); time.sleep(3)
    pg.evaluate("() => { MATRIX.FX.sentinel = [99999, 99999]; MATRIX.state.busy = true; }")
    res = pg.locator('#iceRes').inner_text().strip()   # (before it's been scrolled to: on screen, it looks a skill up itself)
    check(res == 'Pick a skill, or type one.', f'panels: the skills card starts as one line ({res!r})', fails)
    pg.locator('#now').scroll_into_view_if_needed(); time.sleep(1)
    pg.locator('#run').click(); time.sleep(4)
    check(pg.locator('#cycles').inner_text().strip() == '4 instructions retired', f"panels: a SIMD run counts to 4 and stops there ({pg.locator('#cycles').inner_text()!r})", fails)
    pg.locator('[data-m=scalar]').click(); pg.locator('#run').click(); time.sleep(9)
    check('24 instructions' in pg.locator('#cycles').inner_text(), f"panels: the scalar loop still says what it took ({pg.locator('#cycles').inner_text()!r})", fails)
    pg.locator('#skills').scroll_into_view_if_needed(); pg.locator('#iceChips button').first.click(); time.sleep(4)
    res = pg.locator('#iceRes').inner_text()
    check('→' not in res and res.strip(), f'panels: a lookup says where it lives, without the path ({res[:60]!r})', fails)
    pg.locator('#writing').scroll_into_view_if_needed(); time.sleep(1); pg.locator('#annForm button[type=submit]').click(); time.sleep(6)
    hits_ = pg.locator('#hits li').count()
    check(hits_ > 0, f'panels: the pre-filled search finds something ({hits_} hits)', fails)
    pg.locator('#faq').scroll_into_view_if_needed(); time.sleep(1); pg.locator('#faqList .q').first.click(); time.sleep(6)
    left = hits(pg.evaluate(TEXT), GONE)
    check(not left, f'panels: nothing on the list shows while they work ({left[:6]})', fails)
    pg.locator('#phone').scroll_into_view_if_needed(); pg.locator('#phone').click(); time.sleep(2.5)
    cap = pg.locator('#callId').inner_text().strip()
    check(cap.startswith('Connected.'), f'panels: picked up, it says connected, no timer ({cap!r})', fails)
    check(not errs, f'panels: no errors ({errs[:2]})', fails); pg.close()
  if want('chart'):
    # the navigation chart: no operator channel, no "you are in", no colour under each name, no count, no legend, no
    # degrees, distances or the storm wall; "you are here" once; the card without its signal line
    pg, errs = tab(b); pg.set_viewport_size({'width': 1440, 'height': 900})
    pg.add_init_script("localStorage.setItem('themes.v1', JSON.stringify({unlocked:['depth','fields','lastcity'], current:'depth', pending:[]}))")
    pg.goto(BASE + '/main/?theme=depth', wait_until='load'); time.sleep(3)
    pg.evaluate("() => { CHART.open({}); }"); time.sleep(2)
    text = pg.evaluate("() => document.querySelector('dialog.nav-chart').innerText")
    board = pg.evaluate("() => [...document.querySelectorAll('.nc-board text')].map(t => t.textContent).join('\\n')")   # (the map's own words; the card's location may say how deep)
    left = hits(text, [r'operator channel', r'channel 01', r'you are in', r'worlds found', r'^signal$']) + hits(board, [r'\d+°', r'\bkm\b', r'storm wall'])
    check(not left, f'chart: none of its clutter ({left})', fails)
    smalls = pg.evaluate("() => [...document.querySelectorAll('.nc-place .nc-label small')].map(s => s.textContent)")
    check(smalls == ['You are here'], f'chart: no colour under the names, "You are here" once ({smalls})', fails)
    check(not pg.evaluate("() => !!document.querySelector('.nc-legend, .nc-count:not(:empty), .nc-here, .nc-op-h')"), 'chart: no legend, count, here pill or channel header', fails)
    caps = pg.evaluate(UPPER, ['dialog.nav-chart *'])
    check(not caps, f'chart: in sentence case ({caps[:5]})', fails)
    check(not errs, f'chart: no errors ({errs[:2]})', fails); pg.close()
  if want('room'):
    # the Architect's room: each screen its visitor's name, the note one line, the button in sentence case
    pg, errs = tab(b); pg.set_viewport_size({'width': 1440, 'height': 900})
    pg.goto(BASE + '/main/?theme=depth', wait_until='load'); time.sleep(3)
    pg.evaluate("() => MATRIX.room.open()"); time.sleep(3)
    text = pg.evaluate(TEXT)
    left = hits(text, [r'anomaly 0x', r'Deepest chip', r'no signal', r'awaiting', r'Visits:', r'^speaking$'])
    check(not left, f'room: none of its readouts ({left})', fails)
    note = pg.locator('#roomNote').inner_text().strip()
    check(re.fullmatch(r'You are \S.*\. First seen .+\.', note) is not None, f'room: the note says who you are ({note!r})', fails)
    check(pg.locator('#roomX').inner_text().strip() == 'Leave the room', 'room: "Leave the room"', fails)
    check(not errs, f'room: no errors ({errs[:2]})', fails); pg.close()
  b.close()

done(fails, 'clutter')
