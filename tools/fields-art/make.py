"""The Fields' art: the pod tower up close, drawn from scratch (numpy + Pillow), nothing taken from the films.

    python tools/fields-art/make.py            writes main/themes/fields/{stack,wall}.webp

stack.webp  one column of pods seen up close, tiling vertically: glassy capsules lit ember red from inside, an occupant
            curled in each, veins, a black rubber rim, the lid reflecting the cold mist; a mass of black feed cables
            behind them, lit red where the pods are near. The page puts it at both edges (mirrored on the right) and
            it scrolls with the page: the descent of the tower.
wall.webp   what's behind it, fixed: cold blue-grey mist, the next towers over as dark columns covered in rows of
            tiny lit pods (dashed red lines through the mist), cables hanging in the distance.
Everything is seeded, so the same art comes out every run.
"""
import math, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import gaussian_filter, zoom

OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'main', 'themes', 'fields')


def smooth(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


def noise(h, w, scale, rng, octaves=4):
    """smooth value noise in [0, 1], periodic vertically (tiles)"""
    out = np.zeros((h, w)); amp = 1; tot = 0
    for o in range(octaves):
        gh, gw = max(2, int(h / scale) + 1), max(2, int(w / scale) + 1)
        g = rng.random((gh, gw)); g[-1] = g[0]
        z = zoom(g, (h / (gh - 1) * 1.0001, w / (gw - 1) * 1.0001), order=3, mode='grid-wrap')[:h, :w]
        out += z * amp; tot += amp; amp *= .5; scale /= 2
    out /= tot
    return (out - out.min()) / (out.max() - out.min() + 1e-9)


# the glow inside a pod: blood-maroon, red, ember, a hot core (both reds, as the owner asked)
RAMP = [(0, (14, 2, 4)), (.22, (70, 10, 8)), (.45, (165, 34, 20)), (.68, (238, 92, 40)), (.86, (255, 150, 80)), (1, (255, 222, 186))]


def ramp(h):
    h = np.clip(h, 0, 1); out = np.zeros(h.shape + (3,))
    for (a, ca), (b, cb) in zip(RAMP, RAMP[1:]):
        m = (h >= a) & (h <= b); t = ((h - a) / (b - a))[m][:, None]
        out[m] = np.array(ca) * (1 - t) + np.array(cb) * t
    return out / 255


def veins_mask(w, h, rng, x0, cy, L, a):
    """umbilical lines and veins inside a pod, from its blunt end into the occupant"""
    s = 2; im = Image.new('L', (w * s, h * s), 0); d = ImageDraw.Draw(im)
    def branch(x, y, ang, ln, wd, depth):
        pts = [(x, y)]
        for _ in range(6):
            ang += rng.normal(0, .28); x += math.cos(ang) * ln / 6; y += math.sin(ang) * ln / 6; pts.append((x, y))
        d.line([(px * s, py * s) for px, py in pts], fill=255, width=max(1, int(wd * s)), joint='curve')
        if depth > 0:
            for k in (-1, 1):
                if rng.random() < .8: branch(x, y, ang + k * rng.uniform(.4, .9), ln * rng.uniform(.4, .65), wd * .62, depth - 1)
    for _ in range(3):
        branch(x0 + L * .02, cy + rng.uniform(-.3, .3) * a, rng.normal(0, .25), L * rng.uniform(.25, .42), rng.uniform(1.6, 2.6), 3)
    for _ in range(4):
        branch(x0 + L * rng.uniform(.2, .7), cy + a * rng.choice([-.8, .85]), rng.choice([1, -1]) * math.pi / 2 * rng.uniform(.5, .9) + rng.normal(0, .3), a * rng.uniform(.6, 1.1), 1.1, 2)
    im = im.resize((w, h), Image.LANCZOS).filter(ImageFilter.GaussianBlur(.6))
    return np.asarray(im) / 255


def occupant(X, Y, x0, cy, L, a, rng):
    """a body curled in the fluid, head toward the blunt end: soft dark blobs"""
    m = np.zeros(X.shape)
    hx = x0 + L * rng.uniform(.24, .3); hy = cy + a * rng.uniform(-.1, .15)
    parts = [(hx, hy, L * .07, a * .42),                                     # head
             (hx + L * .15, hy + a * .12, L * .16, a * .5),                    # back and torso
             (hx + L * .3, hy - a * .05, L * .1, a * .42),                     # hips
             (hx + L * .22, hy + a * .38, L * .13, a * .2),                    # knees drawn up
             (hx + L * .1, hy + a * .3, L * .08, a * .16)]                     # arms folded
    for px, py, rx, ry in parts:
        m = np.maximum(m, np.exp(-(((X - px) / rx) ** 2 + ((Y - py) / ry) ** 2) ** 2.4))
    return m


def pod(img, emit, X, Y, x0, cy, L, a, rng, life=1.0, flip=False):
    """paint one pod into img (RGB, 0..1) over what's there; record its light in emit"""
    u = (X - x0) / L
    inside_u = (u > 0) & (u < 1)
    uc = np.clip(u, 0, 1)
    prof = np.clip(1 - (2 * uc - 1) ** 2, 0, 1) ** .36 * (1 - .32 * uc ** 2.6)    # blunt at the cables, tapering away
    half = a * prof
    dy = Y - cy
    dd = np.where(inside_u, np.abs(dy) - half, 1e3)
    g = a * .17                                                                  # the rubber rim
    cover = smooth(1.2, -1.2, dd)                                                # anti-aliased outline
    glass = smooth(-g + 1, -g - 1, dd)
    v = np.clip((dy + half) / (2 * half + 1e-6), 0, 1)                           # 0 at the lid, 1 at the bottom
    H, W = X.shape
    fl = noise(H, W, 60, rng, 3)
    heat = np.exp(-((u - .44) / .36) ** 2) * (.32 + .68 * np.exp(-((v - .68) / .3) ** 2))
    heat = heat * (.62 + .75 * fl ** 1.4) * life
    heat *= 1 - .8 * occupant(X, Y, x0, cy, L, a, rng)
    oy = Y[0, 0]   # X and Y may be a horizontal band of a bigger canvas: the veins are drawn in the band's own pixels
    ys, xs = int(max(0, cy - oy - a - 4)), int(max(0, x0 - 4))
    vm = np.zeros(X.shape)
    sub = veins_mask(int(min(W, x0 + L + 4)) - xs, int(min(H, cy - oy + a + 4)) - ys, rng, x0 - xs, cy - oy - ys, L, a)
    vm[ys:ys + sub.shape[0], xs:xs + sub.shape[1]] = sub
    heat *= 1 - .58 * vm
    heat *= .55 + .45 * smooth(0, a * .28, -dd - g)                              # darker against the rim
    col = ramp(heat)
    # the lid: the upper glass reflects the cold mist, a lavender sheen with a bright streak near its top edge
    lid = smooth(.42, .02, v) * glass
    sh = (.25 + .6 * smooth(.95, .05, u)) * (.6 + .4 * fl)
    sheen = np.stack([.74 * sh, .5 * sh, .55 * sh], -1)
    col = col * (1 - .45 * lid[..., None]) + sheen * (.55 * lid[..., None])
    streak = np.exp(-((v - .07) / .03) ** 2) * smooth(.97, .1, u) * glass
    col += np.array([1, .88, .9]) * (.5 * streak[..., None])
    # condensation: a few bright beads on the glass
    beads = (rng.random(X.shape) > .99985).astype(float)
    beads = gaussian_filter(beads, .7) * 14 * glass
    col += np.array([1, .86, .8]) * np.clip(beads, 0, .45)[..., None]
    # the rim: black rubber, a cold highlight along its top, red where the glow meets it
    rim = cover * (1 - glass)
    rimcol = np.zeros(col.shape) + np.array([.03, .02, .028])
    top = (dy < 0).astype(float)
    hl = np.exp(-((dd + g * .45) / (g * .22)) ** 2) * (.25 + .75 * top) * smooth(1, .2, u)
    rimcol += np.array([.62, .56, .66]) * (.45 * hl[..., None])
    rimcol += np.array([.55, .1, .05]) * (.6 * np.exp(-((dd + g) / (g * .3)) ** 2) * (1 - top) * life)[..., None]
    out = col * glass[..., None] + rimcol * rim[..., None]
    img[:] = img * (1 - cover[..., None]) + out
    emit[:] = emit * (1 - cover[..., None]) + ramp(heat * .95) * glass[..., None]


def cable(d, pts, w, s, lit, ribbed=True):
    """a black rubber feed cable: the body, a soft sheen down one side (red if the pods light it, cold if not), a
    narrow specular line inside it, and on the thick ones fine dark ribs crossing the sheen"""
    P = [(x * s, y * s) for x, y in pts]
    d.line(P, fill=(5, 3, 5, 255), width=max(1, int(w * s)), joint='curve')
    side = lambda k: [(x - w * k * s, y - w * k * .55 * s) for x, y in P]
    soft = (70, 18, 14, 150) if lit else (44, 44, 54, 140)
    spec = (190, 70, 50, 190) if lit else (130, 128, 148, 170)
    d.line(side(.2), fill=soft, width=max(1, int(w * .34 * s)), joint='curve')
    d.line(side(.24), fill=spec, width=max(1, int(w * .08 * s)), joint='curve')
    if not ribbed or w < 7: return
    step, acc = max(3, w * .32 * s), 0.0
    for (x1, y1), (x2, y2) in zip(P, P[1:]):
        seg = math.hypot(x2 - x1, y2 - y1); t = acc
        while t < seg:
            f = t / seg; x, y = x1 + (x2 - x1) * f, y1 + (y2 - y1) * f
            nx, ny = -(y2 - y1) / (seg + 1e-6), (x2 - x1) / (seg + 1e-6)
            if nx > 0: nx, ny = -nx, -ny
            d.line([(x + nx * w * .05 * s, y + ny * w * .05 * s), (x + nx * w * .45 * s, y + ny * w * .45 * s)], fill=(5, 3, 5, 235), width=max(1, int(w * .07 * s)))
            t += step
        acc = t - seg


def periodic_path(H, x0, amp, rng, n=60, extra=0):
    ph = rng.uniform(0, 6.3, 3); k = rng.integers(1, 3, 3)
    ys = np.linspace(-extra, H + extra, n)
    xs = x0 + sum(amp * rng.uniform(.3, 1) * np.sin(2 * math.pi * kk * ys / H + p) for kk, p in zip(k, ph))
    return list(zip(xs, ys))


def make_stack(W=640, H=1116, seed=7):
    rng = np.random.default_rng(seed)
    pitch, n = 124, 9
    H3 = H * 3
    Y, X = np.mgrid[0:H3, 0:W].astype(float)
    img = np.zeros((H3, W, 3)) + np.array([.018, .012, .016])
    emit = np.zeros((H3, W, 3))
    # behind everything: the cable mass, vertical trunks winding down the tower
    s = 2
    back = Image.new('RGBA', (W * s, H3 * s), (0, 0, 0, 0)); d = ImageDraw.Draw(back)
    for i in range(30):
        x0 = rng.uniform(-30, 170) if i < 24 else rng.uniform(200, W)
        w = rng.uniform(9, 26) if i < 24 else rng.uniform(3, 6)
        path = periodic_path(H, x0, rng.uniform(8, 40), rng, extra=H)
        path = [(x, y + H) for x, y in path]
        cable(d, path, w, s, lit=rng.random() < .5)
    back = np.asarray(back.resize((W, H3), Image.LANCZOS)).astype(float) / 255
    img = img * (1 - back[..., 3:]) + back[..., :3] * back[..., 3:]
    # the pods, top to bottom, each lower one sitting in front of the one above; three copies so the tile wraps
    specs = []
    for i in range(n):
        L = rng.uniform(480, 570); a = rng.uniform(64, 72)
        x0 = rng.uniform(70, 120); life = 1.0 if rng.random() > .14 else rng.uniform(.25, .45)
        specs.append((i * pitch + pitch / 2 + rng.uniform(-6, 6), x0, L, a, life, rng.integers(1 << 30)))
    for rep in range(3):
        for cy, x0, L, a, life, sd in specs:
            yc = cy + rep * H
            y0, y1 = int(max(0, yc - a - 30)), int(min(H3, yc + a + 30))
            if y1 <= y0: continue
            sl = slice(y0, y1)
            pod(img[sl], emit[sl], X[sl], Y[sl], x0, yc, L, a, np.random.default_rng(sd), life)
    # umbilicals: cables from the trunk into each pod's blunt end, and a few over the top
    front = Image.new('RGBA', (W * s, H3 * s), (0, 0, 0, 0)); d = ImageDraw.Draw(front)
    for rep in range(3):
        for cy, x0, L, a, life, sd in specs:
            r2 = np.random.default_rng(sd + 1); yc = cy + rep * H
            for k in range(r2.integers(2, 5)):
                ty = yc + r2.uniform(-.6, .6) * a
                pts = [(x0 + 6, ty), (x0 - 20, ty + r2.uniform(-20, 20)), (x0 - 50, ty + r2.uniform(-60, 60)), (r2.uniform(-10, 40), ty + r2.uniform(-120, 120))]
                bez = [((1 - t) ** 3 * pts[0][0] + 3 * (1 - t) ** 2 * t * pts[1][0] + 3 * (1 - t) * t * t * pts[2][0] + t ** 3 * pts[3][0],
                        (1 - t) ** 3 * pts[0][1] + 3 * (1 - t) ** 2 * t * pts[1][1] + 3 * (1 - t) * t * t * pts[2][1] + t ** 3 * pts[3][1]) for t in np.linspace(0, 1, 24)]
                cable(d, bez, r2.uniform(5, 12), s, lit=True)
            if r2.random() < .5:   # a thin line draped over the lid
                xa = x0 + L * r2.uniform(.1, .4)
                pts = [(xa + t * L * .35, yc - a * (.95 - .5 * math.sin(t * math.pi))) for t in np.linspace(0, 1, 16)]
                cable(d, pts, 2, s, lit=False)
    front = np.asarray(front.resize((W, H3), Image.LANCZOS)).astype(float) / 255
    img = img * (1 - front[..., 3:]) + front[..., :3] * front[..., 3:]
    # the pods' light spills onto the cables and each other
    bloom = np.stack([gaussian_filter(emit[..., c], 22) for c in range(3)], -1)
    img = img + bloom * .55 + np.stack([gaussian_filter(emit[..., c], 6) for c in range(3)], -1) * .18
    # mist drifting through, thicker toward the far edge of the strip
    m = noise(H3, W, 180, rng, 4)
    img = img * (1 - .18 * m[..., None]) + np.array([.16, .18, .24]) * (.1 * m * smooth(W * .4, W, X))[..., None]
    img = img[H:2 * H]
    return Image.fromarray((np.clip(img, 0, 1) ** (1 / 1.05) * 255).astype(np.uint8))


def make_wall(W=1600, H=1000, seed=11):
    rng = np.random.default_rng(seed)
    Y, X = np.mgrid[0:H, 0:W].astype(float)
    v, u = Y / H, X / W
    # cold blue-grey smoke overhead, going to near-black at the base, lit red from below by the towers
    fog = noise(H, W, 340, rng, 5)
    smoke = smooth(.25, .85, fog) * (1 - v) ** 1.1
    img = np.array([.035, .03, .04]) + np.array([.24, .27, .33]) * (.55 * smoke)[..., None]
    img += np.array([.2, .035, .02]) * (smooth(.55, 1, v) * (.35 + .4 * fog))[..., None]
    # the next towers over: soft dark columns sinking into the smoke, rows of tiny lit pods on them
    for depth in (0, 1, 2):
        k = (.3, .55, .9)[depth]
        for _ in range((5, 3, 2)[depth]):
            cx = rng.uniform(.05, .95) * W; tw = rng.uniform(90, 170) * (.7 + depth * .45)
            edge = 6 + 10 * (2 - depth)
            col = smooth(tw / 2 + edge, tw / 2 - edge, np.abs(X - cx)) * (.4 + .6 * k) * smooth(-.1, .5, v + .3 * k)
            img = img * (1 - .8 * col[..., None]) + np.array([.018, .012, .016]) * (.8 * col)[..., None]
            pitch = 11 + 7 * depth
            lights = np.zeros((H, W))
            for r in range(int(H / pitch)):
                y = r * pitch + rng.uniform(-1.5, 1.5)
                if rng.random() < .3: continue
                x = cx - tw / 2 + 4; run = rng.random() < .5
                while x < cx + tw / 2 - 5:
                    lw = (3 + 2.5 * depth) * rng.uniform(.6, 1.3)
                    if rng.random() < .1: run = not run
                    if run and 0 <= int(y) < H - 3:
                        lights[int(y):int(y) + 1 + depth, max(0, int(x)):max(0, int(x + lw))] = rng.uniform(.25, 1)
                    x += lw + 2 + depth
            lights = gaussian_filter(lights, .6 + depth * .4)
            glow = gaussian_filter(lights, 5 + depth * 4)
            haze = (1 - .7 * (1 - k) * smoke)
            img += (np.array([1, .32, .15]) * lights[..., None] * .85 + np.array([.9, .16, .07]) * glow[..., None] * 1.8) * (k * haze)[..., None]
    # a few heavy cables hanging in the distance
    s = 2; im = Image.new('RGBA', (W * s, H * s), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    for _ in range(6):
        xa = rng.uniform(-200, W); xb = xa + rng.uniform(300, 900); sag = rng.uniform(.12, .38) * H
        pts = [(xa + (xb - xa) * t, sag * math.sin(t * math.pi) - 14) for t in np.linspace(0, 1, 40)]
        cable(d, pts, rng.uniform(5, 11), s, lit=False, ribbed=False)
    im = np.asarray(im.resize((W, H), Image.LANCZOS)).astype(float) / 255
    img = img * (1 - .85 * im[..., 3:]) + im[..., :3] * (.85 * im[..., 3:])
    # smoke in front, and the dark at the edges of sight
    m = noise(H, W, 420, rng, 4)
    img = img * (1 - .2 * m[..., None]) + np.array([.22, .25, .31]) * (.16 * smooth(.4, .9, m) * (1 - v) ** 1.5)[..., None]
    img *= (1 - .5 * smooth(.4, 1.05, np.hypot((u - .5) * 1.1, v - .45)))[..., None]
    return Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8))


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    make_stack().save(os.path.join(OUT, 'stack.webp'), quality=84, method=6)
    make_wall().save(os.path.join(OUT, 'wall.webp'), quality=80, method=6)
    for f in ('stack.webp', 'wall.webp'):
        print(f, os.path.getsize(os.path.join(OUT, f)) // 1024, 'KB')
