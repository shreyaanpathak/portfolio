// 8. The Architect's room (its look is matrix/room.css, the same whichever world you came from): a curved wall of
// monitors in charcoal bezels, the Architect on the big screen in the middle saying his piece (typed out under the
// wall), the visitor on the others, as a character, reacting, and everyone else who's been here (the shared table:
// visitor.js); and a door either side of the wall. The left one leads to the White Room's page; the right one to what
// you came for (events/nospoon.js). hooks.portrait(cv, v, reaction, w, h) lets a takeover put someone else on them.
//   In any other world it's off the page, over it: reached only by the white rabbit or the console, and its left door
//   travels to the White Room, landing on its page past the room (WHITE_PAN).
//   In the White Room it's the top of the page (inline): its left door swings open on the light and the view pans down
//   to the rest of the page; the rabbit (or the console) pans back up to it.
import { $, mx, reduce } from "./state.js";
import { hiDPI } from "./code.js";
import { me, store, tag } from "./visitor.js";
import { sfx } from "../shared/sfx.js";

export const hooks = { portrait: null };
const room = $("#architect");
const inline = !!room && window.THEME_ID === "white" && window.top === window;
const WHITE_PAN = "white.pan"; // (sessionStorage: arriving through the room's left door, the White Room pans down to its page)
const PAN = { ms: 1500, light: 300 }; // (the pan's length; how long the door's light holds before it fades as you go)
let beforeRoom = null;

// the view, eased from where it is to the top of el (under the sticky nav); the left door's light spilling in as it
// starts. Resolves when it's there.
export async function pan(el, door = null) {
  const nav = $(".nav"),
    y0 = scrollY,
    y1 = Math.max(
      0,
      el.getBoundingClientRect().top + scrollY - (nav ? nav.offsetHeight : 0),
    );
  const light = document.createElement("div");
  light.className = "ar-pan";
  light.setAttribute("aria-hidden", "true");
  document.body.appendChild(light);
  if (door) door.classList.add("opening");
  requestAnimationFrame(() => light.classList.add("on"));
  setTimeout(() => light.classList.remove("on"), reduce ? 0 : PAN.light);
  const ms = reduce ? 0 : PAN.ms,
    ease = (u) => (u < 0.5 ? 4 * u ** 3 : 1 - (2 - 2 * u) ** 3 / 2);
  await new Promise((res) => {
    const t0 = performance.now();
    (function step(now) {
      const u = ms ? Math.min(1, (now - t0) / ms) : 1;
      scrollTo({ top: y0 + (y1 - y0) * ease(u), behavior: "instant" });
      if (u < 1) requestAnimationFrame(step);
      else res();
    })(t0);
  });
  if (door) door.classList.remove("opening");
  setTimeout(() => light.remove(), 900);
}
const toPage = (door) => pan($("main"), door);

export function openRoom() {
  if (inline) {
    buildRoom();
    return pan(room);
  } // (it's on the page: back up to it)
  if (!room || mx.roomOpen) return;
  mx.roomOpen = true;
  beforeRoom = document.activeElement;
  room.hidden = false;
  document.documentElement.style.overflow = "hidden";
  room.scrollTop = 0;
  requestAnimationFrame(() => room.classList.add("open"));
  buildRoom(); // drawn on entry, while the screens have a size
  $("#roomX").focus({ preventScroll: true });
}
export function closeRoom() {
  if (!mx.roomOpen) return;
  mx.roomOpen = false;
  room.classList.remove("open");
  document.documentElement.style.overflow = "";
  setTimeout(() => {
    if (!mx.roomOpen) room.hidden = true;
  }, 420);
  if (beforeRoom && beforeRoom.focus) beforeRoom.focus({ preventScroll: true });
  if (mx.announce && window.THEMES) {
    const id = mx.announce;
    mx.announce = null;
    setTimeout(() => window.THEMES.coords(id), 700);
  }
}
// the room at the top of the White Room's page, in the flow: no longer a dialog, nothing to close
function placeInline() {
  $("main").before(room);
  room.hidden = false;
  room.classList.add("inline", "open");
  room.setAttribute("role", "region");
  room.removeAttribute("aria-modal");
  requestAnimationFrame(() => buildRoom());
  // arriving through the room's left door from another world: on through it, down to the page
  let through = false;
  try {
    through = !!sessionStorage.getItem(WHITE_PAN);
    sessionStorage.removeItem(WHITE_PAN);
  } catch {
    /* storage is blocked (a private window): go on without it */
  }
  if (through)
    document.addEventListener(
      "matrix:ready",
      () => toPage(room.querySelector(".ar-door.left")),
      { once: true },
    );
}
const NARROW = matchMedia("(max-width: 860px)"); // (the wall's two layouts: matrix.css)
export function initRoom() {
  if (!room) return;
  if (inline) placeInline();
  NARROW.addEventListener("change", () => {
    if (inline || mx.roomOpen) buildRoom();
  }); // (the wall laid out again for its new width)
  $("#roomX").addEventListener("click", closeRoom);
  // the left door: the White Room's page (here, down to it; from another world, travelling there: the rabbit has
  // already put it on the map)
  const left = room.querySelector(".ar-door.left"),
    right = room.querySelector(".ar-door.right");
  if (left)
    left.addEventListener("click", () => {
      sfx.play("part", { vol: 0.5 });
      if (inline) return toPage(left);
      const T = window.THEMES;
      if (!T) return closeRoom();
      mx.announce = null;
      if (window.STATE) window.STATE.themes.unlock("white");
      try {
        sessionStorage.setItem(WHITE_PAN, "1");
      } catch {
        /* storage is blocked (a private window): go on without it */
      }
      T.go("white");
    });
  if (right)
    right.addEventListener("click", () =>
      import("../events/nospoon.js")
        .then((m) => m.nospoon())
        .catch((e) => console.error("the other door failed", e)),
    );
  addEventListener("keydown", (e) => {
    if (e.key === "Escape" && mx.roomOpen) closeRoom();
  });
}
// the visitors' hair on the wall: every style frames the head (nobody's bald), in a tone that stands out from the
// screen behind it (near black, or a light grey a quarter of the time), with a rim of light along its top so it reads
// as hair against the dark. Each style traces its outline (head units: the head is 52 wide, its top at -39).
const HAIR = {
  tones: { dark: [4, 16], light: [150, 205] },
  light: 0.25,
  styles: [
    (c) => c.ellipse(0, -16, 28.5, 27, 0, Math.PI, 0), // a short crop
    (c) => {
      c.ellipse(0, -16, 29, 27, 0, Math.PI, 0);
      c.rect(-30, -18, 8, 46);
      c.rect(22, -18, 8, 46);
    }, // long, down past the ears
    (c) => c.ellipse(3, -17, 29.5, 27, -0.12, Math.PI, 0), // swept to one side
    (c) => {
      for (let a = Math.PI * 1.02; a < Math.PI * 2; a += Math.PI / 9) {
        c.moveTo(Math.cos(a) * 25 + 8, -14 + Math.sin(a) * 24);
        c.arc(Math.cos(a) * 25, -14 + Math.sin(a) * 24, 8, 0, Math.PI * 2);
      }
    }, // curls
  ],
};
function drawHair(c, style, tone) {
  c.fillStyle = `rgb(${tone},${tone},${tone + 2})`;
  c.beginPath();
  HAIR.styles[style](c);
  c.fill();
  // a few strands, a shade off the hair, from the crown outward
  c.strokeStyle = `rgba(${tone > 100 ? "60,60,62" : "58,60,64"},.4)`;
  c.lineWidth = 1.2;
  c.beginPath();
  for (const x of [-16, -6, 4, 14]) {
    c.moveTo(x * 0.3, -40);
    c.quadraticCurveTo(x * 0.8, -36, x * 1.2, -24);
  }
  c.stroke();
  // the rim of light along its top
  c.strokeStyle = "rgba(235,240,245,.3)";
  c.lineWidth = 1.6;
  c.beginPath();
  c.ellipse(0, -16, 28, 27, 0, Math.PI * 1.12, Math.PI * 1.88);
  c.stroke();
}
// a character, in grey, on a CRT: seeded by the visitor, posed by the reaction
export function portrait(cv, v, reaction, w, h) {
  if (hooks.portrait) return hooks.portrait(cv, v, reaction, w, h);
  const c = hiDPI(cv, w, h, 2);
  let s = v.id || 1;
  const r = () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
  const hair = (r() * HAIR.styles.length) | 0,
    shades = r() < 0.62,
    skin = (150 + r() * 60) | 0,
    [lo, hi] = r() < HAIR.light ? HAIR.tones.light : HAIR.tones.dark,
    hairTone = (lo + r() * (hi - lo)) | 0;
  const g = c.createRadialGradient(w / 2, h * 0.45, 4, w / 2, h / 2, w * 0.7);
  g.addColorStop(0, "#4A4B4E");
  g.addColorStop(1, "#141516");
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  const S = h / 150,
    cx = w / 2,
    cy = h * 0.47;
  const tilt =
    {
      denial: -0.1,
      anger: 0.04,
      curiosity: 0.12,
      recognition: 0,
      doubt: -0.06,
      acceptance: 0.02,
      "déjà vu": 0.09,
      defiance: -0.03,
      you: 0,
    }[reaction] || 0;
  c.save();
  c.translate(cx, cy);
  c.rotate(tilt);
  c.scale(S, S);
  // shoulders and the coat's collar
  c.fillStyle = "#1E1F21";
  c.beginPath();
  c.moveTo(-70, 90);
  c.quadraticCurveTo(-60, 42, -20, 34);
  c.lineTo(20, 34);
  c.quadraticCurveTo(60, 42, 70, 90);
  c.fill();
  c.strokeStyle = "#3A3B3E";
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(-20, 36);
  c.lineTo(-6, 62);
  c.moveTo(20, 36);
  c.lineTo(6, 62);
  c.stroke();
  c.fillStyle = `rgb(${skin - 20},${skin - 20},${skin - 22})`;
  c.fillRect(-9, 22, 18, 16);
  // head
  const hg = c.createLinearGradient(-28, -40, 28, 30);
  hg.addColorStop(0, `rgb(${skin + 25},${skin + 25},${skin + 22})`);
  hg.addColorStop(1, `rgb(${skin - 30},${skin - 30},${skin - 32})`);
  c.fillStyle = hg;
  c.beginPath();
  c.ellipse(0, -6, 26, 33, 0, 0, Math.PI * 2);
  c.fill();
  drawHair(c, hair, hairTone);
  // eyes or shades, brows, mouth: the reaction lives here
  const brow = {
    anger: [0.35, -0.35],
    curiosity: [-0.3, 0],
    doubt: [0, -0.25],
    denial: [0, 0],
    recognition: [-0.15, -0.15],
    acceptance: [0, 0],
    "déjà vu": [-0.2, 0.1],
    defiance: [0.2, -0.2],
    you: [0, 0],
  }[reaction] || [0, 0];
  c.strokeStyle = `rgb(${hairTone},${hairTone},${hairTone})`;
  c.lineWidth = 2.4;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(-17, -15 - brow[0] * 8);
  c.lineTo(-5, -15 + brow[0] * 8);
  c.moveTo(5, -15 + brow[1] * 8);
  c.lineTo(17, -15 - brow[1] * 8);
  c.stroke();
  if (shades) {
    c.fillStyle = "#0B0B0C";
    c.beginPath();
    c.roundRect(-19, -9, 15, 9, 3);
    c.roundRect(4, -9, 15, 9, 3);
    c.fill();
    c.fillRect(-4, -7, 8, 2);
    c.fillStyle = "rgba(255,255,255,.35)";
    c.fillRect(-16, -8, 4, 2);
    c.fillRect(7, -8, 4, 2);
  } else {
    c.fillStyle = "#151516";
    const wide = reaction === "recognition" || reaction === "déjà vu" ? 3 : 2.2;
    c.beginPath();
    c.arc(-11, -5, wide, 0, Math.PI * 2);
    c.arc(11, -5, wide, 0, Math.PI * 2);
    c.fill();
  }
  c.strokeStyle = "#3B3536";
  c.lineWidth = 2;
  c.beginPath();
  if (reaction === "anger" || reaction === "denial") {
    c.moveTo(-9, 16);
    c.quadraticCurveTo(0, 11, 9, 16);
  } else if (reaction === "recognition" || reaction === "déjà vu") {
    c.ellipse(0, 14, 4, 5, 0, 0, Math.PI * 2);
  } else if (reaction === "acceptance" || reaction === "curiosity") {
    c.moveTo(-9, 13);
    c.quadraticCurveTo(0, 18, 9, 13);
  } else if (reaction === "defiance") {
    c.moveTo(-9, 15);
    c.lineTo(9, 12);
  } else {
    c.moveTo(-8, 14);
    c.lineTo(8, 14);
  }
  c.stroke();
  c.restore();
  // grain
  const img = c.getImageData(0, 0, cv.width, cv.height),
    d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (Math.random() - 0.5) * 26;
    d[i] += n;
    d[i + 1] += n;
    d[i + 2] += n;
  }
  c.putImageData(img, 0, 0);
}
// him: white hair swept back, a short white beard, a pale grey suit, quite still
export function architect(cv, w, h) {
  const c = hiDPI(cv, w, h, 2);
  const g = c.createRadialGradient(w / 2, h * 0.45, 4, w / 2, h / 2, w * 0.7);
  g.addColorStop(0, "#55565A");
  g.addColorStop(1, "#17181A");
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  const S = h / 150;
  c.save();
  c.translate(w / 2, h * 0.47);
  c.scale(S, S);
  // the suit, the white shirt, the tie
  c.fillStyle = "#B9BAB6";
  c.beginPath();
  c.moveTo(-72, 92);
  c.quadraticCurveTo(-62, 42, -21, 33);
  c.lineTo(21, 33);
  c.quadraticCurveTo(62, 42, 72, 92);
  c.fill();
  c.fillStyle = "#ECECE8";
  c.beginPath();
  c.moveTo(-15, 34);
  c.lineTo(0, 66);
  c.lineTo(15, 34);
  c.fill();
  c.fillStyle = "#6E6F6C";
  c.beginPath();
  c.moveTo(-4, 40);
  c.lineTo(4, 40);
  c.lineTo(6, 72);
  c.lineTo(0, 78);
  c.lineTo(-6, 72);
  c.fill();
  c.strokeStyle = "#8C8D89";
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(-21, 35);
  c.lineTo(-7, 66);
  c.moveTo(21, 35);
  c.lineTo(7, 66);
  c.stroke();
  // the head
  const hg = c.createLinearGradient(-28, -40, 28, 30);
  hg.addColorStop(0, "#E2DCD3");
  hg.addColorStop(1, "#A49C91");
  c.fillStyle = hg;
  c.beginPath();
  c.ellipse(0, -6, 25, 32, 0, 0, Math.PI * 2);
  c.fill();
  // white hair swept back, and the beard
  c.fillStyle = "#F2F1EE";
  c.beginPath();
  c.ellipse(0, -27, 27, 16, 0, Math.PI, 0);
  c.fill();
  c.fillRect(-27, -28, 6, 22);
  c.fillRect(21, -28, 6, 22);
  c.beginPath();
  c.moveTo(-23, 2);
  c.quadraticCurveTo(-22, 30, 0, 32);
  c.quadraticCurveTo(22, 30, 23, 2);
  c.quadraticCurveTo(12, 14, 0, 13);
  c.quadraticCurveTo(-12, 14, -23, 2);
  c.fill();
  // eyes, brows, a mouth set in the beard
  c.fillStyle = "#26272A";
  c.beginPath();
  c.arc(-10, -5, 2, 0, Math.PI * 2);
  c.arc(10, -5, 2, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = "#F2F1EE";
  c.lineWidth = 2.6;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(-16, -13);
  c.lineTo(-5, -12);
  c.moveTo(5, -12);
  c.lineTo(16, -13);
  c.stroke();
  c.strokeStyle = "#5B534D";
  c.lineWidth = 1.8;
  c.beginPath();
  c.moveTo(-6, 19);
  c.lineTo(6, 19);
  c.stroke();
  c.restore();
  const img = c.getImageData(0, 0, cv.width, cv.height),
    d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (Math.random() - 0.5) * 22;
    d[i] += n;
    d[i + 1] += n;
    d[i + 2] += n;
  }
  c.putImageData(img, 0, 0);
}
// his words, typed out under the wall (all at once with reduced motion)
let typing = 0;
function say() {
  const el = $("#architect .ar-say .typed");
  if (!el) return;
  const text = el.dataset.say || "",
    still = matchMedia("(prefers-reduced-motion: reduce)").matches,
    run = ++typing;
  if (still) {
    el.textContent = text;
    return;
  }
  el.textContent = "";
  let i = 0;
  (function next() {
    if (run !== typing || !(mx.roomOpen || inline)) return;
    i++;
    el.textContent = text.slice(0, i);
    if (i < text.length) setTimeout(next, text[i - 1] === "." ? 380 : 26);
  })();
}
let snow = null;
export function snowTile() {
  if (snow) return snow;
  const cv = document.createElement("canvas");
  cv.width = 160;
  cv.height = 120;
  const c = cv.getContext("2d"),
    img = c.createImageData(160, 120);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = (Math.random() * 200) | 0;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  c.putImageData(img, 0, 0);
  return (snow = cv.toDataURL());
}
const esc = (t) =>
  String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`); // (names on the wall can come from anyone)
// the wall's small screens: at least WALL.least of them (your reactions fill a wall with few others on it), in whole
// rows (on a wide screen two rows of four beside his, then rows of six; on a narrow one rows of three under it)
const WALL = {
  least: { wide: 14, narrow: 9 },
  beside: 8,
  row: { wide: 6, narrow: 3 },
};
const REACT = [
  "denial",
  "curiosity",
  "anger",
  "doubt",
  "recognition",
  "déjà vu",
  "acceptance",
];
function wallScreens(ME, others, narrow) {
  const least = narrow ? WALL.least.narrow : WALL.least.wide,
    row = narrow ? WALL.row.narrow : WALL.row.wide;
  const smalls = [
    { v: ME, react: "you" },
    ...others.map((v) => ({ v, react: "you" })),
  ]; // (you, as you are; then everyone else)
  REACT.forEach((rc) => {
    if (smalls.length < least) smalls.push({ v: ME, react: rc });
  });
  const lead = narrow ? 0 : WALL.beside,
    rows = Math.max(
      0,
      Math.ceil((Math.max(smalls.length, least) - lead) / row),
    );
  while (smalls.length < lead + rows * row) smalls.push({ v: null }); // (screens waiting for a signal)
  return [{ arch: true, big: true }, ...smalls]; // (him on the big screen in the middle)
}
export async function buildRoom() {
  const wall = $("#tvWall");
  if (!wall) return;
  const ME = me(),
    visitors = await store.list(),
    others = visitors.filter((v) => v.id !== ME.id);
  const narrow = NARROW.matches,
    screens = wallScreens(ME, others, narrow);
  // the wall curves toward you: outer columns turn inward
  wall.innerHTML = screens
    .map(
      (
        s,
        i,
      ) => `<div class="tv${s.big ? " big" : ""}" data-i="${i}"><div class="scr">${s.v || s.arch ? "<canvas></canvas>" : `<div class="noise" style="background-image:url(${snowTile()})"></div>`}</div>
    <div class="cap">${s.arch ? "<span>The Architect</span><span>speaking</span>" : s.v ? (s.v === ME && s.react === "you" ? `<span>${esc(s.v.name)} · anomaly ${tag(s.v)}</span><span>you</span>` : `<span>${esc(s.v.name)}</span><span>${s.react === "you" ? tag(s.v) : s.react}</span>`) : "<span>no signal</span><span>awaiting</span>"}</div></div>`,
    )
    .join("");
  requestAnimationFrame(() => {
    [...wall.children].forEach((tv) => {
      const box = tv.getBoundingClientRect(),
        wr = wall.getBoundingClientRect(),
        mid = (box.left + box.width / 2 - wr.left) / wr.width;
      if (!narrow)
        tv.style.setProperty("--ry", ((0.5 - mid) * 34).toFixed(1) + "deg");
      const s = screens[+tv.dataset.i],
        cv = tv.querySelector("canvas");
      if (cv) {
        const sr = cv.parentElement.getBoundingClientRect(),
          W = Math.max(80, sr.width),
          H = Math.max(60, sr.height);
        if (s.arch) architect(cv, W, H);
        else portrait(cv, s.v, s.react, W, H);
      }
    });
  });
  const days = Math.max(0, Math.round((Date.now() - ME.first) / 864e5));
  const seen = others.length
    ? ` ${others.length} other${others.length === 1 ? "" : "s"} on record.`
    : "";
  $("#roomNote").textContent =
    `This browser is anomaly ${tag(ME)}, known as ${ME.name}. Visits: ${ME.visits}. First seen ${days ? days + " days ago" : "today"}. Deepest chip reached: ${ME.deepest}.${seen} Screens without a signal are waiting for the next anomaly.`;
  say();
}
