// The Matrix effects, hijacked while he spreads (installed over whatever world the page is in, through SKIN.fx):
//   rabbit       it shows up in a tiny black suit and sunglasses; catching it gets "not this time"
//   cracks       they leak black ooze instead of showing the source (heard pouring: shared/sfx.js); one crack in Act 5
//                leaks gold, toward the résumé
//   swaps        the wrong section that slides in is always one of his copies
//   wrong strip  a band of his face, fringed in white and green, across a component
//   impossible   the Penrose loop fills with suits walking round it forever
//   arriving     reloading, the code grid resolves into his faces before it resolves into the page
//   code         his green: darker, regimented
import { smithTile, drawSmith } from "./faces.js";
import { sfx } from "../../shared/sfx.js";

const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const act = () => (window.STATE && window.STATE.story.load().smith.act) || 0;
let goldCrackShown = false;

const RABBIT_SUIT = `<svg viewBox="0 0 56 70" width="56" height="70" aria-hidden="true">
  <path d="M19 4q-4 10 1 22M31 3q5 10-1 23" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none"/>
  <ellipse cx="25" cy="31" rx="12" ry="10" fill="#fff"/>
  <rect x="15" y="27" width="9" height="5" rx="1.5" fill="#000"/><rect x="26" y="27" width="9" height="5" rx="1.5" fill="#000"/><rect x="23" y="28" width="4" height="1.6" fill="#000"/>
  <path d="M13 44q12-6 24 0l3 22H10z" fill="#050505" stroke="#fff" stroke-width="1.2"/>
  <path d="M22 41l3 9 3-9z" fill="#fff"/><path d="M24.2 44h1.6l.8 7-1.6 2-1.6-2z" fill="#000"/></svg>`;

function rabbit(api) {
  const el = document.createElement("div");
  el.className = "mx-rabbit sm-rabbit";
  el.innerHTML = RABBIT_SUIT;
  el.setAttribute("role", "button");
  el.setAttribute("aria-label", "The white rabbit, in a suit");
  api.over(el, {
    left: api.rand(16, innerWidth - 90),
    top: api.rand(84, innerHeight - 90),
  });
  el.addEventListener(
    "click",
    () => {
      el.remove();
      notThisTime();
    },
    { once: true },
  );
  el.classList.add("show");
  return api
    .wait(1000)
    .then(() => {
      el.classList.remove("show");
      return api.wait(1500);
    })
    .then(() => el.remove());
}
function notThisTime() {
  const t = document.createElement("div");
  t.className = "sm-say";
  t.textContent = "not this time.";
  document.body.appendChild(t);
  requestAnimationFrame(() => t.classList.add("on"));
  setTimeout(() => {
    t.classList.remove("on");
    setTimeout(() => t.remove(), 600);
  }, 2200);
}
// cracks leak black ooze; once in Act 5, one leaks gold
function crack(api, first) {
  const gold = act() >= 5 && !goldCrackShown;
  if (gold) goldCrackShown = true;
  const drips = gold
    ? '<i class="sm-leak gold"></i><i class="sm-leak gold l2"></i>'
    : '<i class="sm-leak"></i><i class="sm-leak l2"></i><i class="sm-leak l3"></i>';
  return api.base.crack(first, {
    art: (S) => api.crackSVG(S) + drips,
    cls: gold ? "sm-crack-gold" : "sm-crack",
    open: (el) => {
      sfx.play("slime", { vol: 0.7 });
      if (gold) {
        el.classList.add("pour");
        setTimeout(() => {
          location.href = "../resume/";
        }, 900);
        return;
      }
      el.classList.add("pour");
      setTimeout(() => {
        el.classList.add("seal");
        setTimeout(() => el.remove(), 700);
      }, 2200);
    },
  });
}
// a band of his face across a component
async function wrongPanel(api) {
  const target = api.pick(
    api.onScreen(".panel, .card, .qa, .rec, .ice-stage", 160, Infinity, true),
  );
  if (!target) return;
  const b = target.getBoundingClientRect(),
    w = Math.min(b.width - 16, 520) | 0,
    h =
      Math.min(
        Math.min(b.bottom, innerHeight) - Math.max(b.top, 84) - 16,
        150,
      ) | 0;
  if (w < 160 || h < 70) return;
  const box = document.createElement("div");
  box.className = "mx-swap live sm-band";
  box.setAttribute("aria-hidden", "true");
  const cv = document.createElement("canvas"),
    dpr = Math.min(devicePixelRatio || 1, 2);
  cv.width = w * dpr;
  cv.height = h * dpr;
  cv.style.width = w + "px";
  cv.style.height = h + "px";
  const c = cv.getContext("2d");
  c.scale(dpr, dpr);
  c.fillStyle = "#020302";
  c.fillRect(0, 0, w, h);
  drawSmith(c, w / 2, h * 0.35, h * 1.4, {
    suit: "#020302",
    skin: "#9CA39D",
    shirt: "#D7DCD7",
  });
  box.appendChild(cv);
  api.over(box, {
    left: b.left + api.rand(0, Math.max(0, b.width - w)),
    top: Math.max(b.top, 84) + 8,
  });
  await api.wait(2600);
  box.classList.add("gone");
  await api.wait(400);
  box.remove();
}
// suits walking round the impossible loop
function tribarExtra({ P, N }) {
  const loop = [
    [1, 1],
    [N - 2, 1],
    [1, N - 2],
  ].map(([a, b]) =>
    P(a, b)
      .map((v) => v.toFixed(1))
      .join(" "),
  );
  const d = `M${loop.join("L")}Z`,
    man =
      "M0 -9a3 3.6 0 1 0 .01 0zM-4 -4q4-2 8 0l1 8-2 1-1 6h-1.5l-.5-5-.5 5H-2l-1-6-2-1z";
  return Array.from(
    { length: 9 },
    (_, i) =>
      `<path d="${man}" fill="#000" stroke="#7FD49A" stroke-width=".5"><animateMotion dur="9s" repeatCount="indefinite" begin="-${(i * 1).toFixed(1)}s" path="${d}"/></path>`,
  ).join("");
}
// arriving: the code grid resolves into his faces, square by square, and only then into the page
function arrival(api) {
  const cv = document.createElement("canvas");
  cv.className = "mx-grid";
  document.body.appendChild(cv);
  const W = innerWidth,
    H = innerHeight,
    c = api.code.hiDPI(cv, W, H),
    T = 120,
    tc = Math.ceil(W / T),
    tr = Math.ceil(H / T),
    N = tc * tr;
  const draw = api.code.rainField(
      Math.ceil(W / 14),
      Math.ceil(H / 14),
      api.code.glyphSheet(14),
    ),
    face = smithTile(T, {}, "grid");
  const at = Array.from({ length: N }, () => 500 + Math.random() * 1500),
    FACE = 380,
    FADE = 240;
  const t0 = performance.now();
  let last = t0,
    first = true;
  return new Promise((res) =>
    (function frame(now) {
      const t = now - t0,
        dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      let alive = 0;
      c.clearRect(0, 0, W, H);
      for (let i = 0; i < N; i++) {
        const x = (i % tc) * T,
          y = ((i / tc) | 0) * T,
          s = t - at[i];
        if (s < 0) {
          c.globalAlpha = 1;
          c.fillStyle = "#000";
          c.fillRect(x, y, T, T);
          alive++;
        } else if (s < FACE) {
          c.globalAlpha = 1;
          c.drawImage(face, x, y, T, T);
          alive++;
        } else if (s < FACE + FADE) {
          c.globalAlpha = 1 - (s - FACE) / FADE;
          c.drawImage(face, x, y, T, T);
          alive++;
        }
      }
      c.globalAlpha = 1;
      draw(c, dt, (px, py) => {
        const i =
          Math.min(tc - 1, (px / T) | 0) + Math.min(tr - 1, (py / T) | 0) * tc;
        return t < at[i] ? 1 : 0;
      });
      if (first) {
        first = false;
        api.uncover();
      }
      if (alive) requestAnimationFrame(frame);
      else {
        cv.remove();
        res();
      }
    })(t0),
  );
}

export function install() {
  const SKIN = (window.SKIN = window.SKIN || {});
  SKIN.fx = Object.assign({}, SKIN.fx || {}, {
    code: { head: "#D2EBD9", rgb: "62,138,87", glow: "#3E8A57" },
    tribar: {
      faces: ["#0A0D0B", "#151A17", "#050605"],
      lane: "#3E8A57",
      edge: "#3E8A57",
      loop: "#9FD4AE",
      glow: "rgba(62,138,87,.9)",
    },
    tribarExtra,
    rabbit,
    wrongPanel,
    crack,
    chooseSwap: (cands) => {
      const his = cands.filter((s) => s.classList.contains("sm-copy"));
      return his.length ? his[(Math.random() * his.length) | 0] : null;
    },
    glimpse: (mask) => {
      const s = mask.querySelector("section");
      if (s) s.classList.remove("sm-copy");
    }, // your last look at what it used to be
    arrival: reduce ? null : arrival,
  });
}
