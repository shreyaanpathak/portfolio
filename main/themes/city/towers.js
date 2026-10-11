/* 01 · THE CITY'S ARCHITECTURE, drawn once per screen width (sky.js lays it out and moves it).
   A spire is a top (an ornament: a needle, a fork of claws or a crown of spikes, over a body that tapers out) and a
   body tile that repeats downward forever, so the page can sink between towers as deep as it likes. Bodies are
   segmented like vertebrae, ribbed, rimmed with cold light along every edge that faces the storm, and dotted with
   pinpoint lights (a few ember ones only low down and far away). The far city is one wide strip plus a tile of its
   dense lit mass; the dark machine shapes at the screen's edges are tiles too. goldify() turns any of them into the
   gold light blind Neo sees. Everything is drawn at the screen's pixel ratio so silhouettes and lights stay sharp. */

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function canvas(w, h, dpr) {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.ceil(w * dpr));
  c.height = Math.max(1, Math.ceil(h * dpr));
  const x = c.getContext("2d");
  x.setTransform(dpr, 0, 0, dpr, 0, 0);
  return [c, x];
}
const TAU = Math.PI * 2;
// the palette, by distance: far towers sit in the violet haze, near ones are almost black with a hard cold rim
export const LOOK = {
  far: {
    body: ["#1B1744", "#251E58"],
    rim: "rgba(150,140,240,.42)",
    rib: 0.12,
    lights: 0.55,
    ember: 0.1,
  },
  mid: {
    body: ["#0F0C2B", "#16123A"],
    rim: "rgba(170,180,255,.55)",
    rib: 0.2,
    lights: 0.85,
    ember: 0.05,
  },
  near: {
    body: ["#07061A", "#0C0A25"],
    rim: "rgba(195,205,255,.62)",
    rib: 0.28,
    lights: 1,
    ember: 0,
  },
};
const LIGHT = [
  "#EEF2FF",
  "#EEF2FF",
  "#DCE4FF",
  "#B9C8FF",
  "#A6B4FF",
  "#C2AEFF",
];
const EMBER = ["#FF9A55", "#FF7B3F", "#FFB070"];

/* ---------- one spire ---------- */
// sp: {B half width at the base, H height of the tapering part, tip height, seg length, style, layer, seed}
export function spec(r, o) {
  const seg = 3 * Math.round((o.seg || 18 + r() * 26) / 3);
  const P = seg * Math.max(4, Math.round(360 / seg)); // the body tile repeats every P px (whole segments)
  return Object.assign(
    {
      seg,
      P,
      p: 0.55 + r() * 0.6,
      n0: 0.08 + r() * 0.1,
      ring: 0.08 + r() * 0.14,
      ph: r() * seg,
      m1: 1 + ((r() * 3) | 0),
      m2: 2 + ((r() * 4) | 0),
      a1: 0.03 + r() * 0.05,
      a2: 0.02 + r() * 0.03,
      q1: r() * TAU,
      q2: r() * TAU,
      style: ["needle", "needle", "fork", "crown", "fork"][(r() * 5) | 0],
      tipH: 0,
      rimDir: r() < 0.5 ? -1 : 1,
      spikes: r() < 0.7,
      lightD: 0.35 + r() * 0.45,
      seed: (r() * 1e9) | 0,
    },
    o,
  );
}
// half widths [left, right] at y (0 = top of the tapering body; the body tile continues past H)
function halfW(sp, y) {
  const t = Math.min(1, Math.max(0, y / sp.H)),
    base = sp.B * (sp.n0 + (1 - sp.n0) * Math.pow(t, sp.p));
  const u = ((((y + sp.ph) % sp.seg) + sp.seg) % sp.seg) / sp.seg;
  const ring =
    Math.exp(-(((u - 0.24) / 0.14) ** 2)) *
    sp.ring *
    (0.35 + 0.65 * t) *
    sp.B *
    (y < 0 ? 0 : 1);
  const pinch = Math.exp(-(((u - 0.95) / 0.06) ** 2)) * 0.07 * sp.B * t;
  const w = Math.max(0.4, base + ring - pinch);
  const k = TAU / sp.P,
    a =
      Math.sin(y * k * sp.m1 + sp.q1) * sp.a1 +
      Math.sin(y * k * sp.m2 + sp.q2) * sp.a2;
  return [w * (1 + a), w * (1 - a)];
}
// the silhouette of rows y0..y1 as a Path2D centred on cx, with the ornament and spikes when it's the top part
function outline(sp, cx, y0, y1, top, r) {
  const p = new Path2D(),
    L = [],
    R = [];
  for (let y = y0; y <= y1; y += 1.5) {
    const [l, rr] = halfW(sp, y);
    L.push([cx - l, y]);
    R.push([cx + rr, y]);
  }
  const [lb, rb] = halfW(sp, y1);
  L.push([cx - lb, y1]);
  R.push([cx + rb, y1]);
  p.moveTo(L[0][0], L[0][1]);
  L.forEach((q) => p.lineTo(q[0], q[1]));
  R.reverse().forEach((q) => p.lineTo(q[0], q[1]));
  p.closePath();
  const extras = [];
  if (top) {
    const w0 = halfW(sp, 0),
      hw = (w0[0] + w0[1]) / 2,
      T = sp.tipH;
    if (sp.style === "needle") {
      p.moveTo(cx - hw, 2);
      p.quadraticCurveTo(cx - hw * 0.35, -T * 0.4, cx - 0.35, -T);
      p.lineTo(cx + 0.35, -T);
      p.quadraticCurveTo(cx + hw * 0.35, -T * 0.4, cx + hw, 2);
      p.closePath();
      [0.35, 0.55].forEach((f) => {
        const y = -T * f,
          w = hw * (1 - f) * 1.6 + 1.2;
        p.rect(cx - w, y, w * 2, 1.1);
      });
      extras.push({ tip: [cx, -T] });
    } else if (sp.style === "fork") {
      const n = r() < 0.5 ? 2 : 3;
      for (let k = 0; k < n; k++) {
        const f = n === 2 ? (k ? 1 : -1) : k - 1,
          bx = cx + f * hw * 0.7,
          tx = cx + f * hw * (0.25 + r() * 0.35),
          h = T * (f ? 0.8 + r() * 0.2 : 1),
          w = Math.max(0.9, hw * 0.28);
        p.moveTo(bx - w, 3);
        p.quadraticCurveTo(bx + f * hw * 0.9 - w * 0.4, -h * 0.45, tx, -h);
        p.quadraticCurveTo(bx + f * hw * 0.7 + w * 0.3, -h * 0.5, bx + w, 3);
        p.closePath();
        extras.push({ tip: [tx, -h] });
      }
    } else {
      const n = 3 + ((r() * 3) | 0);
      for (let k = 0; k < n; k++) {
        const f = (k / (n - 1)) * 2 - 1,
          bx = cx + f * hw * 0.8,
          h = T * (0.35 + 0.65 * (1 - Math.abs(f)) * (0.6 + r() * 0.4)),
          w = Math.max(0.8, hw * 0.22);
        p.moveTo(bx - w, 3);
        p.lineTo(bx + f * w * 1.5, -h);
        p.lineTo(bx + w, 3);
        p.closePath();
        if (!f || k === 0) extras.push({ tip: [bx + f * w * 1.5, -h] });
      }
    }
  }
  // spikes at some joints: horns jutting out and up from the vertebrae
  if (sp.spikes) {
    const r2 = rng(sp.seed + (top ? 1 : 7));
    for (
      let y = Math.ceil((y0 - sp.ph) / sp.seg) * sp.seg - sp.ph + sp.seg * 0.15;
      y < y1 - 6;
      y += sp.seg
    ) {
      if (y < sp.H * 0.12 || r2() > (top ? 0.34 : 0.16)) continue;
      const side = r2() < 0.5 ? -1 : 1,
        [l, rr] = halfW(sp, y),
        ex = cx + (side < 0 ? -l : rr),
        len = sp.B * (0.35 + r2() * 0.9),
        rise = len * (0.5 + r2() * 0.9);
      p.moveTo(ex - side * 1.5, y + 5);
      p.quadraticCurveTo(
        ex + side * len * 0.55,
        y + 1,
        ex + side * len,
        y - rise,
      );
      p.quadraticCurveTo(ex + side * len * 0.3, y - 2, ex - side * 1.5, y - 3);
      p.closePath();
    }
  }
  return { p, extras };
}
// cold rim on the edges that face up and toward the storm: fill in the rim colour, then the body shifted down and
// away from the light, clipped to the silhouette
function shade(x, sp, look, path, cx, y0, y1, maxW) {
  x.fillStyle = look.rim;
  x.fill(path);
  x.save();
  x.clip(path);
  const g = x.createLinearGradient(cx - maxW, 0, cx + maxW, 0),
    [a, b] = look.body;
  if (sp.rimDir > 0) {
    g.addColorStop(0, a);
    g.addColorStop(0.75, a);
    g.addColorStop(1, b);
  } else {
    g.addColorStop(0, b);
    g.addColorStop(0.25, a);
    g.addColorStop(1, a);
  }
  x.translate(-sp.rimDir * 1.1, 1.3);
  x.fillStyle = g;
  x.fill(path);
  x.translate(sp.rimDir * 1.1, -1.3);
  // fine ribs every 3 px, and each vertebra's joint: a lit lip over a dark seam
  x.fillStyle = `rgba(0,0,0,${look.rib})`;
  for (let y = Math.floor(y0 / 3) * 3; y < y1; y += 3)
    x.fillRect(cx - maxW, y, maxW * 2, 1);
  for (
    let y = Math.ceil((y0 - sp.ph) / sp.seg) * sp.seg - sp.ph;
    y < y1;
    y += sp.seg
  ) {
    x.fillStyle = "rgba(0,0,0,.5)";
    x.fillRect(cx - maxW, y + 1, maxW * 2, 1.5);
    x.fillStyle = look.rim.replace(
      /[\d.]+\)$/,
      (m) => (parseFloat(m) * 0.45).toFixed(2) + ")",
    );
    x.fillRect(cx - maxW, y + sp.seg * 0.14, maxW * 2, 0.8);
  }
  // grooves down the body, and a dark core that keeps the middle from looking flat
  x.fillStyle = "rgba(0,0,0,.22)";
  [-0.42, 0.38].forEach((f) =>
    x.fillRect(cx + f * maxW * 0.8, y0, 0.9, y1 - y0),
  );
  x.fillStyle = "rgba(190,200,255,.05)";
  x.fillRect(cx + sp.rimDir * maxW * 0.55, y0, 1, y1 - y0);
  x.restore();
}
// pinpoint lights: bands across a vertebra, columns up the flank, loose clusters; a few kept back to blink
function lights(x, sp, look, cx, y0, y1, r, deep, blink) {
  const dots = [];
  for (
    let y = Math.ceil((y0 - sp.ph) / sp.seg) * sp.seg - sp.ph;
    y < y1;
    y += sp.seg
  ) {
    if (y < sp.H * 0.06 || r() > sp.lightD) continue;
    const [l, rr] = halfW(sp, y + sp.seg * 0.5),
      kind = r();
    const yy = y + sp.seg * (0.42 + r() * 0.3);
    if (kind < 0.5) {
      const gap = 2.6 + r() * 2.4;
      for (let xx = cx - l + 2 + r() * 2; xx < cx + rr - 2; xx += gap)
        if (r() < 0.8) dots.push([xx, yy]);
    } else if (kind < 0.8) {
      const xx = cx + (r() * 2 - 1) * Math.min(l, rr) * 0.6;
      for (let k = 0, n = 2 + ((r() * 5) | 0); k < n; k++)
        dots.push([xx, yy + k * 3.2 - sp.seg * 0.3]);
    } else {
      for (let k = 0, n = 2 + ((r() * 4) | 0); k < n; k++)
        dots.push([
          cx + (r() * 2 - 1) * Math.min(l, rr) * 0.8,
          yy + (r() - 0.5) * sp.seg * 0.5,
        ]);
    }
  }
  const glow = [],
    kept = [];
  dots.forEach(([dx, dy]) => {
    if (dy >= y1 - 1) return;
    const low = (dy - y0) / Math.max(1, sp.H),
      ember = look.ember && deep && low > 0.55 && r() < look.ember;
    const c = ember
        ? EMBER[(r() * EMBER.length) | 0]
        : LIGHT[(r() * LIGHT.length) | 0],
      a = (0.45 + r() * 0.55) * look.lights;
    if (blink && r() < 0.05) {
      kept.push({ x: dx, y: dy, c, a, ph: r() * TAU, f: 0.4 + r() * 1.6 });
      return;
    }
    glow.push([dx, dy, c, a]);
  });
  if (!glow.length) return kept;
  // bloom first (soft), then the sharp points
  x.save();
  x.globalCompositeOperation = "lighter";
  glow.forEach(([dx, dy, c, a]) => {
    x.globalAlpha = a * 0.16;
    x.fillStyle = c;
    x.beginPath();
    x.arc(dx + 0.5, dy + 0.5, 2.4, 0, TAU);
    x.fill();
  });
  x.restore();
  glow.forEach(([dx, dy, c, a]) => {
    x.globalAlpha = a;
    x.fillStyle = c;
    x.fillRect(dx, dy, 1.1, 1.1);
  });
  x.globalAlpha = 1;
  return kept;
}
// a spire's two sprites: top (ornament + tapering body) and the repeating body tile below it
export function tower(sp, look, dpr) {
  const r = rng(sp.seed),
    maxW = sp.B * (1 + sp.ring + 0.12) + sp.B * 1.4 + 4;
  const T = sp.tipH,
    W = Math.ceil(maxW * 2),
    cx = W / 2;
  const [top, tx] = canvas(W, T + sp.H, dpr);
  tx.translate(0, T);
  const o = outline(sp, cx, 0, sp.H, true, r);
  shade(tx, sp, look, o.p, cx, -T, sp.H, maxW);
  const blinkTop = lights(tx, sp, look, cx, 0, sp.H, r, true, true);
  const [body, bx] = canvas(W, sp.P, dpr);
  bx.translate(0, -sp.H);
  const ob = outline(sp, cx, sp.H - 2, sp.H + sp.P + 2, false, r);
  shade(bx, sp, look, ob.p, cx, sp.H, sp.H + sp.P, maxW);
  const blinkBody = lights(
    bx,
    sp,
    look,
    cx,
    sp.H,
    sp.H + sp.P,
    r,
    true,
    true,
  ).map((b) => Object.assign(b, { y: b.y - sp.H }));
  // the tips carry beacons; the right (or left) flank is where arcs crawl up
  const tips = o.extras.map((e) => ({ x: e.tip[0], y: e.tip[1] + T }));
  const flank = [];
  for (let y = sp.H * 0.7; y > 0; y -= 5) {
    const [l, rr] = halfW(sp, y);
    flank.push([sp.rimDir > 0 ? cx + rr : cx - l, y + T]);
  }
  if (tips[0]) flank.push([tips[0].x, tips[0].y]);
  return {
    top,
    body,
    W,
    cx,
    T,
    H: sp.H,
    P: sp.P,
    tips,
    flank,
    blinkTop: blinkTop.map((b) => Object.assign(b, { y: b.y + T })),
    blinkBody,
    sp,
  };
}

/* ---------- the far city: a strip of small spires on the horizon over its dense lit mass ---------- */
export function farStrip(W, FH, dpr, seed) {
  const [c, x] = canvas(W, FH, dpr),
    r = rng(seed),
    look = LOOK.far,
    blink = [];
  const base = FH * 0.74;
  // two rows: the hazier back row first
  for (let row = 0; row < 2; row++) {
    const n = Math.round(W / (row ? 20 : 15));
    for (let k = 0; k < n; k++) {
      const tall = r() < 0.08,
        h =
          (tall ? 0.5 + r() * 0.45 : 0.1 + r() ** 2 * 0.45) *
          base *
          (row ? 1 : 0.85);
      const sp = spec(r, {
        B: (1.6 + r() * (tall ? 7 : 5)) * (row ? 1 : 0.8),
        H: h,
        tipH: h * (0.12 + r() * 0.3),
        seg: 9 + r() * 12,
        lightD: 0.3 + r() * 0.4,
      });
      sp.spikes = r() < 0.3;
      const cx = r() * W,
        y = base - h + 6 + r() * 6;
      x.save();
      x.translate(0, y);
      const lk = row
        ? look
        : {
            body: ["#221C52", "#2C2464"],
            rim: "rgba(150,140,240,.3)",
            rib: 0.1,
            lights: 0.45,
            ember: 0.1,
          };
      const o = outline(sp, cx, 0, h + 30, true, r);
      shade(x, sp, lk, o.p, cx, -sp.tipH, h + 30, sp.B * 2.5 + 4);
      lights(x, sp, lk, cx, 0, h + 30, r, true, false);
      x.restore();
      if (tall && sp.tipH)
        blink.push({
          x: cx,
          y: y - sp.tipH,
          c: "#EEF2FF",
          a: 0.9,
          ph: r() * TAU,
          f: 0.5 + r(),
        });
    }
  }
  // the mass the spires stand on: domes, blocks and stacks, packed tight, windows in rows
  x.fillStyle = "#211B52";
  for (let k = 0, n = Math.round(W / 9); k < n; k++) {
    const bx = r() * W,
      bw = 6 + r() * 22,
      bh = 8 + r() * 26;
    x.beginPath();
    x.ellipse(bx, base + 4, bw, bh, 0, Math.PI, TAU);
    x.fill();
  }
  const mg = x.createLinearGradient(0, base, 0, FH);
  mg.addColorStop(0, "#1E1849");
  mg.addColorStop(1, "#2A2160");
  x.fillStyle = mg;
  x.fillRect(0, base + 2, W, FH - base);
  massLights(x, r, W, base - 6, FH, 1);
  // haze over the whole strip, thickest at the foot, and a glow along the horizon
  const hz = x.createLinearGradient(0, 0, 0, FH);
  hz.addColorStop(0, "rgba(70,56,150,0)");
  hz.addColorStop(0.6, "rgba(70,56,150,.10)");
  hz.addColorStop(1, "rgba(84,66,170,.32)");
  x.fillStyle = hz;
  x.fillRect(0, 0, W, FH);
  return { c, base, blink };
}
// windows of the far mass: rows of tiny lights, the odd ember far down
function massLights(x, r, W, y0, y1, k) {
  x.save();
  x.globalCompositeOperation = "lighter";
  for (let n = Math.round(((W * (y1 - y0)) / 260) * k), i = 0; i < n; i++) {
    const lx = r() * W,
      ly = y0 + r() * (y1 - y0),
      deep = (ly - y0) / (y1 - y0),
      ember = deep > 0.4 && r() < 0.07;
    x.globalAlpha = (0.18 + r() * 0.5) * (ember ? 0.8 : 1);
    x.fillStyle = ember
      ? EMBER[(r() * 3) | 0]
      : LIGHT[(r() * LIGHT.length) | 0];
    const run = r() < 0.35 ? 2 + ((r() * 5) | 0) : 1;
    for (let j = 0; j < run; j++) x.fillRect(lx + j * 2.4, ly, 1, 1);
  }
  x.restore();
}
// below the horizon: the far city's mass, a tile that repeats downward (stacks of lit structure in the haze)
export function farTile(W, P, dpr, seed) {
  const [c, x] = canvas(W, P, dpr),
    r = rng(seed);
  x.fillStyle = "#231C58";
  x.fillRect(0, 0, W, P);
  // structures: tall narrow stacks and broad blocks, darker the nearer; each drawn twice when it crosses the seam
  for (let pass = 0; pass < 3; pass++) {
    const col = ["#2A2266", "#1D184A", "#151238"][pass];
    for (let k = 0, n = Math.round(W / [14, 22, 40][pass]); k < n; k++) {
      const bx = r() * W,
        bw = 3 + r() * [10, 18, 30][pass],
        by = r() * P,
        bh = 20 + r() * 120;
      [0, -P, P].forEach((off) => {
        const y = by + off;
        if (y > P || y + bh < 0) return;
        x.fillStyle = col;
        x.fillRect(bx - bw / 2, y, bw, bh);
        x.fillStyle = "rgba(170,170,255,.10)";
        x.fillRect(bx - bw / 2, y, bw, 0.8);
        x.fillStyle = "rgba(0,0,0,.18)";
        for (let yy = y + 3; yy < y + bh; yy += 3)
          x.fillRect(bx - bw / 2, yy, bw, 0.8);
      });
    }
  }
  const r2 = rng(seed + 1);
  [0, -P, P].forEach((off) => {
    x.save();
    x.translate(0, off);
    massLights(x, rng(seed + 2), W, 0, P, 1.6);
    x.restore();
  });
  void r2;
  return c;
}

/* ---------- the dark machine shapes framing the screen's edges (a tile that repeats downward) ---------- */
export function frameTile(side, w, P, dpr, seed) {
  const [c, x] = canvas(w, P, dpr),
    r = rng(seed),
    k = TAU / P;
  const edge = side < 0 ? 0 : w;
  // the inner boundary: lobes and bulges, periodic in P
  const hs = Array.from({ length: 5 }, (_, i) => [
    1 + i + ((r() * 2) | 0),
    r() * TAU,
    (0.08 + r() * 0.12) / (1 + i * 0.5),
  ]);
  const inner = (y) =>
    w *
    (0.42 + hs.reduce((s, [m, q, a]) => s + Math.sin(y * k * m + q) * a, 0));
  const P2 = new Path2D();
  P2.moveTo(edge, -2);
  for (let y = -2; y <= P + 2; y += 2) {
    const d = inner(y);
    P2.lineTo(side < 0 ? d : w - d, y);
  }
  P2.lineTo(edge, P + 2);
  P2.closePath();
  // claws reaching inward
  for (let i = 0; i < 4; i++) {
    const y = r() * P,
      d = inner(y),
      len = w * (0.25 + r() * 0.5),
      dir = side < 0 ? 1 : -1,
      bx = side < 0 ? d - 4 : w - d + 4;
    [0, -P, P].forEach((off) => {
      P2.moveTo(bx, y + off - 7);
      P2.quadraticCurveTo(
        bx + dir * len * 0.7,
        y + off - 4,
        bx + dir * len,
        y + off + len * 0.5,
      );
      P2.quadraticCurveTo(bx + dir * len * 0.4, y + off + 2, bx, y + off + 9);
      P2.closePath();
    });
  }
  x.fillStyle = "rgba(120,110,230,.34)";
  x.fill(P2);
  x.save();
  x.clip(P2);
  x.translate(side < 0 ? -1.4 : 1.4, 0.8);
  const g = x.createLinearGradient(edge, 0, w - edge, 0);
  g.addColorStop(0, "#020208");
  g.addColorStop(0.7, "#05041A");
  g.addColorStop(1, "#0A0826");
  x.fillStyle = g;
  x.fill(P2);
  x.translate(side < 0 ? 1.4 : -1.4, -0.8);
  // ribs: curved bands like a carapace, each with a faint lit lip
  for (let y = r() * 30; y < P; y += 22 + r() * 30) {
    [0, -P, P].forEach((off) => {
      const yy = y + off,
        d = inner(yy);
      x.strokeStyle = "rgba(0,0,0,.6)";
      x.lineWidth = 2.5;
      x.beginPath();
      x.moveTo(edge, yy - 10);
      x.quadraticCurveTo(
        (side < 0 ? d : w - d) * 0.6 + edge * 0.4,
        yy + 6,
        side < 0 ? d + 2 : w - d - 2,
        yy + 2,
      );
      x.stroke();
      x.strokeStyle = "rgba(140,130,240,.12)";
      x.lineWidth = 0.8;
      x.beginPath();
      x.moveTo(edge, yy - 12);
      x.quadraticCurveTo(
        (side < 0 ? d : w - d) * 0.6 + edge * 0.4,
        yy + 4,
        side < 0 ? d + 2 : w - d - 2,
        yy,
      );
      x.stroke();
    });
  }
  // tubes winding down through it
  for (let t = 0; t < 3; t++) {
    const m = 1 + ((r() * 3) | 0),
      q = r() * TAU,
      base = w * (0.12 + t * 0.1),
      amp = w * (0.05 + r() * 0.08),
      tw = 2 + r() * 3;
    const tube = new Path2D();
    for (let y = -4; y <= P + 4; y += 4) {
      const xx = base + Math.sin(y * k * m + q) * amp;
      const X = side < 0 ? xx : w - xx;
      if (y < 0) tube.moveTo(X, y);
      else tube.lineTo(X, y);
    }
    x.strokeStyle = "#030210";
    x.lineWidth = tw + 1.5;
    x.stroke(tube);
    x.strokeStyle = "rgba(150,140,255,.16)";
    x.lineWidth = 0.8;
    x.save();
    x.translate(side < 0 ? -tw * 0.3 : tw * 0.3, 0);
    x.stroke(tube);
    x.restore();
  }
  x.restore();
  // a few faint lights deep in it
  const glow = [];
  for (let i = 0; i < 7; i++) {
    const y = r() * P,
      d = inner(y) * (0.3 + r() * 0.5);
    glow.push([side < 0 ? d : w - d, y]);
  }
  x.globalCompositeOperation = "lighter";
  glow.forEach(([gx, gy]) => {
    x.fillStyle = "rgba(150,170,255,.10)";
    x.beginPath();
    x.arc(gx, gy, 3, 0, TAU);
    x.fill();
    x.fillStyle = "rgba(220,228,255,.7)";
    x.fillRect(gx, gy, 1, 1);
  });
  x.globalCompositeOperation = "source-over";
  return c;
}

/* ---------- Neo's sight: the same shapes as gold light (edges and every lit detail burn, the rest is black) ---------- */
export function goldify(src, strength = 1) {
  const w = src.width,
    h = src.height,
    out = document.createElement("canvas");
  out.width = w;
  out.height = h;
  try {
    const sx = src.getContext("2d", { willReadFrequently: true }),
      d = sx.getImageData(0, 0, w, h).data;
    const o = out.getContext("2d"),
      img = o.createImageData(w, h),
      p = img.data;
    for (let y = 1; y < h - 1; y++)
      for (let x = 1; x < w - 1; x++) {
        const i = (y * w + x) * 4,
          a = d[i + 3];
        if (
          !a &&
          !d[i + 7] &&
          !d[i - 1] &&
          !d[i + w * 4 + 3] &&
          !d[i - w * 4 + 3]
        )
          continue;
        const edge =
          (Math.abs(d[i + 7] - d[i - 1]) +
            Math.abs(d[i + w * 4 + 3] - d[i - w * 4 + 3])) /
          255;
        const lum =
          ((d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255) * (a / 255);
        const v =
          Math.min(1, edge * 1.15 + Math.max(0, lum - 0.09) * 2.6) * strength;
        if (v < 0.04) continue;
        p[i] = 255;
        p[i + 1] = 150 + 95 * v;
        p[i + 2] = 40 + 170 * v * v;
        p[i + 3] = Math.min(255, v * 300);
      }
    o.putImageData(img, 0, 0);
    // the burn: a soft halo under the lines
    const g = document.createElement("canvas");
    g.width = w;
    g.height = h;
    const gx = g.getContext("2d");
    gx.filter = `blur(${Math.max(2, w / 400 + 2)}px)`;
    gx.globalAlpha = 0.9;
    gx.drawImage(out, 0, 0);
    gx.filter = "none";
    gx.globalCompositeOperation = "lighter";
    gx.globalAlpha = 1;
    gx.drawImage(out, 0, 0);
    return g;
  } catch (e) {
    return out;
  }
}
