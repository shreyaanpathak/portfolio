"""Every world loads with no errors (main/?theme=<id>)."""
import sys, time
from playwright.sync_api import sync_playwright
from pw import page

IDS = ['depth', 'fields', 'lastcity', 'room303', 'white', 'mobil', 'city', 'smith', 'source']
bad = 0
with sync_playwright() as p:
    for t in IDS:
        pg, errs = page(p, theme=t)
        time.sleep(2)
        print(t, 'ok' if not errs else errs[:3]); bad += bool(errs)
        pg.context.browser.close()
sys.exit(1 if bad else 0)
