/* THE MATRIX, AS THE LAST CITY HAS IT. Green code doesn't leak into the real world, so every intrusion becomes
   something a city underground would do:
     glitch       a power flicker: a lamp, a readout or a whole panel browns out, buzzes and comes back
     crack        a structural crack in a steel plate, dust trickling out of it (clicking it still opens it)
     impossible   a sparking conduit loop: brass conduit bent into an impossible triangle, current racing round it
     wrong place  a plate from another bay bolted on where it doesn't belong, hazard tape round it, flickering
     swaps        a tremor: the machines digging toward the city; the ground shakes, the lamps swing, dust sifts down
     rabbit       unchanged: the one thing that follows you between worlds
   These are SKIN.fx hooks (merged in by lastcity.js once this module loads). */
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[(Math.random() * a.length) | 0];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------- glitch: a brownout ---------- */
const SMALL =
  "h3, .rec .title, .reg-lane, .tier, .kvstat > div, .ice-chip, .chips button, .card .meta span, .bank-f > div, .hits li, .kb, .sec-b, .slot, .asm .l, .qa button.q, .btn, .ice-res .know, .gauge, .lc-lamp";
const BIG = ".panel, .card, .lat, .qa, .rec.ckpt";
export async function brownout(api) {
  const big = Math.random() < 0.3;
  const el = pick(
    big
      ? api.onScreen(BIG, 160, Infinity, true)
      : api.onScreen(SMALL, 20, 340 * 160),
  );
  if (!el) return;
  const r = el.getBoundingClientRect();
  // the nearest lamp goes with it
  const lamp = [...document.querySelectorAll(".lc-lamp")]
    .map((l) => [l, l.getBoundingClientRect()])
    .filter(([, b]) => b.bottom > 0 && b.top < innerHeight)
    .sort(
      (a, b) =>
        Math.hypot(a[1].left - r.left, a[1].top - r.top) -
        Math.hypot(b[1].left - r.left, b[1].top - r.top),
    )[0];
  if (lamp && !lamp[0].classList.contains("flick")) {
    lamp[0].classList.add("flick");
    setTimeout(() => lamp[0].classList.remove("flick"), 1150);
  }
  if (el.classList.contains("lc-lamp")) {
    await wait(1150);
    return;
  }
  const o = document.createElement("div");
  o.className = "lc-brown" + (big ? " big" : "");
  o.setAttribute("aria-hidden", "true");
  Object.assign(o.style, {
    width: r.width + "px",
    height: r.height + "px",
    borderRadius: getComputedStyle(el).borderRadius,
  });
  api.over(o, r);
  await wait(big ? 1300 : 950);
  o.remove();
}

/* ---------- crack: a fracture in a steel plate, dust trickling out ---------- */
export function crackArt(S) {
  const f = (v) => v.toFixed(1),
    c = S / 2;
  // the main fracture runs across, jagged, a little off the middle; branches split off it
  const pts = [];
  const a0 = rand(-0.5, 0.5),
    dx = Math.cos(a0),
    dy = Math.sin(a0);
  for (let k = -6; k <= 6; k++) {
    const t = (k / 6) * (S / 2 - 8);
    pts.push([
      c + dx * t - dy * rand(-9, 9) * (1 - Math.abs(k) / 7),
      c + dy * t + dx * rand(-9, 9) * (1 - Math.abs(k) / 7),
    ]);
  }
  // the gap: widest in the middle, closing at both ends
  const wid = (k) =>
    Math.max(0.4, 5.5 * (1 - Math.abs(k - 6) / 6.3) + rand(-0.8, 0.8));
  const nx = -dy,
    ny = dx;
  const upper = pts.map((p, k) => [
    p[0] + (nx * wid(k)) / 2,
    p[1] + (ny * wid(k)) / 2,
  ]);
  const lower = pts
    .map((p, k) => [p[0] - (nx * wid(k)) / 2, p[1] - (ny * wid(k)) / 2])
    .reverse();
  const gap = [...upper, ...lower]
    .map((p) => f(p[0]) + "," + f(p[1]))
    .join(" ");
  const lit = "M" + upper.map((p) => f(p[0]) + " " + f(p[1])).join("L");
  const dk =
    "M" +
    lower
      .slice()
      .reverse()
      .map((p) => f(p[0] - nx * 0.9) + " " + f(p[1] - ny * 0.9))
      .join("L");
  let branches = "";
  for (let b = 0; b < 7; b++) {
    const k = 2 + ((Math.random() * 9) | 0),
      p = pts[k],
      ang =
        Math.atan2(dy, dx) + (Math.random() < 0.5 ? 1 : -1) * rand(0.5, 1.2),
      len = rand(14, S * 0.3);
    let d = `M${f(p[0])} ${f(p[1])}`,
      x = p[0],
      y = p[1];
    for (let j = 1; j <= 3; j++) {
      x += (Math.cos(ang + rand(-0.4, 0.4)) * len) / 3;
      y += (Math.sin(ang + rand(-0.4, 0.4)) * len) / 3;
      d += `L${f(x)} ${f(y)}`;
    }
    branches += `<path d="${d}" stroke="rgba(0,0,0,.85)" stroke-width="${f(rand(0.7, 1.4))}"/><path d="${d}" stroke="rgba(255,220,170,.12)" stroke-width=".6" transform="translate(-.6 -.6)"/>`;
  }
  // flakes of paint lifted at the edges, rust bleeding out along it
  let flakes = "";
  for (let k = 0; k < 9; k++) {
    const p = pick(pts),
      x = p[0] + rand(-10, 10),
      y = p[1] + rand(-10, 10),
      s = rand(2, 5);
    flakes += `<polygon points="${f(x)},${f(y)} ${f(x + s)},${f(y + rand(-1, 2))} ${f(x + rand(0, s))},${f(y + s)}" fill="rgba(${Math.random() < 0.5 ? "190,150,100" : "40,30,22"},.55)"/>`;
  }
  const bottom = pts.reduce((m, p) => (p[1] > m[1] ? p : m), pts[0]); // the dust trickles from the lowest point of the gap
  const sid = "lcr" + ((Math.random() * 1e9) | 0);
  return (
    `<svg width="${S}" height="${S}" viewBox="0 0 ${S} ${S}" aria-hidden="true"><defs><filter id="${sid}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3"/></filter></defs>
      <path d="${"M" + pts.map((p) => f(p[0]) + " " + f(p[1])).join("L")}" stroke="rgba(110,52,24,.5)" stroke-width="10" fill="none" filter="url(#${sid})"/>
      <g fill="none" stroke-linecap="round" stroke-linejoin="round">${branches}</g>
      <polygon points="${gap}" fill="#020101"/>
      <path d="${lit}" fill="none" stroke="rgba(255,214,160,.45)" stroke-width="1"/>
      <path d="${dk}" fill="none" stroke="rgba(0,0,0,.9)" stroke-width="1.4"/>${flakes}</svg>` +
    `<span class="lc-trickle" style="left:${f(bottom[0])}px;top:${f(bottom[1])}px">${"<i></i>".repeat(9)}</span>`
  );
}

/* ---------- impossible: a sparking conduit loop ---------- */
export const tribar = {
  faces: ["#5A4630", "#7C6140", "#3A2D1F"],
  lane: "#1A130C",
  edge: "#D9A24A",
  loop: "#EEF6FF",
  glow: "rgba(190,220,255,.95)",
};
export function tribarExtra({ P, N }) {
  // sparks spitting from the three joints, and a drip of them falling off the lowest
  const corners = [
    [1, 1],
    [N - 2, 1],
    [1, N - 2],
  ].map(([a, b]) => P(a, b));
  return (
    corners
      .map(
        ([x, y], i) =>
          `<g class="lc-spark" style="animation-delay:-${(i * 0.37).toFixed(2)}s" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">` +
          Array.from({ length: 7 }, (_, k) => {
            const a = (k / 7) * Math.PI * 2 + rand(-0.3, 0.3),
              l = rand(6, 16);
            return `<path d="M0 0L${(Math.cos(a) * l).toFixed(1)} ${(Math.sin(a) * l).toFixed(1)}"/>`;
          }).join("") +
          '<circle r="3.2"/></g>',
      )
      .join("") +
    `<g class="lc-drip" transform="translate(${corners[0][0].toFixed(1)} ${corners[0][1].toFixed(1)})">${[0, 1, 2, 3].map((k) => `<circle r="1.4" style="animation-delay:${(k * 0.32).toFixed(2)}s"/>`).join("")}</g>`
  );
}

/* ---------- the wrong place: a plate from another bay, bolted on where it shouldn't be ---------- */
export function strip(box) {
  box.classList.add("lc-strip");
  box.insertAdjacentHTML(
    "beforeend",
    '<i class="lc-tape" aria-hidden="true"></i>',
  );
}

/* ---------- swaps: a tremor ---------- */
let shaking = false;
export async function tremor(strength = 1) {
  if (shaking) return;
  shaking = true;
  const root = document.documentElement;
  root.classList.add("lc-quake");
  // dust sifts down from above
  const fall = document.createElement("div");
  fall.className = "lc-sift";
  fall.setAttribute("aria-hidden", "true");
  fall.innerHTML =
    Array.from(
      { length: reduce ? 0 : 28 },
      () =>
        `<i style="left:${rand(2, 98).toFixed(1)}%;animation-delay:${rand(0, 0.9).toFixed(2)}s;animation-duration:${rand(1.4, 2.6).toFixed(2)}s;--s:${rand(0.6, 1.6).toFixed(2)}"></i>`,
    ).join("") +
    Array.from(
      { length: reduce ? 0 : 5 },
      () =>
        `<b style="left:${rand(5, 95).toFixed(1)}%;animation-delay:${rand(0, 0.6).toFixed(2)}s"></b>`,
    ).join("");
  document.body.appendChild(fall);
  const m = document.querySelector("main");
  if (!reduce && m && m.animate) {
    const k = 7 * strength;
    m.animate(
      [
        { transform: "none" },
        { transform: `translate(${-k}px,${k * 0.5}px)` },
        { transform: `translate(${k * 0.8}px,${-k * 0.3}px)` },
        { transform: `translate(${-k * 0.5}px,${k * 0.4}px)` },
        { transform: `translate(${k * 0.3}px,${-k * 0.2}px)` },
        { transform: `translate(${-k * 0.15}px,0)` },
        { transform: "none" },
      ],
      { duration: 720, easing: "ease-out" },
    );
  }
  await wait(reduce ? 600 : 2800);
  fall.remove();
  root.classList.remove("lc-quake");
  shaking = false;
}
function glimpse(mask) {
  mask.classList.add("lc-glimpse");
  tremor(1);
}

export const hooks = {
  glitch: (api) => brownout(api),
  crackArt,
  tribar,
  tribarExtra,
  strip,
  glimpse,
  tremor,
};
