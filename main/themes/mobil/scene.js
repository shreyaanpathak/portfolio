/* MOBIL AVE, the scene: the station behind the whole page, the original tiled Mobil Ave bay. The tile wall is the
   stylesheet's (mobil.css, .mb-scene-art: the strip lights' light graded over tile.webp); this draws what stands on
   it, one bay wide and repeated sideways: the recessed housing of the strip lights under the platform strip, and a
   square tiled pillar at each bay's edge with its small MOBIL AVE sign (wide screens only, as the original: on a
   phone they'd drift behind the text). setX(px) walks along it.
   The strip lights are real elements (.mb-tube) so the station's lamps can flicker, dim and go out (station.js). The
   trolley runs in trainLayer(), between the wall and the platform's edge with its alcoves (.mb-scene-front, the
   stylesheet's), which hides its wheels. */
const root = document.documentElement;
let el = null,
  art = null,
  lights = null,
  train = null,
  near = null,
  x = 0,
  bayW = 0;

export const HOUSING = 92; // the housing hangs just under the nav and the platform strip
// the wall's furniture, in the original station's spirit: a cable conduit under the lights with junction boxes, grime
// where the floor meets the tiles, benches against the wall (behind the trolley), and where the margins have room a
// station clock and a framed line map
const f1 = (v) => v.toFixed(1);
function conduit(W) {
  const y = HOUSING + 34;
  let b = "";
  for (let boxX = W * 0.18; boxX < W - 40; boxX += W * 0.32)
    b += `<rect x="${f1(boxX)}" y="${y - 9}" width="34" height="24" rx="2" fill="#B9C6BC" stroke="#7F8C85" stroke-width="1.5"/><rect x="${f1(boxX + 4)}" y="${y - 5}" width="26" height="3" fill="#E6EEE7" opacity=".7"/>`;
  return `<rect y="${y}" width="${W}" height="6" fill="#A3B2A9"/><rect y="${y}" width="${W}" height="1.5" fill="#E6EEE7" opacity=".8"/><rect y="${y + 5}" width="${W}" height="1" fill="#5E6E65" opacity=".6"/>${b}`;
}
function grime(W, H, bot) {
  let g = `<defs><linearGradient id="gr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3A4741" stop-opacity="0"/><stop offset="1" stop-color="#3A4741" stop-opacity=".32"/></linearGradient></defs><rect y="${bot - 90}" width="${W}" height="90" fill="url(#gr)"/>`;
  for (let k = 0, streakX = 23; k < 22; k++, streakX = (streakX * 37 + 113) % W)
    g += `<rect x="${streakX}" y="${bot - 30 - ((k * 17) % 60)}" width="${2 + (k % 3)}" height="${30 + ((k * 17) % 60)}" fill="#4E5F55" opacity="${(0.08 + (k % 4) * 0.03).toFixed(2)}"/>`;
  return g;
}
function bench(cx, bot, bw) {
  const y = bot - 62;
  return `<rect x="${f1(cx - bw / 2)}" y="${f1(y)}" width="${f1(bw)}" height="20" rx="4" fill="#8E7056" stroke="#5E4A38" stroke-width="1.5"/>
    <rect x="${f1(cx - bw / 2 + 4)}" y="${f1(y + 3)}" width="${f1(bw - 8)}" height="3" fill="#B8977A" opacity=".7"/>
    <rect x="${f1(cx - bw / 2 - 6)}" y="${f1(y + 30)}" width="${f1(bw + 12)}" height="12" rx="3" fill="#7A5E47" stroke="#4A3A2C" stroke-width="1.5"/>
    ${[-0.4, 0.4].map((k) => `<rect x="${f1(cx + k * bw - 4)}" y="${f1(y + 20)}" width="8" height="${f1(bot - y - 20)}" fill="#3A4741"/><rect x="${f1(cx + k * bw - 9)}" y="${f1(bot - 4)}" width="18" height="4" fill="#2A332E"/>`).join("")}`;
}
function clock(cx, cy) {
  let t = "";
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    t += `<line x1="${f1(cx + Math.sin(a) * 21)}" y1="${f1(cy - Math.cos(a) * 21)}" x2="${f1(cx + Math.sin(a) * 25)}" y2="${f1(cy - Math.cos(a) * 25)}" stroke="#0E1A14" stroke-width="${k % 3 ? 1.2 : 2.4}"/>`;
  }
  return `<line x1="${f1(cx)}" y1="${HOUSING + 40}" x2="${f1(cx)}" y2="${f1(cy - 32)}" stroke="#3A4741" stroke-width="3"/>
    <circle cx="${f1(cx)}" cy="${f1(cy)}" r="32" fill="#2A332E"/><circle cx="${f1(cx)}" cy="${f1(cy)}" r="28" fill="#F6FAF7"/>${t}
    <line x1="${f1(cx)}" y1="${f1(cy)}" x2="${f1(cx)}" y2="${f1(cy - 17)}" stroke="#0E1A14" stroke-width="3" stroke-linecap="round" transform="rotate(-62 ${f1(cx)} ${f1(cy)})"/>
    <line x1="${f1(cx)}" y1="${f1(cy)}" x2="${f1(cx)}" y2="${f1(cy - 23)}" stroke="#0E1A14" stroke-width="2" stroke-linecap="round" transform="rotate(0 ${f1(cx)} ${f1(cy)})"/>
    <circle cx="${f1(cx)}" cy="${f1(cy)}" r="2.6" fill="#B8402E"/>`;
}
function mapCase(cx, cy) {
  const w = 120,
    h = 160,
    caseX = cx - w / 2,
    y = cy;
  return `<rect x="${f1(caseX - 6)}" y="${f1(y - 6)}" width="${w + 12}" height="${h + 12}" rx="3" fill="#7F8C85" stroke="#3A4741" stroke-width="1.5"/>
    <rect x="${f1(caseX)}" y="${f1(y)}" width="${w}" height="${h}" fill="#F3F7F1"/>
    <rect x="${f1(caseX)}" y="${f1(y)}" width="${w}" height="20" fill="#0E1A14"/><text x="${f1(cx)}" y="${f1(y + 14)}" text-anchor="middle" font-family="IBM Plex Sans, sans-serif" font-size="9" font-weight="700" letter-spacing="1.5" fill="#F6FAF7">LOOP LINE</text>
    <path d="M${f1(caseX + 22)} ${f1(y + 140)}L${f1(caseX + 22)} ${f1(y + 50)}L${f1(caseX + 60)} ${f1(y + 50)}L${f1(caseX + 98)} ${f1(y + 90)}L${f1(caseX + 98)} ${f1(y + 140)}Z" fill="none" stroke="#1E5E44" stroke-width="5" stroke-linejoin="round"/>
    ${[
      [22, 140],
      [22, 50],
      [60, 50],
      [98, 90],
      [98, 140],
    ]
      .map(
        ([a, b], k) =>
          `<circle cx="${f1(caseX + a)}" cy="${f1(y + b)}" r="${k === 3 ? 6 : 4.5}" fill="#fff" stroke="#0E1A14" stroke-width="2.2"/>`,
      )
      .join("")}
    <text x="${f1(caseX + 104)}" y="${f1(y + 87)}" font-family="IBM Plex Sans, sans-serif" font-size="7" font-weight="700" fill="#0E1A14" text-anchor="end">MOBIL AVE</text>
    <path d="M${f1(caseX)} ${f1(y + h)}L${f1(caseX + w)} ${f1(y)}" stroke="#fff" stroke-opacity=".35" stroke-width="10"/>`;
}
function tiledBay(W, H) {
  const f = (v) => v.toFixed(1),
    pw = Math.max(48, Math.min(72, W * 0.04)),
    top = HOUSING + 16,
    bot = H - 44;
  const pillar = (cx) => {
    let j = "";
    for (let y = top + 30; y < bot - 20; y += 32)
      j += `<rect x="${f(cx - pw / 2)}" y="${f(y)}" width="${f(pw)}" height="1.5" fill="#9DB9AA" opacity=".55"/>`;
    for (
      let seamX = cx - pw / 2 + pw / 3;
      seamX < cx + pw / 2 - 2;
      seamX += pw / 3
    )
      j += `<rect x="${f(seamX)}" y="${f(top)}" width="1.2" height="${f(bot - top)}" fill="#9DB9AA" opacity=".35"/>`;
    return `<rect x="${f(cx - pw / 2)}" y="${f(top)}" width="${f(pw)}" height="${f(bot - top)}" fill="url(#pl)"/>${j}
      <rect x="${f(cx - pw / 2 - 5)}" y="${f(top)}" width="${f(pw + 10)}" height="10" fill="#B9C6BC"/>
      <rect x="${f(cx - pw / 2 - 4)}" y="${f(bot - 30)}" width="${f(pw + 8)}" height="30" fill="url(#base)"/>
      <rect x="${f(cx - pw * 0.42)}" y="${f(top + (bot - top) * 0.3)}" width="${f(pw * 0.84)}" height="30" fill="#F6FAF7" stroke="#0E1A14" stroke-width="1.5"/>
      <text x="${f(cx)}" y="${f(top + (bot - top) * 0.3 + 13)}" text-anchor="middle" font-family="IBM Plex Sans, sans-serif" font-size="8.5" font-weight="700" letter-spacing=".9" fill="#0E1A14">MOBIL</text>
      <text x="${f(cx)}" y="${f(top + (bot - top) * 0.3 + 24)}" text-anchor="middle" font-family="IBM Plex Sans, sans-serif" font-size="8.5" font-weight="700" letter-spacing=".9" fill="#0E1A14">AVE</text>`;
  };
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>
    <linearGradient id="pl" x1="0" x2="1"><stop offset="0" stop-color="#C7D8CE"/><stop offset=".3" stop-color="#F1F8F3"/><stop offset=".62" stop-color="#DCEBE2"/><stop offset="1" stop-color="#AFC4B8"/></linearGradient>
    <linearGradient id="base" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5E6E65"/><stop offset="1" stop-color="#3A4741"/></linearGradient>
    <linearGradient id="glow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F6FFF9" stop-opacity=".55"/><stop offset="1" stop-color="#F6FFF9" stop-opacity="0"/></linearGradient></defs>
    <rect y="${HOUSING + 16}" width="${W}" height="180" fill="url(#glow)"/>
    <rect y="${HOUSING}" width="${W}" height="16" fill="#26302B"/><rect y="${HOUSING + 16}" width="${W}" height="2" fill="#F6FFF9" opacity=".6"/>
    ${grime(W, H, bot)}${conduit(W)}${bench(W * 0.3, bot, Math.min(260, W * 0.2))}${bench(W * 0.72, bot, Math.min(240, W * 0.18))}
    ${(W - 1240) / 2 > 150 ? clock(W * 0.045 + 70, top + 70) + mapCase(W - 70 - W * 0.045, top + 60) : ""}
    ${W >= 1200 ? pillar(0) + pillar(W) : ""}
  </svg>`;
}

// the strip lights: three to a bay, drawn for three bays so they can wrap
function tubes(W) {
  let s = "";
  const top = HOUSING + 5,
    ks = [0.12, 0.42, 0.72];
  for (let b = 0; b < 3; b++)
    ks.forEach((k) => {
      s += `<i class="mb-tube" style="left:${(b * W + W * k).toFixed(0)}px;top:${top.toFixed(0)}px;width:${(W * 0.16).toFixed(0)}px"></i>`;
    });
  return s;
}

function draw() {
  const W = innerWidth,
    H = innerHeight;
  bayW = W;
  lights.innerHTML = tubes(W, H);
  art.style.setProperty(
    "--mb-bay",
    `url("data:image/svg+xml,${encodeURIComponent(tiledBay(W, H))}")`,
  );
  art.style.setProperty("--mb-bayw", `${W}px ${H}px`);
  setX(x);
}

export function mount() {
  if (el) return el;
  el = document.createElement("div");
  el.className = "mb-scene";
  el.setAttribute("aria-hidden", "true");
  el.innerHTML =
    '<div class="mb-scene-art"></div><div class="mb-scene-lights"></div><div class="mb-scene-train"></div><div class="mb-scene-front"></div>';
  document.body.prepend(el);
  [art, lights, train, near] = el.children;
  root.classList.add("mb-scene-on");
  draw();
  let t = 0;
  addEventListener("resize", () => {
    clearTimeout(t);
    t = setTimeout(draw, 150);
  });
  return el;
}

// walk along the platform: px is how far, in screen pixels
export function setX(px) {
  x = px;
  if (!art) return;
  art.style.backgroundPositionX = -px + "px";
  near.style.backgroundPositionX = -px + "px";
  lights.style.transform = `translate3d(${-(((px % bayW) + bayW) % bayW).toFixed(1)}px,0,0)`;
}
export const trainLayer = () => train;
// the rails the trolley runs on, and where the edge in front of it starts
export const trackY = () => innerHeight - 16;
export const frontY = () => innerHeight - 44;
