"""Smooth motion (tests/motion.html): every move, played through and switched part way into another, stepped at
exactly 120 frames a second through the animator, with no page or fight timing in the way: no hand or foot ever snaps
(a frame moving it 3 cm or more at three times its speed in the frames either side).
    python tests/motion.py [names, comma separated]"""
import sys
from playwright.sync_api import sync_playwright
from pw import check, done, chrome, tab, BASE

fails = []
names = sys.argv[1] if len(sys.argv) > 1 else ''
with sync_playwright() as p:
    b = chrome(p); pg, errs = tab(b, 'Failed to load', w=400, h=300)
    pg.goto(BASE + '/tests/motion.html' + (f'?names={names}' if names else ''), wait_until='load')
    pg.wait_for_function('() => window.MOTION', timeout=300000)
    r = pg.evaluate('() => window.MOTION')
    worst = sorted(r['snaps'], key=lambda x: -x['cm'])
    check(r['frames'] > 1000 and not r['snaps'], f"over {r['moves']} moves and {r['frames']} frames, no hand or foot snaps ({len(r['snaps'])} snaps; worst {worst[:8]})", fails)
    check(not errs, f'no errors {errs[:2]}', fails)
done(fails, 'motion')
