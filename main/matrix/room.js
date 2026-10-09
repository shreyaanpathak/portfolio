// 8. The Architect's room: off the page, reached only by the white rabbit or the console. The White Room itself (its
// look is matrix/room.css, the same whichever world you came from): a curved wall of monitors in charcoal bezels, the
// Architect on the big screen in the middle saying his piece (typed out under the wall), the visitor on the others,
// as a character, reacting; and a door either side of the wall. The left one leads back to the White Room's page; the
// right one to what you came for (events/nospoon.js). hooks.portrait(cv, v, reaction, w, h) lets a takeover put
// someone else on the screens.
import {$, mx} from './state.js';
import {hiDPI} from './code.js';
import {me, store, tag} from './visitor.js';

export const hooks = {portrait:null};
const room = $('#architect');
let beforeRoom = null;
export function openRoom(){
  if (!room || mx.roomOpen) return;
  mx.roomOpen = true; beforeRoom = document.activeElement;
  room.hidden = false; document.documentElement.style.overflow = 'hidden';
  room.scrollTop = 0;
  requestAnimationFrame(() => room.classList.add('open'));
  buildRoom();                                   // drawn on entry, while the screens have a size
  $('#roomX').focus({preventScroll:true});
}
export function closeRoom(){
  if (!mx.roomOpen) return;
  mx.roomOpen = false; room.classList.remove('open'); document.documentElement.style.overflow = '';
  setTimeout(() => { if (!mx.roomOpen) room.hidden = true; }, 420);
  if (beforeRoom && beforeRoom.focus) beforeRoom.focus({preventScroll:true});
  if (mx.announce && window.THEMES){ const id = mx.announce; mx.announce = null; setTimeout(() => THEMES.coords(id), 700); }
}
export function initRoom(){
  if (!room) return;
  $('#roomX').addEventListener('click', closeRoom);
  // the left door: the White Room (the rabbit has already put it on the map; travelling there is the way out)
  const left = room.querySelector('.ar-door.left'), right = room.querySelector('.ar-door.right');
  if (left) left.addEventListener('click', () => {
    const T = window.THEMES; if (!T) return closeRoom();
    mx.announce = null; if (window.STATE) STATE.themes.unlock('white');
    if (T.current === 'white'){ closeRoom(); scrollTo({top:0, behavior:'instant'}); } else T.go('white');
  });
  if (right) right.addEventListener('click', () => import('../events/nospoon.js').then(m => m.nospoon()).catch(e => console.error('the other door failed', e)));
  addEventListener('keydown', e => { if (e.key === 'Escape' && mx.roomOpen) closeRoom(); });
}
// a character, in grey, on a CRT: seeded by the visitor, posed by the reaction
export function portrait(cv, v, reaction, w, h){
  if (hooks.portrait) return hooks.portrait(cv, v, reaction, w, h);
  const c = hiDPI(cv, w, h, 2);
  let s = v.id || 1; const r = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; };
  const hair = r() * 4 | 0, shades = r() < .62, skin = 150 + r() * 60 | 0, hairTone = 30 + r() * 50 | 0;
  const g = c.createRadialGradient(w / 2, h * .45, 4, w / 2, h / 2, w * .7); g.addColorStop(0, '#4A4B4E'); g.addColorStop(1, '#141516');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  const S = h / 150, cx = w / 2, cy = h * .47;
  const tilt = {denial:-.1, anger:.04, curiosity:.12, recognition:0, doubt:-.06, acceptance:.02, 'déjà vu':.09, defiance:-.03, you:0}[reaction] || 0;
  c.save(); c.translate(cx, cy); c.rotate(tilt); c.scale(S, S);
  // shoulders and the coat's collar
  c.fillStyle = '#1E1F21'; c.beginPath(); c.moveTo(-70, 90); c.quadraticCurveTo(-60, 42, -20, 34); c.lineTo(20, 34); c.quadraticCurveTo(60, 42, 70, 90); c.fill();
  c.strokeStyle = '#3A3B3E'; c.lineWidth = 2; c.beginPath(); c.moveTo(-20, 36); c.lineTo(-6, 62); c.moveTo(20, 36); c.lineTo(6, 62); c.stroke();
  c.fillStyle = `rgb(${skin - 20},${skin - 20},${skin - 22})`; c.fillRect(-9, 22, 18, 16);
  // head
  const hg = c.createLinearGradient(-28, -40, 28, 30); hg.addColorStop(0, `rgb(${skin + 25},${skin + 25},${skin + 22})`); hg.addColorStop(1, `rgb(${skin - 30},${skin - 30},${skin - 32})`);
  c.fillStyle = hg; c.beginPath(); c.ellipse(0, -6, 26, 33, 0, 0, Math.PI * 2); c.fill();
  // hair
  c.fillStyle = `rgb(${hairTone},${hairTone},${hairTone + 2})`;
  if (hair === 0){ c.beginPath(); c.ellipse(0, -26, 27, 16, 0, Math.PI, 0); c.fill(); }
  else if (hair === 1){ c.beginPath(); c.ellipse(0, -24, 28, 19, 0, Math.PI, 0); c.fill(); c.fillRect(-28, -26, 9, 40); c.fillRect(19, -26, 9, 40); }
  else if (hair === 2){ c.beginPath(); c.ellipse(-4, -28, 27, 13, -.15, Math.PI, 0); c.fill(); }
  // eyes or shades, brows, mouth: the reaction lives here
  const brow = {anger:[.35, -.35], curiosity:[-.3, 0], doubt:[0, -.25], denial:[0, 0], recognition:[-.15, -.15], acceptance:[0, 0], 'déjà vu':[-.2, .1], defiance:[.2, -.2], you:[0, 0]}[reaction] || [0, 0];
  c.strokeStyle = `rgb(${hairTone},${hairTone},${hairTone})`; c.lineWidth = 2.4; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-17, -15 - brow[0] * 8); c.lineTo(-5, -15 + brow[0] * 8); c.moveTo(5, -15 + brow[1] * 8); c.lineTo(17, -15 - brow[1] * 8); c.stroke();
  if (shades){ c.fillStyle = '#0B0B0C'; c.beginPath(); c.roundRect(-19, -9, 15, 9, 3); c.roundRect(4, -9, 15, 9, 3); c.fill(); c.fillRect(-4, -7, 8, 2); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(-16, -8, 4, 2); c.fillRect(7, -8, 4, 2); }
  else { c.fillStyle = '#151516'; const wide = reaction === 'recognition' || reaction === 'déjà vu' ? 3 : 2.2; c.beginPath(); c.arc(-11, -5, wide, 0, Math.PI * 2); c.arc(11, -5, wide, 0, Math.PI * 2); c.fill(); }
  c.strokeStyle = '#3B3536'; c.lineWidth = 2;
  c.beginPath();
  if (reaction === 'anger' || reaction === 'denial') { c.moveTo(-9, 16); c.quadraticCurveTo(0, 11, 9, 16); }
  else if (reaction === 'recognition' || reaction === 'déjà vu') { c.ellipse(0, 14, 4, 5, 0, 0, Math.PI * 2); }
  else if (reaction === 'acceptance' || reaction === 'curiosity') { c.moveTo(-9, 13); c.quadraticCurveTo(0, 18, 9, 13); }
  else if (reaction === 'defiance') { c.moveTo(-9, 15); c.lineTo(9, 12); }
  else { c.moveTo(-8, 14); c.lineTo(8, 14); }
  c.stroke(); c.restore();
  // grain
  const img = c.getImageData(0, 0, cv.width, cv.height), d = img.data;
  for (let i = 0; i < d.length; i += 4){ const n = (Math.random() - .5) * 26; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  c.putImageData(img, 0, 0);
}
// him: white hair swept back, a short white beard, a pale grey suit, quite still
export function architect(cv, w, h){
  const c = hiDPI(cv, w, h, 2);
  const g = c.createRadialGradient(w / 2, h * .45, 4, w / 2, h / 2, w * .7); g.addColorStop(0, '#55565A'); g.addColorStop(1, '#17181A');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  const S = h / 150; c.save(); c.translate(w / 2, h * .47); c.scale(S, S);
  // the suit, the white shirt, the tie
  c.fillStyle = '#B9BAB6'; c.beginPath(); c.moveTo(-72, 92); c.quadraticCurveTo(-62, 42, -21, 33); c.lineTo(21, 33); c.quadraticCurveTo(62, 42, 72, 92); c.fill();
  c.fillStyle = '#ECECE8'; c.beginPath(); c.moveTo(-15, 34); c.lineTo(0, 66); c.lineTo(15, 34); c.fill();
  c.fillStyle = '#6E6F6C'; c.beginPath(); c.moveTo(-4, 40); c.lineTo(4, 40); c.lineTo(6, 72); c.lineTo(0, 78); c.lineTo(-6, 72); c.fill();
  c.strokeStyle = '#8C8D89'; c.lineWidth = 2; c.beginPath(); c.moveTo(-21, 35); c.lineTo(-7, 66); c.moveTo(21, 35); c.lineTo(7, 66); c.stroke();
  // the head
  const hg = c.createLinearGradient(-28, -40, 28, 30); hg.addColorStop(0, '#E2DCD3'); hg.addColorStop(1, '#A49C91');
  c.fillStyle = hg; c.beginPath(); c.ellipse(0, -6, 25, 32, 0, 0, Math.PI * 2); c.fill();
  // white hair swept back, and the beard
  c.fillStyle = '#F2F1EE'; c.beginPath(); c.ellipse(0, -27, 27, 16, 0, Math.PI, 0); c.fill(); c.fillRect(-27, -28, 6, 22); c.fillRect(21, -28, 6, 22);
  c.beginPath(); c.moveTo(-23, 2); c.quadraticCurveTo(-22, 30, 0, 32); c.quadraticCurveTo(22, 30, 23, 2); c.quadraticCurveTo(12, 14, 0, 13); c.quadraticCurveTo(-12, 14, -23, 2); c.fill();
  // eyes, brows, a mouth set in the beard
  c.fillStyle = '#26272A'; c.beginPath(); c.arc(-10, -5, 2, 0, Math.PI * 2); c.arc(10, -5, 2, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#F2F1EE'; c.lineWidth = 2.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(-16, -13); c.lineTo(-5, -12); c.moveTo(5, -12); c.lineTo(16, -13); c.stroke();
  c.strokeStyle = '#5B534D'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(-6, 19); c.lineTo(6, 19); c.stroke();
  c.restore();
  const img = c.getImageData(0, 0, cv.width, cv.height), d = img.data;
  for (let i = 0; i < d.length; i += 4){ const n = (Math.random() - .5) * 22; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  c.putImageData(img, 0, 0);
}
// his words, typed out under the wall (all at once with reduced motion)
let typing = 0;
function say(){
  const el = $('#architect .ar-say .typed'); if (!el) return;
  const text = el.dataset.say || '', still = matchMedia('(prefers-reduced-motion: reduce)').matches, run = ++typing;
  if (still){ el.textContent = text; return; }
  el.textContent = ''; let i = 0;
  (function next(){ if (run !== typing || !mx.roomOpen) return; i++; el.textContent = text.slice(0, i); if (i < text.length) setTimeout(next, text[i - 1] === '.' ? 380 : 26); })();
}
let snow = null;
export function snowTile(){
  if (snow) return snow;
  const cv = document.createElement('canvas'); cv.width = 160; cv.height = 120; const c = cv.getContext('2d'), img = c.createImageData(160, 120);
  for (let i = 0; i < img.data.length; i += 4){ const v = Math.random() * 200 | 0; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; }
  c.putImageData(img, 0, 0); return snow = cv.toDataURL();
}
const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);   // (names on the wall can come from anyone)
export async function buildRoom(){
  const wall = $('#tvWall'); if (!wall) return;
  const ME = me(), visitors = await store.list(), others = visitors.filter(v => v.id !== ME.id);
  const REACT = ['denial', 'curiosity', 'anger', 'doubt', 'recognition', 'déjà vu', 'acceptance'];
  const narrow = matchMedia('(max-width: 860px)').matches, small = narrow ? 9 : 14;
  const screens = [{arch:true, big:true}, {v:ME, react:'you'}];   // (him in the middle; you, as you are, beside him)
  REACT.forEach(rc => screens.push({v:ME, react:rc}));
  others.slice(0, small - REACT.length - 1).forEach(v => screens.push({v, react:'you'}));
  while (screens.length < small + 1) screens.push({v:null});
  // the wall curves toward you: outer columns turn inward
  wall.innerHTML = screens.map((s, i) => `<div class="tv${s.big ? ' big' : ''}" data-i="${i}"><div class="scr">${s.v || s.arch ? '<canvas></canvas>' : `<div class="noise" style="background-image:url(${snowTile()})"></div>`}</div>
    <div class="cap">${s.arch ? '<span>The Architect</span><span>speaking</span>' : s.v ? (s.v === ME && s.react === 'you' ? `<span>${esc(s.v.name)} · anomaly ${tag(s.v)}</span><span>you</span>` : `<span>${esc(s.v.name)}</span><span>${s.react === 'you' ? tag(s.v) : s.react}</span>`) : '<span>no signal</span><span>awaiting</span>'}</div></div>`).join('');
  requestAnimationFrame(() => {
    [...wall.children].forEach(tv => {
      const box = tv.getBoundingClientRect(), wr = wall.getBoundingClientRect(), mid = (box.left + box.width / 2 - wr.left) / wr.width;
      if (!narrow) tv.style.setProperty('--ry', ((.5 - mid) * 34).toFixed(1) + 'deg');
      const s = screens[+tv.dataset.i], cv = tv.querySelector('canvas');
      if (cv){ const sr = cv.parentElement.getBoundingClientRect(), W = Math.max(80, sr.width), H = Math.max(60, sr.height); if (s.arch) architect(cv, W, H); else portrait(cv, s.v, s.react, W, H); }
    });
  });
  const days = Math.max(0, Math.round((Date.now() - ME.first) / 864e5));
  $('#roomNote').textContent = `This browser is anomaly ${tag(ME)}, known as ${ME.name}. Visits: ${ME.visits}. First seen ${days ? days + ' days ago' : 'today'}. Deepest chip reached: ${ME.deepest}. Screens without a signal are waiting for the next anomaly.`;
  say();
}
