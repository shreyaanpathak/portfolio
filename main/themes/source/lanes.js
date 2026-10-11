// THE CONNECTION (the Source): the system bus as Neo's connection to the machines. The bus is a braid of gold
// filaments rippling as energy flows down it; each section's four lanes leave its chip as filaments that twist round
// each other, arc toward the component and split into tendrils where they touch it, like nerves. The page wires its
// traces itself (page/bus.js) and rewires them on every resize or swap; each time, this redraws them, keeping the
// page's signal paths (.sig, which drive the bursts that reach the components) and giving them the new shape.
const NS = "http://www.w3.org/2000/svg";
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const f1 = (v) => v.toFixed(1);

export default function lanes() {
  braid();
  const secs = [...document.querySelectorAll("main > section[data-chip]")];
  const mo = new MutationObserver((recs) =>
    new Set(recs.map((r) => r.target)).forEach((t) => {
      const svg = t.closest && t.closest("svg.traces");
      if (svg) nerves(svg);
    }),
  );
  secs.forEach((sec) => {
    const svg = sec.querySelector(":scope > svg.traces");
    if (!svg) return;
    nerves(svg);
    mo.observe(svg, { childList: true });
  });
  window.SOURCE.fire.surge = surge;
}

/* ---------- the bus: three gold strands twisting round each other, two fine hairlines, and pulses running down ---------- */
function tile(w, h, defs, body) {
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="${NS}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs>${defs}</defs>${body}</svg>`)}")`;
}
function strand(w, h, amp, period, phase) {
  let d = "";
  for (let y = -4; y <= h + 4; y += 3)
    d +=
      (d ? "L" : "M") +
      f1(w / 2 + amp * Math.sin((y / period) * Math.PI * 2 + phase)) +
      " " +
      y;
  return d;
}
function braid() {
  const bus = document.querySelector(".bus");
  if (!bus || bus.querySelector(".sx-braid")) return;
  const W = 26,
    ph = [0, 2.094, 4.189];
  const a = ph.map((p) => strand(W, 240, 7, 120, p));
  const A = tile(
    W,
    240,
    "",
    a
      .map(
        (d) =>
          `<path d="${d}" fill="none" stroke="#FF9A36" stroke-width="3.6" stroke-opacity=".12"/>`,
      )
      .join("") +
      a
        .map(
          (d) =>
            `<path d="${d}" fill="none" stroke="#FFC24A" stroke-width="1.05" stroke-opacity=".7" stroke-linecap="round"/>`,
        )
        .join(""),
  );
  const B = tile(
    W,
    160,
    "",
    [0, Math.PI]
      .map(
        (p) =>
          `<path d="${strand(W, 160, 10, 80, p)}" fill="none" stroke="#FFE3A2" stroke-width=".6" stroke-opacity=".5"/>`,
      )
      .join(""),
  );
  const F = tile(
    W,
    720,
    '<radialGradient id="p"><stop offset="0" stop-color="#FFFBEF"/><stop offset=".25" stop-color="#FFE3A2" stop-opacity=".8"/><stop offset=".6" stop-color="#FFC24A" stop-opacity=".22"/><stop offset="1" stop-color="#FFC24A" stop-opacity="0"/></radialGradient>',
    '<ellipse cx="13" cy="160" rx="7" ry="60" fill="url(#p)"/><ellipse cx="13" cy="520" rx="5" ry="34" fill="url(#p)" opacity=".7"/>',
  );
  bus.insertAdjacentHTML(
    "afterbegin",
    '<i class="sx-braid a"></i><i class="sx-braid b"></i><i class="sx-flow"></i>',
  );
  bus.querySelector(".sx-braid.a").style.backgroundImage = A;
  bus.querySelector(".sx-braid.b").style.backgroundImage = B;
  bus.querySelector(".sx-flow").style.backgroundImage = F;
}

/* ---------- the lanes: from the page's square-cornered routes to filaments ---------- */
const parse = (d) => {
  const n = d.replace(/[ML]/g, " ").trim().split(/\s+/).map(Number),
    p = [];
  for (let i = 0; i + 1 < n.length; i += 2) p.push([n[i], n[i + 1]]);
  return p;
};
// the routes turn through 45 degree chamfers; put each corner back where the two straight runs meet
function corners(pts) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i],
      b = pts[i + 1];
    if (b && Math.hypot(b[0] - a[0], b[1] - a[1]) < 14) {
      const prev = out[out.length - 1],
        c = Math.abs(prev[1] - a[1]) < 0.5 ? [b[0], a[1]] : [a[0], b[1]];
      out.push(c);
      i++;
    } else out.push(a);
  }
  return out;
}
// round every corner with a wide curve, then walk the result at even steps, with the normal at each step
function smooth(pts, r) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const [px, py] = pts[i - 1],
      [cx, cy] = pts[i],
      [nx, ny] = pts[i + 1];
    const d1 = Math.hypot(cx - px, cy - py),
      d2 = Math.hypot(nx - cx, ny - cy),
      rr = Math.min(r, d1 / 2, d2 / 2);
    if (!d1 || !d2) continue;
    const a = [cx - ((cx - px) / d1) * rr, cy - ((cy - py) / d1) * rr],
      b = [cx + ((nx - cx) / d2) * rr, cy + ((ny - cy) / d2) * rr];
    for (let k = 0; k <= 10; k++) {
      const t = k / 10,
        u = 1 - t;
      out.push([
        u * u * a[0] + 2 * u * t * cx + t * t * b[0],
        u * u * a[1] + 2 * u * t * cy + t * t * b[1],
      ]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}
function walk(pts, step) {
  const res = [];
  let s = 0,
    need = 0;
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1],
      [bx, by] = pts[i],
      d = Math.hypot(bx - ax, by - ay);
    if (!d) continue;
    while (need <= s + d) {
      const t = (need - s) / d;
      res.push({
        x: ax + (bx - ax) * t,
        y: ay + (by - ay) * t,
        tx: (bx - ax) / d,
        ty: (by - ay) / d,
        s: need,
      });
      need += step;
    }
    s += d;
  }
  const [lx, ly] = pts[pts.length - 1],
    q = res[res.length - 1];
  if (!q || Math.hypot(q.x - lx, q.y - ly) > 0.5)
    res.push({ x: lx, y: ly, tx: q ? q.tx : 1, ty: q ? q.ty : 0, s });
  return res;
}
const ease = (a, b, x) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const line = (pts) => "M" + pts.map((p) => f1(p[0]) + " " + f1(p[1])).join("L");

function nerves(svg) {
  if (svg.querySelector(".sx-fil")) return;
  const trs = [...svg.querySelectorAll("path.tr")];
  if (trs.length < 4) return;
  const routes = trs.map((p) => parse(p.getAttribute("d"))),
    n = routes[0].length;
  if (routes.some((l) => l.length !== n) || n < 2) return;
  const mid = routes[0].map((_, i) => [
    (routes[1][i][0] + routes[2][i][0]) / 2,
    (routes[1][i][1] + routes[2][i][1]) / 2,
  ]);
  const path = walk(smooth(corners(mid), 54), 3),
    L = path[path.length - 1].s,
    end = path[path.length - 1];
  let h = Math.round(mid[0][1] * 7 + L) | 0;
  const rnd = () => {
    h ^= h << 13;
    h ^= h >>> 17;
    h ^= h << 5;
    return (h >>> 0) / 4294967296;
  };
  const phase = rnd() * 6.28,
    SP = 6;
  // each lane: its pin's place at the chip, a twist round the others in the middle, its pad's place at the component
  const strands = [0, 1, 2, 3].map((k) =>
    path.map((q) => {
      const ws = 1 - ease(0, 40, q.s),
        we = ease(L - 64, L - 10, q.s),
        wm = Math.max(0, 1 - ws - we);
      const spread = (k - 1.5) * SP,
        fan = (k - 1.5) * (SP + 5 * ease(L - 64, L, q.s));
      const twist =
        3.4 * Math.sin((q.s / 62) * Math.PI * 2 + (k * Math.PI) / 2 + phase);
      const drift = 5 * Math.sin((q.s / 280) * Math.PI * 2 + phase) * wm;
      const o = ws * spread + we * fan + wm * twist + drift;
      return [q.x - q.ty * o, q.y + q.tx * o];
    }),
  );
  // where they reach the component, every lane sends off a tendril or two, ending in a point of light
  let twigs = "",
    syn = "";
  strands.forEach((st, k) => {
    const e = st[st.length - 1];
    syn += `<circle class="sx-syn" cx="${f1(e[0])}" cy="${f1(e[1])}" r="1.5"/>`;
    const tw = k === 0 || k === 3 ? 2 : 1;
    for (let j = 0; j < tw; j++) {
      const at =
          st[
            Math.max(
              0,
              st.length - 1 - Math.round((14 + rnd() * 26 + j * 14) / 3),
            )
          ],
        dir = k < 2 ? -1 : 1;
      const ty = e[1] + dir * (8 + rnd() * 16 + j * 12),
        cx = at[0] + (e[0] - at[0]) * 0.55,
        cy = at[1] + (ty - at[1]) * 0.15;
      twigs += `M${f1(at[0])} ${f1(at[1])}Q${f1(cx)} ${f1(cy)} ${f1(e[0])} ${f1(ty)}`;
      syn += `<circle class="sx-syn t" cx="${f1(e[0])}" cy="${f1(ty)}" r="1.1"/>`;
    }
  });
  const ds = strands.map(line),
    glow = line(path.map((q) => [q.x, q.y]));
  svg.insertAdjacentHTML(
    "afterbegin",
    `<path class="sx-glow" d="${glow}"/>` +
      ds.map((d) => `<path class="sx-fil" d="${d}"/>`).join("") +
      `<path class="sx-twig" d="${twigs}"/>`,
  );
  svg.insertAdjacentHTML("beforeend", syn);
  svg.querySelectorAll("path.sig").forEach((p) => {
    const d = ds[+p.dataset.k];
    if (d) p.setAttribute("d", d);
  });
  // the filaments bow out a little further than the square routes did: make room for them
  let x0 = Infinity,
    y0 = Infinity,
    x1 = -Infinity,
    y1 = -Infinity;
  strands.flat().forEach(([x, y]) => {
    x0 = Math.min(x0, x);
    y0 = Math.min(y0, y);
    x1 = Math.max(x1, x);
    y1 = Math.max(y1, y);
  });
  y0 = Math.min(y0, end.y - 50);
  y1 = Math.max(y1, end.y + 50);
  const P = 16,
    bx = Math.floor(x0 - P),
    by = Math.floor(y0 - P),
    bw = Math.ceil(x1 - x0 + P * 2),
    bh = Math.ceil(y1 - y0 + P * 2);
  svg.setAttribute("viewBox", `${bx} ${by} ${bw} ${bh}`);
  Object.assign(svg.style, {
    left: bx + "px",
    top: by + "px",
    width: bw + "px",
    height: bh + "px",
  });
  svg.dataset.sx = "1";
}

/* ---------- the surge: a white-hot pulse runs down the visible stretch of the bus; each chip it passes flares ---------- */
async function surge() {
  const bus = document.querySelector(".bus");
  if (reduce || !bus || !bus.offsetWidth) return;
  const top = bus.getBoundingClientRect().top + scrollY,
    from = scrollY - 120 - top,
    to = scrollY + innerHeight + 120 - top,
    ms = 2200;
  const p = document.createElement("i");
  p.className = "sx-surge";
  bus.appendChild(p);
  const a = p.animate(
    [
      { transform: `translateY(${from}px)` },
      { transform: `translateY(${to}px)` },
    ],
    { duration: ms, easing: "cubic-bezier(.4,0,.6,1)" },
  );
  const chips = [...document.querySelectorAll("main > section > .chip")]
    .map((c) => ({ c, y: c.getBoundingClientRect().top + scrollY + 36 - top }))
    .filter((o) => o.y > from && o.y < to);
  const at = (y) => {
    let lo = 0,
      hi = 1;
    for (let i = 0; i < 24; i++) {
      const m = (lo + hi) / 2,
        u = m,
        v = cb(u);
      if (v < (y - from) / (to - from)) lo = m;
      else hi = m;
    }
    return ((lo + hi) / 2) * ms;
  };
  chips.forEach(({ c, y }) =>
    setTimeout(() => {
      c.classList.remove("sx-surged");
      void c.offsetWidth;
      c.classList.add("sx-surged");
      setTimeout(() => c.classList.remove("sx-surged"), 1300);
    }, at(y)),
  );
  await Promise.race([
    a.finished.catch(() => {}),
    new Promise((r) => setTimeout(r, ms + 200)),
  ]);
  p.remove();
}
// the surge's easing, cubic-bezier(.4,0,.6,1), as progress against time (for when it reaches each chip)
function cb(u) {
  let lo = 0,
    hi = 1;
  for (let i = 0; i < 20; i++) {
    const t = (lo + hi) / 2,
      x =
        3 * (1 - t) * (1 - t) * t * 0.4 + 3 * (1 - t) * t * t * 0.6 + t * t * t;
    if (x < u) lo = t;
    else hi = t;
  }
  const t = (lo + hi) / 2;
  return 3 * (1 - t) * t * t + t * t * t;
}
