/* MOBIL AVE, the trains.
   track(): the scroll packet is a train on the line down the left gutter: a lit cab front and two headlights at the
     end it's heading for (red tail lamps at the other), a beam of light on the track ahead. It slows as it passes a
     station: near a plaque the train is drawn toward it, so it lingers there and then catches up. A small board beside
     it says where it calls next. On phones the top strip says which platform you're on.
   pass(api): the new event. Headlights appear deep in the dark, the station's lights sag as it draws power, the lights
     grow until the cab is on you, then it goes through: a blur of lit windows across the screen and a shudder.
   Nothing here runs with reduced motion (the Matrix layer schedules no events then, and the train holds still). */
import {lamps, hold} from './station.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const railMQ = matchMedia('(min-width: 1200px)');
const wait = ms => new Promise(r => setTimeout(r, ms));
const busx = () => parseFloat(document.documentElement.style.getPropertyValue('--busx')) || 44;

export function track(){
  const pkt = document.getElementById('busPkt'); if (!pkt || pkt.querySelector('.mb-car')) return;
  pkt.insertAdjacentHTML('beforeend', '<i class="mb-beam"></i><i class="mb-car"><i class="lt"></i><i class="lt"></i><i class="tl"></i><i class="tl"></i></i><em class="mb-next"></em>');
  const next = pkt.querySelector('.mb-next');
  const mbus = document.getElementById('mbus');
  if (mbus && !mbus.querySelector('.mb-mlbl')) mbus.insertAdjacentHTML('beforeend', '<b class="mb-mlbl"></b>');
  const mlbl = mbus && mbus.querySelector('.mb-mlbl');
  let lastY = scrollY, dir = 1, raf = 0, label = '', mlabel = '';
  function frame(){
    raf = 0;
    const y = scrollY, d = y - lastY; if (Math.abs(d) > .5) dir = d > 0 ? 1 : -1; lastY = y;
    pkt.classList.toggle('up', dir < 0);
    const secs = [...document.querySelectorAll('main > section[data-chip]')];
    if (railMQ.matches){
      // the station nearest the train, and the next one it's heading for
      const ty = innerHeight * .45; let near = null, nd = Infinity, ahead = null, ad = Infinity;
      secs.forEach(s => {
        const c = s._chip; if (!c) return;
        const r = c.getBoundingClientRect(), cy = r.top + r.height / 2 - ty;
        if (Math.abs(cy) < Math.abs(nd)){ nd = cy; near = s; }
        if (cy * dir > 24 && Math.abs(cy) < ad){ ad = Math.abs(cy); ahead = s; }
      });
      // drawn toward a nearby station: in page terms it moves at under half speed past the plaque, then catches up
      const R = 160, u = nd / R, o = !reduce && Math.abs(u) < 1 ? nd * .55 * (1 - u * u) ** 2 : 0;
      pkt.style.transform = `translate3d(0,${o.toFixed(1)}px,0)`;
      const txt = ahead ? 'next · ' + ahead.dataset.name : 'end of the line';
      if (txt !== label){ label = txt; next.textContent = txt; }
    }
    if (mlbl){
      const on = document.querySelector('main > section.on') || secs[0], i = secs.indexOf(on);
      const t = `platform ${String(i + 1).padStart(2, '0')} · ${on ? on.dataset.name : ''}`;
      if (t !== mlabel){ mlabel = t; mlbl.textContent = t; }
    }
  }
  addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(frame); }, {passive:true});
  addEventListener('resize', () => { if (!raf) raf = requestAnimationFrame(frame); });
  frame();
}

/* ---------- the train comes through ---------- */
let passing = false;
export async function pass(api = {}){
  if (passing || reduce || document.hidden) return;
  passing = true;
  const W = innerWidth, H = innerHeight, desk = railMQ.matches;
  // where it comes from: down the track in the gutter on a wide screen, the middle of the dark on a phone
  const vx = desk ? busx() : W * .5, vy = H * (desk ? .36 : .42);
  const el = document.createElement('div'); el.className = 'mb-train'; el.setAttribute('aria-hidden', 'true');
  el.style.setProperty('--vx', vx + 'px'); el.style.setProperty('--vy', vy + 'px');
  el.innerHTML = `<i class="dark"></i><i class="wash"></i>
    <i class="front"><svg viewBox="0 0 200 150"><rect x="8" y="6" width="184" height="144" rx="18" fill="#17201C"/><rect x="8" y="6" width="184" height="144" rx="18" fill="none" stroke="#2C3832" stroke-width="3"/>
      <rect x="26" y="22" width="62" height="46" rx="6" fill="#DDF7E6"/><rect x="112" y="22" width="62" height="46" rx="6" fill="#DDF7E6"/><rect x="88" y="10" width="24" height="8" rx="2" fill="#F2E6B8"/>
      <rect x="20" y="96" width="160" height="10" fill="#3A4741"/><circle cx="38" cy="122" r="13" fill="#FFF3D6"/><circle cx="162" cy="122" r="13" fill="#FFF3D6"/></svg>
      <b></b><b></b></i>
    <i class="car"></i>`;
  document.body.appendChild(el);
  const front = el.querySelector('.front'), car = el.querySelector('.car'), dark = el.querySelector('.dark'), wash = el.querySelector('.wash');
  const T = {approach:2300, pass:900};
  try {
    // 1. deep in the dark: two small lights, and the station's lights sag
    lamps.dim(true); hold(true);
    dark.animate([{opacity:0}, {opacity:1}], {duration:900, fill:'forwards', easing:'ease-out'});
    // 2. they grow as it comes on, faster and faster
    front.animate([{transform:'translate(-50%,-50%) scale(.035)', opacity:0}, {opacity:1, offset:.12}, {transform:'translate(-50%,-50%) scale(.22)', offset:.7}, {transform:'translate(-50%,-50%) scale(1.9)', opacity:1}],
      {duration:T.approach, easing:'cubic-bezier(.55,0,.95,.55)', fill:'forwards'});
    wash.animate([{opacity:0}, {opacity:.25, offset:.6}, {opacity:1}], {duration:T.approach, easing:'ease-in', fill:'forwards'});
    await wait(T.approach - 60);
    // 3. it goes through: lit windows smeared across the screen, the platform shaking
    front.animate([{opacity:1}, {opacity:0}], {duration:120, fill:'forwards'});
    car.animate([{opacity:0, backgroundPosition:'0 50%'}, {opacity:1, offset:.08}, {opacity:1, offset:.82}, {opacity:0, backgroundPosition:'-2600px 50%'}], {duration:T.pass, easing:'linear', fill:'forwards'});
    wash.animate([{opacity:1}, {opacity:.35}], {duration:T.pass, fill:'forwards'});
    shudder(T.pass);
    await wait(T.pass);
    // 4. gone: the dark lifts and the tubes strike again
    dark.animate([{opacity:1}, {opacity:0}], {duration:700, fill:'forwards'});
    wash.animate([{opacity:.35}, {opacity:0}], {duration:500, fill:'forwards'});
    lamps.dim(false); lamps.cut(160);
    await wait(760);
  } finally {
    el.remove(); hold(false); lamps.dim(false); passing = false;
  }
}
// the platform shakes as it passes (the page's own layers, briefly; fixed parts of the page stay put)
function shudder(ms){
  const k = [];
  for (let i = 0; i <= 14; i++){ const a = (1 - i / 14) * 3.2; k.push({transform:i === 14 ? 'none' : `translate(${((i % 2 ? 1 : -1) * a * (.6 + Math.random() * .4)).toFixed(2)}px,${((Math.random() - .5) * a).toFixed(2)}px)`}); }
  ['main', '.nav', 'footer'].forEach(s => { const el = document.querySelector(s); if (el) el.animate(k, {duration:ms, easing:'linear'}); });
}
