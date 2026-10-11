// THE WHITE ROOM's Matrix effects. Everything here happens on the wall's screens: a glitch is a screen snapping to
// static, rolling or going black; the white rabbit can't show white on white, so it appears on a monitor; a section
// swap's squares are screens changing channel; arriving, the monitors power on one by one; leaving, they switch off
// and the room goes white. Two events of the room's own: Echo (every monitor shows the same frame at once, then they
// drift back out of step) and Observed (the screens nearest you turn to look at you). The code itself stays green.
import {
  reduce,
  rand,
  pick,
  wait,
  visitor,
  tagOf,
  paint,
  onScreen,
  SCREENS,
  radius,
} from "./screens.js";
import * as room from "./room.js";

const $ = (s) => document.querySelector(s);
const frameNext = () => new Promise((r) => requestAnimationFrame(() => r()));
// an overlay exactly over a screen, in page coordinates (it scrolls with the page)
function cover(el, cls, html = "") {
  const r = el.getBoundingClientRect(),
    o = document.createElement("div");
  o.className = "wr-ov " + cls;
  o.setAttribute("aria-hidden", "true");
  o.innerHTML = html;
  Object.assign(o.style, {
    left: r.left + scrollX + "px",
    top: r.top + scrollY + "px",
    width: r.width + "px",
    height: r.height + "px",
    borderRadius: radius(el),
  });
  document.body.appendChild(o);
  return o;
}
// the same, fixed to the viewport (for the arrival and the way out, while nothing scrolls)
function fixedCover(el, cls, html = "") {
  const o = cover(el, cls, html),
    r = el.getBoundingClientRect();
  Object.assign(o.style, {
    position: "fixed",
    left: r.left + "px",
    top: r.top + "px",
  });
  return o;
}

/* ---------- glitch: a screen snaps to static, rolls, or goes black ---------- */
export async function glitch(api) {
  if (Math.random() < 0.15) return api.base.glitch({}); // now and then, the Matrix's own code shows through
  const el = pick(
    onScreen(SCREENS, 40, 30).filter((e) => !e.matches(":hover")),
  );
  if (!el) return;
  const mode = pick(["static", "static", "roll", "black"]);
  if (mode === "static") {
    const o = cover(el, "wr-gx-static");
    await wait(rand(520, 800));
    o.remove();
    return;
  }
  if (mode === "roll") {
    const o = cover(el, "wr-gx-roll", "<i></i>");
    el.classList.add("wr-rolling");
    await wait(950);
    el.classList.remove("wr-rolling");
    o.remove();
    return;
  }
  const o = cover(el, "wr-gx-black", "<i></i>");
  await wait(1250);
  o.remove();
}

/* ---------- the white rabbit, on a monitor for its second ---------- */
const RABBIT =
  '<svg viewBox="0 0 120 90" aria-hidden="true"><g fill="#FFFDF8"><path d="M38 70c-9 0-15-5-15-12 0-9 9-16 22-18 3-11 10-19 18-19 4 0 7 2 9 5 3-10 7-20 12-20 4 0 4 8 1 17l-3 8c5 3 8 8 8 14 0 4-1 7-4 9 4 3 6 7 6 11 0 4-3 6-7 6H38z"/><circle cx="21" cy="62" r="5"/></g><circle cx="80" cy="35" r="2" fill="#2A2724"/></svg>';
export async function rabbit({ caught }) {
  const screens = onScreen(SCREENS, 90, 62).filter((e) => !e.closest(".chip"));
  const el = pick(screens);
  if (!el) return;
  const o = cover(el, "wr-rabbit", `<div class="wr-rabbit-in">${RABBIT}</div>`);
  o.setAttribute("role", "button");
  o.setAttribute("aria-label", "The white rabbit");
  o.removeAttribute("aria-hidden");
  if (Math.random() < 0.5)
    o.querySelector("svg").style.transform = "scaleX(-1)";
  let done = false;
  o.addEventListener(
    "click",
    () => {
      if (done) return;
      done = true;
      o.remove();
      caught();
    },
    { once: true },
  );
  requestAnimationFrame(() => o.classList.add("on"));
  await wait(1000); // a full second on the screen
  o.classList.remove("on");
  o.classList.add("gone");
  await wait(1500); // gone, but the screen still remembers it was there
  if (!done) o.remove();
}

/* ---------- the crack: open it, and the camera pushes into one of the wall's monitors ---------- */
const dist = (a, b) => {
  const r = a.getBoundingClientRect(),
    s = b.getBoundingClientRect();
  return Math.hypot(
    r.left + r.width / 2 - s.left - s.width / 2,
    r.top + r.height / 2 - s.top - s.height / 2,
  );
};
export async function openCrack(api, el) {
  if (window.THEMES) window.THEMES.unlock("room303");
  await api.showSource(el);
  if (api.me().found.fault) return;
  if (!reduce) {
    const near = onScreen(".wr-tv .wr-scr, #dram, .card .media", 60, 40).sort(
      (a, b) => dist(a, el) - dist(b, el),
    )[0];
    if (near) await pushIn(api, near);
  }
  if (window.MATRIX) window.MATRIX.awaken();
}
// the monitor fills with green code and grows until it is the whole room
async function pushIn(api, scr) {
  const r = scr.getBoundingClientRect(),
    o = document.createElement("div");
  o.className = "wr-push";
  o.setAttribute("aria-hidden", "true");
  o.innerHTML = "<canvas></canvas>";
  document.body.appendChild(o);
  Object.assign(o.style, {
    left: r.left + "px",
    top: r.top + "px",
    width: r.width + "px",
    height: r.height + "px",
  });
  const cv = o.querySelector("canvas"),
    c = api.code.hiDPI(cv, r.width, r.height, 1);
  const draw = api.code.rainField(
    Math.ceil(r.width / 12),
    Math.ceil(r.height / 12),
    api.code.glyphSheet(12),
  );
  const s = Math.max(innerWidth / r.width, innerHeight / r.height) * 1.15,
    dx = innerWidth / 2 - (r.left + r.width / 2),
    dy = innerHeight / 2 - (r.top + r.height / 2);
  const t0 = performance.now(),
    D = 1300;
  let last = t0;
  await new Promise((res) =>
    (function f(now) {
      const t = Math.min(1, (now - t0) / D),
        dt = Math.min(0.05, (now - last) / 1000),
        e = t * t * (3 - 2 * t);
      last = now;
      c.fillStyle = "rgba(1,4,2,.35)";
      c.fillRect(0, 0, r.width, r.height);
      draw(c, dt, () => 1);
      o.style.transform = `translate(${(dx * e).toFixed(1)}px,${(dy * e).toFixed(1)}px) scale(${(1 + (s - 1) * e ** 2.2).toFixed(3)})`;
      if (t < 1) requestAnimationFrame(f);
      else res();
    })(t0),
  );
}

/* ---------- a section swap: the squares are screens changing channel ---------- */
// (the green code squares are hidden in this room; these sepia ones flash instead, each one a small screen)
export function channelTiles(mask) {
  if (reduce) return;
  const main = $("main"),
    T = 80,
    W = parseFloat(mask.style.width),
    H = parseFloat(mask.style.height),
    top = parseFloat(mask.style.top);
  if (!W || !H) return;
  const cv = document.createElement("canvas");
  cv.className = "wr-chan";
  cv.width = Math.ceil(W / 2);
  cv.height = Math.ceil(H / 2);
  Object.assign(cv.style, {
    top: top + "px",
    width: W + "px",
    height: H + "px",
  });
  main.appendChild(cv);
  const c = cv.getContext("2d"),
    tc = Math.ceil(W / T),
    tr = Math.ceil(H / T),
    rt = top - scrollY,
    tiles = [];
  for (let i = 0; i < tc * tr; i++) {
    const y = ((i / tc) | 0) * T;
    if (rt + y + T < 0 || rt + y > innerHeight) continue;
    if (Math.random() < 0.22) {
      const s0 = rand(0, 380);
      tiles.push({
        x: ((i % tc) * T) / 2,
        y: y / 2,
        s0,
        e: s0 + rand(160, 360),
      });
    }
  }
  const snow = new Image();
  snow.src =
    (getComputedStyle(document.documentElement)
      .getPropertyValue("--wr-noise")
      .match(/url\("?(.*?)"?\)/) || [])[1] || "";
  const t0 = performance.now(),
    end = Math.max(0, ...tiles.map((t) => t.e)),
    h = T / 2;
  (function f(now) {
    const ms = now - t0;
    c.clearRect(0, 0, cv.width, cv.height);
    tiles.forEach((t) => {
      if (ms < t.s0 || ms > t.e) return;
      c.globalAlpha = Math.min(1, (t.e - ms) / 120);
      c.fillStyle = "#1A1815";
      c.fillRect(t.x, t.y, h, h);
      if (snow.complete && snow.naturalWidth)
        c.drawImage(
          snow,
          Math.random() * 100,
          Math.random() * 70,
          50,
          40,
          t.x + 2,
          t.y + 2,
          h - 4,
          h - 4,
        );
      c.fillStyle = "rgba(232,214,180,.16)";
      c.fillRect(t.x + 2, t.y + 2, h - 4, h - 4);
      c.strokeStyle = "#2A2D2C";
      c.lineWidth = 2;
      c.strokeRect(t.x + 1, t.y + 1, h - 2, h - 2);
    });
    c.globalAlpha = 1;
    if (ms < end + 30) requestAnimationFrame(f);
    else cv.remove();
  })(t0);
}

/* ---------- Echo: one frame on every screen at once, then they drift apart ---------- */
export async function echo() {
  const screens = onScreen(SCREENS, 30, 22).filter((e) => !e.closest(".chip"));
  if (screens.length < 3) return;
  const v = visitor(),
    tg = tagOf(v),
    stamp = "FRAME " + String(Date.now() % 10000).padStart(4, "0");
  room.react("recognition", 4200);
  const ovs = screens.map((el) => {
    const o = cover(
      el,
      "wr-echo",
      `<canvas></canvas><span>${stamp} · ${tg}</span>`,
    );
    return o;
  });
  await frameNext();
  ovs.forEach((o) =>
    paint(o.querySelector("canvas"), {
      kind: "char",
      reaction: "you",
      turn: 0,
    }),
  );
  ovs.forEach((o) => o.classList.add("on"));
  await wait(1100);
  // out of step again: each lets go at its own moment, with a flick of static
  await Promise.all(
    ovs.map((o) =>
      wait(rand(150, 2600))
        .then(() => {
          o.classList.add("wr-letgo");
          return wait(200);
        })
        .then(() => o.remove()),
    ),
  );
}

/* ---------- Observed: the screens nearest you turn to look at you ---------- */
let cx = innerWidth / 2,
  cy = innerHeight / 2;
addEventListener(
  "pointermove",
  (e) => {
    cx = e.clientX;
    cy = e.clientY;
  },
  { passive: true },
);
const cursorDist = (el) => {
  const b = el.getBoundingClientRect();
  return Math.hypot(b.left + b.width / 2 - cx, b.top + b.height / 2 - cy);
};
export async function observed() {
  const r = room.reaction() === "you" ? "curiosity" : room.reaction();
  const near = onScreen(
    ".card .media, .rec .lsn, #iceRes, .wr-g-scr, .asm",
    60,
    40,
  )
    .sort((a, b) => cursorDist(a) - cursorDist(b))
    .slice(0, 3);
  room.react(r, 3600);
  const ovs = near.map((el) =>
    cover(
      el,
      "wr-echo wr-obs",
      `<canvas></canvas><span>${r === "you" ? "observing" : r} · ${tagOf(visitor())}</span>`,
    ),
  );
  await frameNext();
  ovs.forEach((o, i) => {
    paint(o.querySelector("canvas"), {
      kind: "char",
      reaction: r,
      turn: room.turnFor(near[i], r),
    });
    setTimeout(() => o.classList.add("on"), i * 180);
  });
  await wait(2800);
  await Promise.all(
    ovs.map((o, i) =>
      wait(i * 220)
        .then(() => {
          o.classList.add("wr-letgo");
          return wait(200);
        })
        .then(() => o.remove()),
    ),
  );
}

/* ---------- arriving: a white-out like entering the room, then the monitors power on one by one ---------- */
export async function arrival(api) {
  const white = document.createElement("div");
  white.className = "wr-whiteout";
  white.setAttribute("aria-hidden", "true");
  document.body.appendChild(white);
  api.uncover();
  if (window.SKIN && window.SKIN.whenMounted) await window.SKIN.whenMounted();
  await frameNext();
  await frameNext();
  const screens = onScreen(SCREENS, 20, 14).sort((a, b) => {
    const r = a.getBoundingClientRect(),
      s = b.getBoundingClientRect();
    return (r.top - s.top) * 0.6 + (r.left - s.left);
  });
  const ovs = screens.map((el, i) => {
    const o = fixedCover(el, "wr-boot", "<i></i>");
    o.style.setProperty("--d", (900 + i * 95 + rand(0, 60)).toFixed(0) + "ms");
    return o;
  });
  await frameNext();
  white.classList.add("fade");
  document.documentElement.classList.add("wr-booting");
  await wait(900 + screens.length * 95 + 700);
  document.documentElement.classList.remove("wr-booting");
  ovs.forEach((o) => o.remove());
  white.remove();
}

/* ---------- leaving: the monitors switch off, and the room goes white ---------- */
export async function leave() {
  if (reduce) return;
  const screens = onScreen(SCREENS, 20, 14);
  screens.forEach((el, i) => {
    const o = fixedCover(el, "wr-off-crt", "<i></i>");
    o.style.setProperty("--d", (i * 45 + rand(0, 40)).toFixed(0) + "ms");
  });
  await wait(Math.min(900, screens.length * 45) + 420);
  const white = document.createElement("div");
  white.className = "wr-whiteout in";
  white.setAttribute("aria-hidden", "true");
  document.body.appendChild(white);
  await frameNext();
  white.classList.add("on");
  await wait(700);
}
