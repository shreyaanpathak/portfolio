// THE MATRIX, SEEN IN GOLD (the Source). What each of the Matrix layer's effects becomes in this world (SKIN.fx):
//   glitch      a burn: part of the page flares white, then its edges char black and ember, like Smith's face as the
//               light burns through him; now and then it just shows its own gold code instead
//   crack       a seam of white light: the glass splits and light pours out of it. Clicking it still shows the source
//               (in gold) and, the first time, unlocks the terminal
//   impossible  the Penrose loop woven from gold filaments, with pulses circling it both ways
//   wrongPanel  a misplaced program: the strip of another section glows gold and wavers in heat haze
//   swaps       the glimpse squares are gold code with white-hot edges (the code colour is set in source.js)
// The white rabbit is left as it is: white, the one cold light in a gold world (source.css only cools its glow).
const f1 = (v) => v.toFixed(1);
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function fx() {
  window.SOURCE.fire.burn = (el) => burn(window.MATRIX.api, el);
  return {
    glitch: (api) => burn(api),
    crack: (api, first) => api.base.crack(first, { cls: "sx-crack" }),
    crackArt: seam,
    tribarExtra: weave,
    strip,
    glimpse,
  };
}

/* ---------- burn ---------- */
const SMALL =
  "h3, .rec .title, .reg-lane, .tier, .kvstat > div, .ice-chip, .chips button, .card .meta span, .bank-f > div, .hits li, .kb, .sec-b, .slot, .asm .l, .qa button.q, .btn, .ice-res .know, .gauge";
// smooth noise, 0..1, for the ragged edge of the burn
function noise(W, H, cell) {
  const gw = Math.ceil(W / cell) + 2,
    gh = Math.ceil(H / cell) + 2,
    g = Float32Array.from({ length: gw * gh }, Math.random),
    out = new Float32Array(W * H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const gx = x / cell,
        gy = y / cell,
        ix = gx | 0,
        iy = gy | 0,
        u = gx - ix,
        v = gy - iy,
        s = u * u * (3 - 2 * u),
        t = v * v * (3 - 2 * v);
      const a = g[iy * gw + ix],
        b = g[iy * gw + ix + 1],
        c = g[(iy + 1) * gw + ix],
        d = g[(iy + 1) * gw + ix + 1];
      out[y * W + x] = (a + (b - a) * s) * (1 - t) + (c + (d - c) * s) * t;
    }
  return out;
}
// the colour of burning, from the front (white-hot) back to where it has charred (red)
const FIRE = [
  [255, 250, 236],
  [255, 226, 150],
  [255, 194, 74],
  [255, 138, 42],
  [214, 70, 24],
  [120, 26, 10],
];
const fire = (u) => {
  const x = Math.max(0, Math.min(0.999, u)) * (FIRE.length - 1),
    i = x | 0,
    f = x - i,
    a = FIRE[i],
    b = FIRE[i + 1];
  return [
    a[0] + (b[0] - a[0]) * f,
    a[1] + (b[1] - a[1]) * f,
    a[2] + (b[2] - a[2]) * f,
  ];
};
export async function burn(api, target) {
  const el = target || api.pick(api.onScreen(SMALL, 24, 340 * 140));
  if (!el) return;
  if (!target && Math.random() < 0.28)
    return api.base.glitch({ el, mode: "code" });
  const r = el.getBoundingClientRect(),
    pad = 16,
    iw = Math.round(r.width),
    ih = Math.round(r.height),
    W = iw + pad * 2,
    H = ih + pad * 2;
  const cv = document.createElement("canvas");
  cv.className = "sx-burn";
  cv.setAttribute("aria-hidden", "true");
  cv.width = W;
  cv.height = H;
  cv.style.width = W + "px";
  cv.style.height = H + "px";
  const c = cv.getContext("2d");
  api.over(cv, r, pad);
  // how far each pixel is in from the element's edge (0 at the edge, 1 on its centre line), roughened by noise
  const half = Math.max(6, Math.min(iw, ih) / 2),
    n1 = noise(W, H, 11),
    n2 = noise(W, H, 4),
    field = new Float32Array(W * H),
    out = new Float32Array(W * H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x,
        e = Math.min(x - pad, pad + iw - x, y - pad, pad + ih - y);
      out[i] = e;
      field[i] = e / half + (n1[i] - 0.5) * 0.55 + (n2[i] - 0.5) * 0.18;
    }
  const img = c.createImageData(W, H),
    d = img.data,
    sparks = [];
  const T = reduce ? 600 : 1550,
    t0 = performance.now();
  await new Promise((res) =>
    (function frame(now) {
      const t = now - t0;
      const flash = Math.max(0, 1 - Math.abs(t - 70) / 150); // the white flare, peaking at 70 ms
      const front =
        0.56 * Math.pow(Math.max(0, Math.min(1, (t - 90) / 650)), 0.75); // how far in the burn has eaten
      const cool = t < 880 ? 1 : Math.max(0, 1 - (t - 880) / 640); // then it cools, and the page heals
      const band = 0.17;
      for (let i = 0; i < W * H; i++) {
        const e = out[i],
          v = field[i];
        let R = 0,
          G = 0,
          B = 0,
          A = 0;
        if (e >= 0) {
          if (v < front - band) {
            const k = Math.min(1, (front - band - v) / 0.2);
            R = 12;
            G = 4;
            B = 2;
            A = (0.62 + 0.3 * k) * cool;
          } else if (v < front) {
            const [r0, g0, b0] = fire((front - v) / band + (1 - cool) * 0.8);
            R = r0;
            G = g0;
            B = b0;
            A = cool;
          } else {
            const g =
              Math.max(0, 1 - (v - front) / 0.3) *
              0.3 *
              cool *
              (t > 120 ? 1 : 0);
            R = 255;
            G = 196;
            B = 110;
            A = g;
          }
        }
        if (flash > 0) {
          const a = flash * (e >= 0 ? 0.82 : 0.5 * Math.max(0, 1 + e / pad));
          R = R * (1 - a) + 255 * a;
          G = G * (1 - a) + 248 * a;
          B = B * (1 - a) + 232 * a;
          A = Math.max(A, a);
        }
        const j = i * 4;
        d[j] = R;
        d[j + 1] = G;
        d[j + 2] = B;
        d[j + 3] = A * 255;
      }
      c.putImageData(img, 0, 0);
      // embers thrown off the burning edge
      if (t > 140 && t < 900 && sparks.length < 34 && !reduce)
        for (let k = 0; k < 3; k++) {
          const i = (Math.random() * W * H) | 0;
          if (out[i] < 0 || Math.abs(field[i] - front) > 0.06) continue;
          sparks.push({
            x: i % W,
            y: (i / W) | 0,
            vx: (Math.random() - 0.5) * 40,
            vy: -30 - Math.random() * 50,
            t0: t,
            l: 400 + Math.random() * 500,
          });
        }
      sparks.forEach((s) => {
        const a = 1 - (t - s.t0) / s.l;
        if (a <= 0) return;
        const dt = (t - s.t0) / 1000;
        c.fillStyle = `rgba(255,${(150 + 80 * a) | 0},${(60 * a) | 0},${a.toFixed(2)})`;
        c.fillRect(s.x + s.vx * dt, s.y + s.vy * dt, 1.5, 1.5);
      });
      if (t < T) requestAnimationFrame(frame);
      else res();
    })(t0),
  );
  cv.remove();
}

/* ---------- crack: a seam of white light ---------- */
function seam(S) {
  const id = "sxc" + ((Math.random() * 1e9) | 0),
    cx = S / 2,
    cy = S / 2,
    a = Math.random() * Math.PI,
    len = S * 0.46,
    n = 10;
  const pts = Array.from({ length: n + 1 }, (_, i) => {
    const t = (i / n) * 2 - 1,
      j = i && i < n ? (Math.random() - 0.5) * S * 0.1 : 0;
    return [
      cx + Math.cos(a) * t * len - Math.sin(a) * j,
      cy + Math.sin(a) * t * len + Math.cos(a) * j,
    ];
  });
  const d = "M" + pts.map((p) => f1(p[0]) + " " + f1(p[1])).join("L");
  let br = "",
    rays = "",
    shards = "";
  for (let k = 0; k < 7; k++) {
    const p = pts[(1 + Math.random() * (n - 1)) | 0],
      b = a + (Math.random() < 0.5 ? 1 : -1) * (0.45 + Math.random() * 0.9),
      l = S * (0.07 + Math.random() * 0.15);
    br += `M${f1(p[0])} ${f1(p[1])}L${f1(p[0] + Math.cos(b) * l * 0.5 + (Math.random() - 0.5) * 3)} ${f1(p[1] + Math.sin(b) * l * 0.5 + (Math.random() - 0.5) * 3)}L${f1(p[0] + Math.cos(b) * l)} ${f1(p[1] + Math.sin(b) * l)}`;
  }
  // light pouring out on both sides of the seam
  for (let k = 0; k < 26; k++) {
    const i = (1 + Math.random() * (n - 1)) | 0,
      p = pts[i],
      s = k % 2 ? 1 : -1,
      b = a + (s * Math.PI) / 2 + (Math.random() - 0.5) * 0.8,
      l = S * (0.1 + Math.random() * 0.34);
    rays += `M${f1(p[0])} ${f1(p[1])}L${f1(p[0] + Math.cos(b) * l)} ${f1(p[1] + Math.sin(b) * l)}`;
  }
  // the glass on either side splits and lifts a little, its broken edges catching the light
  for (let i = 1; i < n - 1; i += 2) {
    const p = pts[i],
      q = pts[i + 1],
      s = i % 4 === 1 ? 1 : -1,
      ox = -Math.sin(a) * s * (3 + Math.random() * 4),
      oy = Math.cos(a) * s * (3 + Math.random() * 4);
    shards += `<polygon points="${f1(p[0])},${f1(p[1])} ${f1(q[0])},${f1(q[1])} ${f1(q[0] + ox * 2.2)},${f1(q[1] + oy * 2.2)} ${f1(p[0] + ox * 1.6)},${f1(p[1] + oy * 1.6)}" fill="rgba(10,5,2,.55)" stroke="rgba(255,226,160,.55)" stroke-width=".6"/>`;
  }
  return `<svg width="${S}" height="${S}" viewBox="0 0 ${S} ${S}" aria-hidden="true" style="overflow:visible"><defs>
      <radialGradient id="${id}g" cx="${cx}" cy="${cy}" r="${S * 0.6}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#FFF6DD" stop-opacity=".55"/><stop offset=".25" stop-color="#FFC24A" stop-opacity=".22"/><stop offset="1" stop-color="#FF8A2A" stop-opacity="0"/></radialGradient>
      <radialGradient id="${id}r" cx="${cx}" cy="${cy}" r="${S * 0.5}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#FFF6DD" stop-opacity=".95"/><stop offset=".45" stop-color="#FFC24A" stop-opacity=".4"/><stop offset="1" stop-color="#FFC24A" stop-opacity="0"/></radialGradient></defs>
    <ellipse class="sx-pour" cx="${cx}" cy="${cy}" rx="${f1(S * 0.62)}" ry="${f1(S * 0.26)}" transform="rotate(${f1((a * 180) / Math.PI)} ${cx} ${cy})" fill="url(#${id}g)"/>
    <path class="sx-rays" d="${rays}" fill="none" stroke="url(#${id}r)" stroke-width="1" stroke-linecap="round"/>${shards}
    <path d="${d}${br}" fill="none" stroke="#FFC24A" stroke-width="5" stroke-opacity=".32" stroke-linejoin="round" stroke-linecap="round"/>
    <path d="${br}" fill="none" stroke="#FFE3A2" stroke-width=".9" stroke-linecap="round"/>
    <path d="${d}" fill="none" stroke="#FFFDF6" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
}

/* ---------- the impossible loop: woven threads round both edges, with pulses circling against the main one ---------- */
function weave({ P, N }) {
  const tri = (list) =>
    "M" + list.map(([a, b]) => P(a, b).map(f1).join(" ")).join("L") + "Z";
  const outer = tri([
      [0, 0],
      [N, 0],
      [0, N],
    ]),
    inner = tri([
      [2, 2],
      [N - 4, 2],
      [2, N - 4],
    ]);
  return `<g fill="none" stroke-linecap="round"><path d="${outer}" stroke="#FFC24A" stroke-opacity=".55" stroke-width=".7"/><path d="${inner}" stroke="#FFC24A" stroke-opacity=".45" stroke-width=".7"/>
    <path class="sx-p1" d="${outer}" pathLength="300"/><path class="sx-p2" d="${inner}" pathLength="300"/></g>`;
}

/* ---------- the strip in the wrong place: gold, wavering in the heat ---------- */
function heatFilter() {
  if (document.getElementById("sxHeat")) return;
  document.body.insertAdjacentHTML(
    "beforeend",
    `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><filter id="sxHeat" x="-4%" y="-8%" width="108%" height="116%">
    <feTurbulence type="fractalNoise" baseFrequency=".006 .05" numOctaves="2" seed="7" result="n">${reduce ? "" : '<animate attributeName="baseFrequency" values=".006 .05;.0075 .062;.006 .05" dur="1.6s" repeatCount="indefinite"/>'}</feTurbulence>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="9" xChannelSelector="R" yChannelSelector="G"/></filter></svg>`,
  );
}
function strip(box) {
  heatFilter();
  box.classList.add("sx-strip");
}
function glimpse(mask) {
  mask.classList.add("sx-glimpse");
}
