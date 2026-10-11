// THE WHITE ROOM's dressing: what turns the page into the Architect's wall. Each section is a bay of the wall
// standing on a glossy floor (.wr-floor) where the dark monitors above it leave soft reflections; banks of small
// monitors (.wr-tv) are set into the wall beside the headings and above the DRAM screen, all showing the visitor's
// character, which reacts to how they browse (Observed); now and then one changes channel. The SIMD lanes become four
// monitors, the WAL's records versions, the contact section two doors under a small monitor with the phone on it,
// the bus a seam drawn like the Architect's blueprints (dimension lines on the lanes) and the DiskANN hops measured.
import { reduce, rand, pick, visitor, tagOf, paint, frame } from "./screens.js";

const $ = (s) => document.querySelector(s);
const esc = (s) =>
  String(s).replace(
    /[<>&"]/g,
    (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" })[c],
  );
const secs = () => [...document.querySelectorAll("main > section[data-chip]")];
const within = (el, root) => {
  let x = 0,
    y = 0;
  for (let n = el; n && n !== root; n = n.offsetParent) {
    x += n.offsetLeft;
    y += n.offsetTop;
  }
  return { x, y };
};
const quiet = () =>
  document.hidden ||
  (window.MATRIX && window.MATRIX.state && window.MATRIX.state.roomOpen);

export function mount() {
  for (const fn of [
    heroRow,
    banks,
    simdLanes,
    versions,
    doors,
    labels,
    busMarks,
    annMeasure,
    floors,
    observe,
    projectsLook,
    channels,
  ]) {
    try {
      fn();
    } catch (e) {
      console.error("white: " + fn.name + " failed", e);
    }
  }
}

/* ---------- the monitors set into the wall ---------- */
export const TVS = []; // {el, cv, frame, seen, cam}
// each monitor is its own camera on you: a close-up, a wider shot, a little off centre
const CAMS = [
  { zoom: 1, dx: 0 },
  { zoom: 1.32, dx: -0.08 },
  { zoom: 0.86, dx: 0.1 },
  { zoom: 1.15, dx: 0.06 },
  { zoom: 0.95, dx: -0.12 },
  { zoom: 1.45, dx: 0.04 },
  { zoom: 1.06, dx: 0.14 },
];
function tv(cls = "") {
  const el = document.createElement("div");
  el.className = "wr-tv " + cls;
  el.setAttribute("aria-hidden", "true");
  el.innerHTML =
    '<div class="wr-scr"><canvas></canvas></div><div class="wr-cap"><span class="wr-t"></span><span class="wr-r"></span></div><i class="wr-led"></i>';
  const cam = CAMS[TVS.length % CAMS.length];
  const t = {
    el,
    cv: el.querySelector("canvas"),
    cam,
    frame: { kind: "char", reaction: "you", turn: 0, cam },
    seen: false,
    own: null,
  };
  el.querySelector(".wr-t").textContent = tagOf(visitor());
  TVS.push(t);
  return t;
}
const seenIO = new IntersectionObserver(
  (es) =>
    es.forEach((e) => {
      const t = TVS.find((entry) => entry.el === e.target);
      if (!t) return;
      t.seen = e.isIntersecting;
      if (t.seen && !t.painted) t.painted = show(t, t.frame);
    }),
  { rootMargin: "120px 0px" },
);
// put a frame on a TV (with a flick of static first when it's a change you can see)
export function show(t, f, flick = false) {
  if (f.kind === "char" && !f.cam) f = Object.assign({ cam: t.cam }, f);
  t.frame = f;
  t.el.classList.toggle("wr-nosig", f.kind === "snow");
  const cap = t.el.querySelector(".wr-r");
  cap.textContent =
    f.kind === "char"
      ? f.reaction === "you"
        ? "observing"
        : f.reaction
      : f.kind === "bars"
        ? "test card"
        : f.kind === "card"
          ? "record"
          : "no signal";
  if (!flick || reduce) return paint(t.cv, f);
  t.el.classList.remove("wr-flick");
  void t.el.offsetWidth;
  t.el.classList.add("wr-flick");
  setTimeout(() => paint(t.cv, f), 110);
  setTimeout(() => t.el.classList.remove("wr-flick"), 260);
  return true;
}
// the wall changed size: every monitor you can see is redrawn at its new size
let reT = 0;
addEventListener("resize", () => {
  clearTimeout(reT);
  reT = setTimeout(
    () =>
      TVS.forEach((t) => {
        t.painted = t.seen && show(t, t.frame);
      }),
    200,
  );
});

// a bank of small monitors beside a section's heading
const BANKS = {
  now: [3, 2],
  projects: [5, 1],
  skills: [2, 2],
  experience: [3, 2],
  writing: [3, 2],
};
function banks() {
  Object.entries(BANKS).forEach(([id, [cols, rows]]) => {
    const wrap = $(`#${id} > .wrap`);
    if (!wrap || wrap.querySelector(":scope > .wr-bank")) return;
    const b = document.createElement("div");
    b.className = "wr-bank";
    b.style.setProperty("--cols", cols);
    b.dataset.for = id;
    for (let k = 0; k < cols * rows; k++) {
      const t = tv();
      b.appendChild(t.el);
      seenIO.observe(t.el);
    }
    wrap.prepend(b);
  });
}
// the row of monitors over the DRAM screen: the bank and its row stand together in the hero's right column
function heroRow() {
  const bank = $("#hero .bank");
  if (!bank || bank.parentElement.classList.contains("wr-hcol")) return;
  const col = document.createElement("div");
  col.className = "wr-hcol";
  bank.before(col);
  const row = document.createElement("div");
  row.className = "wr-bank wr-hrow";
  row.style.setProperty("--cols", 4);
  for (let k = 0; k < 4; k++) {
    const t = tv();
    row.appendChild(t.el);
    seenIO.observe(t.el);
  }
  col.append(row, bank);
  const h = bank.querySelector(".bank-h b");
  if (h) h.textContent = "DRAM bank 0 · anomaly " + tagOf(visitor());
}

/* ---------- SIMD: four monitors side by side, one per lane ---------- */
function simdLanes() {
  const rf = $("#simd .rf");
  if (!rf || rf.querySelector(".wr-lanes")) return;
  const box = document.createElement("div");
  box.className = "wr-lanes";
  box.setAttribute("aria-hidden", "true");
  box.innerHTML = [3, 2, 1, 0]
    .map(
      (l) =>
        `<div class="wr-lmon" data-l="${l}"><div class="wr-scr"></div><span class="wr-cap">lane ${l}</span></div>`,
    )
    .join("");
  rf.prepend(box);
  const place = () => {
    const bars = [...rf.querySelectorAll(".regrow .bar")];
    if (!bars.length) return;
    const lanes = [...bars[0].children],
      last = bars[bars.length - 1],
      ruler = rf.querySelector(".ruler");
    const top =
      ruler && ruler.offsetHeight
        ? within(ruler, rf).y - 10
        : within(bars[0], rf).y - 12;
    const bottom = within(last, rf).y + last.offsetHeight + 12;
    box.querySelectorAll(".wr-lmon").forEach((m, i) => {
      const lane = lanes[i];
      if (!lane) return;
      const p = within(lane, rf);
      Object.assign(m.style, {
        left: p.x - 9 + "px",
        width: lane.offsetWidth + 18 + "px",
        top: top + "px",
        height: bottom - top + "px",
      });
    });
  };
  place();
  new ResizeObserver(place).observe(rf);
  document.fonts.ready.then(place);
}

/* ---------- WAL: each record a version, on its own captioned monitor ---------- */
function versions() {
  const wal = $("#wal");
  if (!wal) return;
  const dress = () =>
    wal.querySelectorAll(".rec .lsn").forEach((l) => {
      if (l.querySelector(".wr-yr")) return;
      const text = [...l.childNodes]
        .filter((n) => n.nodeType === 3)
        .map((n) => n.textContent)
        .join("")
        .replace(/^\s*·\s*/, "")
        .trim();
      [...l.childNodes].forEach((n) => {
        if (n.nodeType === 3) n.remove();
      });
      l.insertAdjacentHTML(
        "beforeend",
        `<span class="wr-yr">${esc(text)}</span><i class="wr-glass"></i>`,
      );
    });
  dress();
  new MutationObserver(dress).observe(wal, { childList: true });
}

/* ---------- contact: two doors, a small monitor with the phone over them ---------- */
function doors() {
  const wrap = $("#contact > .wrap");
  if (!wrap || wrap.querySelector(".wr-doors")) return;
  const mail = $("#mail"),
    cv = $("#contact .links .gold-link"),
    phone = $("#phone");
  const st = document.createElement("div");
  st.className = "wr-doors";
  st.innerHTML = `<div class="wr-door l"><div class="wr-leaf"><i class="wr-panel"></i><i class="wr-handle"></i></div><span class="wr-door-n">the left door</span></div>
    <div class="wr-mount"><i class="wr-arm"></i></div>
    <div class="wr-door r"><div class="wr-leaf"><i class="wr-panel"></i><i class="wr-handle"></i></div><span class="wr-door-n">the right door</span></div>`;
  wrap.appendChild(st);
  if (phone) st.querySelector(".wr-mount").prepend(phone);
  if (mail) st.querySelector(".wr-door.l").appendChild(mail);
  if (cv) st.querySelector(".wr-door.r").appendChild(cv);
}

/* ---------- captions: Plex Mono on the bezels ---------- */
function labels() {
  const v = visitor(),
    tg = tagOf(v);
  const sim = $("#simd .asm-h span");
  if (sim) sim.textContent = "program · version 6";
  const res = $("#iceRes");
  if (res) res.dataset.cap = `lookup monitor · anomaly ${tg}`;
  const mem = $("#mem");
  if (mem)
    mem.querySelectorAll(".mrow").forEach((r, i) => {
      r.dataset.cap =
        ["monitor 1 · cpu", "monitor 2 · ram", "monitor 3 · ssd"][i] || "";
    });
  const pool = $(".pool");
  if (pool) pool.dataset.cap = "version 6 · " + tg;
}

/* ---------- the bus: a seam drawn like a blueprint, the lanes dimensioned ---------- */
function busMarks() {
  const nums = (d) => (d.match(/-?\d+(\.\d+)?/g) || []).map(Number);
  const pts = (d) => {
    const n = nums(d),
      p = [];
    for (let i = 0; i + 1 < n.length; i += 2) p.push([n[i], n[i + 1]]);
    return p;
  };
  function dim(svg) {
    if (svg.querySelector(".wr-dims")) return;
    const zip = svg.querySelector(".zip");
    if (!zip) return;
    const P = pts(zip.getAttribute("d"));
    let out = "";
    for (let i = 0; i + 1 < P.length; i++) {
      const [x1, y1] = P[i],
        [x2, y2] = P[i + 1],
        len = Math.hypot(x2 - x1, y2 - y1);
      if (len < 90) continue;
      if (Math.abs(y2 - y1) < 0.5) {
        // horizontal: the dimension line runs above the bundle
        const y = y1 - 24,
          a = Math.min(x1, x2),
          b = Math.max(x1, x2),
          m = (a + b) / 2,
          t = String(Math.round(len)),
          w = t.length * 5.2 + 8;
        out += `<path d="M${a} ${y - 4}V${y1 - 13}M${b} ${y - 4}V${y1 - 13}M${a} ${y}H${m - w / 2}M${m + w / 2} ${y}H${b}M${a - 3} ${y + 3}l6 -6M${b - 3} ${y + 3}l6 -6"/><text x="${m}" y="${y + 3}" text-anchor="middle">${t}</text>`;
      } else if (Math.abs(x2 - x1) < 0.5) {
        // vertical: beside it
        const x = x1 - 24,
          a = Math.min(y1, y2),
          b = Math.max(y1, y2),
          m = (a + b) / 2,
          t = String(Math.round(len)),
          w = t.length * 5.2 + 8;
        out += `<path d="M${x - 4} ${a}H${x1 - 13}M${x - 4} ${b}H${x1 - 13}M${x} ${a}V${m - w / 2}M${x} ${m + w / 2}V${b}M${x - 3} ${a + 3}l6 -6M${x - 3} ${b + 3}l6 -6"/><text x="${x}" y="${m + 3}" text-anchor="middle" transform="rotate(-90 ${x} ${m})">${t}</text>`;
      }
    }
    if (out)
      svg.insertAdjacentHTML("beforeend", `<g class="wr-dims">${out}</g>`);
  }
  secs().forEach((sec) => {
    const svg = sec.querySelector(":scope > .traces");
    if (!svg) return;
    dim(svg);
    new MutationObserver(() => dim(svg)).observe(svg, { childList: true });
  });
}

/* ---------- DiskANN: each hop measured on the drawing ---------- */
function annMeasure() {
  const layer = $("#hopLayer");
  if (!layer) return;
  new MutationObserver((ms) =>
    ms.forEach((m) =>
      m.addedNodes.forEach((n) => {
        if (!n.classList || !n.classList.contains("hop")) return;
        const v = (n.getAttribute("d").match(/-?\d+(\.\d+)?/g) || []).map(
          Number,
        );
        if (v.length < 4) return;
        const [x1, y1] = v,
          [x2, y2] = v.slice(-2),
          len = Math.hypot(x2 - x1, y2 - y1);
        if (len < 20) return;
        const nx = -(y2 - y1) / len,
          ny = (x2 - x1) / len,
          o = 16,
          f = (q) => q.toFixed(1);
        const ax = x1 + nx * o,
          ay = y1 + ny * o,
          bx = x2 + nx * o,
          by = y2 + ny * o,
          mx = (ax + bx) / 2 + nx * 2,
          my = (ay + by) / 2 + ny * 2;
        const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
        g.setAttribute("class", "wr-meas");
        const hop = layer.querySelectorAll(".hop").length;
        g.innerHTML =
          `<path d="M${f(x1 + nx * 5)} ${f(y1 + ny * 5)}L${f(ax + nx * 4)} ${f(ay + ny * 4)}M${f(x2 + nx * 5)} ${f(y2 + ny * 5)}L${f(bx + nx * 4)} ${f(by + ny * 4)}M${f(ax)} ${f(ay)}L${f(bx)} ${f(by)}"/>` +
          `<circle cx="${f(ax)}" cy="${f(ay)}" r="1.6"/><circle cx="${f(bx)}" cy="${f(by)}" r="1.6"/>` +
          `<rect x="${f(mx - 30)}" y="${f(my - 8)}" width="60" height="15" rx="2"/><text x="${f(mx)}" y="${f(my + 3.4)}" text-anchor="middle">hop ${hop} · ${Math.round(len)}</text>`;
        layer.appendChild(g);
      }),
    ),
  ).observe(layer, { childList: true });
}

/* ---------- the glossy floor, and what stands on it ---------- */
// the dark masses near the floor leave a soft, darker reflection in it (mirrored: as far below the floor's edge as
// they stand above it, fading); the doors leave pale ones
const STANDING =
  ".wr-hcol .bank, .lat .gauges, .lat .strip, .simd-ctl .btn, .card .media, .ice-stage, #iceRes, .rec .lsn, .rec.ckpt, .ann, .pool, .kvstat > div, .qa, .wr-door, .wr-bank .wr-tv, .faq-wrap .intro .btn, .wr-lmon";
function floors() {
  secs().forEach((sec) => {
    if (!sec.querySelector(":scope > .wr-floor"))
      sec.insertAdjacentHTML(
        "beforeend",
        '<div class="wr-floor" aria-hidden="true"><svg class="wr-joints"></svg><div class="wr-refls"></div></div>',
      );
  });
  const due = new Set();
  let t = 0;
  const later = (sec) => {
    due.add(sec);
    clearTimeout(t);
    t = setTimeout(() => {
      due.forEach(reflect);
      due.clear();
    }, 180);
  };
  const ro = new ResizeObserver((es) =>
    es.forEach((e) => later(e.target.closest("section") || e.target)),
  );
  secs().forEach((s) => ro.observe(s));
  document.fonts.ready.then(() => secs().forEach(later));
  addEventListener("load", () => secs().forEach(later));
  // the FAQ's answers open and close: its floor follows
  document.addEventListener("click", (e) => {
    const s = e.target.closest && e.target.closest("main > section");
    if (s) setTimeout(() => later(s), 60);
  });
}
// the floor's joints carry on the wall's seams (every 300 px from the middle), running toward you in perspective
function joints(floor) {
  const W = floor.offsetWidth,
    H = floor.offsetHeight,
    svg = floor.querySelector(".wr-joints");
  if (!svg || !W || svg.dataset.w === W + "x" + H) return;
  svg.dataset.w = W + "x" + H;
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  const cx = W / 2;
  let d = "";
  for (
    let x = cx + 150 - Math.ceil((cx + 150) / 300) * 300;
    x < W + 300;
    x += 300
  )
    d += `M${x.toFixed(1)} 0L${(cx + (x - cx) * 1.9).toFixed(1)} ${H}`;
  svg.innerHTML = `<path d="${d}M0 ${(H * 0.42).toFixed(1)}H${W}"/>`;
}
function reflect(sec) {
  const floor = sec.querySelector(":scope > .wr-floor");
  if (!floor) return;
  joints(floor);
  const box = floor.querySelector(".wr-refls"),
    fh = floor.offsetHeight,
    top = sec.clientHeight - fh;
  let html = "";
  sec.querySelectorAll(STANDING).forEach((el) => {
    if (!el.offsetWidth || el.closest(".mx-truth, .mx-swap")) return;
    const p = within(el, sec),
      bottom = p.y + el.offsetHeight,
      gap = top - bottom;
    if (gap < -2 || gap > 140) return;
    const at = Math.max(0, gap * 1.4),
      h = Math.min(el.offsetHeight * 0.8, fh - at);
    if (h < 10) return;
    const pale = el.matches(
      ".wr-door, .ice-stage, .qa:not(.open), .kvstat > div",
    );
    html += `<i class="wr-refl${pale ? " pale" : ""}" style="left:${p.x}px;width:${el.offsetWidth}px;top:${at.toFixed(0)}px;height:${h.toFixed(0)}px;--a:${Math.max(0.3, 1 - gap / 160).toFixed(2)}"></i>`;
  });
  box.innerHTML = html;
}

/* ---------- Observed: the character on the wall reacts to how you browse ---------- */
// scrolling fast: anger. sitting idle: denial. hovering something you could press: curiosity. Otherwise it watches,
// its head following your pointer across the wall. Effects can force a reaction for a moment: react('déjà vu', ms).
const OBS = {
  x: innerWidth / 2,
  y: innerHeight / 2,
  input: performance.now(),
  speed: 0,
  angry: 0,
  hover: false,
  forced: null,
  until: 0,
};
export function react(name, ms = 2000) {
  OBS.forced = name;
  OBS.until = performance.now() + ms;
  tickObserved(true);
}
export function reaction() {
  const now = performance.now();
  if (OBS.forced && now < OBS.until) return OBS.forced;
  if (now < OBS.angry) return "anger";
  if (now - OBS.input > 9000) return "denial";
  if (OBS.hover) return "curiosity";
  return "you";
}
// which way a TV's character looks: toward the pointer (away from it, in denial), in five steps
export function turnFor(el, r = reaction(), at = null) {
  const b = el.getBoundingClientRect(),
    x = at ? at[0] : OBS.x;
  let t = Math.max(
    -1,
    Math.min(1, (x - (b.left + b.width / 2)) / (innerWidth * 0.4)),
  );
  if (r === "denial") t = t > 0 ? -0.8 : 0.8;
  return Math.round(t * 2) / 2;
}
let lastScroll = scrollY,
  lastT = performance.now();
function observe() {
  addEventListener(
    "scroll",
    () => {
      const now = performance.now(),
        dt = Math.max(16, now - lastT),
        v = (Math.abs(scrollY - lastScroll) / dt) * 1000;
      lastScroll = scrollY;
      lastT = now;
      OBS.input = now;
      OBS.speed = Math.max(v, OBS.speed * 0.85);
      if (OBS.speed > 2600) OBS.angry = now + 2600;
    },
    { passive: true },
  );
  addEventListener(
    "pointermove",
    (e) => {
      OBS.x = e.clientX;
      OBS.y = e.clientY;
      OBS.input = performance.now();
    },
    { passive: true },
  );
  addEventListener("keydown", () => {
    OBS.input = performance.now();
  });
  document.addEventListener("pointerover", (e) => {
    OBS.hover = !!(
      e.target.closest &&
      e.target.closest(
        'a, button, input, .card, .qa, .ice-chip, [role="button"]',
      )
    );
  });
  if (!reduce) setInterval(() => tickObserved(false), 320);
}
let lastR = "you";
function tickObserved(force) {
  if (quiet() || reduce) return;
  OBS.speed *= 0.7;
  const r = reaction(),
    changed = r !== lastR;
  lastR = r;
  TVS.forEach((t) => {
    if (!t.seen || t.own || t.frame.kind !== "char") return;
    const turn = turnFor(t.el, r);
    if (!force && t.frame.reaction === r && t.frame.turn === turn) return;
    show(
      t,
      { kind: "char", reaction: r, turn },
      changed && Math.random() < 0.7,
    );
  });
}

/* ---------- projects: hover one, and the screens near it turn to look ---------- */
function projectsLook() {
  const bento = $("#bento");
  if (!bento || reduce) return;
  let hovered = null;
  const looks = new Set();
  const clear = () => {
    looks.forEach((o) => {
      o.classList.add("wr-off");
      setTimeout(() => o.remove(), 240);
    });
    looks.clear();
    hovered = null;
    projTVs(null);
  };
  function enter(card) {
    if (card === hovered) return;
    clear();
    hovered = card;
    const cr = card.getBoundingClientRect(),
      at = [cr.left + cr.width / 2, cr.top + cr.height / 2];
    bento.querySelectorAll(".card").forEach((other) => {
      if (other === card) return;
      const media = other.querySelector(".media");
      if (!media) return;
      const o = document.createElement("canvas");
      o.className = "wr-look";
      o.setAttribute("aria-hidden", "true");
      media.appendChild(o);
      looks.add(o);
      const t = turnFor(media, "curiosity", at);
      requestAnimationFrame(() =>
        paint(o, { kind: "char", reaction: "curiosity", turn: t }),
      );
    });
    projTVs(at);
  }
  // the bank beside the heading looks too
  function projTVs(at) {
    TVS.filter((t) => t.el.closest('.wr-bank[data-for="projects"]')).forEach(
      (t) => {
        if (at) {
          t.own = "look";
          show(
            t,
            {
              kind: "char",
              reaction: "curiosity",
              turn: turnFor(t.el, "curiosity", at),
            },
            true,
          );
        } else if (t.own === "look") {
          t.own = null;
          show(
            t,
            { kind: "char", reaction: reaction(), turn: turnFor(t.el) },
            true,
          );
        }
      },
    );
  }
  bento.addEventListener("pointerover", (e) => {
    const c = e.target.closest(".card");
    if (c) enter(c);
    else if (hovered) clear();
  });
  bento.addEventListener("pointerleave", clear);
}

/* ---------- now and then a monitor changes channel ---------- */
function channels() {
  if (reduce) return;
  const lines = () => {
    const v = visitor();
    return [
      `VERSION 6 · ANOMALY ${tagOf(v)}`,
      `${(v.name || "visitor").toUpperCase()} · VISIT ${v.visits || 1}`,
      `DEEPEST: ${v.deepest || "DRAM"}`,
    ];
  };
  setTimeout(function next() {
    setTimeout(next, rand(3500, 7500));
    if (quiet()) return;
    const live = TVS.filter((t) => t.seen && !t.own);
    if (!live.length) return;
    const t = pick(live);
    if (t.frame.kind !== "char") {
      show(
        t,
        { kind: "char", reaction: reaction(), turn: turnFor(t.el) },
        true,
      );
      return;
    }
    const r = Math.random();
    const f =
      r < 0.3
        ? { kind: "bars" }
        : r < 0.75
          ? { kind: "card", lines: lines() }
          : r < 0.85
            ? { kind: "snow" }
            : {
                kind: "char",
                reaction: pick([
                  "doubt",
                  "recognition",
                  "acceptance",
                  "déjà vu",
                ]),
                turn: pick([-1, -0.5, 0.5, 1]),
              };
    show(t, f, true);
    // it comes back to you after a while
    setTimeout(
      () => {
        if (t.frame === f && !t.own)
          show(
            t,
            { kind: "char", reaction: reaction(), turn: turnFor(t.el) },
            true,
          );
      },
      rand(4000, 9000),
    );
  }, 2500);
}

// for the effects: every TV, and pausing/holding one (an effect owns it while it runs)
export const tvs = () => TVS;
export { frame };
