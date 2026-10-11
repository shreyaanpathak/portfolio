/* THE THINGS IN THE CORRIDOR: the components that need more than CSS to become code. Each is drawn crisp at device
   resolution and animates only while it's on screen (one shared ticker, paused in a hidden tab):
     photos     each project photo converted into green glyph art, with streams running through it
     cistern    a cloud of glyphs in depth; the waterline a sheet of code running away like the corridor floor;
                the level 3 chains single streams hanging into the dark
     graph      the DiskANN graph hangs in a corridor of code; a bright head races along each hop
     phone      a desk phone drawn in code, its rings rippling out through the glyphs
   and some post-processing of the page's own DOM: the bus's traces and the chips' die wiring become glyph streams,
   the SIMD ALUs pour two streams into one, FAQ answers decode out of the rain, the scroll packet is a glyph. */
const R3 = window.R3,
  GL = R3.GL,
  reduce = R3.reduce;
const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)];
const dpr = () => Math.min(devicePixelRatio || 1, 2);
const rand = (a, b) => a + Math.random() * (b - a);
const glyphs = (n) =>
  Array.from({ length: n }, () => GL[(Math.random() * 64) | 0]).join("");
const NS = "http://www.w3.org/2000/svg";

/* ---------- one ticker for every canvas: fn(dt, now) at its own rate while its element is on screen ---------- */
const jobs = new Set();
const seen = new IntersectionObserver(
  (es) =>
    es.forEach((e) => {
      e.target._r3on = e.isIntersecting;
    }),
  { rootMargin: "80px" },
);
function every(el, fps, fn) {
  const j = { el, fps, fn, last: 0 };
  seen.observe(el);
  jobs.add(j);
  return j;
}
(function tick(now) {
  requestAnimationFrame(tick);
  if (document.hidden || reduce) return;
  const room = document.getElementById("architect");
  if (room && !room.hidden) return;
  jobs.forEach((j) => {
    if (!j.el._r3on || now - j.last < 1000 / j.fps - 2) return;
    const dt = Math.min(0.1, (now - (j.last || now)) / 1000);
    j.last = now;
    try {
      j.fn(dt, now);
    } catch (e) {
      jobs.delete(j);
      console.error("room303: a scene failed", e);
    }
  });
})(performance.now());
// a canvas sized to its box at device resolution: returns the context, or null while it has no size
function fit(cv, w, h) {
  const k = dpr();
  if (!w || !h) return null;
  if (cv.width !== Math.round(w * k) || cv.height !== Math.round(h * k)) {
    cv.width = Math.round(w * k);
    cv.height = Math.round(h * k);
  }
  const c = cv.getContext("2d");
  c.setTransform(k, 0, 0, k, 0, 0);
  return c;
}

/* ---------- project photos as glyph art ---------- */
const ART = [
  [0.2, 0.2],
  [0.3, 0.34],
  [0.4, 0.48],
  [0.5, 0.62],
  [0.6, 0.76],
  [0.7, 0.88, 1],
  [0.85, 0.96, 2.5],
  [1, 1, 4.5],
];
const artSheets = {};
export function photo(img) {
  if (img._r3) return;
  img._r3 = true;
  const media = img.closest(".media");
  if (!media) return;
  const cv = document.createElement("canvas");
  cv.className = "r3-art";
  cv.setAttribute("aria-hidden", "true");
  media.appendChild(cv);
  const a = {
    img,
    cv,
    media,
    base: document.createElement("canvas"),
    q: null,
    cols: 0,
    rows: 0,
    cell: 7,
    heads: [],
  };
  if (!draw(a)) return cv.remove();
  media.classList.add("r3-coded");
  let reT = 0;
  new ResizeObserver(() => {
    clearTimeout(reT);
    reT = setTimeout(() => draw(a), 160);
  }).observe(media);
  if (!reduce) every(media, 14, (dt) => rain(a, dt));
}
// the photo, sampled into one luminance per cell, contrast stretched, then drawn as glyphs once (the base)
function draw(a) {
  const r = a.media.getBoundingClientRect(),
    W = r.width,
    H = r.height;
  const c = fit(a.cv, W, H);
  if (!c) return true;
  const cell = (a.cell = W < 420 ? 6 : 7),
    cols = (a.cols = Math.ceil(W / cell)),
    rows = (a.rows = Math.ceil(H / cell));
  const sm = document.createElement("canvas");
  sm.width = cols;
  sm.height = rows;
  const sc = sm.getContext("2d", { willReadFrequently: true }),
    iw = a.img.naturalWidth,
    ih = a.img.naturalHeight,
    s = Math.max(W / iw, H / ih);
  sc.drawImage(
    a.img,
    (iw - W / s) / 2,
    (ih - H / s) / 2,
    W / s,
    H / s,
    0,
    0,
    cols,
    rows,
  );
  let d;
  try {
    d = sc.getImageData(0, 0, cols, rows).data;
  } catch {
    return false;
  } // not CORS-clean: keep the photo
  const lum = new Float32Array(cols * rows);
  for (let i = 0; i < lum.length; i++)
    lum[i] =
      (0.2126 * d[i * 4] + 0.7152 * d[i * 4 + 1] + 0.0722 * d[i * 4 + 2]) / 255;
  const sorted = [...lum].sort((x, y) => x - y),
    lo = sorted[(lum.length * 0.04) | 0],
    hi = sorted[(lum.length * 0.97) | 0];
  a.q = lum.map((v) =>
    Math.pow(Math.max(0, Math.min(1, (v - lo) / Math.max(0.05, hi - lo))), 0.9),
  );
  const key = cell + ":" + dpr();
  const sh = (artSheets[key] = artSheets[key] || R3.sheet(cell, ART));
  a.sheet = sh;
  a.g = new Uint8Array(cols * rows).map(() => Math.random() * 64);
  fit(a.base, W, H);
  const b = a.base.getContext("2d");
  b.clearRect(0, 0, W, H);
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const i = y * cols + x;
      R3.put(
        b,
        sh,
        a.g[i],
        Math.min(7, (a.q[i] * 7.6) | 0),
        x * cell,
        y * cell,
        cell,
      );
    }
  a.heads = Array.from({ length: Math.max(4, (cols / 7) | 0) }, () => ({
    x: (Math.random() * cols) | 0,
    y: Math.random() * rows,
    v: rand(7, 16),
    len: rand(6, 16) | 0,
  }));
  a.W = W;
  a.H = H;
  c.clearRect(0, 0, W, H);
  c.drawImage(a.base, 0, 0, W, H);
  return true;
}
// streams run down through the picture; where they pass, the code brightens
function rain(a, dt) {
  if (!a.q) return;
  const c = a.cv.getContext("2d"),
    { cols, rows, cell, sheet } = a;
  c.clearRect(0, 0, a.W, a.H);
  c.drawImage(a.base, 0, 0, a.W, a.H);
  c.globalCompositeOperation = "lighter";
  a.heads.forEach((h) => {
    h.y += h.v * dt;
    if (h.y - h.len > rows) {
      h.y = -rand(0, 20);
      h.x = (Math.random() * cols) | 0;
      h.v = rand(7, 16);
    }
    for (let k = 0; k < h.len; k++) {
      const y = Math.floor(h.y) - k;
      if (y < 0 || y >= rows) continue;
      const i = y * cols + h.x,
        q = a.q[i];
      R3.put(
        c,
        sheet,
        (a.g[i] + k * 5) & 63,
        k ? Math.min(6, 2 + ((q * 4) | 0) - (k > 4 ? 1 : 0)) : 7,
        h.x * cell,
        y * cell,
        cell,
      );
    }
  });
  c.globalCompositeOperation = "source-over";
}

/* ---------- the cistern: a cloud of glyphs, the waterline a sheet of code, chains as single streams ---------- */
function cistern() {
  const ice = $("#ice");
  if (!ice) return;
  const cv = document.createElement("canvas");
  cv.className = "r3-ice";
  cv.setAttribute("aria-hidden", "true");
  ice.insertBefore(cv, ice.firstChild.nextSibling);
  const CI = R3.site.content.cistern,
    chains = CI.l3,
    XS = [445, 505, 565];
  // the cloud: points in the basin, denser in the levels, each at a depth
  const BANDS = [
    [160, 385, 160, 840, 420],
    [400, 500, 325, 685, 150],
    [512, 700, 415, 595, 110],
  ];
  const cloud = BANDS.flatMap(([y0, y1, x0, x1, n]) =>
    Array.from({ length: n }, () => ({
      x: rand(x0, x1),
      y: rand(y0, y1),
      z: Math.random(),
      g: (Math.random() * 64) | 0,
      r: rand(0.2, 1.4),
    })),
  );
  const chips = () =>
    $$("#ice .ice-chip").map((b) => [
      parseFloat(b.style.left) * 10,
      parseFloat(b.style.top) * 7.2,
    ]);
  let sheet = null,
    key = "",
    S = 1,
    t = 0,
    clusters = [];
  const sheetFor = (cell) => {
    const k = cell + ":" + dpr();
    if (k !== key) {
      key = k;
      sheet = R3.sheet(cell, [
        [0.3, 0.22],
        [0.45, 0.4],
        [0.6, 0.62, 1],
        [0.8, 0.9, 2.5],
        [1, 1, 5],
      ]);
    }
    return sheet;
  };
  const SHEETS = {};
  const small = (n) =>
    SHEETS[n + ":" + dpr()] ||
    (SHEETS[n + ":" + dpr()] = R3.sheet(n, [
      [0.3, 0.22],
      [0.45, 0.4],
      [0.6, 0.62, 1],
      [0.8, 0.9, 2.5],
      [1, 1, 5],
    ]));
  function frame(dt) {
    const r = ice.getBoundingClientRect();
    const c = fit(cv, r.width, r.height);
    if (!c) return;
    S = r.width / 1000;
    t += dt;
    if (!clusters.length)
      clusters = chips().flatMap(([x, y]) =>
        Array.from({ length: 14 }, () => ({
          x: x + rand(-34, 34),
          y: y + rand(-10, 10),
          z: Math.random() * 0.5,
          g: (Math.random() * 64) | 0,
        })),
      );
    c.fillStyle = "#000";
    c.fillRect(0, 0, r.width, r.height);
    const P = (x, y) => [x * S, y * S];
    // the waterline: rows recede from the near edge (y 166) to the horizon (y 104); streams run away from you
    const sh9 = small(Math.max(4, (11 * S) | 0));
    for (let z = 1, row = 0; z < 7.5; z *= 1.16, row++) {
      const y = 104 + 62 / z,
        size = 11 / z,
        n = 84,
        a = Math.max(0.25, 1 - z / 9);
      for (let i = 0; i < n; i++) {
        const xw = (i / (n - 1) - 0.5) * 900,
          x = 500 + xw / z;
        const ph = (t * (3 + ((i * 37) % 7)) + i * 13.7) % 34,
          lit =
            Math.abs(ph - row) < 0.8
              ? 3
              : Math.abs(ph - row - 1.5) < 1.6
                ? 2
                : (i * 7 + row) % 5
                  ? 0
                  : 1;
        c.globalAlpha = a;
        R3.put(
          c,
          sh9,
          (i * 11 + row * 7 + ((t * 2) | 0) * (i % 3)) & 63,
          lit,
          (x - size / 2) * S,
          (y - size / 2) * S,
          size * S,
        );
      }
    }
    c.globalAlpha = 1;
    // the cloud, slowly turning, so it reads in depth
    const th = Math.sin(t * 0.16) * 0.16,
      cs = Math.cos(th),
      sn = Math.sin(th);
    const sh = sheetFor(Math.max(5, (9 * S) | 0));
    cloud.forEach((p) => {
      const x = 500 + (p.x - 500) * cs + (p.z - 0.5) * 380 * sn,
        size = (7 + (1 - p.z) * 5) * S;
      if (((t * p.r * 3) | 0) % 9 === 0 && Math.random() < 0.2)
        p.g = (Math.random() * 64) | 0;
      c.globalAlpha = 0.35 + (1 - p.z) * 0.65;
      R3.put(
        c,
        sh,
        p.g,
        p.z < 0.25 ? 1 : 0,
        ...P(x, p.y).map((v) => v - size / 2),
        size,
      );
    });
    // the skills are bright clusters
    c.globalCompositeOperation = "lighter";
    clusters.forEach((p) => {
      const x = 500 + (p.x - 500) * cs + (p.z - 0.25) * 200 * sn,
        size = 8 * S;
      c.globalAlpha = 0.5 + 0.3 * Math.sin(t * 2 + p.g);
      R3.put(
        c,
        sh,
        (p.g + ((t * 3) | 0)) & 63,
        2,
        x * S - size / 2,
        p.y * S - size / 2,
        size,
      );
    });
    c.globalAlpha = 1;
    // the hangers from the surface down to the level 1 blocks, and the level 3 chains: single streams into the dark
    const streams = [];
    const w1 = (756 - 250) / 5;
    for (let b = 0; b < 5; b++)
      [0.28, 0.72].forEach((f) =>
        streams.push([250 + b * w1 + w1 * f, 108, 196, b * 2 + f]),
      );
    chains.forEach((ch, b) => {
      if (ch.length)
        streams.push([XS[b], 553, 592 + (ch.length - 1) * 48 + 30, 20 + b]);
    });
    const st = sheetFor(Math.max(5, (9 * S) | 0)),
      step = 10;
    streams.forEach(([x, y0, y1, seed]) => {
      const n = Math.floor((y1 - y0) / step),
        head = (t * (7 + (seed % 5)) + seed * 11) % (n + 12);
      for (let k = 0; k < n; k++) {
        const d = head - k,
          l = d >= 0 && d < 1 ? 4 : d > 0 && d < 7 ? 3 : 1;
        R3.put(
          c,
          st,
          (k * 7 + seed * 3 + ((t * 4) | 0) * (l > 2)) & 63,
          l,
          x * S - 4.5 * S,
          (y0 + k * step) * S,
          9 * S,
        );
      }
    });
    c.globalCompositeOperation = "source-over";
    c.font = `${Math.max(9, 12 * S)}px "JetBrains Mono", monospace`;
    c.fillStyle = "rgba(134,214,160,.6)";
    c.textBaseline = "alphabetic";
    c.fillText("surface: every lookup starts here", 24 * S, 92 * S);
  }
  if (reduce) {
    frame(0);
    new ResizeObserver(() => frame(0)).observe(ice);
  } else every(ice, 24, frame);
}

/* ---------- the DiskANN graph hangs in a corridor of code ---------- */
function graph() {
  const host = $("#graph");
  if (!host) return;
  const cv = document.createElement("canvas");
  cv.className = "r3-graph";
  cv.setAttribute("aria-hidden", "true");
  host.prepend(cv);
  let t = 0,
    sh = null;
  function frame(dt) {
    const r = host.getBoundingClientRect(),
      c = fit(cv, r.width, r.height);
    if (!c) return;
    t += dt;
    c.clearRect(0, 0, r.width, r.height);
    const W = r.width,
      H = r.height,
      vx = W / 2,
      vy = H * 0.4;
    if (!sh)
      sh = R3.sheet(10, [
        [0.3, 0.2],
        [0.45, 0.36],
        [0.65, 0.6, 1.5],
        [1, 0.9, 4],
      ]);
    // floor and ceiling rows receding to the vanishing point, glyphs sliding toward it
    for (const dir of [1, -1]) {
      for (let z = 1; z < 9; z *= 1.17) {
        const y = vy + (dir * (H * 0.58)) / z,
          size = 13 / z,
          n = Math.ceil(W / z / size / 1.2),
          a = Math.max(0.12, 0.55 - z * 0.05);
        for (let i = 0; i < n; i++) {
          const x = vx + ((i / (n - 1) - 0.5) * W * 1.15) / z,
            lit = (i * 13 + ((t * 5) | 0)) % 23 === 0 ? 3 : 0;
          c.globalAlpha = a;
          R3.put(
            c,
            sh,
            (i * 7 + ((z * 10) | 0)) & 63,
            lit || (i % 4 ? 0 : 1),
            x - size / 2,
            y - size / 2,
            size,
          );
        }
      }
    }
    c.globalAlpha = 1;
  }
  if (reduce) {
    frame(0);
    new ResizeObserver(() => frame(0)).observe(host);
  } else every(host, 10, frame);
  // a bright head races along each hop as it's drawn
  const layer = $("#hopLayer");
  if (!layer) return;
  new MutationObserver((ms) =>
    ms.forEach((m) =>
      m.addedNodes.forEach((n) => {
        if (!(n instanceof SVGPathElement) || reduce) return;
        n.id = n.id || "r3hop" + ((Math.random() * 1e9) | 0);
        const head = document.createElementNS(NS, "circle");
        head.setAttribute("r", "6");
        head.setAttribute("class", "r3-hophead");
        head.innerHTML = `<animateMotion dur=".62s" begin="indefinite" fill="freeze" calcMode="spline" keyPoints="0;1" keyTimes="0;1" keySplines=".25 .6 .35 1"><mpath href="#${n.id}"/></animateMotion>`;
        layer.appendChild(head);
        head.firstChild.beginElement();
        setTimeout(() => head.remove(), 1100);
      }),
    ),
  ).observe(layer, { childList: true });
}

/* ---------- the phone, drawn in code, ringing ---------- */
// The canvas is larger than the button, so the rings can ripple out through the glyphs around it.
function phone() {
  const btn = $("#phone"),
    cv = btn && btn.querySelector(".r3-phone");
  if (!cv) return;
  let t = 0,
    answeredAt = -9,
    was = false;
  const mask = document.createElement("canvas"),
    mc = mask.getContext("2d", { willReadFrequently: true });
  // a desk phone, the kind in a hotel room: a domed body, the dial with its finger holes, the handset on its cradle
  // (or lifted off it, the coiled cord stretched); frame 100 x 100, the phone in the middle 64
  function shape(N, up, shake) {
    mask.width = mask.height = N;
    mc.clearRect(0, 0, N, N);
    const u = N / 100;
    mc.save();
    mc.scale(u, u);
    mc.translate(18, 18);
    mc.scale(0.64, 0.64);
    mc.fillStyle = mc.strokeStyle = "#fff";
    mc.lineCap = mc.lineJoin = "round";
    mc.beginPath();
    mc.moveTo(10, 90);
    mc.lineTo(90, 90);
    mc.quadraticCurveTo(84, 54, 70, 50);
    mc.lineTo(30, 50);
    mc.quadraticCurveTo(16, 54, 10, 90);
    mc.fill();
    mc.globalCompositeOperation = "destination-out";
    mc.beginPath();
    mc.arc(50, 71, 14, 0, 7);
    mc.fill();
    mc.globalCompositeOperation = "source-over";
    mc.beginPath();
    mc.arc(50, 71, 14, 0, 7);
    mc.lineWidth = 3;
    mc.stroke();
    mc.beginPath();
    mc.arc(50, 71, 5, 0, 7);
    mc.fill();
    for (let k = 0; k < 9; k++) {
      const a = -2.2 + k * 0.55;
      mc.beginPath();
      mc.arc(50 + Math.cos(a) * 9.5, 71 + Math.sin(a) * 9.5, 1.7, 0, 7);
      mc.fill();
    }
    mc.fillRect(26, 40, 8, 12);
    mc.fillRect(66, 40, 8, 12); // the cradle
    mc.save();
    if (up) {
      mc.translate(30, 2);
      mc.rotate(-0.5);
      mc.translate(-50, -34);
    } else mc.translate(shake, -Math.abs(shake) * 0.7);
    mc.lineWidth = 9;
    mc.beginPath();
    mc.moveTo(14, 38);
    mc.quadraticCurveTo(50, 22, 86, 38);
    mc.stroke();
    mc.beginPath();
    mc.ellipse(13, 42, 11, 8, -0.2, 0, 7);
    mc.ellipse(87, 42, 11, 8, 0.2, 0, 7);
    mc.fill();
    mc.restore();
    // the coiled cord, from the handset's end to the side of the body
    mc.lineWidth = 2.2;
    mc.beginPath();
    const [x0, y0] = up ? [-4, 30] : [6, 48],
      [x1, y1] = [12, 82];
    for (let k = 0; k <= 24; k++) {
      const f = k / 24,
        x = x0 + (x1 - x0) * f + Math.sin(f * 26) * 3,
        y = y0 + (y1 - y0) * f;
      if (k) mc.lineTo(x, y);
      else mc.moveTo(x, y);
    }
    mc.stroke();
    mc.restore();
    return mc.getImageData(0, 0, N, N).data;
  }
  let sheet = null,
    key = "";
  function frame(dt) {
    const r = cv.getBoundingClientRect(),
      c = fit(cv, r.width, r.height);
    if (!c) return;
    t += dt;
    const up = btn.classList.contains("answered");
    if (up && !was) {
      answeredAt = t;
      if (R3.bg) R3.bg.light(0.9, 300).then(() => R3.bg.light(0, 1400));
    }
    was = up;
    const cell = r.width < 220 ? 5 : 6,
      n = Math.floor(r.width / cell),
      k = cell + ":" + dpr();
    if (k !== key) {
      key = k;
      sheet = R3.sheet(cell, [
        [0.3, 0.28],
        [0.45, 0.45],
        [0.6, 0.7],
        [0.78, 0.92, 1.5],
        [1, 1, 3.5],
      ]);
    }
    const ring = !up && t % 2.4 < 1.3,
      shake = ring ? Math.round(Math.sin(t * 46) * 1.6) : 0;
    const m = shape(n, up, shake),
      cx = n / 2,
      cy = n * 0.5,
      at = (x, y) =>
        x >= 0 && y >= 0 && x < n && y < n && m[(y * n + x) * 4] > 100;
    c.clearRect(0, 0, r.width, r.height);
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const inside = at(x, y),
          d = Math.hypot(x - cx, y - cy) / (n / 2);
        let l = -1;
        if (inside) {
          const edge =
            !at(x - 1, y) || !at(x + 1, y) || !at(x, y - 1) || !at(x, y + 1);
          l = edge ? 4 : 2;
          if (up && t - answeredAt < 0.9) l = 4;
        } else {
          if (!up) {
            // the rings ripple out through the glyphs while it rings
            for (let w = 0; w < 3; w++) {
              const rr = ((t * 0.55 + w * 0.33) % 1) * 1.05;
              if (rr > 0.3 && Math.abs(d - rr) < 0.028 + rr * 0.02)
                l = Math.max(l, rr < 0.7 ? 3 : 1);
            }
          }
          if (l < 0 && d < 0.95 && (x * 31 + y * 17) % 5 === 0) l = 0; // a faint mass of code around it
        }
        if (l < 0) continue;
        R3.put(
          c,
          sheet,
          (x * 7 +
            y * 13 +
            ((t * (inside ? 4 : 1.5)) | 0) * (1 + ((x + y) % 3))) &
            63,
          l,
          x * cell,
          y * cell,
          cell,
        );
      }
  }
  if (reduce) {
    frame(0);
    btn.addEventListener("click", () => setTimeout(() => frame(0), 30));
  } else every(btn, 24, frame);
}

/* ---------- the page's DOM, post-processed ---------- */
// the traces from the bus into each section: four thin streams of glyphs along each route (redrawn whenever the bus is)
function traces() {
  const deco = (svg) => {
    if (svg.querySelector(".r3-tx") || !svg.querySelector(".tr")) return;
    const sec = svg.closest("section");
    svg.querySelectorAll(".tr").forEach((p, k) => {
      p.id = `r3tr-${sec.id}-${k}`;
      let len = 0;
      try {
        len = p.getTotalLength();
      } catch {
        /* a path not laid out yet: keep the default length */
      }
      if (!len) return;
      const t = document.createElementNS(NS, "text");
      t.setAttribute("class", "r3-tx");
      t.innerHTML = `<textPath href="#${p.id}" startOffset="${(k * 2.3).toFixed(1)}">${glyphs(Math.floor(len / 7.6))}</textPath>`;
      svg.appendChild(t);
    });
  };
  $$("main > section > .traces").forEach((svg) => {
    deco(svg);
    new MutationObserver(() => deco(svg)).observe(svg, { childList: true });
  });
}
// the die: blocks filled with code, every wire a line of glyphs: the densest code on the page
function dies() {
  $$(".chip .die svg").forEach((svg, n) => {
    let out = "";
    svg.querySelectorAll(".blk").forEach((b) => {
      const x = +b.getAttribute("x"),
        y = +b.getAttribute("y"),
        w = +b.getAttribute("width"),
        h = +b.getAttribute("height");
      for (let yy = y + 2.6; yy < y + h; yy += 2.9)
        out += `<text class="r3-dg" x="${(x + 0.6).toFixed(1)}" y="${yy.toFixed(1)}">${glyphs(Math.floor(w / 2.1))}</text>`;
    });
    svg.querySelectorAll(".w").forEach((p, k) => {
      p.id = `r3w${n}-${k}`;
      out += `<text class="r3-dw"><textPath href="#r3w${n}-${k}">${glyphs(14)}</textPath></text>`;
    });
    svg.insertAdjacentHTML("beforeend", out);
  });
}
// vpaddq: two streams pour together into one brighter stream, lane by lane
function pour() {
  $$("#alus .alu").forEach((a) =>
    a.insertAdjacentHTML(
      "afterbegin",
      `<svg class="r3-pour" viewBox="0 0 100 46" preserveAspectRatio="none" aria-hidden="true">
    <path d="M22 0C24 18 44 22 50 30" pathLength="100"/><path d="M78 0C76 18 56 22 50 30" pathLength="100"/><path class="one" d="M50 30V46" pathLength="100"/></svg>`,
    ),
  );
}
// FAQ: each answer token decodes out of the rain: a flicker of code, then the word
function decode() {
  const list = $("#faqList");
  if (!list || reduce) return;
  const SYM = "0123456789=+*<>:;|/\\#%&$@";
  new MutationObserver((ms) =>
    ms.forEach((m) =>
      m.addedNodes.forEach((n) => {
        if (!(n instanceof HTMLElement) || !n.classList.contains("tk")) return;
        const word = n.textContent;
        let k = 0;
        const scramble = () => {
          if (!n.isConnected) return;
          k++;
          if (k > 3) {
            n.textContent = word;
            return;
          }
          n.textContent = [...word]
            .map((ch, i) =>
              ch === " " || i < ((k - 1) * word.length) / 3
                ? ch
                : SYM[(Math.random() * SYM.length) | 0],
            )
            .join("");
          setTimeout(scramble, 55);
        };
        scramble();
      }),
    ),
  ).observe(list, { childList: true, subtree: true });
}
// the scroll packet is the white-hot leading glyph of the bus stream: it changes as you fall
function packet() {
  const pkt = $("#busPkt");
  if (!pkt) return;
  let lastY = -99,
    raf = 0;
  const set = () => {
    raf = 0;
    if (Math.abs(scrollY - lastY) < 14) return;
    lastY = scrollY;
    pkt.dataset.g = GL[(Math.random() * 64) | 0];
  };
  set();
  addEventListener(
    "scroll",
    () => {
      if (!raf) raf = requestAnimationFrame(set);
    },
    { passive: true },
  );
}

export function mount() {
  [
    ["photos", () => R3.photos.forEach(photo)],
    ["cistern", cistern],
    ["graph", graph],
    ["phone", phone],
    ["traces", traces],
    ["dies", dies],
    ["pour", pour],
    ["decode", decode],
    ["packet", packet],
  ].forEach(([name, fn]) => {
    try {
      fn();
    } catch (e) {
      console.error("room303: " + name, e);
    }
  });
}
