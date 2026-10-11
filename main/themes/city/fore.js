/* 01 MACHINE CITY, the depth of the view (sky.js draws these in its order): what makes it the film's shot of Neo on
   the platform, looking out over the city.
     glowFor(tower)   a soft blue-white bloom round a spire, drawn behind it, so the city seems lit from within
     horizon()        the bright core of light behind the far city, and mist rising off the deep city below
     embers()         a few red machine lights glowing down in the deep city
     cables()         the corrugated cable masses that frame the view, coming in from the top corners: dark hoses with
                      ribs, a cold rim of light on the side facing the city, red indicator lights on the right
     platform()       the grated round platform under your feet at the top of the page, its far rim lit
   Everything static is drawn once into sprites at build time (fore.build); the per-frame cost is a handful of
   drawImage calls and gradients. */
const TAU = Math.PI * 2;
const mk = (w, h, dpr) => {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w * dpr));
  c.height = Math.max(1, Math.round(h * dpr));
  const x = c.getContext("2d");
  x.scale(dpr, dpr);
  return [c, x];
};
const rng = (s) => () => {
  s ^= s << 13;
  s ^= s >>> 17;
  s ^= s << 5;
  return (s >>> 0) / 4294967296;
};

/* ---------- a spire's glow ---------- */
export function glowFor(tw, dpr) {
  const pad = 46,
    w = tw.W + pad * 2,
    h = tw.T + tw.H + pad * 2;
  const [c, x] = mk(w, h, Math.min(1, dpr));
  x.filter = "blur(14px)";
  x.drawImage(tw.cap, pad, pad, tw.W, tw.T + tw.H);
  x.filter = "none";
  x.globalCompositeOperation = "source-in";
  const g = x.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, "rgba(220,228,255,.95)");
  g.addColorStop(0.5, "rgba(150,165,255,.7)");
  g.addColorStop(1, "rgba(110,110,240,.3)");
  x.fillStyle = g;
  x.fillRect(0, 0, w, h);
  return { c, pad, w, h };
}

/* ---------- the cable masses ---------- */
const bez = (p, t) => {
  const u = 1 - t;
  return [
    u * u * u * p[0][0] +
      3 * u * u * t * p[1][0] +
      3 * u * t * t * p[2][0] +
      t * t * t * p[3][0],
    u * u * u * p[0][1] +
      3 * u * u * t * p[1][1] +
      3 * u * t * t * p[2][1] +
      t * t * t * p[3][1],
  ];
};
function hose(x, p, th, lightX) {
  // the body: dark, a little lighter down its middle
  const path = () => {
    x.beginPath();
    x.moveTo(...p[0]);
    x.bezierCurveTo(...p[1], ...p[2], ...p[3]);
  };
  x.lineCap = "round";
  x.strokeStyle = "#050412";
  x.lineWidth = th;
  path();
  x.stroke();
  x.strokeStyle = "#0D0B26";
  x.lineWidth = th * 0.62;
  path();
  x.stroke();
  // the ribs: a ring every so often across the hose, lit on the side facing the city
  const N = 220;
  let acc = 0,
    prev = bez(p, 0),
    ring = 0;
  for (let i = 1; i <= N; i++) {
    const t = i / N,
      q = bez(p, t),
      dx = q[0] - prev[0],
      dy = q[1] - prev[1],
      L = Math.hypot(dx, dy);
    acc += L;
    if (acc >= th * 0.34) {
      acc = 0;
      const nx = -dy / (L || 1),
        ny = dx / (L || 1),
        side = Math.sign((lightX - q[0]) * nx) || 1;
      const a = [q[0] - nx * th * 0.5, q[1] - ny * th * 0.5],
        b = [q[0] + nx * th * 0.5, q[1] + ny * th * 0.5];
      x.strokeStyle = "rgba(0,0,0,.75)";
      x.lineWidth = Math.max(2, th * 0.09);
      x.beginPath();
      x.moveTo(...a);
      x.lineTo(...b);
      x.stroke();
      x.strokeStyle = "rgba(40,36,96,.9)";
      x.lineWidth = Math.max(1, th * 0.04);
      x.beginPath();
      x.moveTo(a[0] + (dx / L) * 2, a[1] + (dy / L) * 2);
      x.lineTo(b[0] + (dx / L) * 2, b[1] + (dy / L) * 2);
      x.stroke();
      // the glint where the ring turns toward the light: faint, and not on every ring
      if (ring++ % 3) {
        prev = q;
        continue;
      }
      const gx = q[0] + nx * side * th * 0.38,
        gy = q[1] + ny * side * th * 0.38,
        g = x.createRadialGradient(gx, gy, 0, gx, gy, th * 0.22);
      g.addColorStop(0, "rgba(170,185,255,.22)");
      g.addColorStop(1, "rgba(150,165,255,0)");
      x.fillStyle = g;
      x.fillRect(gx - th * 0.25, gy - th * 0.25, th * 0.5, th * 0.5);
    }
    prev = q;
  }
  // the rim: cold storm light along the edge facing the city
  x.save();
  x.globalCompositeOperation = "lighter";
  const m = bez(p, 0.5),
    m2 = bez(p, 0.52),
    nx = -(m2[1] - m[1]),
    ny = m2[0] - m[0],
    nl = Math.hypot(nx, ny) || 1,
    side = Math.sign((lightX - m[0]) * nx) || 1;
  x.translate((nx / nl) * side * th * 0.42, (ny / nl) * side * th * 0.42);
  x.strokeStyle = "rgba(140,155,255,.3)";
  x.lineWidth = th * 0.14;
  path();
  x.stroke();
  x.strokeStyle = "rgba(215,224,255,.32)";
  x.lineWidth = th * 0.035;
  path();
  x.stroke();
  x.restore();
}
function cableSide(W, H, side, dpr, sc, seed) {
  const r = rng(seed),
    w = W * 0.36,
    h = H * 1.25,
    [c, x] = mk(w, h, dpr),
    out = side < 0 ? 0 : w,
    lightX = side < 0 ? w * 1.6 : -w * 0.6;
  const n = 5;
  for (let k = 0; k < n; k++) {
    const th = (38 + r() * 70) * sc,
      inX = out + side * -(w * (0.25 + r() * 0.75)),
      ox = out + side * (th * 0.6);
    // from off the top, curving in toward the middle, and back out at the side lower down
    const p = [
      [inX + side * r() * 60, -th],
      [inX - side * w * (0.15 + r() * 0.35), h * (0.12 + r() * 0.2)],
      [ox - side * w * (0.05 + r() * 0.25), h * (0.45 + r() * 0.3)],
      [ox, h * (0.7 + r() * 0.3)],
    ];
    hose(x, p, th, lightX, r);
  }
  // red indicator lights on the machine at the right, as in the film
  const lights = [];
  if (side > 0)
    for (let k = 0; k < 9; k++)
      lights.push([
        w * (0.25 + r() * 0.55),
        h * (0.08 + r() * 0.45),
        1.6 + r() * 2.2,
        r() * TAU,
      ]);
  return { c, w, h, side, lights };
}

/* ---------- the platform under your feet ---------- */
function platform(W, H, dpr, sc) {
  const pw = Math.min(W * 0.62, 900 * sc),
    ph = pw * 0.2,
    w = pw + 40,
    h = ph + 80,
    [c, x] = mk(w, h, dpr),
    cx = w / 2,
    cy = 30 + ph / 2;
  // the underside's shadow, the deck, the grate, the lit far rim
  x.fillStyle = "rgba(0,0,0,.55)";
  x.beginPath();
  x.ellipse(cx, cy + 18, pw / 2 + 6, ph / 2 + 10, 0, 0, TAU);
  x.fill();
  const g = x.createLinearGradient(0, cy - ph / 2, 0, cy + ph / 2);
  g.addColorStop(0, "#2A2766");
  g.addColorStop(0.4, "#141235");
  g.addColorStop(1, "#07061A");
  x.fillStyle = g;
  x.beginPath();
  x.ellipse(cx, cy, pw / 2, ph / 2, 0, 0, TAU);
  x.fill();
  x.save();
  x.beginPath();
  x.ellipse(cx, cy, pw / 2 - 6, ph / 2 - 3, 0, 0, TAU);
  x.clip();
  x.strokeStyle = "rgba(150,165,255,.16)";
  x.lineWidth = 1;
  for (let k = 1; k < 9; k++) {
    x.beginPath();
    x.ellipse(cx, cy, ((pw / 2) * k) / 9, ((ph / 2) * k) / 9, 0, 0, TAU);
    x.stroke();
  }
  for (let a = 0; a < 48; a++) {
    const t = (a / 48) * TAU;
    x.beginPath();
    x.moveTo(cx, cy);
    x.lineTo(cx + (Math.cos(t) * pw) / 2, cy + (Math.sin(t) * ph) / 2);
    x.stroke();
  }
  x.restore();
  x.lineWidth = 3;
  const rim = x.createLinearGradient(0, cy - ph / 2, 0, cy + ph / 2);
  rim.addColorStop(0, "rgba(210,220,255,.85)");
  rim.addColorStop(0.5, "rgba(140,155,255,.3)");
  rim.addColorStop(1, "rgba(40,36,96,.2)");
  x.strokeStyle = rim;
  x.beginPath();
  x.ellipse(cx, cy, pw / 2, ph / 2, 0, 0, TAU);
  x.stroke();
  x.fillStyle = "#0A0920";
  x.fillRect(cx - pw / 2, cy, pw, 0); // nothing; the lip below
  x.beginPath();
  x.ellipse(cx, cy + 10, pw / 2, ph / 2, 0, 0, Math.PI);
  x.lineTo(cx - pw / 2, cy);
  x.ellipse(cx, cy, pw / 2, ph / 2, 0, Math.PI, 0, true);
  x.closePath();
  x.fillStyle = "#0B0A22";
  x.fill();
  return { c, w, h };
}

export function build(W, H, dpr, sc, narrow) {
  return {
    left: cableSide(W, H, -1, dpr, sc * (narrow ? 0.6 : 1), 4211),
    right: cableSide(W, H, 1, dpr, sc * (narrow ? 0.6 : 1), 9377),
    plat: platform(W, H, dpr, sc),
    embers: Array.from({ length: narrow ? 6 : 11 }, (_, i) => ({
      x: ((i + 0.5) / (narrow ? 6 : 11)) * W + (((i * 37) % 60) - 30),
      y: 0.15 + ((i * 53) % 85) / 100,
      r: 70 + ((i * 37) % 110),
      ph: i * 1.7,
    })),
  };
}

// the bright core behind the far city and mist off the deep city (after the sky, before the far city)
export function horizon(ctx, W, H, horizonY, fl) {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const core = ctx.createRadialGradient(
    W * 0.5,
    horizonY - 40,
    0,
    W * 0.5,
    horizonY - 40,
    W * 0.62,
  );
  core.addColorStop(0, `rgba(200,212,255,${(0.34 + fl * 0.25).toFixed(3)})`);
  core.addColorStop(0.25, `rgba(140,150,255,${(0.18 + fl * 0.15).toFixed(3)})`);
  core.addColorStop(0.6, "rgba(90,80,210,.06)");
  core.addColorStop(1, "rgba(80,60,200,0)");
  ctx.fillStyle = core;
  ctx.fillRect(0, horizonY - W * 0.62, W, W * 1.1);
  ctx.restore();
}
export function mist(ctx, W, H, t) {
  const g = ctx.createLinearGradient(0, H * 0.55, 0, H);
  g.addColorStop(0, "rgba(70,64,170,0)");
  g.addColorStop(
    0.6,
    `rgba(84,76,190,${(0.16 + 0.03 * Math.sin(t * 0.4)).toFixed(3)})`,
  );
  g.addColorStop(1, "rgba(96,88,205,.3)");
  ctx.fillStyle = g;
  ctx.fillRect(0, H * 0.55, W, H * 0.45);
}
// red machine lights deep in the city (move with the deep layer)
export function embers(ctx, F, W, H, yOf, t) {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  F.embers.forEach((e) => {
    const y = yOf(e.y),
      a = 0.32 + 0.18 * Math.sin(t * 0.8 + e.ph);
    if (y < -e.r || y > H + e.r) return;
    const g = ctx.createRadialGradient(e.x, y, 0, e.x, y, e.r);
    g.addColorStop(0, `rgba(255,120,70,${a.toFixed(3)})`);
    g.addColorStop(0.3, `rgba(220,60,40,${(a * 0.5).toFixed(3)})`);
    g.addColorStop(1, "rgba(160,30,20,0)");
    ctx.fillStyle = g;
    ctx.fillRect(e.x - e.r, y - e.r, e.r * 2, e.r * 2);
  });
  ctx.restore();
}
// shafts of light falling through the city from the storm's breaks, and the edges of the view falling into dark
export function shafts(ctx, W, H, t, fl) {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  [
    [0.32, 0.07, -0.18],
    [0.58, 0.05, 0.12],
    [0.78, 0.09, -0.08],
  ].forEach(([fx, w, lean], i) => {
    const x = W * fx + Math.sin(t * 0.1 + i) * 20,
      a = 0.05 + 0.03 * Math.sin(t * 0.3 + i * 2) + fl * 0.12;
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, `rgba(190,200,255,${a.toFixed(3)})`);
    g.addColorStop(0.7, `rgba(150,160,255,${(a * 0.5).toFixed(3)})`);
    g.addColorStop(1, "rgba(120,120,240,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x - W * w * 0.3, 0);
    ctx.lineTo(x + W * w * 0.3, 0);
    ctx.lineTo(x + W * w + W * lean, H);
    ctx.lineTo(x - W * w + W * lean, H);
    ctx.fill();
  });
  ctx.restore();
  const v = ctx.createRadialGradient(
    W / 2,
    H * 0.45,
    Math.min(W, H) * 0.35,
    W / 2,
    H * 0.5,
    Math.hypot(W, H) * 0.62,
  );
  v.addColorStop(0, "rgba(3,2,12,0)");
  v.addColorStop(1, "rgba(3,2,12,.55)");
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
}
// the cable masses and the platform (last, in front of the spires); s is the scroll
export function front(ctx, F, W, H, s, t, fl) {
  const k = 0.9; // the nearest thing: it leaves fastest as you go down
  const y = -s * k;
  if (y + F.left.h > 0) {
    ctx.drawImage(F.left.c, 0, y, F.left.w, F.left.h);
    ctx.drawImage(F.right.c, W - F.right.w, y, F.right.w, F.right.h);
    // the right machine's red lights, blinking out of step
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    F.right.lights.forEach(([lx, ly, rr, ph]) => {
      const on = Math.sin(t * 1.3 + ph) > -0.2 ? 1 : 0.25,
        x = W - F.right.w + lx,
        yy = y + ly;
      const g = ctx.createRadialGradient(x, yy, 0, x, yy, rr * 5);
      g.addColorStop(0, `rgba(255,90,60,${(0.95 * on).toFixed(2)})`);
      g.addColorStop(0.25, `rgba(255,50,30,${(0.4 * on).toFixed(2)})`);
      g.addColorStop(1, "rgba(200,20,10,0)");
      ctx.fillStyle = g;
      ctx.fillRect(x - rr * 5, yy - rr * 5, rr * 10, rr * 10);
    });
    if (fl > 0.05) {
      // the strike lights the cables' rims
      ctx.globalAlpha = Math.min(1, fl * 0.6);
      ctx.filter = "brightness(2.2)";
      ctx.drawImage(F.left.c, 0, y, F.left.w, F.left.h);
      ctx.drawImage(F.right.c, W - F.right.w, y, F.right.w, F.right.h);
      ctx.filter = "none";
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }
  // the platform, at the foot of the first screen
  const py = H - F.plat.h * 0.62 - s * 1.1;
  if (py < H)
    ctx.drawImage(F.plat.c, (W - F.plat.w) / 2, py, F.plat.w, F.plat.h);
}
