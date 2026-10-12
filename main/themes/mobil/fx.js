/* MOBIL AVE, the Matrix effects. Limbo is still made of code, but it hides it, so each intrusion is something a
   station would do:
     glitch      the tube over one panel dies: it buzzes, the panel drops into shadow (for a moment the code shows in
                 the dark), it stutters and strikes again
     crack       one tile cracks open on the wall, snapped to the real grid, black void behind it; clicking it still
                 opens the terminal (the default's behaviour)
     impossible  the Loop line: the impossible triangle drawn as a line on the map, stations on it, pulses circling
     swaps       the station repeats: you arrive at a platform you already passed, and its sign's MOBIL quietly reads
                 LIMBO (the letters slide into their new places), until it's gone again
     strip       a torn scrap of another poster pasted onto the wrong wall, like the collage
     arrival     you arrive in the dark, in code, and the station's lights strike and hide it
   The rabbit is unchanged: the one thing that follows you between worlds. */
import { tubeOver } from "./station.js";

const rand = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[(Math.random() * a.length) | 0];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const TILE = 32; // the wall's tiles, in css px (tile.webp at 512px)

/* ---------- glitch: a tube dies over one panel ---------- */
export async function glitch(api) {
  const el = pick(
    api.onScreen(
      ".panel, .card, .lat, .rec.ckpt, .ice-stage, .qa.open, .ice-res",
      160,
      Infinity,
      true,
    ),
  );
  if (!el) return api.base.glitch({ mode: "tear" });
  const r = el.getBoundingClientRect(),
    tube = tubeOver(el);
  const out = document.createElement("div");
  out.className = "mb-dead";
  out.setAttribute("aria-hidden", "true");
  Object.assign(out.style, {
    width: r.width + "px",
    height: r.height + "px",
    borderRadius: getComputedStyle(el).borderRadius,
  });
  api.over(out, r);
  // the light goes: a buzz, two stutters, then out
  const dur = 1900,
    steps = [
      0, 0.5, 0.1, 0.7, 0.2, 0.85, 0.85, 0.85, 0.3, 0.85, 0.15, 0.6, 0, 0.4, 0,
    ];
  const keys = steps.map((o, i) => ({
    opacity: o,
    offset: i / (steps.length - 1),
  }));
  out.animate(keys, {
    duration: dur,
    easing: "steps(1, end)",
    fill: "forwards",
  });
  if (tube)
    tube.animate(
      steps.map((o, i) => ({
        opacity: 1 - o * 1.05,
        offset: i / (steps.length - 1),
      })),
      { duration: dur, easing: "steps(1, end)" },
    );
  // in the dark, for a breath, you can see what it's made of
  await wait(dur * 0.4);
  const cv = document.createElement("canvas");
  cv.className = "mb-deadcode";
  cv.setAttribute("aria-hidden", "true");
  const c = api.code.hiDPI(cv, r.width, r.height, 1.5),
    sh = api.code.glyphSheet(12),
    draw = api.code.rainField(
      Math.ceil(r.width / 12),
      Math.ceil(r.height / 12),
      sh,
    );
  api.over(cv, r);
  const t0 = performance.now(),
    D = 520;
  let last = t0;
  await new Promise((res) =>
    (function frame(now) {
      const t = now - t0,
        dt = Math.min(0.05, (now - last) / 1000),
        a = Math.max(0, Math.min(1, t / 120, (D - t) / 200)) * 0.45;
      last = now;
      c.clearRect(0, 0, r.width, r.height);
      draw(c, dt, () => a);
      if (t < D) requestAnimationFrame(frame);
      else res();
    })(t0),
  );
  cv.remove();
  await wait(dur * 0.6 - D + 40);
  out.remove();
}

/* ---------- impossible: the Loop line ---------- */
export async function impossible(api) {
  const p = api.base.impossible();
  await wait(60);
  const imp = [...document.querySelectorAll(".mx-imp")].pop();
  if (imp && !imp.querySelector(".mb-loopsign"))
    imp.insertAdjacentHTML(
      "beforeend",
      '<div class="mb-loopsign"><b>Loop line</b><small>every train comes back</small></div>',
    );
  return p;
}

/* ---------- crack: one tile breaks open ---------- */
// the art: the broken tile at the centre (aligned to the grid by snap()), shards still in place round a black hole,
// hairline cracks running out across the neighbours and along the grout, the white ceramic showing at the edges
export function tileArt(S) {
  const c = S / 2,
    f = (v) => v.toFixed(1),
    h = TILE / 2 - 1.5;
  const n = 8 + ((Math.random() * 3) | 0),
    R = [];
  for (let i = 0; i < n; i++) R.push(rand(5.5, 11.5));
  const ang = Array.from(
    { length: n },
    (_, i) => (i / n) * Math.PI * 2 + rand(-0.2, 0.2),
  );
  const hole = ang.map((a, i) => [
    c + Math.cos(a) * R[i],
    c + Math.sin(a) * R[i] * 0.9,
  ]);
  let shards = "",
    cracks = "",
    lit = "";
  // shards: wedges between the hole and the tile's edge, some knocked a little out of true
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n,
      a0 = ang[i],
      a1 = ang[j];
    const edge = (a) => {
      const dx = Math.cos(a),
        dy = Math.sin(a),
        k = h / Math.max(Math.abs(dx), Math.abs(dy));
      return [c + dx * k, c + dy * k];
    };
    const q = [hole[i], edge(a0), edge(a1), hole[j]],
      dx = Math.random() < 0.35 ? rand(-1, 1) : 0,
      dy = dx ? rand(-0.6, 1.2) : 0;
    const fill =
      Math.random() < 0.4
        ? `rgba(250,255,252,${rand(0.15, 0.35).toFixed(2)})`
        : `rgba(14,40,28,${rand(0.04, 0.16).toFixed(2)})`;
    shards += `<polygon points="${q.map((p) => f(p[0] + dx) + "," + f(p[1] + dy)).join(" ")}" fill="${fill}"/>`;
    cracks += `M${f(hole[i][0])} ${f(hole[i][1])}L${f(edge(a0)[0])} ${f(edge(a0)[1])}`;
  }
  // the cracks run on into the neighbouring tiles, jagged, some turning to follow a grout line
  for (let k = 0; k < 5; k++) {
    const a = rand(0, Math.PI * 2);
    let x = c + Math.cos(a) * h,
      y = c + Math.sin(a) * h,
      d = `M${f(x)} ${f(y)}`,
      dir = a;
    for (let s = 0, L = rand(3, 6) | 0; s < L; s++) {
      dir += rand(-0.5, 0.5);
      x += Math.cos(dir) * rand(5, 11);
      y += Math.sin(dir) * rand(5, 11);
      if (x < 4 || y < 4 || x > S - 4 || y > S - 4) break;
      d += `L${f(x)} ${f(y)}`;
    }
    cracks += d;
  }
  const holeP = hole.map((p) => f(p[0]) + "," + f(p[1])).join(" ");
  // a few glyphs, very dim, down in the void
  for (let k = 0; k < 4; k++)
    lit += `<text x="${f(c + rand(-6, 4))}" y="${f(c + rand(-4, 7))}" font-size="${rand(5, 7).toFixed(1)}" fill="rgba(110,235,160,${rand(0.18, 0.4).toFixed(2)})" font-family="IBM Plex Mono, monospace">${pick(["ｱ", "ﾂ", "0", "1", "ﾓ", "ｷ", "="])}</text>`;
  return `<svg width="${S}" height="${S}" viewBox="0 0 ${S} ${S}" aria-hidden="true"><defs><radialGradient id="mbVoid"><stop offset="0" stop-color="#03120A"/><stop offset="1" stop-color="#000"/></radialGradient></defs>
    <rect x="${f(c - h)}" y="${f(c - h)}" width="${f(h * 2)}" height="${f(h * 2)}" fill="rgba(20,50,36,.06)"/>${shards}
    <path d="${cracks}" fill="none" stroke="rgba(250,255,252,.75)" stroke-width="1.3" stroke-linejoin="round" transform="translate(.5 .6)"/>
    <path d="${cracks}" fill="none" stroke="rgba(10,28,19,.82)" stroke-width=".9" stroke-linejoin="round"/>
    <polygon points="${holeP}" fill="#F4F2E6" transform="translate(.6 .9)"/><polygon points="${holeP}" fill="url(#mbVoid)"/>${lit}
    <polygon points="${holeP}" fill="none" stroke="rgba(0,0,0,.9)" stroke-width="1"/></svg>`;
}
// put the broken tile on a real tile of the wall under it
function snap(el) {
  const S =
    el.offsetWidth || parseFloat(el.querySelector("svg").getAttribute("width"));
  const cx = parseFloat(el.style.left) + S / 2,
    cy = parseFloat(el.style.top) + S / 2;
  const sec = [...document.querySelectorAll("main > section")].find((s) => {
    const r = s.getBoundingClientRect(),
      t = r.top + scrollY;
    return cy >= t && cy < t + r.height;
  });
  if (!sec) return;
  const r = sec.getBoundingClientRect(),
    ox = r.left + scrollX,
    oy = r.top + scrollY;
  const nx = ox + Math.round((cx - ox - TILE / 2) / TILE) * TILE + TILE / 2,
    ny = oy + Math.round((cy - oy - TILE / 2) / TILE) * TILE + TILE / 2;
  el.style.left = parseFloat(el.style.left) + nx - cx + "px";
  el.style.top = parseFloat(el.style.top) + ny - cy + "px";
}
export async function crack(api, first) {
  const el = await api.base.crack(first, { art: tileArt, cls: "mb-crack" });
  try {
    if (el) snap(el);
  } catch {
    /* nothing on screen to snap */
  }
  return el;
}

/* ---------- swaps: the station repeats; MOBIL reads LIMBO ---------- */
let dir = 1,
  lastY = scrollY;
addEventListener(
  "scroll",
  () => {
    const y = scrollY;
    if (y !== lastY) dir = y > lastY ? 1 : -1;
    lastY = y;
  },
  { passive: true },
);
// you arrive at a platform you already passed: given the choice, the one behind you
export function chooseSwap(cands) {
  const behind = cands.filter((s) => {
    const r = s.getBoundingClientRect();
    return dir > 0 ? r.bottom <= 0 : r.top >= innerHeight;
  });
  return behind.length && Math.random() < 0.75 ? pick(behind) : null;
}
// MOBIL -> LIMBO: the same five letters, each sliding to its new place
export function rearrange(el, word) {
  const now = el.textContent.trim();
  if (now === word) return;
  if (!el.querySelector("i"))
    el.innerHTML = [...now].map((ch) => `<i>${ch}</i>`).join("");
  const spans = [...el.querySelectorAll("i")],
    from = spans.map((s) => s.getBoundingClientRect().left);
  const used = new Set(),
    order = [...word].map((ch) => {
      const k = spans.findIndex((s, i) => !used.has(i) && s.textContent === ch);
      used.add(k);
      return k;
    });
  // put them in their new order, then play each one in from where it was
  order.forEach((k) => el.appendChild(spans[k]));
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  spans.forEach((s, i) => {
    const dx = from[i] - s.getBoundingClientRect().left;
    if (dx)
      s.animate([{ transform: `translateX(${dx}px)` }, { transform: "none" }], {
        duration: 1100,
        easing: "cubic-bezier(.65,0,.35,1)",
        delay: i * 40,
      });
  });
}
function limbo(sec, on) {
  if (!sec) return;
  const word = on ? "LIMBO" : "MOBIL";
  sec.querySelectorAll(".mb-name").forEach((el) => rearrange(el, word));
  sec.classList.toggle("mb-limbo", on);
}
export function onSwap({ wrong, phase }) {
  if (phase === "shown") limbo(wrong, true);
  if (phase === "restored") setTimeout(() => limbo(wrong, false), 50);
}
export function glimpse(mask) {
  mask.classList.add("mb-glimpse");
}

/* ---------- the wrong-place strip: a torn scrap pasted on the wrong wall ---------- */
function torn(w, h) {
  const pts = [],
    j = () => rand(0, 7),
    step = 9;
  for (let x = 0; x <= w; x += step) pts.push([x, j()]);
  for (let y = 0; y <= h; y += step) pts.push([w - j(), y]);
  for (let x = w; x >= 0; x -= step) pts.push([x, h - j()]);
  for (let y = h; y >= 0; y -= step) pts.push([j(), y]);
  return pts.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(",");
}
export function strip(box) {
  const w = parseFloat(box.style.width),
    h = parseFloat(box.style.height);
  box.classList.add("mb-scrap");
  box.style.clipPath = `polygon(${torn(w, h)})`;
  box.style.transform = `rotate(${rand(-2.4, 2.4).toFixed(2)}deg)`;
  box.insertAdjacentHTML(
    "beforeend",
    `<i class="mb-paper" aria-hidden="true"></i><i class="mb-tape" style="left:${rand(8, 30).toFixed(0)}%;transform:rotate(${rand(-14, 14).toFixed(0)}deg)"></i><i class="mb-tape" style="left:${rand(60, 82).toFixed(0)}%;transform:rotate(${rand(-14, 14).toFixed(0)}deg)"></i>`,
  );
}

/* ---------- arrival: in the dark, in code; then the lights strike ---------- */
export async function arrival(api) {
  const el = document.createElement("div");
  el.className = "mb-arrive";
  el.setAttribute("aria-hidden", "true");
  const cv = document.createElement("canvas");
  el.appendChild(cv);
  document.body.appendChild(el);
  api.uncover();
  const W = innerWidth,
    H = innerHeight,
    c = api.code.hiDPI(cv, W, H, 1),
    draw = api.code.rainField(
      Math.ceil(W / 14),
      Math.ceil(H / 14),
      api.code.glyphSheet(14),
    );
  const t0 = performance.now();
  let last = t0,
    run = true;
  (function frame(now) {
    if (!run) return;
    const t = now - t0,
      dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    c.clearRect(0, 0, W, H);
    draw(c, dt, () => Math.max(0, Math.min(1, t / 200, (900 - t) / 300)));
    requestAnimationFrame(frame);
  })(t0);
  await wait(650);
  // the tubes strike: a stutter, a second, a hold, on
  const a = el.animate(
    [
      { opacity: 1 },
      { opacity: 1, offset: 0.16 },
      { opacity: 0.4, offset: 0.2 },
      { opacity: 1, offset: 0.25 },
      { opacity: 1, offset: 0.4 },
      { opacity: 0.12, offset: 0.45 },
      { opacity: 0.8, offset: 0.5 },
      { opacity: 0.05, offset: 0.58 },
      { opacity: 0.5, offset: 0.62 },
      { opacity: 0, offset: 1 },
    ],
    { duration: 1500, easing: "linear", fill: "forwards" },
  );
  await Promise.race([a.finished.catch(() => {}), wait(1700)]);
  run = false;
  el.remove();
}
