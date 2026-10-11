/* THE MATRIX, AS THE FIELDS HAVE IT, and the world's own events. Green code stays green: out here the Matrix is the
   pods' dream leaking through, sharp against the red.
     crack        a breached pod: the glass shatters and red light bleeds out of it, the fluid running down (clicking
                  it still opens it)
     impossible   a loop of black feed cables that can't exist, energy racing round it
     swaps        the tower turned while you weren't looking: the glimpse squares are neighbouring pods flickering,
                  and the ring's stamp says so
     rabbit       unchanged: a white rabbit in a red-lit field
   Its events (fields.js schedules them through the Matrix layer, one at a time):
     lightning    an arc-blue flash in the clouds lights the whole page for a moment
     sweep        a Sentinel drifts behind the ring on screen, its searchlight passing over the panels; the pods it
                  passes dim, then recover
     harvest      rarely, every pod flares at once and then drops dark for a beat: the machines taking their cut
   install(SKIN) merges the hooks into SKIN.fx. */
import { crackSVG } from "../../matrix/crack.js";

const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const rand = (a, b) => a + Math.random() * (b - a);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const root = document.documentElement;
const F = () => window.FIELDS || {};
const quiet = () => (F().quiet && F().quiet()) || document.hidden;

/* ---------- crack: a breached pod ---------- */
function crackArt(S) {
  const c = S / 2,
    id = "flb" + ((Math.random() * 1e9) | 0);
  // the light bleeding out from under the glass, then the shattered glass over it, tinted by it
  const glow = `<svg class="fl-breach" width="${S}" height="${S}" viewBox="0 0 ${S} ${S}" aria-hidden="true"><defs>
      <radialGradient id="${id}"><stop offset="0" stop-color="#FFD2BE" stop-opacity=".95"/><stop offset=".18" stop-color="#FF6A3A" stop-opacity=".8"/>
        <stop offset=".5" stop-color="#E0322A" stop-opacity=".35"/><stop offset="1" stop-color="#E0322A" stop-opacity="0"/></radialGradient></defs>
      <circle cx="${c}" cy="${c}" r="${c}" fill="url(#${id})"/></svg>`;
  // the shards catch the light from inside; the point of impact is where it pours out, white-hot
  const glass = crackSVG(S)
    .replace(/rgba\(225,235,255,/g, "rgba(255,190,170,")
    .replace(/rgba\(235,242,255,/g, "rgba(255,214,200,")
    .replace(/fill="rgba\(0,0,0,/g, 'fill="rgba(120,14,10,')
    .replace('fill="#000"', 'fill="#FFD2BE"');
  const seep = Array.from(
    { length: 4 },
    (_, k) =>
      `<i class="fl-seep" style="left:${(c + rand(-S * 0.18, S * 0.18)).toFixed(0)}px;animation-delay:${(k * 0.55 + rand(0, 0.3)).toFixed(2)}s"></i>`,
  ).join("");
  return glow + glass + seep;
}

/* ---------- impossible: a loop of feed cables ---------- */
const tribar = {
  faces: ["#1A0B10", "#2E141A", "#0C0508"],
  lane: "#7A1A14",
  edge: "#FF6A3A",
  loop: "#FFD2BE",
  glow: "rgba(255,70,40,.95)",
};

/* ---------- swaps: the tower turned ---------- */
function glimpse(mask) {
  mask.classList.add("fl-glimpse");
}
function onSwap({ wrong, phase }) {
  if (phase !== "swapped" || !wrong) return;
  const s = wrong.querySelector(":scope > .fl-ring b");
  if (!s || s.dataset.was) return;
  s.dataset.was = s.textContent;
  s.textContent = "ROTATED · NOT WHERE YOU LEFT IT";
  setTimeout(() => {
    s.textContent = s.dataset.was;
    delete s.dataset.was;
  }, 5200);
}

/* ---------- lightning: arc blue, for a moment ---------- */
export async function lightning() {
  if (quiet()) return;
  const el = document.createElement("div");
  el.className = "fl-flash";
  el.setAttribute("aria-hidden", "true");
  el.style.setProperty("--fx", rand(15, 85).toFixed(0) + "%");
  document.body.appendChild(el);
  if (reduce) {
    el.style.opacity = ".35";
    await wait(120);
    el.remove();
    return;
  }
  const a = el.animate(
    [
      { opacity: 0 },
      { opacity: 0.95, offset: 0.06 },
      { opacity: 0.15, offset: 0.16 },
      { opacity: 0.7, offset: 0.26 },
      { opacity: 0.08, offset: 0.5 },
      { opacity: 0 },
    ],
    { duration: 760, easing: "linear" },
  );
  await Promise.race([a.finished.catch(() => {}), wait(1000)]); // never hold the scheduler if frames stall
  el.remove();
  await wait(rand(400, 900));
}

/* ---------- the Sentinel sweep ---------- */
const SENTINEL = `<svg viewBox="0 0 320 170" aria-hidden="true"><defs>
    <radialGradient id="flSnE"><stop offset="0" stop-color="#FFE0D2"/><stop offset=".35" stop-color="#FF2A1A"/><stop offset="1" stop-color="#FF2A1A" stop-opacity="0"/></radialGradient></defs>
  <g class="fl-sn-tails" fill="none" stroke="#050304" stroke-linecap="round">
    ${[
      [78, 9],
      [86, 8],
      [94, 7],
      [70, 6],
      [102, 6],
      [62, 5],
      [110, 5],
      [90, 4],
    ]
      .map(
        ([y, w], k) =>
          `<path d="M206 ${y}C170 ${y + (k % 2 ? 14 : -12)} 140 ${y + (k % 2 ? -10 : 16)} 100 ${y + ((k % 3) - 1) * 10}S40 ${y + (k % 2 ? 22 : -20)} ${8 + k * 6} ${y + (k % 2 ? 6 : -8)}" stroke-width="${w}"/>`,
      )
      .join("")}
  </g>
  <path d="M198 86C196 60 226 42 262 46C292 50 312 70 310 90C308 112 286 126 256 126C222 126 200 110 198 86Z" fill="#070405"/>
  <path d="M206 104C220 122 250 128 280 120C296 114 306 104 309 94" fill="none" stroke="rgba(255,80,50,.4)" stroke-width="2"/>
  <path d="M214 62C232 48 262 44 286 52" fill="none" stroke="rgba(150,160,190,.22)" stroke-width="1.5"/>
  <g fill="#050304">${[
    [250, 128, 236, 152],
    [266, 128, 262, 158],
    [282, 124, 290, 150],
    [298, 116, 312, 138],
  ]
    .map(
      ([x1, y1, x2, y2]) =>
        `<path d="M${x1 - 3} ${y1}Q${(x1 + x2) / 2 + 6} ${(y1 + y2) / 2} ${x2} ${y2}L${x2 + 2} ${y2 - 1}Q${(x1 + x2) / 2 + 9} ${(y1 + y2) / 2 - 2} ${x1 + 3} ${y1}Z"/>`,
    )
    .join("")}</g>
  <g>${[
    [282, 78, 7],
    [296, 86, 5],
    [270, 90, 5],
    [288, 98, 4],
    [300, 72, 4],
    [276, 70, 3.5],
    [262, 80, 3],
  ]
    .map(
      ([x, y, r]) =>
        `<circle cx="${x}" cy="${y}" r="${r * 2.4}" fill="url(#flSnE)" opacity=".5"/><circle cx="${x}" cy="${y}" r="${r * 0.7}" fill="#FFD8C8"/>`,
    )
    .join("")}</g>
</svg>`;
export async function sweep() {
  if (quiet() || (reduce && Math.random() < 0.5)) return;
  const right = Math.random() < 0.5,
    y = rand(0.1, 0.28) * innerHeight,
    dur = reduce ? 1 : rand(7800, 9600);
  const box = document.createElement("div");
  box.className = "fl-sweep" + (right ? "" : " flip");
  box.setAttribute("aria-hidden", "true");
  box.style.top = y + "px";
  box.innerHTML = SENTINEL;
  const beam = document.createElement("div");
  beam.className = "fl-beam";
  beam.setAttribute("aria-hidden", "true");
  beam.style.top = y + 70 + "px";
  document.body.append(box, beam);
  if (reduce) {
    await wait(2500);
    box.remove();
    beam.remove();
    return;
  }
  const W = innerWidth,
    from = right ? -360 : W + 40,
    to = right ? W + 40 : -360;
  const path = [
    { transform: `translate(${from}px,0)` },
    {
      transform: `translate(${(from + to) / 2}px,${rand(-18, 18).toFixed(0)}px)`,
    },
    { transform: `translate(${to}px,0)` },
  ];
  const a1 = box.animate(path, {
    duration: dur,
    easing: "cubic-bezier(.35,0,.65,1)",
  });
  // the beam rides under its head and swings as it goes
  const hx = right ? 280 : 40;
  const a2 = beam.animate(
    [0, 0.5, 1].map((t, k) => ({
      transform: `translate(${(from + (to - from) * t + hx).toFixed(0)}px,0) rotate(${[-24, 14, -10][k]}deg)`,
    })),
    { duration: dur, easing: "cubic-bezier(.35,0,.65,1)" },
  );
  // the pods it passes dim while it's over the page, then recover
  await wait(dur * 0.3);
  if (F().to) F().to(0.55, 0.06);
  await wait(dur * 0.4);
  if (F().to) F().to(1, 0.04);
  await Promise.race([
    Promise.all([a1.finished, a2.finished]).catch(() => {}),
    wait(dur * 0.4),
  ]);
  box.remove();
  beam.remove();
}

/* ---------- the harvest: every pod flares, then drops dark for a beat ---------- */
export async function harvest() {
  if (quiet()) return;
  const f = F(),
    flare = document.createElement("div");
  flare.className = "fl-flare";
  flare.setAttribute("aria-hidden", "true");
  document.body.appendChild(flare);
  root.classList.add("fl-harvest");
  if (f.to) f.to(1.7, 0.3);
  if (!reduce)
    flare.animate(
      [{ opacity: 0 }, { opacity: 1, offset: 0.3 }, { opacity: 0.85 }],
      { duration: 700, fill: "forwards" },
    );
  await wait(reduce ? 300 : 800);
  root.classList.remove("fl-harvest");
  root.classList.add("fl-drained");
  if (f.to) f.to(0.12, 0.25);
  if (!reduce)
    flare.animate([{ opacity: 0.85 }, { opacity: 0 }], {
      duration: 260,
      fill: "forwards",
    });
  else flare.style.opacity = 0;
  await wait(reduce ? 600 : 1300);
  root.classList.remove("fl-drained");
  if (f.to) f.to(1, 0.05);
  await wait(900);
  flare.remove();
}

export function install(SKIN) {
  SKIN.fx = Object.assign(SKIN.fx || {}, { crackArt, tribar, glimpse, onSwap });
  const f = (window.FIELDS = window.FIELDS || { level: 1, lamp: 1, fire: {} });
  f.fire = Object.assign(f.fire || {}, { lightning, sweep, harvest }); // for testing: FIELDS.fire.sweep()
}
