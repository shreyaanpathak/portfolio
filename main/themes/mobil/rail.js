/* MOBIL AVE, walking the platform. On a wide screen the page doesn't scroll down: each section is a bay of the
   station, the bays stand side by side, and scrolling walks you along them. A bay taller than the screen is walked
   down first, then the walk carries on sideways to the next one. The last bay is the tunnel.
   The page keeps its own vertical scroll (the wheel, the keyboard, the scrollbar and everything that reads scrollY go
   on working): <main> is fixed to the screen, the document is made as tall as the walk, and the scroll position is
   turned into main.scrollLeft and each bay's scrollTop. Nothing is transformed, so every rect the page measures is
   where it looks. Links to a section, Tab, a #hash on arrival and a reload all land on the right bay. Each bay is fitted
   to the screen (fit()), so the walk is sideways only; a bay that can't fit even at 60% is walked down as before.
   Narrower than 1200 px it's an ordinary page, and the station behind it drifts sideways as you scroll.
   window.MOBIL_RAIL = {offsetOf(id), current(), length(), relayout(), destroy()}. */
import { mount as sceneMount, setX } from "./scene.js";

const MQ = matchMedia("(min-width: 1200px)");
const root = document.documentElement;
const KEY = "mb.rail.y";
let on = false,
  bays = [],
  vStart = [],
  vLen = [],
  total = 0,
  cur = 0,
  space = null,
  raf = 0,
  ro = null;
let moved = [],
  built = false; // built: the first build has happened (a reload's saved place is used once)   // what was moved into place, to put back: [el, parent, nextSibling]
let shown = -1,
  toward = -1,
  at = -1;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const main = () => document.querySelector("main");
const bayOf = (el) => el && bays.find((b) => b.contains(el));

// a bay fits the screen: its content is laid out for a wide, short bay (mobil.css), and if it is still taller than
// the room between the bay's padding (the strip lights above, the platform's edge below) it is scaled down to fit,
// never below 60%. Measured with the zoom cleared and set again in the same moment, so nothing watching sees a change.
function fit(b) {
  const w = b.querySelector(":scope > .wrap");
  if (!w) return;
  w.style.zoom = "";
  // how far the whole bay runs over (the footer and anything else in it included), taken out of the content's height
  const over = b.scrollHeight - b.clientHeight,
    h = w.getBoundingClientRect().height;
  const z =
    over > 0
      ? Math.max(0.6, Math.floor((1 - over / h) * 1000) / 1000 - 0.002)
      : 1;
  w.style.zoom = z < 1 ? String(z) : "";
}

// the walk: a sideways leg into each bay (one screen wide), then its vertical leg (whatever still doesn't fit)
function measure() {
  const W = innerWidth,
    H = innerHeight;
  bays.forEach(fit);
  let t = 0;
  vStart = [];
  vLen = [];
  bays.forEach((b, i) => {
    if (i) t += W;
    vStart[i] = t;
    vLen[i] = Math.max(0, b.scrollHeight - b.clientHeight);
    t += vLen[i];
  }); // a bay can be shorter than the screen (it ends at the platform's edge)
  total = t;
  space.style.height = total + H + "px";
  // the ticks on the platform strip, where each bay starts
  bays.forEach((b, i) => {
    if (b._tick)
      b._tick.style.left = (total ? (vStart[i] / total) * 100 : 0) + "%";
  });
}

// put the walk at y
function apply(y) {
  raf = 0;
  if (!on) return;
  const W = innerWidth;
  y = clamp(y, 0, total);
  let i = 0;
  while (i < bays.length - 1 && y >= vStart[i + 1] - W) i++; // the bay whose sideways leg or vertical leg we're on
  let left, down;
  // between bays, the one we're heading for (standing at a bay's start isn't setting off for the next)
  const heading = i > 0 && y > vStart[i] - W && y < vStart[i] ? i : -1;
  if (i > 0 && y < vStart[i]) {
    left = W * (i - 1) + (y - (vStart[i] - W));
    down = 0;
    cur = y - (vStart[i] - W) < W / 2 ? i - 1 : i;
  } else {
    left = W * i;
    down = y - vStart[i];
    cur = i;
  }
  bays.forEach((b, k) => {
    const want = k < i ? vLen[k] : k > i ? 0 : down;
    if (b.scrollTop !== want) b.scrollTop = want;
  });
  const m = main();
  if (m.scrollLeft !== left) m.scrollLeft = left;
  setX(left);
  if (cur !== shown) mark();
  // say where the walk is (limbo.js listens): the bay being approached, the bay you're in, the bays already passed
  if (heading !== toward || cur !== at) {
    toward = heading;
    at = cur;
    document.dispatchEvent(
      new CustomEvent("mb:walk", {
        detail: {
          to: heading > 0 ? bays[heading] : null,
          at: bays[cur],
          from: heading > 0 ? bays.slice(0, heading) : [],
        },
      }),
    );
  }
}
// the bay you're in is the one lit on the platform strip, and the strip says which platform it is (the bus's own
// observer can lag a jump, so the walk says it directly)
function mark() {
  shown = cur;
  const secs = bays.filter((b) => b.tagName === "SECTION");
  bays.forEach((b, k) => {
    b.classList.toggle("on", k === cur);
    if (b._tick) b._tick.classList.toggle("on", k === cur);
  });
  const b = bays[cur],
    lbl = document.querySelector(".mb-mlbl");
  if (lbl && b)
    lbl.textContent =
      b.tagName === "SECTION"
        ? `platform ${String(secs.indexOf(b) + 1).padStart(2, "0")} · ${b.dataset.name || b.id}`
        : "end of the line";
}
const onScroll = () => {
  if (!raf) raf = requestAnimationFrame(() => apply(scrollY));
  try {
    sessionStorage.setItem(KEY, location.pathname + "|" + Math.round(scrollY));
  } catch {
    /* storage is blocked (a private window): go on without it */
  }
};

// where an element is on the walk: its bay's vertical leg, as far down as it sits in the bay
function yOf(el) {
  const b = bayOf(el);
  if (!b) return null;
  const i = bays.indexOf(b),
    within =
      el.getBoundingClientRect().top -
      b.getBoundingClientRect().top +
      b.scrollTop;
  return vStart[i] + clamp(within - 120, 0, vLen[i]);
}
function go(y, smooth) {
  scrollTo({ top: y, behavior: smooth ? "smooth" : "instant" });
  if (!smooth) apply(y); // at once, so a re-layout right after knows which bay we're in
  requestAnimationFrame(() => apply(scrollY));
}

function onClick(e) {
  const a = e.target.closest && e.target.closest('a[href^="#"]');
  if (!a || !on) return;
  const t = document.getElementById(
    decodeURIComponent(a.getAttribute("href").slice(1)),
  );
  const y = t && bays.includes(t) ? vStart[bays.indexOf(t)] : yOf(t);
  if (y === null || y === undefined) return;
  e.preventDefault();
  history.replaceState(null, "", a.getAttribute("href"));
  go(y, !matchMedia("(prefers-reduced-motion: reduce)").matches);
}
function onFocus(e) {
  if (!on) return;
  const y = yOf(e.target);
  if (y === null) return;
  const r = e.target.getBoundingClientRect(),
    seen =
      bays[cur] === bayOf(e.target) && r.top >= 0 && r.bottom <= innerHeight;
  if (seen) return requestAnimationFrame(() => apply(scrollY)); // the browser may have nudged a scroll box: undo it
  go(y, false);
}

// keep the walk in step when a bay's content changes size (an answer opening, an image arriving) or the screen does
let relT = 0,
  pin = null;
function repin() {
  if (on && pin) {
    const y = bays.includes(pin) ? vStart[bays.indexOf(pin)] : yOf(pin);
    if (y !== null && Math.abs(scrollY - y) > 1) go(y, false);
  }
}
function relayout() {
  if (!on) return;
  if (pin) {
    measure();
    return repin();
  }
  // keep the place relative to the bay we're in: down inside it, or part of the way to a neighbour
  const i = cur,
    within = scrollY - vStart[i];
  measure();
  // only move if the new measurements put this place somewhere else (a jump here would cut short a walk in progress)
  const y = vStart[i] + clamp(within, -innerWidth, vLen[i] + innerWidth);
  if (Math.abs(y - scrollY) > 1) go(y, false);
  else apply(scrollY);
}
const later = () => {
  clearTimeout(relT);
  relT = setTimeout(relayout, 120);
};

function build() {
  if (on) return;
  const m = main();
  if (!m) return;
  const keep = cur;
  const move = (el, parent, before = null) => {
    if (!el || el.parentNode === parent) return;
    moved.push([el, el.parentNode, el.nextSibling]);
    parent.insertBefore(el, before);
  };
  // the footer goes with the payphone, the tunnel becomes the last bay
  move(
    document.querySelector("body > footer"),
    document.getElementById("contact") || m,
  );
  move(document.querySelector(".mb-runout"), m);
  bays = [...m.querySelectorAll(":scope > section, :scope > .mb-runout")];
  space = document.createElement("div");
  space.id = "mbRailSpace";
  space.setAttribute("aria-hidden", "true");
  m.after(space);
  root.classList.add("mb-rail");
  on = true;
  history.scrollRestoration = "manual";
  measure();
  ro = new ResizeObserver(later);
  bays.forEach((b) => [...b.children].forEach((c) => ro.observe(c)));
  // where to start: the bay we were on before a resize, the place a reload or Back left off, or a #hash
  const hash =
    location.hash &&
    document.getElementById(decodeURIComponent(location.hash.slice(1)));
  const nav = (performance.getEntriesByType("navigation")[0] || {}).type;
  let saved = null;
  try {
    const [p, y] = (sessionStorage.getItem(KEY) || "").split("|");
    if (p === location.pathname) saved = +y;
  } catch {
    /* storage is blocked (a private window): go on without it */
  }
  const back =
    (nav === "reload" || nav === "back_forward") && saved !== null && !built;
  const y = keep
    ? vStart[keep]
    : back
      ? saved
      : hash && bayOf(hash)
        ? bays.includes(hash)
          ? vStart[bays.indexOf(hash)]
          : yOf(hash)
        : 0;
  built = true;
  go(y, false);
  // arriving with a #hash, the browser makes its own jump to the section (as if the page were read top to bottom) as
  // the page settles; until the visitor does anything, the bay stays pinned
  if (hash && bayOf(hash) && !back) {
    pin = hash;
    const release = () => {
      pin = null;
      ["wheel", "keydown", "pointerdown", "touchstart"].forEach((t) =>
        removeEventListener(t, release, true),
      );
    };
    ["wheel", "keydown", "pointerdown", "touchstart"].forEach((t) =>
      addEventListener(t, release, true),
    );
    [0, 120, 400, 1000, 2000].forEach((ms) => setTimeout(repin, ms));
    setTimeout(release, 4000);
  }
}

function destroy() {
  if (!on) return;
  const id = bays[cur] && bays[cur].id;
  on = false;
  if (ro) ro.disconnect();
  ro = null;
  bays.forEach((b) => {
    b.scrollTop = 0;
    if (b._tick) b._tick.style.left = "";
    const w = b.querySelector(":scope > .wrap");
    if (w) w.style.zoom = "";
  });
  main().scrollLeft = 0;
  root.classList.remove("mb-rail");
  if (space) space.remove();
  space = null;
  moved
    .reverse()
    .forEach(([el, parent, next]) =>
      parent.insertBefore(el, next && next.parentNode === parent ? next : null),
    );
  moved = [];
  history.scrollRestoration = "auto";
  const s = id && document.getElementById(id);
  scrollTo({
    top: s ? s.getBoundingClientRect().top + scrollY - 70 : 0,
    behavior: "instant",
  });
}

// narrower than 1200 px: the station drifts sideways at half the scroll
const drift = () => {
  if (!on) setX(scrollY * 0.5);
};

export function rail() {
  if (window.MOBIL_RAIL) return window.MOBIL_RAIL;
  sceneMount();
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("scroll", drift, { passive: true });
  document.addEventListener("click", onClick, true);
  document.addEventListener("focusin", onFocus);
  // the address's #section changing (typed, or Back and Forward between sections) walks to that bay
  addEventListener("hashchange", () => {
    const t =
      on &&
      location.hash &&
      document.getElementById(decodeURIComponent(location.hash.slice(1)));
    const y = t && (bays.includes(t) ? vStart[bays.indexOf(t)] : yOf(t));
    if (y !== null && y !== undefined && y !== false) go(y, false);
  });
  addEventListener("resize", () => {
    if (MQ.matches && !on) build();
    else if (!MQ.matches && on) destroy();
    else later();
  });
  // the Matrix's overlays sit in the bay they're over, so they travel with it (matrix/dom.js over())
  window.SKIN.overHost = (r) => {
    if (!on) return null;
    const x = r.left + (r.width || 0) / 2,
      y = r.top + (r.height || 0) / 2;
    return (
      bays.find((b) => {
        const q = b.getBoundingClientRect();
        return x >= q.left && x < q.right && y >= q.top && y < q.bottom;
      }) || null
    );
  };
  window.MOBIL_RAIL = {
    offsetOf: (id) => {
      const i = bays.findIndex(
        (b) =>
          b.id === id || (id === "runout" && b.classList.contains("mb-runout")),
      );
      return i < 0 ? null : vStart[i];
    },
    // the bay you're in; on a narrow screen, the section under the middle of it
    current: () => {
      if (on) {
        const b = bays[cur];
        return !b ? "" : b.id || "runout";
      }
      const y = innerHeight / 2,
        s = [...document.querySelectorAll("main > section")].find((el) => {
          const r = el.getBoundingClientRect();
          return r.top <= y && r.bottom > y;
        });
      return s ? s.id : "";
    },
    length: () => total,
    relayout,
    destroy,
  };
  if (MQ.matches) build();
  else drift();
  return window.MOBIL_RAIL;
}
