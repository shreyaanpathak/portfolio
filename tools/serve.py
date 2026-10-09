"""Dev server for the portfolio.  python tools/serve.py [PORT] [ROOT] [--no-reload]

python's http.server, plus a few things for development:
  - every response says "don't cache", so a reload always gets the latest HTML, JS and CSS;
  - live reload: each HTML page gets a small script (added here, not in the site's files) that checks /__mtime every
    second and reloads the page when any file in the project has changed;
  - a missing path gets the site's own 404.html (status 404), the way a static host serves it;
  - a deep listen queue: the page loads a dozen ES modules at once, more than the default queue of 5 holds.
--no-reload serves the same files without the live-reload script: for automated tests, which a reload whenever anyone
saves a file would interrupt. Defaults: port 5173, the repository root (this file's parent folder).
"""
import functools, http.server, os, sys

ARGS = [a for a in sys.argv[1:] if not a.startswith('--')]
PORT = int(ARGS[0]) if len(ARGS) > 0 else 5173
ROOT = os.path.abspath(ARGS[1] if len(ARGS) > 1 else os.path.join(os.path.dirname(__file__), '..'))
LIVE = '--no-reload' not in sys.argv
# not the site: never served for the pages, so a change there needn't reload them (the film clips, the raw motion
# capture, the tests' screenshots, caches)
SKIP = {'node_modules', '.git', '.claude', 'dist', 'Matrix Fight Scenes', 'MatrixFightScenes', '.anim-raw', 'shots', '__pycache__'}

RELOAD = (b'<script>/* dev server: live reload */(() => { let v = null; setInterval(async () => {'
          b' try { const t = await (await fetch("/__mtime", {cache:"no-store"})).text();'
          b' if (v && t !== v) location.reload(); v = t; } catch (e) {} }, 1000); })();</script>')


_seen = [0.0, 0.0]   # (when the tree was last walked, and what it said: every open page asks each second)


def latest_change():
    import time
    if time.time() - _seen[0] < 1:
        return _seen[1]
    newest = 0.0
    for d, dirs, files in os.walk(ROOT):
        dirs[:] = [x for x in dirs if x not in SKIP]
        for f in files:
            try:
                newest = max(newest, os.path.getmtime(os.path.join(d, f)))
            except OSError:
                pass
    _seen[0], _seen[1] = time.time(), newest
    return newest


class Dev(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store, must-revalidate')
        self.send_header('Expires', '0')
        super().end_headers()

    def send_bytes(self, body, ctype):
        self.send_response(200)
        self.send_header('Content-Type', ctype)
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        path = self.path.split('?')[0].split('#')[0]
        if path == '/__mtime':
            return self.send_bytes(str(latest_change()).encode(), 'text/plain')
        fs = self.translate_path(self.path)
        if os.path.isdir(fs) and path.endswith('/'):
            fs = os.path.join(fs, 'index.html')
        if fs.endswith('.html') and os.path.isfile(fs):
            with open(fs, 'rb') as fh:
                return self.send_html(fh.read())
        if not os.path.exists(fs) and os.path.isfile(os.path.join(ROOT, '404.html')):
            with open(os.path.join(ROOT, '404.html'), 'rb') as fh:
                return self.send_html(fh.read(), 404)
        return super().do_GET()

    def send_html(self, html, status=200):
        if LIVE:
            i = html.rfind(b'</body>')
            html = html[:i] + RELOAD + html[i:] if i >= 0 else html + RELOAD
        self.send_response(status)
        self.send_header('Content-Type', 'text/html; charset=utf-8')
        self.send_header('Content-Length', str(len(html)))
        self.end_headers()
        self.wfile.write(html)

    def log_message(self, fmt, *args):
        if '/__mtime' not in (args[0] if args else ''):
            super().log_message(fmt, *args)


class Server(http.server.ThreadingHTTPServer):
    request_queue_size = 128
    daemon_threads = True


if __name__ == '__main__':
    print(f'serving {ROOT} at http://localhost:{PORT}/ ({"live reload" if LIVE else "no reload"})')
    Server(('', PORT), functools.partial(Dev, directory=ROOT)).serve_forever()
