/* MOBIL AVE, the platform: what's on its walls, and its lights. Built once, after the page (SKIN.mount):
     every section   a recessed fluorescent strip along the top (a row of tubes, symmetric, each one able to flicker or
                     die), the station's plaque (MOBIL AVE, then the platform and the section), and at its foot the
                     platform lip with the row of dark alcoves under it and the track bed below
     wide screens    a tiled pillar at each edge with a small MOBIL AVE sign on it: the bays repeating down the page
     experience      the torn collage poster, the only irregular thing on the platform
     contact         the tunnel mouth: the portal, the wet wall, cables, old graffiti, a red signal; a lamp over the phone
   The lights are SKIN.scene (lamps.dim, lamps.cut, hold) and tubeOver(el) for the effects. A tube flickers now and then
   in a section you can see. Reduced motion: all the dressing, nothing moves. */
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const rand = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.random() * a.length | 0];
const root = document.documentElement;
const secs = () => [...document.querySelectorAll('main > section[data-chip]')];
const NAME = '<span class="mb-name">MOBIL</span> AVE';

/* ---------- the strip: tubes in a row, centred, the same in every bay ---------- */
const TUBE = 236, CAP = 30;
function strip(sec){
  const W = sec.clientWidth; if (!W || sec._mbW === W) return;
  sec._mbW = W;
  let el = sec.querySelector(':scope > .mb-strip');
  if (!el){ el = document.createElement('div'); el.className = 'mb-strip'; el.setAttribute('aria-hidden', 'true'); sec.prepend(el); }
  const n = Math.max(1, Math.floor((W - 40 + CAP) / (TUBE + CAP))), total = n * TUBE + (n - 1) * CAP, x0 = (W - total) / 2;
  el.innerHTML = Array.from({length:n}, (_, k) => `<i class="mb-tube" style="left:${(x0 + k * (TUBE + CAP)).toFixed(0)}px;width:${TUBE}px"></i>`).join('');
}

/* ---------- pillars at the edges, where there's room for them (the bus runs down the left gutter) ---------- */
function pillars(){
  const vw = root.clientWidth, g = (vw - 1240) / 2, bx = parseFloat(root.style.getPropertyValue('--busx')) || 0;
  const w = Math.min(112, Math.max(0, g * .5)), show = vw >= 1360 && w >= 40;
  const lw = Math.min(w, bx - 36 - 14);
  root.style.setProperty('--mb-pw', w.toFixed(0) + 'px');
  root.style.setProperty('--mb-pr', ((g - w) / 2).toFixed(0) + 'px');
  root.style.setProperty('--mb-pl', (bx - 36 - lw).toFixed(0) + 'px');
  root.style.setProperty('--mb-plw', Math.max(0, lw).toFixed(0) + 'px');
  root.classList.toggle('mb-pillars', show);
  root.classList.toggle('mb-pillar-l', show && lw >= 36);
}
const PILLAR = side => `<div class="mb-pillar ${side}" aria-hidden="true"><i class="mb-sign">${NAME}</i></div>`;

/* ---------- the plaque: MOBIL AVE, the platform and the section ---------- */
function plaque(sec, i){
  const html = `<div class="mb-plaque" aria-hidden="true"><b>${NAME}</b><small>platform ${String(i + 1).padStart(2, '0')} · ${sec.dataset.name}</small></div>`;
  if (sec.id === 'hero'){ const col = sec.querySelector('.hero > div'); if (col) col.insertAdjacentHTML('afterbegin', html); return; }
  const wrap = sec.querySelector(':scope > .wrap'); if (wrap) wrap.insertAdjacentHTML('afterbegin', html);
}

/* ---------- the tunnel mouth at the end of the page ---------- */
function cables(){
  // three cables along the tunnel wall, sagging between brackets, drawn in the portal's own box (1000 x 600)
  let s = '';
  [[96, 7, '#0B100E'], [118, 5, '#141B18'], [140, 9, '#070A09']].forEach(([y, w, c], k) => {
    let d = `M-10 ${y}`;
    for (let x = -10; x < 1010; x += 170){ const sag = 16 + (k * 7 + x) % 13; d += `Q${x + 85} ${y + sag} ${x + 170} ${y}`; }
    s += `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round"/><path d="${d}" stroke="rgba(190,240,215,.08)" stroke-width="1" fill="none" transform="translate(0 -${(w / 2.6).toFixed(1)})"/>`;
  });
  for (let x = -10; x < 1010; x += 170) s += `<rect x="${x - 3}" y="88" width="6" height="60" fill="#1A221E"/><rect x="${x - 3}" y="88" width="1.5" height="60" fill="rgba(200,240,220,.08)"/>`;
  return `<svg class="mb-cables" viewBox="0 0 1000 600" preserveAspectRatio="none" aria-hidden="true">${s}</svg>`;
}
function tunnelMouth(){
  const c = document.getElementById('contact'); if (!c || c.querySelector('.mb-portal')) return;
  c.insertAdjacentHTML('afterbegin', `<div class="mb-portal" aria-hidden="true">${cables()}<i class="mb-graf"></i><i class="mb-deep"></i><i class="mb-signal"><b></b><b></b></i></div>`);
  const top = c.querySelector('.exit-top');
  if (top) top.insertAdjacentHTML('beforebegin', '<div class="mb-warn" aria-hidden="true">Trains only beyond this point</div>');
  const ph = c.querySelector('#phone'); if (ph) ph.insertAdjacentHTML('beforebegin', '<i class="mb-lamp" aria-hidden="true"></i>');
}

/* ---------- the collage, once ---------- */
function poster(){
  const intro = document.querySelector('#experience .intro'); if (!intro || intro.querySelector('.mb-poster')) return;
  intro.insertAdjacentHTML('beforeend', '<figure class="mb-poster" aria-hidden="true"><img src="themes/mobil/tex/collage.webp" alt="" loading="lazy" decoding="async"></figure>');
}

/* ---------- lights ---------- */
let held = false, shade = null;
const quiet = () => held || document.hidden || (document.getElementById('architect') && !document.getElementById('architect').hidden);
function shadeEl(){
  if (!shade){ shade = document.createElement('div'); shade.className = 'mb-shade'; shade.setAttribute('aria-hidden', 'true'); document.body.appendChild(shade); }
  return shade;
}
export const lamps = {
  // the station's lights sag (a train drawing power, or something passing): one overlay, tubes dimmer
  dim(on){ root.classList.toggle('mb-dim', !!on); shadeEl().classList.toggle('on', !!on); },
  // out for ms, then they strike again, stuttering
  cut(ms = 700){
    root.classList.remove('mb-back'); root.classList.add('mb-out'); shadeEl().classList.add('out');
    setTimeout(() => { root.classList.remove('mb-out'); shade.classList.remove('out'); root.classList.add('mb-back'); setTimeout(() => root.classList.remove('mb-back'), 1150); }, ms);
  },
};
export function hold(on){ held = !!on; }
// the tube nearest above an element (its section's strip): the effects kill and flicker it
export function tubeOver(el){
  const sec = el && el.closest('main > section'); if (!sec) return null;
  const r = el.getBoundingClientRect(), x = r.left + r.width / 2;
  let best = null, bd = Infinity;
  sec.querySelectorAll(':scope > .mb-strip .mb-tube').forEach(t => { const b = t.getBoundingClientRect(), d = Math.abs(b.left + b.width / 2 - x); if (d < bd){ bd = d; best = t; } });
  return best;
}
export function flicker(t, cls = 'flick', ms = 1200){
  if (!t || t.classList.contains(cls)) return;
  t.classList.add(cls); setTimeout(() => t.classList.remove(cls), ms);
}
// with the scene behind the page (scene.js) the lights are the scene's, and the sections carry no dressing of their own
const sceneOn = () => root.classList.contains('mb-scene-on');
function ambient(){
  if (sceneOn()){ const vis = [...document.querySelectorAll('.mb-scene .mb-tube')].filter(t => { const r = t.getBoundingClientRect(); return r.right > 0 && r.left < innerWidth; }); return flicker(pick(vis), Math.random() < .3 ? 'stutter' : 'flick', 1400); }
  const on = secs().filter(s => { const r = s.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; });
  const t = pick(on.flatMap(s => [...s.querySelectorAll(':scope > .mb-strip .mb-tube')]));
  flicker(t, Math.random() < .3 ? 'stutter' : 'flick', 1400);
}

export function dress(){
  const all = secs();
  if (!sceneOn()) all.forEach((sec, i) => {
    if (sec.id !== 'contact'){
      strip(sec);
      sec.insertAdjacentHTML('afterbegin', PILLAR('l') + PILLAR('r') + '<div class="mb-lip" aria-hidden="true"></div>');
    }
    plaque(sec, i);
  });
  tunnelMouth(); poster();
  if (!sceneOn()){
    pillars();
    let t = 0;
    const relayout = () => { clearTimeout(t); t = setTimeout(() => { secs().forEach(s => { if (s.id !== 'contact') strip(s); }); pillars(); }, 220); };
    new ResizeObserver(relayout).observe(document.body);
    document.fonts && document.fonts.ready.then(relayout);
  }
  window.SKIN.scene = {lamps, hold};
  if (!reduce) (function next(){ setTimeout(() => { if (!quiet()) ambient(); next(); }, rand(6, 14) * 1000); })();
  window.MOBIL = Object.assign(window.MOBIL || {}, {lamps, tubeOver, flicker, fire:Object.assign((window.MOBIL || {}).fire || {}, {flicker:ambient})});
}
