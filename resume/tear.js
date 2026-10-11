/* THE MAINFRAME, the tear (mainframe.js): the gold name clicked, the résumé tears apart down one jagged line. The crack
   runs down it in gold light (each torn edge keeps a glow), glyphs break off it, and the halves part like a pair of
   doors with light in the gap behind them, where the port sits. Connecting floods the gap: the halves go out past the
   screen's edges, its light fills everything, and the Deus Ex Machina comes out of that light. Mending puts the card
   back together.
     split(sheet, {reduce}) -> {x (the gap's middle, px across the screen), through(), mend()}
   TEAR: the line (points down it; how far each strays from the middle, alternating sides; how far it runs past the
   card's top and bottom, so the card's glow outside isn't cut), how long the crack takes to run down (ms) before the
   halves part, and how far they part (the gap, and each half's own way to the side, at most). */
const TEAR = {
  points: 24,
  jag: 15,
  over: 200,
  run: 340,
  part: { gap: 200, side: 130 },
};
const EMBERS = { n: 70, life: [0.7, 1.5], fall: 420, ms: 1700 }; // (the glyphs breaking off the crack: how many, how long each lasts, its fall, all of them)
const GL = "ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄ0123456789";
const MEND_MS = 950;

// the jagged line: top to bottom, each point off the middle by part of TEAR.jag, on alternate sides
function line(w, h) {
  return Array.from({ length: TEAR.points + 1 }, (_, i) => {
    const y = -TEAR.over + ((h + 2 * TEAR.over) * i) / TEAR.points,
      side = i % 2 ? 1 : -1;
    return [w / 2 + side * TEAR.jag * (0.35 + Math.random() * 0.65), y];
  });
}
const px = (pts) =>
  pts.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(", ");
// each half's clip: everything its side of the line (and the card's glow beyond its outer edges)
function clips(pts, w, h) {
  const o = TEAR.over;
  return {
    left: `polygon(${-o}px ${-o}px, ${px(pts)}, ${-o}px ${h + o}px)`,
    right: `polygon(${px(pts)}, ${w + o}px ${h + o}px, ${w + o}px ${-o}px)`,
  };
}
// the torn edge in light: a soft glow, and the crack itself running down it (stroke drawn on: mainframe.css)
function edge(pts, w, h) {
  const d = pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const len = pts.reduce(
    (a, p, i) =>
      a + (i ? Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0),
    0,
  );
  return `<svg class="mf-edge" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true" style="--len:${len.toFixed(0)}">
    <polyline class="glow" points="${d}"/><polyline class="crack" points="${d}"/></svg>`;
}

// glyphs breaking off the crack as it runs, falling and fading
function embers(sheet, pts) {
  const cv = document.createElement("canvas");
  cv.className = "mf-embers";
  cv.setAttribute("aria-hidden", "true");
  document.body.appendChild(cv);
  const dpr = Math.min(devicePixelRatio || 1, 2),
    c = cv.getContext("2d"),
    r = sheet.getBoundingClientRect();
  cv.width = innerWidth * dpr;
  cv.height = innerHeight * dpr;
  c.scale(dpr, dpr);
  const seen = pts.filter(
    ([, y]) => r.top + y > -20 && r.top + y < innerHeight + 20,
  );
  const P = Array.from({ length: seen.length ? EMBERS.n : 0 }, () => {
    const [x, y] = seen[(Math.random() * seen.length) | 0],
      born = (Math.random() * TEAR.run) / 1000;
    return {
      x: r.left + x,
      y: r.top + y + (Math.random() - 0.5) * 30,
      vx: (Math.random() - 0.5) * 140,
      vy: -30 - Math.random() * 60,
      born,
      life: EMBERS.life[0] + Math.random() * (EMBERS.life[1] - EMBERS.life[0]),
      g: GL[(Math.random() * GL.length) | 0],
      size: 9 + Math.random() * 6,
    };
  });
  const t0 = performance.now();
  (function frame(now) {
    const t = (now - t0) / 1000;
    c.clearRect(0, 0, innerWidth, innerHeight);
    c.textAlign = "center";
    c.textBaseline = "middle";
    for (const e of P) {
      const a = t - e.born;
      if (a < 0 || a > e.life) continue;
      const k = 1 - a / e.life,
        x = e.x + e.vx * a,
        y = e.y + e.vy * a + (EMBERS.fall * a * a) / 2;
      c.font = `600 ${e.size.toFixed(0)}px "IBM Plex Mono", ui-monospace, monospace`;
      c.fillStyle = `rgba(255,${(200 + 40 * k) | 0},${(110 + 90 * k) | 0},${k.toFixed(2)})`;
      c.shadowColor = "#FFC94A";
      c.shadowBlur = 8 * k;
      c.fillText(e.g, x, y);
    }
    if (now - t0 < EMBERS.ms) requestAnimationFrame(frame);
    else cv.remove();
  })(t0);
}

// the light in the gap, behind the halves (over the green rain), as wide as they've parted
function gapLight(x) {
  const g = document.createElement("div");
  g.className = "mf-gap";
  g.setAttribute("aria-hidden", "true");
  g.style.left = x + "px";
  document.body.appendChild(g);
  return g;
}

export function split(sheet, { reduce = false } = {}) {
  const w = sheet.offsetWidth,
    h = sheet.offsetHeight,
    pts = line(w, h),
    { left, right } = clips(pts, w, h);
  sheet.insertAdjacentHTML("beforeend", edge(pts, w, h));
  // its other half: a copy over it (a still of its code, laid as the original is: its place came from its id, which a
  // copy can't keep), cut the other side of the line
  const twin = sheet.cloneNode(true);
  twin.setAttribute("aria-hidden", "true");
  twin.removeAttribute("aria-label");
  twin.querySelectorAll("[id]").forEach((e) => e.removeAttribute("id"));
  const c0 = sheet.querySelector("canvas"),
    c1 = twin.querySelector("canvas");
  if (c0 && c1) {
    c1.width = c0.width;
    c1.height = c0.height;
    c1.getContext("2d").drawImage(c0, 0, 0);
    c1.style.cssText =
      "position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
  }
  Object.assign(twin.style, {
    left: sheet.offsetLeft + "px",
    top: sheet.offsetTop + "px",
    width: w + "px",
  });
  sheet.style.clipPath = left;
  twin.style.clipPath = right;
  sheet.after(twin);
  sheet.classList.add("mf-half", "mf-l", "mf-split");
  twin.classList.add("mf-half", "mf-r");
  const html = document.documentElement;
  html.classList.add("mf-parted", "mf-tearing");
  const box = sheet.getBoundingClientRect(),
    x = box.left + w / 2,
    d =
      Math.min(TEAR.part.gap, innerWidth * 0.42) / 2 +
      Math.min(TEAR.part.side, innerWidth * 0.2);
  const gap = gapLight(x);
  if (!reduce) embers(sheet, pts);
  const apart = (k) => {
    sheet.style.transform = `translateX(${-k}px)`;
    twin.style.transform = `translateX(${k}px)`;
    gap.style.width = 2 * k + "px";
  };
  // the crack runs down first, then the halves part
  setTimeout(
    () => {
      html.classList.remove("mf-tearing");
      gap.classList.add("on");
      apart(d);
    },
    reduce ? 0 : TEAR.run,
  );
  return {
    x,
    // the gap floods: the halves out past the screen's edges, its light over everything
    through() {
      html.classList.add("mf-through");
      apart(innerWidth / 2 + w);
    },
    mend() {
      apart(0);
      gap.classList.remove("on");
      html.classList.remove("mf-parted", "mf-through", "mf-tearing");
      setTimeout(
        () => {
          twin.remove();
          gap.remove();
          sheet.querySelector(".mf-edge")?.remove();
          sheet.style.clipPath = "";
          sheet.classList.remove("mf-half", "mf-l", "mf-split");
        },
        reduce ? 0 : MEND_MS,
      );
    },
  };
}
