// Act 7, the surge: the ending. Back from the mainframe (in the Source's gold world now), everything is him. The DRAM
// spells IT ENDS NOW, <NAME>. He offers the only button left on the page: Let him in. Clicking it sends his copy-wave
// over the whole screen, cursor and all, and the page goes black. A beat of silence; then gold light cracks out of the
// black where the cursor was, and runs up the bus chip by chip: at each one his copy burns away to dust and the wave
// plays backwards in gold, putting the component back. The suits burst into light one at a time, the rain stops, the
// colour comes back. Afterwards the bus keeps a thin gold scar, the story is done, and the terminal says so.
import {copySection, restoreSection, copyWave} from './copy.js';
import {setRain, burstSuits, reflections, lightning} from './crowd.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = ms => new Promise(r => setTimeout(r, reduce ? 0 : ms));
const sec = id => document.getElementById(id);

function offer(name){
  return new Promise(res => {
    const b = document.createElement('div'); b.className = 'sm-offer';
    b.innerHTML = `<p>It ends now, ${name}.</p><button type="button">Let him in</button>`;
    document.body.appendChild(b); requestAnimationFrame(() => b.classList.add('on'));
    const btn = b.querySelector('button'); btn.focus({preventScroll:true});
    btn.addEventListener('click', e => { const r = btn.getBoundingClientRect(); b.remove(); res([e.clientX || r.left + r.width / 2, e.clientY || r.top + r.height / 2]); }, {once:true});
  });
}
// dust: his copy coming apart into dark flakes with gold embers, drifting up and out
function dust(el){
  if (reduce) return;
  const r = el.getBoundingClientRect(), top = Math.max(0, r.top), H = Math.min(innerHeight, r.bottom) - top; if (H < 20) return;
  const cv = document.createElement('canvas'); cv.className = 'sm-dust'; cv.width = r.width; cv.height = H;
  Object.assign(cv.style, {left:r.left + 'px', top:top + 'px', width:r.width + 'px', height:H + 'px'}); document.body.appendChild(cv);
  const c = cv.getContext('2d'), P = Array.from({length:Math.min(900, r.width * H / 700)}, () => ({x:Math.random() * r.width, y:Math.random() * H, vx:(Math.random() - .5) * 30, vy:-20 - Math.random() * 70, s:1 + Math.random() * 2.4, gold:Math.random() < .3, life:.8 + Math.random() * .9}));
  const t0 = performance.now();
  (function frame(now){
    const t = (now - t0) / 1000; c.clearRect(0, 0, cv.width, cv.height); let alive = 0;
    for (const p of P){
      const a = 1 - t / p.life; if (a <= 0) continue; alive++;
      c.fillStyle = p.gold ? `rgba(255,${190 + Math.random() * 50 | 0},90,${a})` : `rgba(8,10,9,${a * .85})`;
      c.fillRect(p.x + p.vx * t, p.y + p.vy * t - 18 * t * t, p.s, p.s);
    }
    if (alive) requestAnimationFrame(frame); else cv.remove();
  })(t0);
}
// gold light cracking out of the black from a point
function goldCrack(x, y){
  const n = 14, f = v => v.toFixed(1);
  let d = '';
  for (let i = 0; i < n; i++){
    let a = i / n * Math.PI * 2 + Math.random() * .3, px = x, py = y, len = 0;
    d += `M${f(px)} ${f(py)}`;
    while (len < Math.max(innerWidth, innerHeight)){ const s = 30 + Math.random() * 60; a += (Math.random() - .5) * .6; px += Math.cos(a) * s; py += Math.sin(a) * s; len += s; d += `L${f(px)} ${f(py)}`; }
  }
  const el = document.createElement('div'); el.className = 'sm-goldcrack'; el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `<svg width="100%" height="100%"><path d="${d}" pathLength="1"/><circle cx="${x}" cy="${y}" r="6"/></svg>`;
  document.body.appendChild(el); return el;
}

export async function surge({name, order}){
  const html = document.documentElement, S = window.SITE || {};
  order.forEach(id => copySection(sec(id)));
  if (S.dram) S.dram.write(['IT ENDS NOW,', name.toUpperCase() + '.']);
  html.classList.add('sm-final');
  const [x, y] = await offer(name);
  // his wave over everything, the cursor too; then black
  html.classList.add('sm-nocursor');
  const cover = document.createElement('div'); cover.className = 'sm-cover'; document.body.appendChild(cover);
  await copyWave(cover, {ms:1500, mid:() => cover.classList.add('black')});
  setRain(0); lightning(false); reflections(false);
  await wait(1500);   // silence
  // gold light cracks out of the black where the cursor was
  const crack = goldCrack(x, y); requestAnimationFrame(() => crack.classList.add('on'));
  await wait(1600);
  // it runs up the bus, chip by chip, from the bottom of the page to the top
  scrollTo({top:document.documentElement.scrollHeight, behavior:'instant'});
  cover.classList.add('lift'); crack.classList.add('lift'); html.classList.remove('sm-nocursor');
  const suits = burstSuits(900);
  for (const id of [...order].reverse()){
    const el = sec(id); if (!el) continue;
    el.scrollIntoView({behavior:reduce ? 'auto' : 'smooth', block:'center'}); await wait(650);
    const chip = el.querySelector(':scope > .chip'); if (chip){ chip.classList.add('sm-flare'); setTimeout(() => chip.classList.remove('sm-flare'), 1400); }
    dust(el);
    await copyWave(el, {gold:true, ms:1200, mid:() => restoreSection(el)});
  }
  await suits;
  cover.remove(); crack.remove();
  html.classList.remove('sm-final', 'sm-on', 'sm-act-2', 'sm-act-3', 'sm-act-4', 'sm-act-5', 'sm-act-6', 'sm-act-7');
  html.classList.add('sm-scar');
  document.title = document.title.replace('Smith · Smith', 'Shreyaan Pathak · Systems engineer');
  window.STATE.story.patch(v => { v.smith.act = 'done'; v.smith.at = Date.now(); v.scar = true; });
  if (window.THEMES){ THEMES.unlock('source', {quiet:true}); setTimeout(() => THEMES.coords('source', true), 900); }
}
