"""Fetch the Sketchfab models the site can use, and register them so the site picks them up.

Your Sketchfab API token (https://sketchfab.com/settings/password, "API Token") is read from ~/.sketchfab_token or the
SKETCHFAB_TOKEN environment variable. It is sent only to api.sketchfab.com, and never printed or written anywhere else.

    python tools/fetch_models.py list            what each model is, its licence, and its download size
    python tools/fetch_models.py get             download every model on the list
    python tools/fetch_models.py get cockpit     download only some (by key)

Each model is saved as main/models/<key>.glb and recorded in main/models/manifest.json (with its author and licence),
which the site reads: a model in the manifest replaces the one built in code; without it the built one is used.
Every model here is CC BY: it is credited in README.md and in the terminal's `credits` command.
"""
import json, os, sys, urllib.request, urllib.error

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'main', 'models')
MANIFEST = os.path.join(OUT, 'manifest.json')

# key: (uid, title, author, licence, what it's for)
MODELS = {
    'agent_smith': ('4305a9ddf4294609949fcd7b7203a214', 'Be Agent Smith', 'Miguelangelo Rosario', 'CC BY 4.0', 'Smith, in the fight and standing in the rain'),
    'businessman': ('8933d61fcb1e46f3aead661227bb4fed', 'Businessman (Rigged)', 'Jungle Jim', 'CC BY 4.0', 'a posable suited body for the fight'),
    'cockpit':     ('c6825892999242319c1a29326c4e7713', 'Sci-fi Spaceship Cockpit 02', 'NotARealStudio', 'CC BY 4.0', "the Nebuchadnezzar's cockpit in the siege"),
    'dropship':    ('709a1916c0cc4cbebe197e7ef26964cb', 'Sci-fi Dropship', 'Pascal T. Monette', 'CC BY 4.0', 'hoverships docked in Zion'),
    'gunship':     ('0b169f4ebcac4eb287002f129d55bfff', 'Drop Ship or light attack, mars defense force', 'marsmotion', 'CC BY 4.0', 'a second hovership in Zion'),
}


def token():
    t = os.environ.get('SKETCHFAB_TOKEN', '').strip()
    p = os.path.expanduser('~/.sketchfab_token')
    if not t and os.path.exists(p):
        t = open(p, encoding='utf-8').read().strip()
    if not t:
        sys.exit('No Sketchfab token: save it in ~/.sketchfab_token (or set SKETCHFAB_TOKEN). See the top of this file.')
    return t


def api(uid, tok):
    req = urllib.request.Request(f'https://api.sketchfab.com/v3/models/{uid}/download', headers={'Authorization': f'Token {tok}'})
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            return json.load(r)
    except urllib.error.HTTPError as e:
        return {'error': f'{e.code} {e.reason}'}


def load_manifest():
    try:
        return json.load(open(MANIFEST, encoding='utf-8'))
    except Exception:
        return {}


def main():
    cmd = sys.argv[1] if len(sys.argv) > 1 else 'list'
    keys = sys.argv[2:] or list(MODELS)
    unknown = [k for k in keys if k not in MODELS]
    if unknown:
        sys.exit(f'unknown model keys: {unknown} (have: {list(MODELS)})')
    tok = token()
    os.makedirs(OUT, exist_ok=True)
    man = load_manifest()
    for k in keys:
        uid, title, author, lic, use = MODELS[k]
        info = api(uid, tok)
        if 'error' in info:
            print(f'{k:12} {title} -- could not get a download link ({info["error"]})')
            continue
        glb = info.get('glb') or {}
        size = glb.get('size') or 0
        if cmd == 'list':
            print(f'{k:12} {title} by {author} ({lic}), {size / 1e6:.1f} MB: {use}')
            continue
        if not glb.get('url'):
            print(f'{k:12} {title} -- no .glb download offered')
            continue
        dest = os.path.join(OUT, f'{k}.glb')
        print(f'{k:12} downloading {size / 1e6:.1f} MB ...', flush=True)
        urllib.request.urlretrieve(glb['url'], dest)
        man[k] = {'file': f'{k}.glb', 'title': title, 'author': author, 'license': lic,
                  'url': f'https://sketchfab.com/3d-models/{uid}', 'bytes': os.path.getsize(dest)}
        json.dump(man, open(MANIFEST, 'w', encoding='utf-8'), indent=2)
        print(f'{k:12} saved main/models/{k}.glb')
    if cmd == 'get':
        print('manifest:', ', '.join(man) or '(empty)')


if __name__ == '__main__':
    main()
