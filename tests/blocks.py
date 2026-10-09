"""The blocks from your own eyes (tests/blocks.html?view=eyes: 90 degrees, Smith 1.4 m in front of you): every block,
at its held moment, puts a hand (or a foot, for the falls and rolls) well inside your view (not at its edges) and at least 30 cm from your eyes (nearer, it
fades out); and no two blocks look alike (the hands, the feet and the head in different places, at least 15 cm apart
somewhere). Screenshot: tests/shots/blocks_eyes.png.
    python tests/blocks.py"""
from playwright.sync_api import sync_playwright
from pw import check, done, shot, chrome, tab, GPU, BASE

fails = []
with sync_playwright() as p:
    b = chrome(p, GPU); pg, errs = tab(b, 'Failed to load', w=1300, h=1000)
    pg.goto(BASE + '/tests/blocks.html?view=eyes', wait_until='load'); pg.wait_for_function('() => window.SHEET && window.SHEET.done', timeout=180000)
    info = pg.evaluate('() => window.SHEET.info'); shot(pg, 'blocks_eyes')
    hidden = {n: v['hands'] for n, v in info.items() if not any(abs(x) <= .8 and abs(y) <= .8 and d >= .3 for x, y, d in v['hands'])}
    check(len(info) >= 21 and not hidden, f"every block puts a hand well inside your view, 30 cm or more from your eyes ({len(info)} blocks; not: {hidden})", fails)
    names = sorted(info); alike = []
    for i, a in enumerate(names):
        for c in names[i + 1:]:
            pa, pc = info[a]['pose'], info[c]['pose']
            far = max(sum((pa[k + j] - pc[k + j]) ** 2 for j in range(3)) ** .5 for k in range(0, len(pa), 3))
            if far < .15: alike.append((a, c, round(far, 2)))
    check(not alike, f"no two blocks look alike (pairs too close: {alike[:6]})", fails)
    check(not errs, f'no errors {errs[:2]}', fails)
done(fails, 'blocks')
