// THE WHITE ROOM's screens: the visitor's character as the wall shows them, the other channels a monitor can be
// tuned to, and the list of every screen on the page (for the effects that switch, echo and glitch them).
// The character is the one the Architect's room draws (matrix/room.js, seeded by the visitor the same way), re-graded
// to the room's sepia and able to turn its head: turn -1 looks to its left of the screen, 1 to the right.

export const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
export const rand = (a, b) => a + Math.random() * (b - a);
export const pick = (a) => a[(Math.random() * a.length) | 0];
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export const visitor = () =>
  (window.MATRIX && window.MATRIX.me && window.MATRIX.me()) ||
  (window.STATE && window.STATE.visitor()) || {
    id: 0x1a2f0000,
    name: "Anomaly",
  };
export const tagOf = (v) =>
  "0x" +
  (((v && v.id) || 0) >>> 16).toString(16).toUpperCase().padStart(4, "0");

/* ---------- every screen on the page: what echoes, glitches and powers on ---------- */
// (the wall's own monitors first; then each component's screens)
export const SCREENS = [
  ".wr-tv .wr-scr",
  "#dram",
  ".wr-g-scr",
  "#spark",
  ".card .media",
  ".rec .lsn",
  ".asm",
  ".wr-lmon .wr-scr",
  "#iceRes",
  ".mrow .cpu-out",
  ".kb",
  ".qa.open .a",
  ".chip .die",
  ".wr-phone-scr",
].join(", ");
// the screens at least partly on screen now, big enough to matter
export function onScreen(sel = SCREENS, minW = 34, minH = 26) {
  return [...document.querySelectorAll(sel)].filter((el) => {
    if (el.closest(".mx-truth, .mx-swap, #architect")) return false;
    const r = el.getBoundingClientRect();
    return (
      r.width >= minW &&
      r.height >= minH &&
      r.bottom > 70 &&
      r.top < innerHeight - 10 &&
      r.right > 0 &&
      r.left < innerWidth
    );
  });
}
export const radius = (el) => getComputedStyle(el).borderRadius || "8px";

/* ---------- the character ---------- */
const POSE = {
  // tilt, brow (left, right), how wide the eyes, mouth
  you: { tilt: 0, brow: [0, 0], eye: 2.2, mouth: "flat" },
  anger: { tilt: 0.04, brow: [0.42, 0.42], eye: 2, mouth: "frown", lean: 1.05 },
  denial: { tilt: -0.12, brow: [0.05, 0.05], eye: 0, mouth: "flat" },
  curiosity: { tilt: 0.13, brow: [-0.34, 0.02], eye: 2.6, mouth: "smile" },
  doubt: { tilt: -0.06, brow: [0, -0.28], eye: 2, mouth: "side" },
  recognition: { tilt: 0, brow: [-0.18, -0.18], eye: 3, mouth: "o" },
  "déjà vu": { tilt: 0.09, brow: [-0.22, 0.1], eye: 3, mouth: "o" },
  acceptance: { tilt: 0.02, brow: [0, 0], eye: 1.6, mouth: "smile" },
};
export const REACTIONS = Object.keys(POSE);
// the visitor's look, from their id (the same draws as the Architect's room)
function looks(v) {
  let s = v.id || 1;
  const r = () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
  const hair = (r() * 4) | 0,
    shades = r() < 0.62,
    skin = (150 + r() * 60) | 0,
    hairTone = (30 + r() * 50) | 0;
  return { hair, shades, skin, hairTone };
}
const warm = (g, k = 1) =>
  `rgb(${Math.min(255, (g * 1.04 * k) | 0)},${Math.min(255, (g * k) | 0)},${Math.min(255, (g * 0.9 * k) | 0)})`;
// draw the character into c (w x h css px): reaction from POSE, turn in [-1, 1]; cam {zoom, dx} frames the shot.
// Filmed the way the wall shows Neo: a dark figure in a high-collared coat against the bright room, in grayscale
// with the screens' warmth, lit softly from the side it turns toward, the white room rimming its shoulders.
const egg = (c, x, hw) => {
  // the head: wide at the cheekbones, narrowing to the chin
  c.beginPath();
  c.moveTo(x, -39);
  c.bezierCurveTo(x + hw * 0.72, -39, x + hw * 1.05, -27, x + hw * 1.04, -9);
  c.bezierCurveTo(x + hw * 1.02, 8, x + hw * 0.78, 22, x + hw * 0.32, 29);
  c.quadraticCurveTo(x, 33, x - hw * 0.32, 29);
  c.bezierCurveTo(x - hw * 0.78, 22, x - hw * 1.02, 8, x - hw * 1.04, -9);
  c.bezierCurveTo(x - hw * 1.05, -27, x - hw * 0.72, -39, x, -39);
  c.closePath();
};
function hairPath(c, style, x, hw) {
  c.beginPath();
  if (style === 1) {
    // longer, to the jaw
    c.moveTo(x - hw * 1.2, 18);
    c.bezierCurveTo(x - hw * 1.32, -10, x - hw * 1.3, -46, x, -47);
    c.bezierCurveTo(x + hw * 1.3, -46, x + hw * 1.32, -10, x + hw * 1.2, 18);
    c.lineTo(x + hw * 0.98, 14);
    c.bezierCurveTo(x + hw * 1.02, -6, x + hw * 0.9, -22, x + hw * 0.55, -27);
    c.quadraticCurveTo(x, -31, x - hw * 0.55, -27);
    c.bezierCurveTo(x - hw * 0.9, -22, x - hw * 1.02, -6, x - hw * 0.98, 14);
    c.closePath();
  } else if (style === 2) {
    // swept to one side
    c.moveTo(x - hw * 1.06, -10);
    c.bezierCurveTo(x - hw * 1.12, -40, x - hw * 0.4, -48, x + hw * 0.3, -46);
    c.bezierCurveTo(x + hw * 1.08, -42, x + hw * 1.14, -24, x + hw * 1.06, -10);
    c.quadraticCurveTo(x + hw * 0.9, -24, x + hw * 0.4, -28);
    c.quadraticCurveTo(x - hw * 0.3, -24, x - hw * 0.9, -16);
    c.closePath();
  } else if (style === 3) {
    // close-cropped
    c.moveTo(x - hw * 1.04, -12);
    c.bezierCurveTo(x - hw * 1.06, -38, x - hw * 0.6, -42, x, -42);
    c.bezierCurveTo(x + hw * 0.6, -42, x + hw * 1.06, -38, x + hw * 1.04, -12);
    c.quadraticCurveTo(x + hw * 0.8, -30, x, -32);
    c.quadraticCurveTo(x - hw * 0.8, -30, x - hw * 1.04, -12);
    c.closePath();
  } else {
    // short, combed back
    c.moveTo(x - hw * 1.08, -8);
    c.bezierCurveTo(x - hw * 1.16, -40, x - hw * 0.62, -47, x, -47);
    c.bezierCurveTo(x + hw * 0.62, -47, x + hw * 1.16, -40, x + hw * 1.08, -8);
    c.quadraticCurveTo(x + hw * 0.96, -26, x + hw * 0.5, -29);
    c.quadraticCurveTo(x, -33, x - hw * 0.5, -29);
    c.quadraticCurveTo(x - hw * 0.96, -26, x - hw * 1.08, -8);
    c.closePath();
  }
}
export function character(c, w, h, v, reaction = "you", turn = 0, cam = {}) {
  const L = looks(v),
    P = POSE[reaction] || POSE.you,
    zoom = cam.zoom || 1,
    dx = cam.dx || 0;
  const g = c.createRadialGradient(
    w * (0.5 - turn * 0.06),
    h * 0.38,
    2,
    w / 2,
    h * 0.45,
    w * 0.8,
  );
  g.addColorStop(0, "#E6E0D4");
  g.addColorStop(0.55, "#C7C0B2");
  g.addColorStop(1, "#827C70");
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  // the room behind, out of focus: two seams of the white wall and the floor's edge
  c.fillStyle = "rgba(90,84,74,.13)";
  c.fillRect(w * (0.17 + dx * 0.5), 0, Math.max(1, w * 0.012), h * 0.8);
  c.fillRect(w * (0.84 + dx * 0.5), 0, Math.max(1, w * 0.012), h * 0.8);
  c.fillStyle = "rgba(90,84,74,.15)";
  c.fillRect(0, h * 0.8, w, Math.max(1, h * 0.012));
  const S = (h / 132) * zoom,
    cx = w * (0.5 + dx),
    cy = h * (0.5 + (zoom - 1) * 0.12),
    tx = turn * 9,
    hx = tx * 0.35;
  c.save();
  c.translate(cx, cy);
  c.rotate(P.tilt);
  c.scale(S * (P.lean || 1), S * (P.lean || 1));
  // the coat: shoulders, a high collar standing round the neck, the lapels; the room's light along the top
  const sh = turn * 4;
  c.fillStyle = "#141311";
  c.beginPath();
  c.moveTo(-96, 130);
  c.lineTo(-86, 74);
  c.bezierCurveTo(-80, 52, -52, 44 + sh * 0.4, -24 + hx * 0.4, 38);
  c.lineTo(-17 + hx * 0.5, 20);
  c.lineTo(17 + hx * 0.5, 20);
  c.lineTo(24 + hx * 0.4, 38);
  c.bezierCurveTo(52, 44 - sh * 0.4, 80, 52, 86, 74);
  c.lineTo(96, 130);
  c.closePath();
  c.fill();
  c.strokeStyle = "rgba(255,250,240,.2)";
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(-86, 74);
  c.bezierCurveTo(-80, 52, -52, 44 + sh * 0.4, -24 + hx * 0.4, 38);
  c.moveTo(86, 74);
  c.bezierCurveTo(80, 52, 52, 44 - sh * 0.4, 24 + hx * 0.4, 38);
  c.stroke();
  // the neck, in the collar's shadow
  c.fillStyle = warm(L.skin - 52);
  c.beginPath();
  c.moveTo(-10 + hx, 16);
  c.lineTo(10 + hx, 16);
  c.lineTo(9 + hx * 1.1, 34);
  c.lineTo(-9 + hx * 1.1, 34);
  c.fill();
  c.strokeStyle = "#2E2B27";
  c.lineWidth = 1.4;
  c.beginPath();
  c.moveTo(-17 + hx * 0.5, 20);
  c.lineTo(-8 + hx, 44);
  c.lineTo(-2 + hx, 70);
  c.moveTo(17 + hx * 0.5, 20);
  c.lineTo(8 + hx, 44);
  c.lineTo(2 + hx, 70);
  c.stroke();
  // ears, then the head: lit from the side it turns toward
  const hw = 24.5 * (1 - Math.abs(turn) * 0.08);
  c.fillStyle = warm(L.skin - 34);
  [-1, 1].forEach((sd) => {
    if (Math.abs(turn) > 0.3 && sd === Math.sign(turn)) return;
    c.beginPath();
    c.ellipse(hx + sd * hw * 1.02, -6, 4.2, 7.5, 0, 0, Math.PI * 2);
    c.fill();
  });
  const lit = turn < 0 ? -1 : 1,
    hg = c.createLinearGradient(hx - 30 * lit, -30, hx + 30 * lit, 20);
  hg.addColorStop(0, warm(L.skin - 48));
  hg.addColorStop(0.55, warm(L.skin - 4));
  hg.addColorStop(1, warm(L.skin + 20));
  c.fillStyle = hg;
  egg(c, hx, hw);
  c.fill();
  c.save();
  egg(c, hx, hw);
  c.clip();
  const sg = c.createRadialGradient(hx, 30, 2, hx, 20, 26);
  sg.addColorStop(0, "rgba(40,32,26,.32)");
  sg.addColorStop(1, "rgba(40,32,26,0)");
  c.fillStyle = sg;
  c.fillRect(hx - 30, -10, 60, 50); // under the jaw
  c.fillStyle = "rgba(40,32,26,.16)";
  c.beginPath();
  c.ellipse(hx + tx - 10, -6, 9, 6, 0, 0, Math.PI * 2);
  c.ellipse(hx + tx + 10, -6, 9, 6, 0, 0, Math.PI * 2);
  c.fill(); // the eye sockets
  c.restore();
  // hair, dark, with a dull sheen where the room's light catches it
  const hg2 = c.createLinearGradient(0, -48, 0, 10);
  hg2.addColorStop(0, warm(Math.min(54, L.hairTone + 6)));
  hg2.addColorStop(1, warm(Math.max(14, L.hairTone - 26)));
  c.fillStyle = hg2;
  hairPath(c, L.hair, hx * 0.9, hw);
  c.fill();
  c.strokeStyle = "rgba(255,250,240,.14)";
  c.lineWidth = 2;
  c.beginPath();
  c.arc(hx * 0.9 + lit * 4, -30, hw * 0.8, Math.PI * 1.15, Math.PI * 1.55);
  c.stroke();
  // the face, moved toward where it looks
  const fx = hx + tx * 0.75,
    b = P.brow;
  c.strokeStyle = warm(Math.max(20, Math.min(50, L.hairTone - 6)));
  c.lineWidth = 2.6;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(-16 + fx, -15 - b[0] * 7);
  c.quadraticCurveTo(-11 + fx, -17 - b[0] * 2, -5 + fx, -15 + b[0] * 7);
  c.moveTo(5 + fx, -15 + b[1] * 7);
  c.quadraticCurveTo(11 + fx, -17 - b[1] * 2, 16 + fx, -15 - b[1] * 7);
  c.stroke();
  c.strokeStyle = "rgba(40,32,26,.32)";
  c.lineWidth = 1.5;
  c.beginPath();
  c.moveTo(fx + lit * 1, -6);
  c.quadraticCurveTo(fx + 3 * lit + turn * 3, 6, fx - 1, 8);
  c.stroke(); // the nose
  c.fillStyle = "rgba(40,32,26,.3)";
  c.beginPath();
  c.ellipse(fx - 3, 8.5, 1.6, 1, 0, 0, Math.PI * 2);
  c.ellipse(fx + 3, 8.5, 1.6, 1, 0, 0, Math.PI * 2);
  c.fill();
  if (L.shades) {
    // small dark oval lenses, a thin bridge, the room's light in them
    c.fillStyle = "#0A0908";
    c.beginPath();
    c.ellipse(-10 + fx, -6, 7.6, 4.6, 0, 0, Math.PI * 2);
    c.ellipse(10 + fx, -6, 7.6, 4.6, 0, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = "#0A0908";
    c.lineWidth = 1.4;
    c.beginPath();
    c.moveTo(-3 + fx, -7);
    c.quadraticCurveTo(fx, -9, 3 + fx, -7);
    c.moveTo(-17.5 + fx, -7);
    c.lineTo(-hw + hx, -8);
    c.moveTo(17.5 + fx, -7);
    c.lineTo(hw + hx, -8);
    c.stroke();
    c.fillStyle = "rgba(255,250,240,.55)";
    c.beginPath();
    c.ellipse(-12 + fx + turn * 2, -8, 2.6, 1.1, -0.3, 0, Math.PI * 2);
    c.ellipse(8 + fx + turn * 2, -8, 2.6, 1.1, -0.3, 0, Math.PI * 2);
    c.fill();
  } else if (P.eye) {
    c.fillStyle = "#EDE7DC";
    c.beginPath();
    c.ellipse(-10 + fx, -6, 4.4, P.eye * 0.95, 0, 0, Math.PI * 2);
    c.ellipse(10 + fx, -6, 4.4, P.eye * 0.95, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#16130F";
    c.beginPath();
    c.arc(-10 + fx + turn * 1.6, -6, P.eye * 0.78, 0, Math.PI * 2);
    c.arc(10 + fx + turn * 1.6, -6, P.eye * 0.78, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = "rgba(30,26,22,.55)";
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(-15 + fx, -8.5);
    c.quadraticCurveTo(-10 + fx, -10.5, -5 + fx, -8.5);
    c.moveTo(5 + fx, -8.5);
    c.quadraticCurveTo(10 + fx, -10.5, 15 + fx, -8.5);
    c.stroke();
  } else {
    // eyes shut
    c.strokeStyle = "#2A2420";
    c.lineWidth = 1.7;
    c.beginPath();
    c.moveTo(-15 + fx, -5);
    c.quadraticCurveTo(-10 + fx, -3.5, -5 + fx, -5);
    c.moveTo(5 + fx, -5);
    c.quadraticCurveTo(10 + fx, -3.5, 15 + fx, -5);
    c.stroke();
  }
  c.strokeStyle = "#3A2F28";
  c.lineWidth = 1.9;
  c.beginPath();
  const m = P.mouth,
    mx = fx * 0.95;
  if (m === "frown") {
    c.moveTo(-8 + mx, 18);
    c.quadraticCurveTo(mx, 13, 8 + mx, 18);
  } else if (m === "o") {
    c.ellipse(mx, 16, 3, 4, 0, 0, Math.PI * 2);
  } else if (m === "smile") {
    c.moveTo(-8 + mx, 15);
    c.quadraticCurveTo(mx, 19.5, 8 + mx, 15);
  } else if (m === "side") {
    c.moveTo(-8 + mx, 17);
    c.quadraticCurveTo(mx, 16.5, 8 + mx, 14.5);
  } else {
    c.moveTo(-7 + mx, 16);
    c.quadraticCurveTo(mx, 16.8, 7 + mx, 16);
  }
  c.stroke();
  c.fillStyle = "rgba(40,32,26,.14)";
  c.beginPath();
  c.ellipse(mx, 20.5, 5, 1.6, 0, 0, Math.PI * 2);
  c.fill(); // the lower lip's shadow
  c.restore();
  // the camera's own falloff
  const vg = c.createRadialGradient(
    w / 2,
    h / 2,
    Math.min(w, h) * 0.3,
    w / 2,
    h / 2,
    Math.hypot(w, h) * 0.55,
  );
  vg.addColorStop(0, "rgba(20,18,15,0)");
  vg.addColorStop(1, "rgba(20,18,15,.45)");
  c.fillStyle = vg;
  c.fillRect(0, 0, w, h);
}

/* ---------- the other channels ---------- */
// the room's test card: grey bars, a circle, the version
function testCard(c, w, h) {
  const bars = [
    "#E9E2D3",
    "#CFC6B4",
    "#B3AA98",
    "#968E7E",
    "#7A7365",
    "#5F594F",
    "#45403A",
  ];
  bars.forEach((col, i) => {
    c.fillStyle = col;
    c.fillRect((i * w) / 7, 0, w / 7 + 1, h * 0.68);
  });
  c.fillStyle = "#1C1A17";
  c.fillRect(0, h * 0.68, w, h * 0.32);
  [0, 1, 2, 3].forEach((i) => {
    c.fillStyle = i % 2 ? "#E9E2D3" : "#2A2724";
    c.fillRect((i * w) / 4, h * 0.68, w / 4, h * 0.08);
  });
  c.strokeStyle = "rgba(20,18,16,.75)";
  c.lineWidth = Math.max(1, w / 90);
  c.beginPath();
  c.arc(w / 2, h * 0.4, h * 0.27, 0, Math.PI * 2);
  c.stroke();
  c.beginPath();
  c.moveTo(w / 2, h * 0.13);
  c.lineTo(w / 2, h * 0.67);
  c.moveTo(w / 2 - h * 0.27, h * 0.4);
  c.lineTo(w / 2 + h * 0.27, h * 0.4);
  c.stroke();
  c.fillStyle = "#E9E2D3";
  c.font = `500 ${Math.max(7, (h * 0.1) | 0)}px "IBM Plex Mono", monospace`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText("VERSION 6", w / 2, h * 0.88);
}
// a caption card: the room's record of you
function caption(c, w, h, v, lines) {
  const g = c.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w * 0.7);
  g.addColorStop(0, "#2B2823");
  g.addColorStop(1, "#100F0D");
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  c.fillStyle = "#EDE5D4";
  c.textAlign = "left";
  c.textBaseline = "top";
  const fs = Math.max(7, Math.min(12, h * 0.11)) | 0,
    x = w * 0.1;
  c.font = `500 ${fs}px "IBM Plex Mono", monospace`;
  lines.forEach((l, i) => {
    c.globalAlpha = i ? 0.62 : 1;
    c.fillText(l, x, h * 0.2 + i * fs * 1.5);
  });
  c.globalAlpha = 1;
  c.fillRect(x, h * 0.2 + lines.length * fs * 1.5, fs * 0.55, fs);
}
function snow(c, w, h) {
  const img = c.createImageData(Math.max(1, w | 0), Math.max(1, h | 0)),
    d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (Math.random() ** 1.3 * 220) | 0;
    d[i] = n;
    d[i + 1] = n * 0.95;
    d[i + 2] = n * 0.84;
    d[i + 3] = 255;
  }
  c.putImageData(img, 0, 0);
}
// grain and the screen's warmth, laid over a drawn frame
function finish(c, cw, ch, grain = 22) {
  const img = c.getImageData(0, 0, cw, ch),
    d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (Math.random() - 0.5) * grain;
    d[i] += n;
    d[i + 1] += n * 0.96;
    d[i + 2] += n * 0.88;
  }
  c.putImageData(img, 0, 0);
}

/* ---------- frames, drawn once and kept ---------- */
// a frame is {kind:'char', reaction, turn} | {kind:'bars'} | {kind:'card', lines} | {kind:'snow'}
const cache = new Map();
const keyOf = (f, w, h) =>
  [
    f.kind,
    f.reaction || "",
    f.turn || 0,
    f.cam ? f.cam.zoom + "," + f.cam.dx : "",
    (f.lines || []).join("|"),
    w,
    h,
  ].join(":");
export function frame(f, w, h) {
  w = Math.max(16, Math.round(w));
  h = Math.max(12, Math.round(h));
  const dpr = Math.min(devicePixelRatio || 1, 1.5),
    k = keyOf(f, w, h) + ":" + dpr;
  if (f.kind !== "snow" && cache.has(k)) return cache.get(k);
  const cv = document.createElement("canvas");
  cv.width = Math.round(w * dpr);
  cv.height = Math.round(h * dpr);
  const c = cv.getContext("2d", { willReadFrequently: true });
  if (f.kind === "snow") {
    snow(c, cv.width, cv.height);
    return cv;
  }
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const v = visitor();
  if (f.kind === "char") {
    c.filter = "blur(.35px)";
    character(c, w, h, v, f.reaction, f.turn, f.cam);
    c.filter = "none";
  } else if (f.kind === "bars") testCard(c, w, h);
  else if (f.kind === "card") caption(c, w, h, v, f.lines || []);
  c.setTransform(1, 0, 0, 1, 0, 0);
  finish(c, cv.width, cv.height, f.kind === "char" ? 24 : 14);
  if (cache.size > 220) cache.delete(cache.keys().next().value);
  cache.set(k, cv);
  return cv;
}
// paint a frame onto a screen's canvas, sized to the canvas's box
export function paint(cv, f) {
  const r = cv.getBoundingClientRect(),
    w = r.width || cv.clientWidth,
    h = r.height || cv.clientHeight;
  if (!w || !h) return false;
  const dpr = Math.min(devicePixelRatio || 1, 1.5);
  if (cv.width !== Math.round(w * dpr)) {
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(h * dpr);
  }
  const c = cv.getContext("2d");
  c.drawImage(frame(f, w, h), 0, 0, cv.width, cv.height);
  return true;
}
