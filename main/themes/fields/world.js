/* THE FIELDS, mounted: what fields.css dresses once the page is up, and the world's lights.
   - Every ring of the tower gets its stamp (TOWER 07 · RING 03), etched by the machines, and fog pooled at its base
     that drifts while the ring is on screen.
   - The pods breathe: slow waves of red roll down the pod stacks at the edges of the page (two narrow fixed layers,
     moved by transform only, so they never repaint the page).
   - The lights: FIELDS.lamp is how lit the pods are (the pod field in the hero reads it every frame), and one dark
     layer over the world dims with it. A Sentinel dims them, an EMP cuts them and they stutter back on (SKIN.scene);
     the harvest and the Sentinel sweep (fx.js) move FIELDS.level the same way.
   Everything rests while the tab is hidden, while the Architect's room is open, or while something holds the world.
   Reduced motion: the stamps and the fog, nothing moves. */
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const root = document.documentElement;
const $ = (s) => document.querySelector(s);
const two = (n) => String(n).padStart(2, "0");

/* ---------- the stamps and the fog ---------- */
function stamp(sec, i, n) {
  if (sec.querySelector(":scope > .fl-ring")) return;
  const ring = sec.dataset.depth || "ring " + two(i);
  const where =
    i === 0
      ? "CROWN · STORM LINE"
      : i === n - 1
        ? "BASE · FEED TRUNK"
        : ring.toUpperCase();
  sec.insertAdjacentHTML(
    "beforeend",
    `<div class="fl-ring" aria-hidden="true">TOWER 07 · <b>${where}</b></div>`,
  );
}
function fog(sec) {
  if (sec.querySelector(":scope > .fl-fog")) return;
  sec.insertAdjacentHTML(
    "beforeend",
    '<div class="fl-fog" aria-hidden="true"><i></i></div>',
  );
}

/* ---------- the pods breathing: a wave of red rolling down each stack ---------- */
function breath() {
  const el = document.createElement("div");
  el.className = "fl-breath";
  el.setAttribute("aria-hidden", "true");
  el.innerHTML = '<i class="l"></i><i class="r"></i>';
  document.body.appendChild(el);
  return el;
}

/* ---------- the lights ---------- */
function lights(F) {
  let dark = null,
    darkT = 0,
    cutT = 0,
    stutter = [];
  const want = { lamp: 1 };
  // one dark layer over the world, there only while it's needed; its opacity follows how lit the pods are
  function shade() {
    const v = Math.min(F.lamp, F.level),
      a = Math.max(0, Math.min(1, (1 - v) * 1.15));
    clearTimeout(darkT);
    if (a > 0.01 && !dark) {
      dark = document.createElement("div");
      dark.className = "fl-dark";
      dark.setAttribute("aria-hidden", "true");
      document.body.appendChild(dark);
      void dark.offsetWidth;
    }
    if (dark) dark.style.opacity = a.toFixed(3);
    if (a <= 0.01 && dark)
      darkT = setTimeout(() => {
        if (dark && Math.min(F.lamp, F.level) > 0.99) {
          dark.remove();
          dark = null;
        }
      }, 1300);
  }
  // FIELDS.level is moved by the world's events; FIELDS.lamp by the Matrix layer. Both ease toward their targets.
  let raf = 0;
  function ease() {
    raf = 0;
    const k = 0.14;
    let moving = false;
    if (Math.abs(F.lamp - want.lamp) > 0.005) {
      F.lamp += (want.lamp - F.lamp) * k;
      moving = true;
    } else F.lamp = want.lamp;
    if (F.levelTo !== undefined) {
      if (Math.abs(F.level - F.levelTo) > 0.005) {
        F.level += (F.levelTo - F.level) * (F.levelK || 0.12);
        moving = true;
      } else F.level = F.levelTo;
    }
    shade();
    if (moving) raf = requestAnimationFrame(ease);
  }
  const go = () => {
    if (!raf) raf = requestAnimationFrame(ease);
  };
  F.to = (level, k) => {
    F.levelTo = level;
    F.levelK = k;
    go();
  }; // fx.js: F.to(.4) dims the pods, F.to(1) brings them back
  const set = (v) => {
    want.lamp = v;
    go();
  };
  return {
    dim(on) {
      set(on ? 0.45 : 1);
    },
    cut(ms = 700) {
      clearTimeout(cutT);
      stutter.forEach(clearTimeout);
      stutter = [];
      want.lamp = F.lamp = 0.04;
      shade();
      // out, then the pods stutter back on
      cutT = setTimeout(
        () =>
          [
            [0, 0.5],
            [110, 0.12],
            [230, 0.8],
            [380, 0.25],
            [520, 1],
          ].forEach(([at, v]) => stutter.push(setTimeout(() => set(v), at))),
        ms,
      );
    },
  };
}

export function mount(SKIN) {
  const F = (window.FIELDS = window.FIELDS || { level: 1, lamp: 1, fire: {} });
  F.level = F.level || 1;
  F.lamp = F.lamp || 1;
  const secs = [...document.querySelectorAll("main > section[data-chip]")];
  secs.forEach((s, i) => {
    stamp(s, i, secs.length);
    fog(s);
  });

  // which rings are on screen: their fog drifts and the cistern's pulses climb only there
  const seen = new IntersectionObserver(
    (es) =>
      es.forEach((e) => e.target.classList.toggle("fl-on", e.isIntersecting)),
    { rootMargin: "80px 0px" },
  );
  secs.forEach((s) => seen.observe(s));

  // resting: the tab hidden, the Architect's room open, or something holding the world
  let held = false;
  const room = $("#architect");
  const rest = () =>
    root.classList.toggle(
      "fl-rest",
      held || document.hidden || !!(room && !room.hidden),
    );
  document.addEventListener("visibilitychange", rest);
  if (room)
    new MutationObserver(rest).observe(room, {
      attributes: true,
      attributeFilter: ["hidden"],
    });
  function hold(on) {
    held = !!on;
    rest();
  }

  if (!reduce) breath();
  const lamps = lights(F);
  SKIN.scene = { lamps, hold };
  Object.assign(F, {
    lamps,
    hold,
    quiet: () => held || document.hidden || !!(room && !room.hidden),
  });
}
