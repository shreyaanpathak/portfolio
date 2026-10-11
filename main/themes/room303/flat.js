/* THE FLAT CODE: phones and reduced motion get this instead of the corridor. One 2D canvas of slow falling code behind
   the page, dim, drawn crisp at device resolution, at most 20 frames a second (reduced motion: drawn once, still).
   It answers the same calls as the corridor: an agent walks along the bottom, the flex is a ring of light running
   through the code, the light flares. */
const R3 = window.R3;

export function flat(cv, { still = false } = {}) {
  const c = cv.getContext("2d");
  let W = 0,
    H = 0,
    cell = 16,
    cols = 0,
    rows = 0,
    sheet = null,
    glyphs = null,
    heads = [],
    gain = 1,
    gainTo = 1,
    paused = false;
  let ring = null,
    agent = null,
    flare = 0;
  const LEVELS = [
    [0.3, 0.16],
    [0.42, 0.28],
    [0.55, 0.45],
    [0.7, 0.7, 2],
    [1, 1, 5],
  ];
  function resize() {
    const k = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth;
    H = innerHeight;
    cell = W < 600 ? 15 : 17;
    cv.width = Math.round(W * k);
    cv.height = Math.round(H * k);
    cv.style.width = W + "px";
    cv.style.height = H + "px";
    c.setTransform(k, 0, 0, k, 0, 0);
    cols = Math.ceil(W / cell);
    rows = Math.ceil(H / cell);
    sheet = R3.sheet(cell, LEVELS);
    glyphs = new Uint8Array(cols * rows).map(() => Math.random() * 64);
    heads = Array.from({ length: cols }, () => ({
      y: Math.random() * rows * 1.4 - rows * 0.3,
      v: 1.2 + Math.random() * 2.6,
      len: (6 + Math.random() * 16) | 0,
    }));
    draw(0);
  }
  function draw(dt) {
    c.clearRect(0, 0, W, H);
    c.fillStyle = "#000";
    c.fillRect(0, 0, W, H);
    const lv = new Uint8Array(cols * rows);
    heads.forEach((h, x) => {
      if (!still) {
        h.y += h.v * dt;
        if (h.y - h.len > rows) {
          h.y = -Math.random() * 12;
          h.v = 1.2 + Math.random() * 2.6;
          h.len = (6 + Math.random() * 16) | 0;
        }
      }
      for (let k = 0; k < h.len; k++) {
        const y = Math.floor(h.y) - k;
        if (y >= 0 && y < rows)
          lv[y * cols + x] = k ? (k < h.len * 0.35 ? 2 : 1) : 4;
      }
    });
    if (ring) {
      // the flex: a ring of light runs out from the centre
      const r = ring.k * Math.hypot(W, H) * 0.6,
        cx = W / 2,
        cy = H / 2;
      for (let y = 0; y < rows; y++)
        for (let x = 0; x < cols; x++) {
          const d = Math.abs(Math.hypot(x * cell - cx, y * cell - cy) - r);
          if (d < cell * 1.5)
            lv[y * cols + x] = Math.max(
              lv[y * cols + x],
              d < cell * 0.6 ? 4 : 3,
            );
        }
    }
    if (agent)
      agent.cells.forEach(([x, y]) => {
        if (x >= 0 && x < cols && y >= 0 && y < rows)
          lv[y * cols + x] = Math.max(lv[y * cols + x], 3);
      });
    c.globalAlpha = Math.min(1, gain * (1 + flare));
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < cols; x++) {
        const i = y * cols + x;
        if (!still && Math.random() < 0.004) glyphs[i] = Math.random() * 64;
        R3.put(c, sheet, glyphs[i], lv[i], x * cell, y * cell, cell);
      }
    c.globalAlpha = 1;
  }
  let last = 0,
    raf = 0;
  function loop(now) {
    raf = requestAnimationFrame(loop);
    if (paused || document.hidden) return;
    if (now - last < 1000 / 20 - 2) return;
    const dt = Math.min(0.1, (now - (last || now)) / 1000);
    last = now;
    gain += (gainTo - gain) * 0.2;
    draw(dt);
  }
  addEventListener("resize", () => {
    clearTimeout(resize.t);
    resize.t = setTimeout(resize, 150);
  });
  resize();
  if (!still) raf = requestAnimationFrame(loop);
  const tween = (ms, step) =>
    new Promise((res) => {
      const t0 = performance.now();
      (function f(now) {
        const k = Math.min(1, (now - t0) / ms);
        step(k);
        if (k < 1) requestAnimationFrame(f);
        else res();
      })(t0);
    });
  return {
    flat: true,
    el: cv,
    gain(v) {
      gainTo = v;
      if (still) {
        gain = v;
        draw(0);
      }
    },
    pause(on) {
      paused = on;
    },
    async travel(from, to, ms, fade) {
      if (fade) {
        gain = fade[0];
        gainTo = fade[1];
      }
      await tween(ms, () => {});
    },
    async light(v, ms) {
      const a = flare;
      await tween(ms, (k) => {
        flare = a + (v - a) * k;
      });
    },
    async flex() {
      if (still) return;
      ring = { k: 0 };
      await tween(1100, (k) => {
        ring.k = k;
      });
      ring = null;
    },
    // an agent: a figure of brighter code walking along the bottom of the screen
    async agent() {
      if (still) return;
      const dir = Math.random() < 0.5 ? 1 : -1,
        shape = [
          ".##.",
          ".##.",
          "####",
          "####",
          "####",
          ".##.",
          ".##.",
          "#..#",
        ],
        h = shape.length,
        base = rows - 3;
      await tween(9000, (k) => {
        const x0 = Math.round(
            dir > 0 ? -4 + (cols + 8) * k : cols + 4 - (cols + 8) * k,
          ),
          step = Math.floor(k * 40) % 2;
        const cells = [];
        shape.forEach((line, y) =>
          [...line].forEach((ch, x) => {
            if (ch === "#" && !(y === h - 1 && step && x === (dir > 0 ? 3 : 0)))
              cells.push([x0 + x, base - h + y]);
          }),
        );
        agent = { cells };
      });
      agent = null;
    },
    destroy() {
      cancelAnimationFrame(raf);
    },
  };
}
