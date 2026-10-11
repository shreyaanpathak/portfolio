// What his world feels like while he spreads, whichever world the page is in: rain behind everything (none in Act 2,
// thin in Act 3, heavy by Act 5, with lightning), suits lining the page margins (one more for each section he's
// taken: the crowd from the final fight in the rain), his sunglasses reflected now and then in a panel's glass,
// and an earpiece coil on the cursor.
import { suitFigure } from "./faces.js";

const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
let rain = null,
  glassT = 0,
  boltT = 0;
const suits = [];

/* ---------- rain ---------- */
export function setRain(level) {
  // 0 none, 1 thin, 2 steady, 3 heavy
  if (reduce || level <= 0) {
    if (rain) {
      rain.stop();
      rain = null;
    }
    return;
  }
  if (!rain) rain = makeRain();
  rain.level = level;
}
function makeRain() {
  const cv = document.createElement("canvas");
  cv.className = "sm-rain";
  cv.setAttribute("aria-hidden", "true");
  document.body.appendChild(cv);
  const c = cv.getContext("2d"),
    drops = [];
  let W = 0,
    H = 0,
    last = 0,
    alive = true;
  const size = () => {
    W = cv.width = innerWidth;
    H = cv.height = innerHeight;
  };
  size();
  addEventListener("resize", size);
  const R = {
    level: 1,
    stop() {
      alive = false;
      cv.classList.add("gone");
      setTimeout(() => cv.remove(), 1200);
      removeEventListener("resize", size);
    },
  };
  (function frame(t) {
    if (!alive) return;
    requestAnimationFrame(frame);
    if (t - last < 33 || document.hidden) return;
    const dt = Math.min(0.05, (t - (last || t)) / 1000);
    last = t;
    const want = [0, 70, 170, 380][R.level];
    while (drops.length < want)
      drops.push({
        x: Math.random() * W,
        y: Math.random() * H,
        v: 700 + Math.random() * 500,
        l: 10 + Math.random() * 22,
        a: 0.06 + Math.random() * 0.16,
      });
    if (drops.length > want) drops.length = want;
    c.clearRect(0, 0, W, H);
    c.lineWidth = 1;
    c.lineCap = "round";
    for (const d of drops) {
      d.y += d.v * dt;
      d.x -= d.v * dt * 0.12;
      if (d.y > H) {
        d.y = -d.l;
        d.x = Math.random() * (W + 80);
      }
      c.strokeStyle = `rgba(200,225,210,${d.a})`;
      c.beginPath();
      c.moveTo(d.x, d.y);
      c.lineTo(d.x + d.l * 0.12, d.y - d.l);
      c.stroke();
    }
  })(0);
  return R;
}

/* ---------- the suits in the margins ---------- */
const SPOTS = [
  [0.965, 150],
  [0.03, 170],
  [0.93, 132],
  [0.07, 140],
  [0.985, 120],
  [0.012, 128],
  [0.905, 160],
  [0.045, 118],
];
export function setSuits(n) {
  while (suits.length < n) {
    const k = suits.length,
      [fx, h] = SPOTS[k % SPOTS.length],
      el = document.createElement("div");
    el.className = "sm-suit";
    el.setAttribute("aria-hidden", "true");
    el.style.left = `calc(${(fx * 100).toFixed(1)}% - ${Math.round(h * 0.21)}px)`;
    el.style.height = h + "px";
    el.style.width = Math.round(h * 0.42) + "px";
    el.appendChild(suitFigure(h));
    document.body.appendChild(el);
    requestAnimationFrame(() => el.classList.add("in"));
    suits.push(el);
  }
  while (suits.length > n) {
    const el = suits.pop();
    el.remove();
  }
  return suits;
}

/* ---------- his sunglasses, reflected in a panel's glass ---------- */
const SHADES =
  '<svg viewBox="0 0 240 70" aria-hidden="true"><path d="M8 18Q60 6 104 16L108 30Q104 58 64 60Q18 60 10 34Z M232 18Q180 6 136 16L132 30Q136 58 176 60Q222 60 230 34Z" fill="#000"/><path d="M104 18Q120 12 136 18" fill="none" stroke="#000" stroke-width="5"/><path d="M22 22Q56 12 90 20L70 38Z M150 20Q184 12 218 22L198 38Z" fill="rgba(235,255,240,.5)"/></svg>';
export function reflections(on) {
  clearInterval(glassT);
  if (!on || reduce) return;
  glassT = setInterval(() => {
    if (document.hidden) return;
    const els = [
      ...document.querySelectorAll(".panel, .bank, .lat, .card, .qa.open"),
    ].filter((e) => {
      const r = e.getBoundingClientRect();
      return r.top > 60 && r.bottom < innerHeight && r.width > 200;
    });
    const el = els[(Math.random() * els.length) | 0];
    if (!el) return;
    const r = el.getBoundingClientRect(),
      g = document.createElement("div");
    g.className = "sm-glass";
    g.innerHTML = SHADES;
    Object.assign(g.style, {
      left: r.left + r.width * (0.2 + Math.random() * 0.4) + "px",
      top: r.top + r.height * (0.15 + Math.random() * 0.4) + "px",
      width: Math.min(220, r.width * 0.4) + "px",
    });
    document.body.appendChild(g);
    requestAnimationFrame(() => g.classList.add("on"));
    setTimeout(() => g.remove(), 2600);
  }, 11000);
}

/* ---------- lightning, in the heaviest rain ---------- */
export function lightning(on) {
  clearTimeout(boltT);
  if (!on || reduce) return;
  const strike = () => {
    if (!document.hidden) {
      const f = document.createElement("div");
      f.className = "sm-bolt";
      f.setAttribute("aria-hidden", "true");
      document.body.appendChild(f);
      setTimeout(() => f.remove(), 700);
    }
    boltT = setTimeout(strike, 18000 + Math.random() * 22000);
  };
  boltT = setTimeout(strike, 6000 + Math.random() * 8000);
}
