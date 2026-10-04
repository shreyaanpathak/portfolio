"""Render views of sentinel.glb in headless Chrome (three.js) and save PNGs.
usage: python look.py '<json list of views>' [prefix]"""
import asyncio, base64, json, sys, os
from playwright.async_api import async_playwright
HERE = os.path.dirname(os.path.abspath(__file__))

async def main():
    views = json.loads(sys.argv[1]); prefix = sys.argv[2] if len(sys.argv) > 2 else 'view'
    async with async_playwright() as p:
        b = await p.chromium.launch(channel='chrome', args=['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'])
        pg = await b.new_page()
        pg.on('console', lambda m: print('console', m.text) if m.type in ('error', 'warning') else None)
        await pg.goto('http://localhost:5199/render.html')
        info = await pg.evaluate('window.ready', )
        print('model', json.dumps(info)[:600])
        for i, v in enumerate(views):
            url = await pg.evaluate('v => window.render(v)', v)
            path = os.path.join(HERE, f'{prefix}_{i}.png')
            open(path, 'wb').write(base64.b64decode(url.split(',')[1]))
            print('saved', path)
        await b.close()
asyncio.run(main())
