"""Bake the Motifect martial-arts motion capture, and the Quaternius walk, idle, run and jog, onto the fight's shared
skeleton (the work is in tools/moves.js, run in Chrome through moves.html; the dev server must be running).
    python tools/moves.py
Needs the pack unzipped in tools/.anim-raw/ (git-ignored: the raw files may not be passed on), the Quaternius Universal
Animation Library's Godot export as tools/.anim-raw/ual/ual.glb (from its standard zip, CC0:
https://opengameart.org/node/174563) and main/models/you.glb (tools/rig_onto.py neo). Writes main/models/moves.glb (the skeleton and its clips, no meshes, meshopt-packed),
main/models/moves.json (each move's source, trim and travel) and the manifest entry."""
import base64, json, os, shutil, subprocess, sys
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, 'tools', '.anim-raw')
OUT = os.path.join(ROOT, 'main', 'models')
BASE = os.environ.get('SITE', 'http://localhost:5173')


def main():
    with sync_playwright() as p:
        b = p.chromium.launch(channel='chrome', headless=True)
        pg = b.new_page(); pg.route('**/__mtime', lambda r: r.abort())
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:400]))
        pg.goto(BASE + '/tools/moves.html', wait_until='load'); pg.wait_for_function('() => window.READY', timeout=60000)
        try:
            r = pg.evaluate('() => BAKE()')
        except Exception as e:
            sys.exit(f'bake failed: {e} {errs[:3]}')
        b.close()
    raw = os.path.join(RAW, 'moves_raw.glb'); open(raw, 'wb').write(base64.b64decode(r['glb']))
    npx = shutil.which('npx') or shutil.which('npx.cmd'); dest = os.path.join(OUT, 'moves.glb')
    c = subprocess.run([npx, '-y', '@gltf-transform/cli@4.5.1', 'optimize', raw, dest, '--compress', 'meshopt', '--texture-compress', 'false',
                        '--flatten', 'false', '--join', 'false', '--simplify', 'false', '--prune', 'false', '--resample', 'false'], capture_output=True, encoding='utf-8', errors='replace')
    if c.returncode: sys.exit('optimize failed: ' + c.stderr[-400:])
    json.dump(r['info'], open(os.path.join(OUT, 'moves.json'), 'w'), separators=(',', ':'))
    m = json.load(open(os.path.join(OUT, 'manifest.json')))
    m['moves'] = {'file': 'moves.glb', 'title': 'Motifect Martial Arts Motion Pack', 'author': 'Motifect', 'license': 'free for use in games (raw files not redistributed)',
                  'url': 'https://motifect.itch.io/motifect-martial-arts-motion-pack', 'use': 'the fight\'s kicks, throws and takedowns, baked onto the shared skeleton',
                  'also': {'title': 'Universal Animation Library (standard)', 'author': 'Quaternius', 'license': 'CC0', 'url': 'https://quaternius.com/packs/universalanimationlibrary.html',
                           'use': 'the walk, idle, run and jog'}, 'bytes': os.path.getsize(dest)}
    json.dump(m, open(os.path.join(OUT, 'manifest.json'), 'w'), indent=2)
    print(f"moves: {len(r['info'])} clips, {os.path.getsize(raw) / 1e6:.1f} MB -> {os.path.getsize(dest) / 1e6:.2f} MB, main/models/moves.glb")
    for k, v in list(r['info'].items())[:44:2]:
        print(f"  {k:18} {v['src']:32} trim {v['trim']}  {v['dur']:.2f}s  travel {v['root'][-1][1:]}")
    for k, v in r['info'].items():
        if 'pace' in v: print(f"  {k:18} {v['src']:32} {v['dur']:.2f}s  pace {v['pace']} m/s")


if __name__ == '__main__':
    main()
