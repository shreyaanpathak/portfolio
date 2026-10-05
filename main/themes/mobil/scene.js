/* MOBIL AVE, the scene: the station behind the whole page, the original tiled Mobil Ave bay. The tile wall is the
   stylesheet's (mobil.css, .mb-scene-art: the strip lights' light graded over tile.webp); this draws what stands on
   it, one bay wide and repeated sideways: the recessed housing of the strip lights under the platform strip, and a
   square tiled pillar at each bay's edge with its small MOBIL AVE sign (wide screens only, as the original: on a
   phone they'd drift behind the text). setX(px) walks along it.
   The strip lights are real elements (.mb-tube) so the station's lamps can flicker, dim and go out (station.js). The
   trolley runs in trainLayer(), between the wall and the platform's edge with its alcoves (.mb-scene-front, the
   stylesheet's), which hides its wheels. */
const root = document.documentElement;
let el = null, art = null, lights = null, train = null, near = null, x = 0, bayW = 0;

export const HOUSING = 92;   // the housing hangs just under the nav and the platform strip
function tiledBay(W, H){
  const f = v => v.toFixed(1), pw = Math.max(48, Math.min(72, W * .04)), top = HOUSING + 16, bot = H - 44;
  const pillar = cx => {
    let j = '';
    for (let y = top + 30; y < bot - 20; y += 32) j += `<rect x="${f(cx - pw / 2)}" y="${f(y)}" width="${f(pw)}" height="1.5" fill="#9DB9AA" opacity=".55"/>`;
    for (let x = cx - pw / 2 + pw / 3; x < cx + pw / 2 - 2; x += pw / 3) j += `<rect x="${f(x)}" y="${f(top)}" width="1.2" height="${f(bot - top)}" fill="#9DB9AA" opacity=".35"/>`;
    return `<rect x="${f(cx - pw / 2)}" y="${f(top)}" width="${f(pw)}" height="${f(bot - top)}" fill="url(#pl)"/>${j}
      <rect x="${f(cx - pw / 2 - 5)}" y="${f(top)}" width="${f(pw + 10)}" height="10" fill="#B9C6BC"/>
      <rect x="${f(cx - pw / 2 - 4)}" y="${f(bot - 30)}" width="${f(pw + 8)}" height="30" fill="url(#base)"/>
      <rect x="${f(cx - pw * .42)}" y="${f(top + (bot - top) * .3)}" width="${f(pw * .84)}" height="30" fill="#F6FAF7" stroke="#0E1A14" stroke-width="1.5"/>
      <text x="${f(cx)}" y="${f(top + (bot - top) * .3 + 13)}" text-anchor="middle" font-family="IBM Plex Sans, sans-serif" font-size="8.5" font-weight="700" letter-spacing=".9" fill="#0E1A14">MOBIL</text>
      <text x="${f(cx)}" y="${f(top + (bot - top) * .3 + 24)}" text-anchor="middle" font-family="IBM Plex Sans, sans-serif" font-size="8.5" font-weight="700" letter-spacing=".9" fill="#0E1A14">AVE</text>`;
  };
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>
    <linearGradient id="pl" x1="0" x2="1"><stop offset="0" stop-color="#C7D8CE"/><stop offset=".3" stop-color="#F1F8F3"/><stop offset=".62" stop-color="#DCEBE2"/><stop offset="1" stop-color="#AFC4B8"/></linearGradient>
    <linearGradient id="base" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5E6E65"/><stop offset="1" stop-color="#3A4741"/></linearGradient>
    <linearGradient id="glow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F6FFF9" stop-opacity=".55"/><stop offset="1" stop-color="#F6FFF9" stop-opacity="0"/></linearGradient></defs>
    <rect y="${HOUSING + 16}" width="${W}" height="180" fill="url(#glow)"/>
    <rect y="${HOUSING}" width="${W}" height="16" fill="#26302B"/><rect y="${HOUSING + 16}" width="${W}" height="2" fill="#F6FFF9" opacity=".6"/>
    ${W >= 1200 ? pillar(0) + pillar(W) : ''}
  </svg>`;
}

// the strip lights: three to a bay, drawn for three bays so they can wrap
function tubes(W, H){
  let s = '';
  const top = HOUSING + 5, ks = [.12, .42, .72];
  for (let b = 0; b < 3; b++) ks.forEach(k => { s += `<i class="mb-tube" style="left:${(b * W + W * k).toFixed(0)}px;top:${top.toFixed(0)}px;width:${(W * .16).toFixed(0)}px"></i>`; });
  return s;
}

function draw(){
  const W = innerWidth, H = innerHeight;
  bayW = W;
  lights.innerHTML = tubes(W, H);
  art.style.setProperty('--mb-bay', `url("data:image/svg+xml,${encodeURIComponent(tiledBay(W, H))}")`);
  art.style.setProperty('--mb-bayw', `${W}px ${H}px`);
  setX(x);
}

export function mount(){
  if (el) return el;
  el = document.createElement('div'); el.className = 'mb-scene'; el.setAttribute('aria-hidden', 'true');
  el.innerHTML = '<div class="mb-scene-art"></div><div class="mb-scene-lights"></div><div class="mb-scene-train"></div><div class="mb-scene-front"></div>';
  document.body.prepend(el);
  [art, lights, train, near] = el.children;
  root.classList.add('mb-scene-on');
  draw();
  let t = 0;
  addEventListener('resize', () => { clearTimeout(t); t = setTimeout(draw, 150); });
  return el;
}

// walk along the platform: px is how far, in screen pixels
export function setX(px){
  x = px;
  if (!art) return;
  art.style.backgroundPositionX = -px + 'px';
  near.style.backgroundPositionX = -px + 'px';
  lights.style.transform = `translate3d(${-(((px % bayW) + bayW) % bayW).toFixed(1)}px,0,0)`;
}
export const trainLayer = () => train;
// the rails the trolley runs on, and where the edge in front of it starts
export const trackY = () => innerHeight - 16;
export const frontY = () => innerHeight - 44;
