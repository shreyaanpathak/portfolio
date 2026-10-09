"""Every world loads with no errors (main/?theme=<id>), and Sentinels hunt you only where they should: the tunnels and
the Fields, never the Last City (only its siege has them)."""
import sys, time
from playwright.sync_api import sync_playwright
from pw import page

HUNTED = {'depth', 'fields'}
IDS = ['depth', 'fields', 'lastcity', 'room303', 'white', 'mobil', 'city', 'smith', 'source']
bad = 0
with sync_playwright() as p:
    for t in IDS:
        pg, errs = page(p, theme=t)
        time.sleep(2)
        hunted = pg.evaluate("() => window.THEMES.allows('sentinels')")
        if hunted != (t in HUNTED): errs.append(f"Sentinels {'hunt' if hunted else 'never come'} here")
        print(t, 'ok' if not errs else errs[:3]); bad += bool(errs)
        pg.context.browser.close()
sys.exit(1 if bad else 0)
