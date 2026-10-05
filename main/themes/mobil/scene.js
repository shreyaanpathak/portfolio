/* MOBIL AVE, the scene: the station drawn behind the whole page, the way the reference illustration has it. You stand
   on the far side of the track looking across at the platform: the ceiling and its strip lights, the mint wall of
   vertical tiles with MOBIL AVE lettered straight on it, square pillars, a bench, the platform's floor and edge, then
   the dark green track bed and its rails across the bottom of the screen.
   One bay is drawn once as an svg the size of the screen and repeated sideways; setX(px) walks along it. The strip
   lights are real elements (.mb-tube) so the station's lamps can flicker, dim and go out (station.js). The trolley
   runs in trainLayer(), between the art and the near edge: the top of the platform you stand on, across the bottom of
   the screen, which hides the trolley's wheels. */
const root = document.documentElement;
let el = null, art = null, lights = null, train = null, near = null, x = 0, bayW = 0;

// the bay, in screen pixels
function bay(W, H){
  const f = v => v.toFixed(1);
  const wallTop = H * .2, floorTop = H * .62, edge = H * .72, rail = H * .93;
  const pw = Math.max(28, W * .06), side = pw * .32;
  // a square pillar: its lit face, its side in shade, joints between the blocks, a cap where it meets the beam
  const pillar = cx => {
    let j = '';
    for (let y = wallTop + 26; y < edge - 10; y += (edge - wallTop) / 7) j += `<rect x="${f(cx - pw / 2)}" y="${f(y)}" width="${f(pw)}" height="2" fill="#86C9B1" opacity=".7"/>`;
    return `<rect x="${f(cx + pw / 2)}" y="${f(H * .1)}" width="${f(side)}" height="${f(edge - H * .1)}" fill="#7FC2AA"/>
      <rect x="${f(cx - pw / 2)}" y="${f(H * .1)}" width="${f(pw)}" height="${f(edge - H * .1)}" fill="url(#pl)"/>${j}
      <rect x="${f(cx - pw / 2 - 4)}" y="${f(H * .1)}" width="${f(pw + side + 8)}" height="${f(H * .025)}" fill="#6FBCA2"/>
      <rect x="${f(cx - pw / 2)}" y="${f(edge - 8)}" width="${f(pw + side)}" height="8" fill="#6FB39B"/>`;
  };
  // MOBIL AVE, lettered on the tiles, centred over each span between the pillars
  const sign = cx => `<text x="${f(cx)}" y="${f(H * .32)}" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-weight="600" font-size="${f(Math.min(H * .026, W * .042))}" letter-spacing="${f(Math.min(H * .014, W * .018))}" fill="#22332C">MOBIL AVE</text>`;
  // a bench against the wall: a back rest, the seat, two pairs of legs
  const bench = (cx, bw) => `<rect x="${f(cx - bw / 2)}" y="${f(floorTop - H * .145)}" width="${f(bw)}" height="${f(H * .038)}" rx="${f(H * .008)}" fill="#BFE7D8" stroke="#8FCDB6" stroke-width="1.5"/>
      <rect x="${f(cx - bw / 2 - 8)}" y="${f(floorTop - H * .08)}" width="${f(bw + 16)}" height="${f(H * .012)}" rx="3" fill="#2F4A40"/>
      ${[-.42, .42].map(k => `<path d="M${f(cx + k * bw - 5)} ${f(floorTop - H * .07)}L${f(cx + k * bw - 9)} ${f(floorTop + H * .03)}M${f(cx + k * bw + 5)} ${f(floorTop - H * .07)}L${f(cx + k * bw + 9)} ${f(floorTop + H * .03)}" stroke="#3E7F68" stroke-width="3" stroke-linecap="round"/>`).join('')}`;
  const p2 = W * .55;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <linearGradient id="ceil" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8FD5BD"/><stop offset="1" stop-color="#B9E7D7"/></linearGradient>
    <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C2EADC"/><stop offset=".35" stop-color="#E4F7F0"/><stop offset="1" stop-color="#CFEFE4"/></linearGradient>
    <linearGradient id="pl" x1="0" x2="1"><stop offset="0" stop-color="#B4E6D4"/><stop offset=".5" stop-color="#9ED9C3"/><stop offset="1" stop-color="#93D2BB"/></linearGradient>
    <linearGradient id="bed" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#05140F"/><stop offset=".12" stop-color="#1F5E47"/><stop offset=".3" stop-color="#174C39"/><stop offset=".5" stop-color="#0B2A20"/><stop offset=".62" stop-color="#1F5E47"/><stop offset="1" stop-color="#16473A"/></linearGradient>
    <pattern id="tiles" width="22" height="44" patternUnits="userSpaceOnUse"><rect width="22" height="44" fill="none" stroke="#9CCFBD" stroke-opacity=".35" stroke-width="1"/></pattern>
    <filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 .05  0 0 0 0 .2  0 0 0 0 .15  0 0 0 .55 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>
  </defs>
  <rect width="${W}" height="${f(wallTop)}" fill="url(#ceil)"/>
  <rect y="${f(H * .07)}" width="${W}" height="${f(H * .028)}" fill="#A9E0CC"/>
  <rect y="${f(H * .13)}" width="${W}" height="${f(H * .03)}" fill="#86CDB4"/>
  <rect y="${f(wallTop)}" width="${W}" height="${f(floorTop - wallTop)}" fill="url(#wall)"/>
  <rect y="${f(wallTop + H * .05)}" width="${W}" height="${f(floorTop - wallTop - H * .05)}" fill="url(#tiles)"/>
  ${sign(p2 / 2)}${sign((p2 + W) / 2)}${bench(p2 / 2, W * .22)}${bench((p2 + W) / 2, W * .2)}
  <rect y="${f(floorTop)}" width="${W}" height="${f(edge - floorTop)}" fill="#A6DCC7"/>
  <rect y="${f(floorTop)}" width="${W}" height="3" fill="#8CCBB4"/>
  ${pillar(0)}${pillar(W)}${pillar(p2)}
  <rect y="${f(edge)}" width="${W}" height="${f(H - edge)}" fill="url(#bed)"/>
  ${[.12, .45, .8].map(k => `<rect x="${f(W * k)}" y="${f(edge + (H - edge) * .45)}" width="${f(W * .07)}" height="${f((H - edge) * .28)}" fill="#020806"/>`).join('')}
  <rect y="${f(rail - 6)}" width="${W}" height="7" fill="#0B231B"/><rect y="${f(rail - 6)}" width="${W}" height="2" fill="#4E8C76"/>
  <rect y="${f(rail + 14)}" width="${W}" height="6" fill="#0B231B"/><rect y="${f(rail + 14)}" width="${W}" height="2" fill="#3F7A66"/>
  <rect width="${W}" height="${H}" fill="#fff" filter="url(#grain)" opacity=".5"/>
  </svg>`;
}

// the near edge: the top of the platform you stand on, across the bottom of the screen, in front of the trolley
// (its wheels run behind it): the cream safety line, the worn edge, the floor running toward you
function front(W, H){
  const h = H - H * .86, y = 0, f = v => v.toFixed(1);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${f(h)}" viewBox="0 0 ${W} ${f(h)}">
  <defs><linearGradient id="fl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9ED7C1"/><stop offset="1" stop-color="#7CC2A8"/></linearGradient>
  <filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="9"/><feColorMatrix values="0 0 0 0 .05  0 0 0 0 .2  0 0 0 0 .15  0 0 0 .55 0"/><feComposite in2="SourceGraphic" operator="in"/></filter></defs>
  <rect y="${f(y)}" width="${W}" height="${f(h)}" fill="url(#fl)"/>
  <rect y="${f(y)}" width="${W}" height="5" fill="#5FA68C"/><rect y="${f(y + 5)}" width="${W}" height="${f(H * .012)}" fill="#EDE6C4"/>
  <rect y="${f(y)}" width="${W}" height="${f(h)}" fill="#fff" filter="url(#grain)" opacity=".5"/>
  </svg>`;
}

// THE TILED LOOK (html.mb-tiled): the original Mobil Ave bay. The tile wall itself is the stylesheet's (mobil.css,
// .mb-scene-art under html.mb-tiled: the light graded over tile.webp); this draws what stands on it, one bay wide:
// the recessed housing of the strip lights under the platform strip, and a square tiled pillar at each bay's edge
// (wide screens only, as the original: on a phone they'd drift behind the text).
// The platform's edge with its alcoves (in front of the trolley) is the stylesheet's too, on .mb-scene-front.
const tiled = () => root.classList.contains('mb-tiled');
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

// the strip lights: three to a bay, as wide as the illustration's, drawn for two bays so they can wrap
function tubes(W, H){
  let s = '';
  const top = tiled() ? HOUSING + 5 : H * .052, ks = tiled() ? [.12, .42, .72] : [.06, .37, .72];
  for (let b = 0; b < 3; b++) ks.forEach(k => { s += `<i class="mb-tube" style="left:${(b * W + W * k).toFixed(0)}px;top:${top.toFixed(0)}px;width:${(W * .16).toFixed(0)}px"></i>`; });
  return s;
}

function draw(){
  const W = innerWidth, H = innerHeight;
  bayW = W;
  lights.innerHTML = tubes(W, H);
  if (tiled()){
    // the housing and pillars over the stylesheet's tile wall; the platform edge is all stylesheet
    art.style.setProperty('--mb-bay', `url("data:image/svg+xml,${encodeURIComponent(tiledBay(W, H))}")`);
    art.style.setProperty('--mb-bayw', `${W}px ${H}px`);
    near.style.backgroundImage = ''; near.style.backgroundSize = '';
  } else {
    art.style.backgroundImage = `url("data:image/svg+xml,${encodeURIComponent(bay(W, H))}")`;
    art.style.backgroundSize = `${W}px ${H}px`;
    near.style.backgroundImage = `url("data:image/svg+xml,${encodeURIComponent(front(W, H))}")`;
    near.style.backgroundSize = `${W}px ${(H - H * .86).toFixed(1)}px`;
  }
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
export const trackY = () => tiled() ? innerHeight - 16 : innerHeight * .97;
export const frontY = () => tiled() ? innerHeight - 44 : innerHeight * .86;
