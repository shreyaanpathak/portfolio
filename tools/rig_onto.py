"""Put a body on the fight's shared skeleton (the work is in tools/rig_onto.js, run in Chrome through rig_onto.html; the
dev server must be running: python .claude/serve.py 5173 portfolio-prototypes, from the folder above).
    python tools/rig_onto.py smith     the zip's Agent Smith (tools/.models-raw/smith_zip/, git-ignored) -> main/models/smith.glb
    python tools/rig_onto.py you       the businessman (main/models/businessman.glb) -> main/models/you.glb
    python tools/rig_onto.py neo       the Neo model (tools/.models-raw/neo.glb, from python tools/fetch_models.py get neo) -> main/models/you.glb
Needs the original "Be Agent Smith" for the skeleton: tools/.models-raw/agent_smith.glb (python tools/fetch_models.py get
agent_smith). For smith, the zip's DDS textures are read here (Pillow), the face, head and hair taken up to 1024 px
(Lanczos, a light unsharp mask) and the rest to 512 px, as PNGs beside it. The rigged result is kept as it came out in
tools/.models-raw/<target>_rigged.glb, then packed for the web (gltf-transform: meshopt, WebP at quality 90) and
recorded in main/models/manifest.json."""
import base64, json, os, shutil, subprocess, sys
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, 'tools', '.models-raw')
OUT = os.path.join(ROOT, 'main', 'models')
BASE = os.environ.get('SITE', 'http://localhost:5173')
ENTRY = {
    'smith': {'file': 'smith.glb', 'title': 'Matrix Agent Smith', 'author': 'not stated', 'license': 'not stated',
              'url': 'https://open3dmodel.com/3d-models/matrix-agent-smith_11821.html', 'use': 'Smith in the fight (rigged onto the shared skeleton)'},
    'you': {'file': 'you.glb', 'from': 'businessman', 'use': 'you in the fight, dressed black, on the shared skeleton'},
    # (the one the fight uses now: the Neo model, rigged, saved as you)
    'neo': {'file': 'you.glb', 'key': 'you', 'from': 'neo', 'use': 'you in the fight, in the long black coat, on the shared skeleton'},
}
BIG = ('face', 'head', 'hair')   # the textures the camera gets close to


def textures():
    """the zip's DDS as PNGs at their sizes, and a material file that points at them"""
    from PIL import Image, ImageFilter
    src = os.path.join(RAW, 'smith_zip')
    for f in os.listdir(src):
        if not f.lower().endswith('.dds'):
            continue
        im = Image.open(os.path.join(src, f)).convert('RGBA')
        size = 1024 if any(k in f.lower() for k in BIG) else 512
        if '_n' in f.lower():   # normal maps: smooth, no sharpening
            im = im.resize((size, size), Image.LANCZOS)
        else:
            im = im.resize((size, size), Image.LANCZOS).filter(ImageFilter.UnsharpMask(radius=1.0, percent=60, threshold=2))
        im.save(os.path.join(src, f[:-4] + '.png'))
    mtl = open(os.path.join(src, 'Agent_Smith_dds.mtl')).read().replace('.dds', '.png')
    open(os.path.join(src, 'Agent_Smith_png.mtl'), 'w').write(mtl)


def pack(target):
    raw, dest = os.path.join(RAW, f'{target}_rigged.glb'), os.path.join(OUT, ENTRY[target]['file'])
    npx = shutil.which('npx') or shutil.which('npx.cmd')
    tmp = raw.replace('.glb', '_opt.glb')
    run = lambda *a: subprocess.run([npx, '-y', '@gltf-transform/cli@4.5.1', *a], capture_output=True, encoding='utf-8', errors='replace')
    r = run('optimize', raw, tmp, '--texture-compress', 'false', '--compress', 'meshopt', '--flatten', 'false', '--join', 'false', '--simplify', 'false', '--prune', 'false')
    if r.returncode: sys.exit('optimize failed: ' + r.stderr[-400:])
    r = run('webp', tmp, dest, '--quality', '90')
    if r.returncode: sys.exit('webp failed: ' + r.stderr[-400:])
    os.remove(tmp)
    m = json.load(open(os.path.join(OUT, 'manifest.json')))
    e = dict(ENTRY[target]); key = e.pop('key', target)
    if 'from' in e:   # made from another model: its title, author, licence and page, as the manifest has them
        src = m[e.pop('from')]
        e = {**{k: src[k] for k in ('title', 'author', 'license', 'url')}, **e}
    m[key] = {**e, 'bytes': os.path.getsize(dest)}
    json.dump(m, open(os.path.join(OUT, 'manifest.json'), 'w'), indent=2)
    print(f'{target}: {os.path.getsize(raw) / 1e6:.1f} MB -> {os.path.getsize(dest) / 1e6:.1f} MB, main/models/{os.path.basename(dest)}')


def main(target):
    if target == 'smith':
        textures()
    with sync_playwright() as p:
        b = p.chromium.launch(channel='chrome', headless=True)
        pg = b.new_page(); pg.route('**/__mtime', lambda r: r.abort())
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:400])); pg.on('console', lambda m: errs.append(m.text[:300]) if m.type == 'error' else None)
        pg.goto(BASE + '/tools/rig_onto.html', wait_until='load'); pg.wait_for_function('() => window.READY', timeout=60000)
        try:
            r = pg.evaluate('t => BUILD(t)', target)
        except Exception as e:
            sys.exit(f'build failed: {e} {errs[:3]}')
        b.close()
    open(os.path.join(RAW, f'{target}_rigged.glb'), 'wb').write(base64.b64decode(r['glb']))
    print(json.dumps(r['report'], indent=1))
    pack(target)


if __name__ == '__main__':
    if len(sys.argv) != 2 or sys.argv[1] not in ENTRY:
        sys.exit(__doc__)
    main(sys.argv[1])
