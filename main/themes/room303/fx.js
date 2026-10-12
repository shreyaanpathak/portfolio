/* THE MATRIX, IN ROOM 303: the Matrix layer's effects as they look here, and this world's own three events.
     arrival   the code-vision moment: the screen floods with code, the black falls away and the code settles into
               the corridor, which rushes in and flexes once as it locks into place; leave() runs it backwards
     crack     white light breaking through the code, the way Smith breaks apart at the end of the film
     rabbit    drawn in pure white glyphs: the only white figure in a green world
     swaps     reversed: the glimpse squares show the normal clean blue site, the rendered world bleeding through
     strip     the wrong-place strip as code streams; the Penrose loop as three streams falling into each other
     bullets   a burst of bright code streaks shoots in from the side and stops in mid-air near the cursor, hangs,
               then drops
     agents    a figure of denser code walks across the far end of the corridor, behind the content; never closer
     flex      rarely, the whole corridor bulges outward in one ripple from the centre, then snaps back */
const R3 = window.R3,
  GL = R3.GL;
const rand = (a, b) => a + Math.random() * (b - a);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const smooth = (k) => {
  k = Math.max(0, Math.min(1, k));
  return k * k * (3 - 2 * k);
};
const glyphs = (n) =>
  Array.from({ length: n }, () => GL[(Math.random() * 64) | 0]).join("");
const code = () => window.MATRIX && window.MATRIX.code;
addEventListener(
  "pointermove",
  (e) => {
    R3.pointer = { x: e.clientX, y: e.clientY };
  },
  { passive: true },
);

/* ---------- a full-screen flood of code over everything: alpha(t) for the code, back(t) for the black ---------- */
function flood(ms, alpha, back) {
  const C = code(),
    cv = document.createElement("canvas");
  cv.className = "r3-flood";
  cv.setAttribute("aria-hidden", "true");
  document.body.appendChild(cv);
  const W = innerWidth,
    H = innerHeight,
    c = C.hiDPI(cv, W, H, 1.5),
    cell = 15;
  const draw = C.rainField(
    Math.ceil(W / cell),
    Math.ceil(H / cell) + 1,
    C.glyphSheet(cell),
  );
  const t0 = performance.now();
  let last = t0;
  const paint = (now) => {
    const t = now - t0,
      dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    c.clearRect(0, 0, W, H);
    const b = back(t);
    if (b > 0) {
      c.globalAlpha = b;
      c.fillStyle = "#000";
      c.fillRect(0, 0, W, H);
    }
    const a = alpha(t);
    if (a > 0) draw(c, dt, () => a);
    c.globalAlpha = 1;
  };
  paint(t0);
  const done = new Promise((res) =>
    (function f(now) {
      paint(now);
      if (now - t0 < ms) requestAnimationFrame(f);
      else res();
    })(t0),
  );
  return { cv, done: Promise.race([done, wait(ms + 600)]) };
}
export async function arrival(api) {
  if (!code()) return api.codeGrid();
  const f = flood(
    2100,
    (t) => 1 - smooth((t - 1150) / 900),
    (t) => 1 - smooth((t - 380) / 1050),
  );
  api.uncover();
  let bg = null;
  R3.ready.then((b) => {
    bg = b;
    if (b) {
      b.gain(0);
      b.travel(-9, 0, 2000, [0, 0]);
      setTimeout(() => b.gain(1), 300);
    }
  });
  await f.done;
  f.cv.remove();
  if (bg && !bg.flat) bg.flex(0.035);
}
export async function leave() {
  const bg = R3.bg;
  if (R3.reduce || !code()) return;
  if (bg) {
    bg.travel(0, 7, 1150);
    bg.light(1.2, 900);
    if (!bg.flat) bg.flex(0.05);
  }
  const f = flood(
    1150,
    (t) => smooth(t / 420),
    (t) => smooth((t - 450) / 600),
  );
  await f.done; // the page goes; the flood stays over it
}

/* ---------- the crack: white light breaking through the code ---------- */
export function crackArt(S) {
  const id = "r3c" + ((Math.random() * 1e9) | 0),
    cx = S / 2 + rand(-5, 5),
    cy = S / 2 + rand(-5, 5),
    n = 8 + ((Math.random() * 4) | 0),
    f = (v) => v.toFixed(1);
  let cracks = "",
    beams = "",
    bits = "";
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rand(-0.28, 0.28),
      L = S * rand(0.3, 0.56),
      segs = 4 + ((Math.random() * 3) | 0);
    let x = cx,
      y = cy,
      d = `M${f(cx)} ${f(cy)}`;
    for (let k = 1; k <= segs; k++) {
      const r = (L * k) / segs,
        aa = a + rand(-0.22, 0.22);
      x = cx + Math.cos(aa) * r;
      y = cy + Math.sin(aa) * r;
      d += `L${f(x)} ${f(y)}`;
      if (k === 2 && Math.random() < 0.55) {
        const b = aa + rand(0.5, 0.9) * (Math.random() < 0.5 ? -1 : 1),
          bl = L * rand(0.2, 0.35);
        cracks += `M${f(x)} ${f(y)}L${f(x + Math.cos(b) * bl)} ${f(y + Math.sin(b) * bl)}`;
      }
    }
    cracks += d;
    if (i % 2 === 0) {
      // light pours out along some of the cracks, past the edge of the break
      const R = L * rand(1.4, 1.9),
        w = rand(0.05, 0.1);
      beams += `<polygon points="${f(cx)},${f(cy)} ${f(cx + Math.cos(a - w) * R)},${f(cy + Math.sin(a - w) * R)} ${f(cx + Math.cos(a + w) * R)},${f(cy + Math.sin(a + w) * R)}" fill="url(#${id}b)"/>`;
    }
  }
  for (let k = 0; k < 16; k++) {
    // the code around the break, knocked loose
    const a = rand(0, Math.PI * 2),
      r = S * rand(0.12, 0.5);
    bits += `<text x="${f(cx + Math.cos(a) * r)}" y="${f(cy + Math.sin(a) * r)}" transform="rotate(${rand(-40, 40) | 0} ${f(cx + Math.cos(a) * r)} ${f(cy + Math.sin(a) * r)})" fill-opacity="${rand(0.35, 0.9).toFixed(2)}">${GL[(Math.random() * 64) | 0]}</text>`;
  }
  return `<svg class="r3-crack" width="${S}" height="${S}" viewBox="0 0 ${S} ${S}" aria-hidden="true"><defs>
      <radialGradient id="${id}h"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".95"/><stop offset=".22" stop-color="#E9FFF0" stop-opacity=".5"/><stop offset=".6" stop-color="#3DFF7C" stop-opacity=".12"/><stop offset="1" stop-color="#3DFF7C" stop-opacity="0"/></radialGradient>
      <radialGradient id="${id}b" cx="${f(cx)}" cy="${f(cy)}" r="${f(S * 0.95)}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".75"/><stop offset="1" stop-color="#E9FFF0" stop-opacity="0"/></radialGradient>
      <filter id="${id}f" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${f(S / 45)}"/></filter></defs>
    <circle class="halo" cx="${f(cx)}" cy="${f(cy)}" r="${f(S * 0.5)}" fill="url(#${id}h)"/>
    <g class="beams">${beams}</g>
    <g class="bits" font-family='${R3.KANA}' font-size="${f(S / 13)}" fill="#3DFF7C" text-anchor="middle">${bits}</g>
    <path d="${cracks}" fill="none" stroke="#E9FFF0" stroke-width="${f(S / 26)}" stroke-linecap="round" stroke-linejoin="round" filter="url(#${id}f)"/>
    <path d="${cracks}" fill="none" stroke="#FFFFFF" stroke-width="${f(Math.max(1.2, S / 90))}" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="${f(cx)}" cy="${f(cy)}" r="${f(S * 0.05)}" fill="#FFFFFF" filter="url(#${id}f)"/><circle cx="${f(cx)}" cy="${f(cy)}" r="${f(S * 0.025)}" fill="#FFFFFF"/></svg>`;
}

/* ---------- the white rabbit, in pure white glyphs ---------- */
const RABBIT = [
  "..........#..#.",
  ".........##.##.",
  ".........##.##.",
  ".........##.##.",
  "..........####.",
  ".........######",
  "...#####.######",
  ".##############",
  "##############.",
  "##############.",
  ".############..",
  "..###....###...",
];
export async function rabbit(api) {
  const el = document.createElement("div");
  el.className = "mx-rabbit r3-rabbit";
  el.setAttribute("role", "button");
  el.setAttribute("aria-label", "The white rabbit");
  el.innerHTML = `<pre>${RABBIT.map((l) => [...l].map((ch) => (ch === "#" ? GL[(Math.random() * 64) | 0] + GL[(Math.random() * 64) | 0] : "  ")).join("")).join("\n")}</pre>`;
  if (Math.random() < 0.5) el.style.transform = "scaleX(-1)";
  api.over(el, {
    left: api.rand(16, innerWidth - 150),
    top: api.rand(90, innerHeight - 130),
  });
  el.addEventListener(
    "click",
    () => {
      el.remove();
      api.caught();
    },
    { once: true },
  );
  el.classList.add("show");
  await api.wait(1000); // a second: long enough to be sure, gone before you can point
  el.classList.remove("show");
  await api.wait(1500); // the afterimage: invisible, still clickable
  el.remove();
}

/* ---------- section swaps, reversed: the glimpse squares show the normal clean blue site ---------- */
// The bare page (page/*.css, the clean black and blue site) in a shadow root, so none of this world reaches it.
const PAGE_CSS = [
  "base",
  "nav",
  "bus",
  "hero",
  "latency",
  "simd",
  "projects",
  "cistern",
  "wal",
  "writing",
  "faq",
  "contact",
];
let plain = null;
Promise.all(
  PAGE_CSS.map((n) =>
    fetch(new URL(`../../page/${n}.css`, import.meta.url)).then((r) =>
      r.text(),
    ),
  ),
)
  .then((texts) => {
    const css =
      texts
        .join("\n")
        .replace(/:root\{/g, ":host{")
        .replace(/(^|[\s;{}])html\{[^}]*\}/g, "$1")
        .replace(/(^|[\s;{}])body\{/g, "$1.r3-body{") +
      `:host{display:block}.r3-body{position:absolute;inset:0;overflow:hidden}
       :host(.linger) main > section{animation:r3Shift .5s steps(2) infinite}
       @keyframes r3Shift{0%{transform:translate(0)}25%{transform:translate(-4px,1px) skewX(-10deg)}50%{transform:translate(5px,-1px)}75%{transform:translate(-3px,0) skewX(8deg)}}
       .phone .r3-ph{font-size:52px;line-height:1}`;
    const sh = new CSSStyleSheet();
    sh.replaceSync(css);
    plain = sh;
  })
  .catch((e) => console.error("room303: the plain page", e));
export function glimpse(mask, { truth }) {
  if (!plain || mask.shadowRoot || !truth) return;
  const sr = mask.attachShadow({ mode: "open" });
  sr.adoptedStyleSheets = [plain];
  const c = truth.cloneNode(true);
  c.removeAttribute("id");
  c.querySelectorAll("[id]").forEach((e) => e.removeAttribute("id"));
  c.querySelectorAll(".rv").forEach((e) => e.classList.add("in"));
  c.querySelectorAll(
    "canvas.r3-art, canvas.r3-ice, canvas.r3-graph, .r3-tx, .r3-dg, .r3-dw, .r3-pour, .r3-hophead",
  ).forEach((e) => e.remove());
  const ph = c.querySelector(".phone");
  if (ph)
    ph.innerHTML = '<span class="r3-ph" aria-hidden="true">&#9742;</span>';
  c.style.cssText = "position:absolute;left:0;top:0;width:100%;margin:0";
  const body = document.createElement("div");
  body.className = "r3-body";
  const main = document.createElement("main");
  main.innerHTML = '<div class="bus"></div>';
  main.append(c);
  body.append(main);
  sr.append(body);
}

/* ---------- the wrong-place strip, as code streams ---------- */
export function strip(box) {
  box.classList.add("r3-strip");
  const rain = document.createElement("div");
  rain.className = "r3-strip-rain";
  box.appendChild(rain);
}

/* ---------- the Penrose loop: three streams falling into each other forever ---------- */
export function tribarExtra({ P, N, u }) {
  const id = "r3tb" + ((Math.random() * 1e9) | 0);
  return [0.42, 1, 1.58]
    .map((o, i) => {
      const pts = [
        [o, o],
        [N - 2 * o, o],
        [o, N - 2 * o],
      ].map(([a, b]) => P(a, b));
      let per = 0;
      pts.forEach((p, k) => {
        const q = pts[(k + 1) % 3];
        per += Math.hypot(q[0] - p[0], q[1] - p[1]);
      });
      const fs = u * 0.52,
        n = Math.ceil((per * 2) / (fs * 0.82));
      return `<path id="${id}${i}" d="M${pts.map((p) => p.map((v) => v.toFixed(1)).join(" ")).join("L")}Z" fill="none"/>
      <text class="r3-tb${i === 1 ? " hot" : ""}" font-size="${fs.toFixed(1)}" font-family='${R3.KANA}'><textPath href="#${id}${i}">${glyphs(n)}<animate attributeName="startOffset" from="${(-per).toFixed(1)}" to="0" dur="${(2.6 + i * 0.7).toFixed(1)}s" repeatCount="indefinite"/></textPath></text>`;
    })
    .join("");
}

/* ---------- bullets: bright code streaks stop in mid-air near the cursor, hang, then drop ---------- */
export async function bullets() {
  if (R3.reduce || !code()) return;
  const W = innerWidth,
    H = innerHeight,
    cur = R3.pointer || { x: W * 0.58, y: H * 0.52 };
  const px = Math.max(140, Math.min(W - 140, cur.x)),
    py = Math.max(140, Math.min(H - 140, cur.y));
  const dir = px > W / 2 ? 1 : -1; // they come from the far side of the screen, toward you
  const cv = document.createElement("canvas");
  cv.className = "r3-bullets";
  cv.setAttribute("aria-hidden", "true");
  document.body.appendChild(cv);
  const c = code().hiDPI(cv, W, H, 2),
    cell = 13,
    sh = R3.sheet(cell, [
      [0.42, 0.45],
      [0.6, 0.72, 1],
      [0.82, 0.95, 3],
      [1, 1, 7],
    ]);
  const n = 5 + ((Math.random() * 3) | 0);
  const B = Array.from({ length: n }, (_, i) => {
    const stopX = px - dir * rand(60, 150),
      stopY = py + (i - (n - 1) / 2) * rand(20, 30) + rand(-8, 8);
    return {
      sx: dir > 0 ? -60 : W + 60,
      sy: stopY + rand(-90, 90),
      stopX,
      stopY,
      delay: i * rand(25, 60),
      len: 10 + ((Math.random() * 6) | 0),
      g: Array.from({ length: 16 }, () => (Math.random() * 64) | 0),
      spin: rand(-1, 1),
    };
  });
  const FLY = 430,
    HANG = 1300,
    DROP = 1050,
    t0 = performance.now();
  await new Promise((res) =>
    (function f(now) {
      const t = now - t0;
      let alive = false;
      c.clearRect(0, 0, W, H);
      B.forEach((b) => {
        const tt = t - b.delay;
        if (tt < 0) {
          alive = true;
          return;
        }
        let x,
          y,
          trail,
          a = 1,
          ring = -1;
        if (tt < FLY) {
          const k = 1 - (1 - tt / FLY) ** 4;
          x = b.sx + (b.stopX - b.sx) * k;
          y = b.sy + (b.stopY - b.sy) * k;
          trail = b.len * (1 - k * 0.45);
        } else if (tt < FLY + HANG) {
          const k = (tt - FLY) / HANG;
          x = b.stopX + Math.sin(tt * 0.06 + b.delay) * 0.5;
          y = b.stopY + Math.sin(tt * 0.003 + b.delay) * 2.5;
          trail = 1 + b.len * 0.55 * (1 - smooth(k * 2.2));
          ring = k;
        } else {
          const d = (tt - FLY - HANG) / 1000;
          x = b.stopX - dir * d * 26;
          y = b.stopY + 820 * d * d;
          trail = 1;
          a = 1 - (tt - FLY - HANG) / DROP;
        }
        if (a <= 0) return;
        alive = true;
        if (ring >= 0 && ring < 0.7) {
          // where it stopped, the air ripples
          const k = ring / 0.7;
          c.globalAlpha = (1 - k) * 0.55;
          c.strokeStyle = "#B8FFD0";
          c.lineWidth = 1;
          c.beginPath();
          c.ellipse(x, y, 5 + k * 30, 3 + k * 18, 0, 0, Math.PI * 2);
          c.stroke();
        }
        c.globalAlpha = a;
        for (let k = Math.ceil(trail) - 1; k >= 0; k--) {
          const lx = x - dir * k * 10.5,
            l = k === 0 ? 3 : k < 3 ? 2 : k < 7 ? 1 : 0;
          R3.put(
            c,
            sh,
            b.g[(k + ((t / 70) | 0) * (k ? 1 : 0)) % 16],
            l,
            lx - cell / 2,
            y - cell / 2,
            cell,
          );
        }
      });
      c.globalAlpha = 1;
      if (alive && t < 4200) requestAnimationFrame(f);
      else res();
    })(t0),
  );
  cv.remove();
}

/* ---------- agents and the flex: the corridor (or the flat code) does them ---------- */
export async function agents() {
  const bg = await R3.ready;
  if (bg && !R3.reduce) await bg.agent();
}
export async function flex() {
  const bg = await R3.ready;
  if (bg && !R3.reduce) await bg.flex();
}
