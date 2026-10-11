// THE MACHINE CITY, as the blinded Neo sees it: spires of streaking gold filaments, dark at the core and outlined in
// light, rising out of a carpet of glittering points and receding into umber haze. Light runs up the filaments,
// flares bloom and fade at the towers, embers drift upward and the horizon shimmers with heat. Scrolling the page
// flies you down toward it: the camera moves forward and descends as you go deeper.
// Everything is drawn as vector strokes and small sprites every frame, so it stays sharp at any depth. It draws at
// most 30 frames a second and only while it's told to run. It works the same in a worker (city-worker.js, given an
// OffscreenCanvas) or on the page's own thread (city.js falls back to that).
const GOLD = "#FFC24A",
  HOT = "#FFF6DD",
  EMBER = "#FF8A2A";
const seeded = (s) => () => {
  s |= 0;
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const canvas = (w, h) =>
  typeof OffscreenCanvas !== "undefined"
    ? new OffscreenCanvas(w, h)
    : Object.assign(document.createElement("canvas"), { width: w, height: h });
const schedule =
  typeof requestAnimationFrame === "function"
    ? (f) => requestAnimationFrame(f)
    : (f) => setTimeout(() => f(performance.now()), 33);
const RANGE = 1700; // how deep the city goes (world units)

export function createCity(ctx, opt) {
  let W = 0,
    H = 0,
    D = 1,
    p = opt.p || 0,
    ps = p,
    run = !opt.reduce,
    alive = false,
    last = 0,
    t = 0,
    nextFlare = 1.2;
  const still = !!opt.reduce,
    rnd = seeded(2077);
  const towers = [],
    ground = [],
    embers = [],
    flares = [];
  const sprite = {};

  /* ---------- the city, built once ---------- */
  function tower(X, Z, Ht, Wt, r) {
    const tiers = 1 + ((r() * 3) | 0),
      cut1 = 0.42 + r() * 0.12,
      cut2 = 0.66 + r() * 0.1;
    const prof = (v) => {
      let w = (Wt / 2) * Math.pow(1 - v, 0.8);
      if (tiers > 1 && v > cut1) w *= 0.74;
      if (tiers > 2 && v > cut2) w *= 0.7;
      return Math.max(0, w);
    };
    const V = [
      0,
      0.08,
      0.16,
      0.24,
      0.32,
      cut1 - 0.001,
      cut1 + 0.001,
      0.5,
      0.58,
      cut2 - 0.001,
      cut2 + 0.001,
      0.76,
      0.84,
      0.9,
      0.95,
      1,
    ].sort((a, b) => a - b);
    const L = V.map((v) => [-prof(v), -v * Ht]),
      R = V.map((v) => [prof(v), -v * Ht]);
    const core = new Path2D();
    core.moveTo(L[0][0], L[0][1]);
    L.forEach((q) => core.lineTo(q[0], q[1]));
    [...R].reverse().forEach((q) => core.lineTo(q[0], q[1]));
    core.closePath();
    const edges = new Path2D();
    [L, R].forEach((side) => {
      edges.moveTo(side[0][0], side[0][1]);
      side.forEach((q) => edges.lineTo(q[0], q[1]));
    });
    const ledges = new Path2D();
    [cut1, cut2].slice(0, tiers - 1).forEach((v) => {
      ledges.moveTo(-prof(v - 0.002) * 1.08, -v * Ht);
      ledges.lineTo(prof(v - 0.002) * 1.08, -v * Ht);
    });
    const fil = new Path2D(),
      lit = new Path2D(),
      fl = [],
      m = 5 + ((r() * 7) | 0);
    for (let j = 0; j < m; j++) {
      const u = ((j + 0.5) / m) * 2 - 1,
        top = 0.5 + r() * 0.5,
        path = r() < 0.28 ? lit : fil;
      path.moveTo(u * prof(0), 0);
      for (const v of V) {
        if (v > top) break;
        path.lineTo(u * prof(v), -v * Ht);
      }
      fl.push({ u, top });
    }
    const weave = new Path2D();
    for (let v = 0.04; v < 0.88; v += 0.07 + r() * 0.05) {
      const v2 = v + 0.06;
      weave.moveTo(-prof(v), -v * Ht);
      weave.lineTo(prof(v2), -v2 * Ht);
      weave.moveTo(prof(v), -v * Ht);
      weave.lineTo(-prof(v2), -v2 * Ht);
    }
    const nodes = Array.from({ length: 5 + ((r() * 9) | 0) }, () => {
      const v = r() * 0.94;
      return { v, u: r() * 2 - 1, a: 0.35 + r() * 0.65, ph: r() * 6.28 };
    });
    return {
      X,
      Z,
      Ht,
      Wt,
      prof,
      core,
      edges,
      ledges,
      fil,
      lit,
      weave,
      fl,
      nodes,
      ph: r() * 6.28,
    };
  }
  // the heart of the city far ahead (tall, near the middle), and towers along both sides of the way in
  const specs = [];
  for (let i = 0; i < 12; i++)
    specs.push([(rnd() - 0.5) * 620, 1150 + rnd() * 520, 150 + rnd() * 230]);
  for (let i = 0; i < 22; i++)
    specs.push([
      (i % 2 ? 1 : -1) * (70 + rnd() * 300),
      280 + rnd() * 900,
      60 + rnd() * 150,
    ]);
  specs.forEach(([X, Z, Ht], i) =>
    towers.push(tower(X, Z, Ht, Ht * (0.15 + rnd() * 0.16), seeded(500 + i))),
  );
  towers.sort((a, b) => b.Z - a.Z);
  // the carpet: scattered points, and streets of points running toward the heart
  for (let k = 0; k < 760; k++)
    ground.push({
      X: (rnd() - 0.5) * 1600,
      Z: rnd() * RANGE,
      c: rnd(),
      ph: rnd() * 6.28,
      w: 0.6 + rnd() * 2.4,
    });
  for (let s = 0; s < 12; s++) {
    const X = (s - 5.5) * 40 + (rnd() - 0.5) * 12;
    for (let z = 0; z < RANGE; z += 12 + rnd() * 14)
      ground.push({
        X: X + (rnd() - 0.5) * 3,
        Z: z,
        c: 0.4 + rnd() * 0.3,
        ph: rnd() * 6.28,
        w: 0.5 + rnd(),
        st: 1,
      });
  }

  /* ---------- sprites: a spark, an ember, a flare with its cross of rays ---------- */
  function sprites() {
    const glow = (n, stops) => {
      const cv = canvas(n, n),
        c = cv.getContext("2d"),
        g = c.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
      stops.forEach(([o, col]) => g.addColorStop(o, col));
      c.fillStyle = g;
      c.fillRect(0, 0, n, n);
      return cv;
    };
    sprite.spark = glow(32, [
      [0, "rgba(255,251,239,1)"],
      [0.18, "rgba(255,226,160,.85)"],
      [0.45, "rgba(255,194,74,.25)"],
      [1, "rgba(255,194,74,0)"],
    ]);
    sprite.ember = glow(16, [
      [0, "rgba(255,200,120,1)"],
      [0.35, "rgba(255,138,42,.6)"],
      [1, "rgba(255,90,20,0)"],
    ]);
    const n = 192,
      f = glow(n, [
        [0, "rgba(255,253,245,1)"],
        [0.06, "rgba(255,240,200,.9)"],
        [0.18, "rgba(255,194,74,.32)"],
        [0.5, "rgba(255,138,42,.07)"],
        [1, "rgba(255,138,42,0)"],
      ]),
      c = f.getContext("2d");
    const ray = (len, th, a, rot) => {
      c.save();
      c.translate(n / 2, n / 2);
      c.rotate(rot);
      const g = c.createLinearGradient(-len / 2, 0, len / 2, 0);
      g.addColorStop(0, "rgba(255,246,221,0)");
      g.addColorStop(0.5, `rgba(255,246,221,${a})`);
      g.addColorStop(1, "rgba(255,246,221,0)");
      c.fillStyle = g;
      c.fillRect(-len / 2, -th / 2, len, th);
      c.restore();
    };
    ray(n, 2, 0.95, 0);
    ray(n * 0.9, 2, 0.9, Math.PI / 2);
    ray(n * 0.45, 1, 0.45, Math.PI / 4);
    ray(n * 0.45, 1, 0.45, -Math.PI / 4);
    sprite.flare = f;
  }

  /* ---------- the camera: forward and down as the page scrolls ---------- */
  const camera = () => ({
    z: ps * 260,
    h: 30 - 20 * ps,
    x: 0,
    yH: H * (0.8 - 0.17 * ps),
    F: H * 1.05,
  });

  function sky(cam) {
    const y = cam.yH / H,
      g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#040201");
    g.addColorStop(Math.max(0, y - 0.32), "#080402");
    g.addColorStop(Math.max(0, y - 0.06), "#160A03");
    g.addColorStop(y, "#2B1406");
    g.addColorStop(Math.min(1, y + 0.05), "#140803");
    g.addColorStop(1, "#090402");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // the glow over the city's heart, flattened along the horizon
    ctx.save();
    ctx.translate(W / 2, cam.yH);
    ctx.scale(1, 0.32);
    const r = W * 0.62,
      rg = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    rg.addColorStop(0, "rgba(255,160,60,.26)");
    rg.addColorStop(0.35, "rgba(200,90,30,.1)");
    rg.addColorStop(1, "rgba(120,50,15,0)");
    ctx.fillStyle = rg;
    ctx.fillRect(-r, -r, r * 2, r * 2);
    ctx.restore();
  }
  function carpet(cam) {
    const cols = [GOLD, HOT, EMBER];
    for (let c = 0; c < 3; c++) {
      ctx.fillStyle = cols[c];
      for (const g of ground) {
        const gc = g.c < 0.7 ? 0 : g.c < 0.86 ? 1 : 2;
        if (gc !== c) continue;
        let dz = (g.Z - cam.z) % RANGE;
        if (dz < 0) dz += RANGE;
        if (dz < 6) continue;
        const k = cam.F / dz,
          y = cam.yH + cam.h * k;
        if (y > H + 2) continue;
        let x = W / 2 + (g.X - cam.x) * k;
        if (x < -2 || x > W + 2) continue;
        const nearH = y - cam.yH;
        if (nearH < 40)
          x += Math.sin(t * 3.4 + y * 0.9) * 0.7 * (1 - nearH / 40); // heat over the far ground
        const tw = 0.55 + 0.45 * Math.sin(t * g.w + g.ph),
          a = Math.min(1, 260 / dz) * (g.st ? 0.75 : tw) * Math.min(1, dz / 30);
        if (a < 0.04) continue;
        const s = Math.max(0.7, Math.min(2.4, 0.3 + 90 / dz));
        ctx.globalAlpha = a;
        ctx.fillRect(Math.round(x * D) / D, Math.round(y * D) / D, s, s);
      }
    }
    ctx.globalAlpha = 1;
    // light flowing along the streets, toward the city
    ctx.globalCompositeOperation = "lighter";
    for (let s = 0; s < 18; s++) {
      const X = (((s * 7) % 12) - 5.5) * 40,
        z = (t * 70 + s * 97) % RANGE,
        dz = z;
      if (dz < 20) continue;
      const k = cam.F / dz,
        y = cam.yH + cam.h * k,
        x = W / 2 + (X - cam.x) * k,
        sz = Math.max(4, Math.min(16, 900 / dz));
      if (y > H) continue;
      ctx.globalAlpha = Math.min(1, 300 / dz) * 0.8;
      ctx.drawImage(sprite.spark, x - sz / 2, y - sz / 2, sz, sz);
    }
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
  }
  function draw(T, cam, pass) {
    const dz = T.Z - cam.z;
    if (dz < 8) return;
    const s = cam.F / dz,
      hpx = T.Ht * s,
      wpx = T.Wt * s;
    let bx = W / 2 + (T.X - cam.x) * s;
    const by = cam.yH + cam.h * s;
    if (dz > 1000) bx += Math.sin(t * 2.2 + T.ph) * 0.4; // heat shimmer on the far towers
    if (bx + wpx < -10 || bx - wpx > W + 10 || by - hpx > H) return;
    const a =
      Math.max(0, Math.min(1, (1.75 * H - hpx) / (0.65 * H))) *
      Math.max(0, Math.min(1, 1.3 - dz / 1800)) *
      Math.min(1, dz / 60);
    if (a < 0.02) return;
    if (pass === 0) {
      ctx.setTransform(D * s, 0, 0, D * s, D * bx, D * by);
      ctx.globalAlpha = Math.min(1, a * 1.15) * 0.92;
      ctx.fillStyle = "#070302";
      ctx.fill(T.core);
      ctx.strokeStyle = GOLD;
      ctx.globalAlpha = a * 0.1;
      ctx.lineWidth = 0.8 / s;
      ctx.stroke(T.weave);
      ctx.globalAlpha = a * 0.26;
      ctx.lineWidth = 0.9 / s;
      ctx.stroke(T.fil);
      ctx.globalAlpha = a * 0.55;
      ctx.strokeStyle = "#FFD98A";
      ctx.stroke(T.lit);
      ctx.globalAlpha = a * 0.16;
      ctx.strokeStyle = EMBER;
      ctx.lineWidth = 4.5 / s;
      ctx.stroke(T.edges);
      ctx.globalAlpha = a * 0.85;
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 1.15 / s;
      ctx.stroke(T.edges);
      ctx.globalAlpha = a * 0.75;
      ctx.strokeStyle = HOT;
      ctx.lineWidth = 1 / s;
      ctx.stroke(T.ledges);
      ctx.setTransform(D, 0, 0, D, 0, 0);
      // pinpoint lights on the tower, and the light at its tip
      ctx.fillStyle = HOT;
      for (const nd of T.nodes) {
        const x = bx + nd.u * T.prof(nd.v) * s,
          y = by - nd.v * T.Ht * s;
        ctx.globalAlpha = a * nd.a * (0.5 + 0.5 * Math.sin(t * 1.7 + nd.ph));
        ctx.fillRect(Math.round(x), Math.round(y), 1.4, 1.4);
      }
      ctx.globalAlpha = 1;
      return;
    }
    // pass 1, additive: light running up the filaments, and the tip
    ctx.globalAlpha = a;
    const tip = Math.max(6, Math.min(30, hpx * 0.09));
    ctx.drawImage(sprite.spark, bx - tip / 2, by - hpx - tip / 2, tip, tip);
    if (hpx < 50) return;
    for (let k = 0; k < 2; k++) {
      const f = T.fl[(k * 3 + ((T.ph * 10) | 0)) % T.fl.length],
        v = ((t * 0.09 + T.ph + k * 0.5) % 1) * f.top;
      const x = bx + f.u * T.prof(v) * s,
        y = by - v * T.Ht * s,
        sz = Math.max(5, Math.min(14, hpx * 0.03));
      ctx.globalAlpha = a * Math.sin((Math.PI * v) / f.top);
      ctx.drawImage(sprite.spark, x - sz / 2, y - sz * 1.4, sz, sz * 2.8);
    }
  }
  function bloom(cam, dt) {
    nextFlare -= dt;
    if (nextFlare <= 0) {
      nextFlare = 1.2 + Math.random() * 2.8;
      const seen = towers.filter((T) => {
        const dz = T.Z - cam.z;
        if (dz < 60) return false;
        const s = cam.F / dz,
          x = W / 2 + (T.X - cam.x) * s;
        return x > 0 && x < W && T.Ht * s > 40 && T.Ht * s < H * 1.4;
      });
      const T = seen[(Math.random() * seen.length) | 0];
      if (T) {
        const nd =
          Math.random() < 0.4
            ? { v: 1, u: 0 }
            : T.nodes[(Math.random() * T.nodes.length) | 0];
        flares.push({
          T,
          nd,
          t0: t,
          d: 1.3 + Math.random() * 1,
          size: 0.5 + Math.random() * 0.9,
        });
      }
    }
    for (let i = flares.length - 1; i >= 0; i--) {
      const f = flares[i],
        age = (t - f.t0) / f.d;
      if (age >= 1) {
        flares.splice(i, 1);
        continue;
      }
      const dz = f.T.Z - cam.z;
      if (dz < 8) continue;
      const s = cam.F / dz,
        x = W / 2 + (f.T.X - cam.x) * s + f.nd.u * f.T.prof(f.nd.v) * s,
        y = cam.yH + cam.h * s - f.nd.v * f.T.Ht * s;
      const env =
          age < 0.12 ? age / 0.12 : Math.pow(1 - (age - 0.12) / 0.88, 1.6),
        sz =
          Math.max(50, Math.min(220, f.T.Ht * s * 0.5)) *
          f.size *
          (0.6 + 0.4 * env);
      ctx.globalAlpha = env * 0.9;
      ctx.drawImage(sprite.flare, x - sz / 2, y - sz / 2, sz, sz);
    }
  }
  const ember = (init) => ({
    x: Math.random() * W,
    y: init ? Math.random() * H : H * (0.7 + Math.random() * 0.35),
    vy: -(7 + Math.random() * 20),
    vx: (Math.random() - 0.5) * 5,
    ph: Math.random() * 6.28,
    life: init ? Math.random() * 6 : 0,
    max: 5 + Math.random() * 9,
    r: 0.7 + Math.random() * 1.1,
    a: 0.35 + Math.random() * 0.55,
  });
  function drift(dt, dy) {
    while (embers.length < (W < 700 ? 22 : 44)) embers.push(ember(true));
    for (let i = embers.length - 1; i >= 0; i--) {
      const e = embers[i];
      e.life += dt;
      e.y += e.vy * dt - dy * 0.12;
      e.x += e.vx * dt + Math.sin(t * 1.3 + e.ph) * 0.2;
      if (e.life > e.max || e.y < -10) {
        embers[i] = ember(false);
        continue;
      }
      const a = Math.sin((Math.PI * e.life) / e.max) * e.a,
        sz = e.r * 7;
      ctx.globalAlpha = a;
      ctx.drawImage(sprite.ember, e.x - sz / 2, e.y - sz / 2, sz, sz);
    }
  }
  // the page reads on top of this: the city stays behind a dimmer veil down the middle, where the words are
  function veil() {
    const g = ctx.createLinearGradient(0, 0, W, 0),
      k = W < 700 ? 0.52 : 0.46;
    g.addColorStop(0, "rgba(6,3,2,.05)");
    g.addColorStop(0.2, `rgba(6,3,2,${k})`);
    g.addColorStop(0.8, `rgba(6,3,2,${k})`);
    g.addColorStop(1, "rgba(6,3,2,.05)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    const v = ctx.createLinearGradient(0, 0, 0, H);
    v.addColorStop(0, "rgba(4,2,1,.55)");
    v.addColorStop(0.25, "rgba(4,2,1,0)");
    v.addColorStop(1, "rgba(4,2,1,.2)");
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, W, H);
  }

  function render(now) {
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
    last = now;
    t += dt;
    const before = ps;
    ps = still ? p : ps + (p - ps) * Math.min(1, dt * 6);
    const cam = camera(),
      dy = (ps - before) * 4000;
    ctx.setTransform(D, 0, 0, D, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    sky(cam);
    carpet(cam);
    towers.forEach((T) => draw(T, cam, 0));
    ctx.globalCompositeOperation = "lighter";
    towers.forEach((T) => draw(T, cam, 1));
    if (!still) {
      bloom(cam, dt);
      drift(dt, dy);
    }
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    veil(cam);
  }
  // at most 30 frames a second, and only while running
  function loop(now) {
    if (!run) {
      alive = false;
      return;
    }
    schedule(loop);
    if (now - last >= 32) render(now);
  }
  function start() {
    if (alive || still) return;
    alive = true;
    last = 0;
    schedule(loop);
  }
  function size({ w, h, dpr }) {
    W = w;
    H = h;
    D = dpr;
    ctx.canvas.width = Math.round(w * dpr);
    ctx.canvas.height = Math.round(h * dpr);
    embers.length = 0;
    render(performance.now());
  }
  sprites();
  size(opt);
  if (run) start();
  return {
    message(m) {
      if (m.type === "size") size(m);
      else if (m.type === "depth") {
        if (!still) p = m.p;
      } // reduced motion: the city holds still, even when scrolled
      else if (m.type === "run") {
        run = !!m.on && !still;
        if (run) start();
      } else if (m.type === "flare") nextFlare = 0;
    },
  };
}
