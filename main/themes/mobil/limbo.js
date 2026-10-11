/* MOBIL AVE, the station repeats (walking sideways). Now and then, walking on to the next bay, you arrive at a
   platform you already passed: the bay you walk into is covered by a copy of an earlier one, and its MOBIL quietly
   reads LIMBO (the letters slide into their new places). Walk on, or wait a little, and it flickers out; the real bay
   was there all along. The sideways version of the Matrix's section swap, which only works on a page read top to
   bottom (phones keep that one).
   rail.js says where the walk is ('mb:walk' with {to: the bay being approached, at: the bay you're in, from}); MOBIL.fire.limbo() makes the next one
   certain. Never the first two bays, the payphone's or the tunnel; never while a trolley or another effect is on. */
import { rearrange } from "./fx.js";

const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const root = document.documentElement;
const GAP = 60000,
  CHANCE = 0.25,
  LINGER = 8000;
let last = -Infinity,
  forced = false,
  shown = null;

function cover(bay, from) {
  const M = window.MATRIX;
  if (!M) return;
  const pool = [...document.querySelectorAll("main > section")].filter(
    (s) => s !== bay && s.id !== "hero" && from.includes(s),
  );
  if (!pool.length) return;
  const src = pool[(Math.random() * pool.length) | 0];
  const c = M.api.inertClone(src);
  c.classList.add("mb-limbo-bay");
  c.style.left = bay.offsetLeft + "px";
  bay.parentElement.appendChild(c);
  shown = { c, bay, t: setTimeout(() => off(), LINGER) };
  last = performance.now();
  forced = false;
  // the sign: the same five letters, each sliding to its place in LIMBO
  requestAnimationFrame(() =>
    c.querySelectorAll(".mb-name").forEach((n) => rearrange(n, "LIMBO")),
  );
}
function off() {
  if (!shown) return;
  const { c, t } = shown;
  shown = null;
  clearTimeout(t);
  c.classList.add("out");
  setTimeout(() => c.remove(), 320);
}

export function arm() {
  if (reduce || window.MOBIL_LIMBO) return;
  window.MOBIL_LIMBO = true;
  document.addEventListener("mb:walk", (e) => {
    const { to, at, from } = e.detail;
    if (shown && to !== shown.bay && at !== shown.bay) off(); // walked away from it
    if (shown || !to || to.tagName !== "SECTION" || to.id === "contact") return;
    const bays = [...to.parentElement.children].filter((b) =>
      b.matches("section, .mb-runout"),
    );
    if (
      bays.indexOf(to) < 2 ||
      root.classList.contains("mb-trolley") ||
      (window.MATRIX && window.MATRIX.state.busy)
    )
      return;
    if (!forced && (performance.now() - last < GAP || Math.random() >= CHANCE))
      return;
    cover(to, from);
  });
  window.MOBIL = Object.assign(window.MOBIL || {}, {
    fire: Object.assign((window.MOBIL || {}).fire || {}, {
      limbo: () => {
        forced = true;
      },
    }),
  });
}
