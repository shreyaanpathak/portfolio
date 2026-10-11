"""Build the public site into dist/, ready to upload to any static host.

    python tools/build_dist.py [--base /portfolio/] [--strict]

Copies only what visitors need (the pages, shared/, the 404 and the front door), leaving out the docs, tools, test
harnesses and the old snapshot. Then checks every local path the site refers to: on Windows "Foo.js" and "foo.js" are
the same file, on a web host they are not, so a case mismatch that works here would 404 once deployed.

--base: where the site lives on its host ("/" for a domain root, "/portfolio/" for a GitHub Pages project site).
  Every page uses relative paths, so only the 404 page needs it: a host serves the 404 at whatever URL was missing, so
  404.html carries <base href="/"> and paths relative to the site root, and the build rewrites that base.
--strict: exit non-zero when a reference is broken (by default it only warns).
"""
import argparse, os, re, shutil, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
DIST = os.path.join(ROOT, 'dist')
PUBLIC = ['intro', 'main', 'terminal', 'resume', 'simulation', 'shared', 'index.html', '404.html', 'favicon.svg', '.nojekyll']
LEAVE_OUT = {'node_modules', 'tools', '__pycache__'}            # folders inside the public ones
LEAVE_OUT_FILES = {'play.html', 'harness.html', 'package.json', 'package-lock.json', 'capture-plan.mjs', 'README.md', 'sfu.html'}   # play and harness: the dev pages; README: each folder's index, for the code; sfu.html: a saved copy of a motion-capture page, not the site's
TEXT = ('.html', '.css', '.js', '.mjs')
# url(...), src="...", href="...", import ... from '...', import('...'), fetch('...'), loadAsync('...')
REFS = re.compile(r"""(?:url\(\s*['"]?|(?:src|href)\s*=\s*['"]|from\s+['"]|import\(\s*['"]|fetch\(\s*['"]|loadAsync\(\s*['"])([^'")\s>]+)""")


def copy():
    if os.path.isdir(DIST):
        shutil.rmtree(DIST)
    os.makedirs(DIST)
    for item in PUBLIC:
        src = os.path.join(ROOT, item)
        if not os.path.exists(src):
            print(f'  (no {item})')
            continue
        dst = os.path.join(DIST, item)
        if os.path.isdir(src):
            shutil.copytree(src, dst, ignore=lambda d, names: [n for n in names if n in LEAVE_OUT or n in LEAVE_OUT_FILES])
        else:
            shutil.copy2(src, dst)


def exact(path):
    """True if path exists with exactly this case, folder by folder."""
    cur = DIST
    for part in os.path.relpath(path, DIST).split(os.sep):
        if part in ('.', ''):
            continue
        if part == '..':
            cur = os.path.dirname(cur)
            continue
        try:
            names = os.listdir(cur)
        except OSError:
            return False
        if part not in names:
            return False
        cur = os.path.join(cur, part)
    return True


def check():
    bad = []
    for d, _, files in os.walk(DIST):
        for f in files:
            if not f.endswith(TEXT):
                continue
            p = os.path.join(d, f)
            src = open(p, encoding='utf-8', errors='ignore').read()
            for ref in REFS.findall(src):
                if re.match(r'^(https?:|data:|mailto:|#|javascript:|blob:|\$\{|\{)', ref) or '${' in ref or "' +" in ref:
                    continue
                ref = ref.split('#')[0].split('?')[0]
                if not ref or ref.startswith('//'):
                    continue
                # import-map names ('three', 'three/addons/...') come from a CDN; a path ending in '/' is the start of
                # one built in code ('themes/' + id + '.css'), which can't be checked here
                if ref.split('/')[0] == 'three' or (ref.endswith('/') and not ref.startswith('.')):
                    continue
                # a script's own imports resolve from its folder; the paths in the markup it writes resolve from the
                # page that runs it (the first folder under dist/, e.g. main/), so for scripts either one will do
                bases = [DIST] if ref.startswith('/') else [d]
                if f.endswith(('.js', '.mjs')) and not ref.startswith('/'):
                    bases.append(os.path.join(DIST, os.path.relpath(d, DIST).split(os.sep)[0]))
                def ok(base):
                    target = os.path.normpath(os.path.join(base, ref.lstrip('/')))
                    # in a script, './folder/' is the start of a path built in code: the folder has to be there
                    if ref.endswith('/') and f.endswith(('.js', '.mjs')):
                        return exact(target)
                    return exact(os.path.join(target, 'index.html') if ref.endswith('/') else target)
                if not any(ok(b) for b in bases):
                    bad.append(f'{os.path.relpath(p, DIST)}: {ref}')
    return bad


def rebase(base):
    """Point the 404 page at the site's real root (it's served at whatever URL was missing)."""
    p = os.path.join(DIST, '404.html')
    if not os.path.isfile(p):
        return
    html = open(p, encoding='utf-8').read()
    tag = f'<base href="{base}">'
    html, n = re.subn(r'<base\s+href="[^"]*"\s*/?>', tag, html, count=1)
    if not n:
        html = re.sub(r'(<head[^>]*>)', r'\1\n' + tag, html, count=1)
    open(p, 'w', encoding='utf-8').write(html)


if __name__ == '__main__':
    ap = argparse.ArgumentParser(description='Build the public site into dist/.')
    ap.add_argument('--base', default='/', help='where the site lives on its host, e.g. /portfolio/ (default /)')
    ap.add_argument('--strict', action='store_true', help='fail if any reference is broken')
    args = ap.parse_args()
    base = '/' + args.base.strip('/') + '/' if args.base.strip('/') else '/'
    copy()
    rebase(base)
    size = sum(os.path.getsize(os.path.join(d, f)) for d, _, fs in os.walk(DIST) for f in fs)
    print(f'built dist/ for {base}: {size / 1e6:.1f} MB')
    bad = check()
    if bad:
        print(f'{len(bad)} reference(s) that would break once deployed (missing, or the case differs):')
        print('\n'.join('  ' + b for b in bad))
        sys.exit(1 if args.strict else 0)
    print('every local reference resolves, with the right case.')
