/* MOBIL AVE, the station's dressing and its lights. The station itself is drawn behind the page (scene.js); this adds
   what stands on the page, once, after it's built (SKIN.mount):
     every section   the enamel plaque: MOBIL AVE, then the platform and the section (the tiled look)
     experience      the torn collage poster, the only irregular thing on the platform
     contact         the tunnel mouth: the portal, the wet wall, cables, old graffiti, a red signal; a lamp over the phone
   The lights are the scene's strip lights: SKIN.scene (lamps.dim, lamps.cut, hold) and tubeOver(el) for the effects.
   A tube on screen flickers now and then. Reduced motion: all the dressing, nothing moves. */
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[(Math.random() * a.length) | 0];
const root = document.documentElement;
const NAME = '<span class="mb-name">MOBIL</span> AVE';

/* ---------- the plaque: MOBIL AVE, the platform and the section (the tiled look) ---------- */
function plaque(sec, i) {
  const html = `<div class="mb-plaque" aria-hidden="true"><b>${NAME}</b><small>platform ${String(i + 1).padStart(2, "0")} · ${sec.dataset.name}</small></div>`;
  if (sec.id === "hero") {
    const col = sec.querySelector(".hero > div");
    if (col) col.insertAdjacentHTML("afterbegin", html);
    return;
  }
  const wrap = sec.querySelector(":scope > .wrap");
  if (wrap) wrap.insertAdjacentHTML("afterbegin", html);
}
const tubes = () =>
  [...document.querySelectorAll(".mb-scene .mb-tube")].filter((t) => {
    const r = t.getBoundingClientRect();
    return r.right > 0 && r.left < innerWidth;
  });

/* ---------- the tunnel mouth at the end of the page ---------- */
function cables() {
  // three cables along the tunnel wall, sagging between brackets, drawn in the portal's own box (1000 x 600)
  let s = "";
  [
    [96, 7, "#0B100E"],
    [118, 5, "#141B18"],
    [140, 9, "#070A09"],
  ].forEach(([y, w, c], k) => {
    let d = `M-10 ${y}`;
    for (let x = -10; x < 1010; x += 170) {
      const sag = 16 + ((k * 7 + x) % 13);
      d += `Q${x + 85} ${y + sag} ${x + 170} ${y}`;
    }
    s += `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round"/><path d="${d}" stroke="rgba(190,240,215,.08)" stroke-width="1" fill="none" transform="translate(0 -${(w / 2.6).toFixed(1)})"/>`;
  });
  for (let x = -10; x < 1010; x += 170)
    s += `<rect x="${x - 3}" y="88" width="6" height="60" fill="#1A221E"/><rect x="${x - 3}" y="88" width="1.5" height="60" fill="rgba(200,240,220,.08)"/>`;
  return `<svg class="mb-cables" viewBox="0 0 1000 600" preserveAspectRatio="none" aria-hidden="true">${s}</svg>`;
}
function tunnelMouth() {
  const c = document.getElementById("contact");
  if (!c || c.querySelector(".mb-portal")) return;
  c.insertAdjacentHTML(
    "afterbegin",
    `<div class="mb-portal" aria-hidden="true">${cables()}<i class="mb-graf"></i><i class="mb-deep"></i><i class="mb-signal"><b></b><b></b></i></div>`,
  );
  const top = c.querySelector(".exit-top");
  if (top)
    top.insertAdjacentHTML(
      "beforebegin",
      '<div class="mb-warn" aria-hidden="true">Trains only beyond this point</div>',
    );
  const ph = c.querySelector("#phone");
  if (ph)
    ph.insertAdjacentHTML(
      "beforebegin",
      '<i class="mb-lamp" aria-hidden="true"></i>',
    );
}

/* ---------- the collage, once ---------- */
function poster() {
  const intro = document.querySelector("#experience .intro");
  if (!intro || intro.querySelector(".mb-poster")) return;
  intro.insertAdjacentHTML(
    "beforeend",
    '<figure class="mb-poster" aria-hidden="true"><img src="themes/mobil/tex/collage.webp" alt="" loading="lazy" decoding="async"></figure>',
  );
}

/* ---------- lights ---------- */
let held = false,
  shade = null;
const quiet = () =>
  held ||
  document.hidden ||
  (document.getElementById("architect") &&
    !document.getElementById("architect").hidden);
function shadeEl() {
  if (!shade) {
    shade = document.createElement("div");
    shade.className = "mb-shade";
    shade.setAttribute("aria-hidden", "true");
    document.body.appendChild(shade);
  }
  return shade;
}
export const lamps = {
  // the station's lights sag (a train drawing power, or something passing): one overlay, tubes dimmer
  dim(on) {
    root.classList.toggle("mb-dim", !!on);
    shadeEl().classList.toggle("on", !!on);
  },
  // out for ms, then they strike again, stuttering
  cut(ms = 700) {
    root.classList.remove("mb-back");
    root.classList.add("mb-out");
    shadeEl().classList.add("out");
    setTimeout(() => {
      root.classList.remove("mb-out");
      shade.classList.remove("out");
      root.classList.add("mb-back");
      setTimeout(() => root.classList.remove("mb-back"), 1150);
    }, ms);
  },
};
export function hold(on) {
  held = !!on;
}
// the strip light nearest above an element: the effects kill and flicker it
export function tubeOver(el) {
  if (!el) return null;
  const r = el.getBoundingClientRect(),
    x = r.left + r.width / 2;
  let best = null,
    bd = Infinity;
  tubes().forEach((t) => {
    const b = t.getBoundingClientRect(),
      d = Math.abs(b.left + b.width / 2 - x);
    if (d < bd) {
      bd = d;
      best = t;
    }
  });
  return best;
}
export function flicker(t, cls = "flick", ms = 1200) {
  if (!t || t.classList.contains(cls)) return;
  t.classList.add(cls);
  setTimeout(() => t.classList.remove(cls), ms);
}
function ambient() {
  flicker(pick(tubes()), Math.random() < 0.3 ? "stutter" : "flick", 1400);
}

export function dress() {
  if (root.classList.contains("mb-tiled"))
    [...document.querySelectorAll("main > section[data-chip]")].forEach(
      (sec, i) => plaque(sec, i),
    );
  tunnelMouth();
  poster();
  window.SKIN.scene = { lamps, hold };
  if (!reduce)
    (function next() {
      setTimeout(
        () => {
          if (!quiet()) ambient();
          next();
        },
        rand(6, 14) * 1000,
      );
    })();
  window.MOBIL = Object.assign(window.MOBIL || {}, {
    lamps,
    tubeOver,
    flicker,
    fire: Object.assign((window.MOBIL || {}).fire || {}, { flicker: ambient }),
  });
}
