/* AGENT SMITH: the infection, on the main page. root was always the dangerous command; typing it (the terminal, Act 1)
   lets him in, and he doesn't break the page, he copies himself over it, until everything is him. This runs over
   whatever world the page is in (Smith is a takeover, not a look), and only once the story has started.
     Act 2  the spread: the >_ button is his first. Then black pulses edged in green run down the bus, and each chip
            they reach is overwritten, about one every 45 to 60 s while you're here; scrolling into his sections
            speeds him up, and he tells you so in the latency panel.
     Act 3  copies: his sections come back as him; suits line the margins, one for each; a thin rain begins.
     Act 4  you: once most of the page is his, the Architect's screens show him, your name is crossed out, the
            terminal is his, and he gives away the one hint: gold.
     Act 5  the last light: everything black and Smith, except the links to the résumé, which stay gold.
     Act 6  the mainframe, on the résumé (resume/mainframe.js).   Act 7  the surge (surge.js).
   The story lives in STATE.story.smith: {act, taken:[section ids], clock, next}; it survives reloads and waits while
   you're away. After he's gone ('done'), choosing the Agent Smith world shows his copy of everything, standing still. */
import {copySection, copyWave} from './copy.js';
import {setRain, setSuits, reflections, lightning} from './crowd.js';
import {install as hijack} from './hijack.js';
import {drawSmith} from './faces.js';
import {surge} from './surge.js';

const S = window.STATE, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const ORDER = ['hero', 'now', 'projects', 'skills', 'experience', 'writing', 'faq', 'contact'];
const wait = ms => new Promise(r => setTimeout(r, reduce ? 0 : ms));
const sec = id => document.getElementById(id);
const st = S ? S.story.load().smith : {act:0};
const active = typeof st.act === 'number' && st.act >= 2;
const memorial = !active && st.act === 'done' && window.THEME_ID === 'smith';
const name = () => (window.MATRIX && MATRIX.me && MATRIX.me().name) || 'stranger';

const actFor = n => n >= ORDER.length ? 5 : n >= 5 ? 4 : n >= 1 ? 3 : 2;
function save(patch){ S.story.patch(v => { Object.assign(v.smith, patch); }); }

// his lines: clipped, polite, always your name
async function say(text, ms = 4200){
  const t = document.createElement('div'); t.className = 'sm-say'; t.setAttribute('role', 'status'); document.body.appendChild(t);
  requestAnimationFrame(() => t.classList.add('on'));
  for (let i = 1; i <= text.length; i++){ t.textContent = text.slice(0, i); await wait(34); }
  await wait(ms); t.classList.remove('on'); await wait(600); t.remove();
}
const TAKEN_LINES = ['Mine.', 'This one too, {n}.', 'You built all of this for me.', 'Every part of it.', 'You are helping, {n}. Thank you.', 'Almost.', 'And this.', 'There. All of it.'];

/* ---------- how the page looks at each act ---------- */
function stage(act, taken){
  const html = document.documentElement;
  html.classList.add('sm-on'); [2, 3, 4, 5, 6, 7].forEach(a => html.classList.toggle('sm-act-' + a, act >= a));
  setRain(act >= 7 ? 3 : act >= 5 ? 3 : act >= 4 ? 2 : act >= 3 ? 1 : 0);
  setSuits(Math.min(8, taken));
  lightning(act >= 5); reflections(act >= 3);
  if (act >= 4) possess();
}
// Act 4: the Architect's screens show him, and the names are crossed out
function possess(){
  if (window.MATRIX && MATRIX.room) MATRIX.room.hooks.portrait = (cv, v, reaction, w, h) => {
    const dpr = Math.min(devicePixelRatio || 1, 2), c = cv.getContext('2d'); cv.width = w * dpr; cv.height = h * dpr; cv.style.width = w + 'px'; cv.style.height = h + 'px'; c.scale(dpr, dpr);
    const g = c.createRadialGradient(w / 2, h * .45, 4, w / 2, h / 2, w * .7); g.addColorStop(0, '#4A4B4E'); g.addColorStop(1, '#141516'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    drawSmith(c, w / 2, h * .42, h * .42, {turn:reaction === 'curiosity' ? .5 : reaction === 'doubt' ? -.5 : 0, skin:'#A5A9A3', suit:'#121314', shirt:'#D9DCD8'});
  };
  const brand = document.querySelector('.brand');
  if (brand && !brand.querySelector('.sm-name')){
    const tn = [...brand.childNodes].find(n => n.nodeType === 3 && n.data.trim());
    if (tn){ const s = document.createElement('span'); s.className = 'sm-name'; s.innerHTML = `<s>${tn.data.trim()}</s> Smith`; s.dataset.smKeep = ''; tn.replaceWith(s); }
  }
}

/* ---------- the spread ---------- */
// black pulses edged in green, from the last chip he took down the bus to the next
async function pulse(fromId, toId){
  const a = fromId && sec(fromId) && sec(fromId).querySelector(':scope > .chip'), b = sec(toId) && sec(toId).querySelector(':scope > .chip');
  if (!b || !b.offsetParent) return;
  const y0 = a ? a.getBoundingClientRect().top + scrollY + 36 : scrollY, y1 = b.getBoundingClientRect().top + scrollY + 36;
  const p = document.createElement('i'); p.className = 'sm-pulse'; p.setAttribute('aria-hidden', 'true'); document.body.appendChild(p);
  if (reduce || !p.animate){ p.remove(); return; }
  const anim = p.animate([{top:y0 + 'px', opacity:0}, {opacity:1, offset:.1}, {top:y1 + 'px', opacity:1}], {duration:Math.min(2600, 600 + Math.abs(y1 - y0) * .6), easing:'cubic-bezier(.5,0,.5,1)'});
  await anim.finished.catch(() => {}); p.remove();
}
async function infect(id){
  const v = S.story.load().smith, taken = [...new Set([...(v.taken || []), id])], prev = (v.taken || []).slice(-1)[0];
  save({taken, act:Math.max(actFor(taken.length), typeof v.act === 'number' ? v.act : 2), clock:0, next:(45 + Math.random() * 15) * 1000});
  const el = sec(id); if (!el) return;
  const r = el.getBoundingClientRect(), seen = r.bottom > 60 && r.top < innerHeight - 60;
  if (seen){ await pulse(prev, id); await copyWave(el, {mid:() => copySection(el)}); }
  else copySection(el);
  const act = actFor(taken.length);
  stage(act, taken.length);
  const line = TAKEN_LINES[taken.length - 1];
  if (line) say(line.replace('{n}', name()));
  if (taken.length === 5) setTimeout(() => say('there is one program I cannot read. gold. go and look at it while you still can.', 6500), 5200);
  if (taken.length === ORDER.length) setTimeout(() => say(`Look around, ${name()}. Only the gold is left.`, 5000), 5200);
}
// he spreads while you're here: about one chip a minute, faster while you look at what's already his
function spread(){
  let last = performance.now(), saveAt = 0;
  const latLine = document.querySelector('.lat-h > span:first-child'), latWas = latLine ? latLine.innerHTML : '';
  const watching = () => [...document.querySelectorAll('main > section.sm-copy')].some(s => { const r = s.getBoundingClientRect(); return r.top < innerHeight * .6 && r.bottom > innerHeight * .4; });
  let helping = false;
  setInterval(() => {
    const now = performance.now(), dt = Math.min(1000, now - last); last = now;
    const v = S.story.load().smith;
    if (typeof v.act !== 'number' || v.act >= 6 || document.hidden) return;
    const next = ORDER.find(id => !(v.taken || []).includes(id)); if (!next) return;
    const fast = watching();
    if (latLine && fast !== helping){ helping = fast; latLine.dataset.smKeep = ''; latLine.innerHTML = fast ? '<i class="dot"></i>you’re helping me' : latWas; }
    const clock = (v.clock || 0) + dt * (fast ? 3 : 1), need = v.next || ((v.taken || []).length ? 50000 : 16000);
    if (clock >= need){ infect(next); return; }
    if (now - saveAt > 2000){ saveAt = now; save({clock, next:need}); } else v.clock = clock;
    S.story.patch(x => { x.smith.clock = clock; x.smith.next = need; });
  }, 500);
}

/* ---------- start ---------- */
function begin(){
  const v = S.story.load().smith, taken = active ? (v.taken || []) : ORDER;
  hijack();
  document.title = 'Smith · Smith';
  const fav = document.querySelector('link[rel="icon"]') || document.head.appendChild(Object.assign(document.createElement('link'), {rel:'icon'}));
  fav.href = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" fill="#000"/><rect x="5" y="12" width="9" height="6" rx="1.5" fill="#3E8A57"/><rect x="18" y="12" width="9" height="6" rx="1.5" fill="#3E8A57"/><rect x="14" y="13" width="4" height="1.6" fill="#3E8A57"/></svg>');
  taken.forEach(id => copySection(sec(id)));
  const act = active ? Math.max(v.act, actFor(taken.length)) : 5;
  stage(memorial ? 5 : act, taken.length);
  if (memorial) return;
  let arrive = false; try { arrive = !!sessionStorage.getItem('smith.arrive'); sessionStorage.removeItem('smith.arrive'); } catch (e) {}
  if (arrive) setTimeout(() => say(`Thank you for the invitation, ${name()}.`), 1600);
  if (act >= 7) return surge({name:name(), order:ORDER});
  spread();
}
if (S && (active || memorial)){
  // the effects are his before the Matrix layer starts (it starts right after this module)
  hijack();
  document.documentElement.classList.add('sm-on');
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', begin); else begin();
}
window.SMITH = {active, memorial, infect:id => infect(id), ORDER};
