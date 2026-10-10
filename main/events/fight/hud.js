/* THE FIGHT, on the glass: his lines and yours, the prompts, the cracks his blows leave in your view, the flashes, and
   at the end the DRAM's dot matrix spelling out what he's come to say, with the one button under it.
     makeHUD(root, {reduce}) -> {say(text, {you, ms}), help(text), crack(x, y), cracks(fade), flash(k), red(k),
                                 dram(text), letIn() -> Promise, count(n, of), beat(phase, shown), beatMark(on), blocked(x, y), wave(on),
                                 prompt(key, word), fade(then) -> Promise}
   beatMark(on): your press, against the beat: on it, the ring flashes bright and swells; off it, it flashes red and
   shakes (MARK_MS).
   wave(on): a set piece waiting for your click: rings rippling out from the middle of the screen, over and over, while on.
   blocked(x, y): a small red X at that point of the screen (px), where your blow was stopped, fading in X_FADE ms.
   beat(phase, shown): the beat's ring, growing out from the middle of the screen (his face) to its edge (a fixed
   outer circle, BEAT_RING.to px across): from BEAT_RING.from as a beat goes by (phase 0..1, beat.js), it reaches
   the edge on the next beat, brightening as it comes (that's when to click); shown or not.
   prompt(key, word): what to press now, across the whole screen: the key big in the middle and its word under it,
   faint, pulsing on the beat; prompt(null) takes it away.
   fade(then): the screen fades to black (FADE_MS), then() runs (the view switched), and it fades back. */
import {UI_FONT} from '../../shared/fonts.js';
import {BEAT} from './beat.js';
const BEAT_RING = {from:10, to:170};
const X_FADE = 500, MARK_MS = 320, FADE_MS = 220;
const wait = ms => new Promise(r => setTimeout(r, ms));

export function makeHUD(root, {reduce = false} = {}){
  const $ = s => root.querySelector(s);
  const beatEl = document.createElement('div'); beatEl.className = 'fx-beat'; root.appendChild(beatEl);
  const edgeEl = document.createElement('div'); edgeEl.className = 'fx-beat-edge'; edgeEl.style.width = edgeEl.style.height = BEAT_RING.to + 'px'; root.appendChild(edgeEl);
  const promptEl = document.createElement('div'); promptEl.className = 'fx-prompt'; promptEl.innerHTML = '<b></b><span></span>'; promptEl.style.animationDuration = BEAT.period + 's'; root.appendChild(promptEl);
  const fadeEl = document.createElement('div'); fadeEl.className = 'fx-fade'; fadeEl.style.transitionDuration = FADE_MS + 'ms'; root.appendChild(fadeEl);
  function prompt(key, word){ promptEl.classList.toggle('on', !!key); if (key){ promptEl.firstChild.textContent = key; promptEl.lastChild.textContent = word; } }
  async function fade(then){ fadeEl.classList.add('on'); await wait(FADE_MS); then(); fadeEl.classList.remove('on'); await wait(FADE_MS); }
  const waveEl = document.createElement('div'); waveEl.className = 'fx-wave'; waveEl.innerHTML = '<i></i><i></i>'; root.appendChild(waveEl);
  let markT = 0;
  function beatMark(on){ beatEl.classList.remove('good', 'bad'); void beatEl.offsetWidth; beatEl.classList.add(on ? 'good' : 'bad'); clearTimeout(markT); markT = setTimeout(() => beatEl.classList.remove('good', 'bad'), MARK_MS); }   // (void: restarts the flash on a quick second press)
  const wave = on => waveEl.classList.toggle('on', !!on);
  function blocked(x, y){ const el = document.createElement('div'); el.className = 'fx-x'; el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.animationDuration = X_FADE + 'ms'; root.appendChild(el); setTimeout(() => el.remove(), X_FADE + 100); }
  function beat(phase, shown){
    beatEl.classList.toggle('on', shown); edgeEl.classList.toggle('on', shown); if (!shown) return;
    const d = BEAT_RING.from + (BEAT_RING.to - BEAT_RING.from) * phase;   // (steady, so its arrival at the edge can be read)
    beatEl.style.width = beatEl.style.height = d.toFixed(1) + 'px'; beatEl.style.setProperty('--beat-a', (.25 + .75 * phase ** 2).toFixed(3));
  }
  const hud = $('.ff-hud'), sayEl = $('.ff-say'), helpEl = $('.ff-help'), flashEl = $('.ff-flash'), redEl = $('.ff-red'), countEl = $('.ff-count');
  let sayN = 0;
  async function say(text, {you = false, ms = 2600} = {}){
    const n = ++sayN;
    sayEl.classList.toggle('you', you); sayEl.textContent = ''; sayEl.classList.add('on');
    if (reduce) sayEl.textContent = text;
    else for (let i = 1; i <= text.length && n === sayN; i++){ sayEl.textContent = text.slice(0, i); await wait(32); }
    await wait(reduce ? Math.min(ms, 1200) : ms);
    if (n === sayN) sayEl.classList.remove('on');
  }
  function help(text){ if (text){ helpEl.textContent = text; helpEl.classList.add('on'); } else helpEl.classList.remove('on'); }

  // his blows crack the glass: a star of fractures where it lands, fading away over 2 seconds
  const cv = $('.ff-crack'), c = cv.getContext('2d');
  const fit = () => { const d = Math.min(devicePixelRatio || 1, 2); cv.width = innerWidth * d; cv.height = innerHeight * d; c.setTransform(d, 0, 0, d, 0, 0); };
  fit(); addEventListener('resize', fit);
  function crack(x, y){
    // the older cracks fade a little each time, so the view never silts up
    c.save(); c.globalCompositeOperation = 'destination-out'; c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(0, 0, innerWidth, innerHeight); c.restore();
    c.save(); c.lineCap = 'round';
    const arms = 9 + (Math.random() * 6 | 0), R = Math.min(innerWidth, innerHeight) * (.16 + Math.random() * .12);
    const line = (x0, y0, a, len, w, depth) => {
      let x1 = x0, y1 = y0; c.beginPath(); c.moveTo(x0, y0);
      const steps = 6 + (Math.random() * 5 | 0);
      for (let i = 0; i < steps; i++){ a += (Math.random() - .5) * .5; x1 += Math.cos(a) * len / steps; y1 += Math.sin(a) * len / steps; c.lineTo(x1, y1);
        if (depth < 2 && Math.random() < .22){ c.stroke(); line(x1, y1, a + (Math.random() < .5 ? -1 : 1) * (.5 + Math.random() * .6), len * .45, w * .7, depth + 1); c.beginPath(); c.moveTo(x1, y1); } }
      c.lineWidth = w; c.stroke();
    };
    c.strokeStyle = 'rgba(235,255,240,.75)'; c.shadowColor = 'rgba(200,255,220,.6)'; c.shadowBlur = 4;
    for (let k = 0; k < arms; k++) line(x, y, k / arms * Math.PI * 2 + Math.random() * .3, R * (.5 + Math.random() * .7), 1.4, 0);
    // the rings of the impact
    for (let r = 1; r <= 3; r++){ c.beginPath(); for (let k = 0; k <= arms; k++){ const a = k / arms * Math.PI * 2, rr = R * .12 * r * (.8 + Math.random() * .4); k ? c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) : c.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.lineWidth = .9; c.stroke(); }
    c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.arc(x, y, 3, 0, 7); c.fill();
    c.restore();
    cv.style.transition = 'none'; cv.style.opacity = '1'; clearTimeout(crackT);
    requestAnimationFrame(() => requestAnimationFrame(() => { cv.style.transition = 'opacity 2000ms linear'; cv.style.opacity = '0'; }));
    crackT = setTimeout(() => { c.clearRect(0, 0, innerWidth, innerHeight); }, 2100);
  }
  let crackT = 0;
  function cracks(fade){ cv.style.transition = 'opacity ' + fade + 'ms'; cv.style.opacity = '0'; setTimeout(() => { c.clearRect(0, 0, innerWidth, innerHeight); cv.style.opacity = ''; }, fade); }
  const pulse = (el, k, ms) => { el.style.transition = 'none'; el.style.opacity = String(k); requestAnimationFrame(() => { el.style.transition = `opacity ${ms}ms`; el.style.opacity = '0'; }); };

  // the DRAM: his words come up in its dots, row by row, the way the page's DRAM paints
  const dv = $('.ff-dram');
  function dram(text){
    const W = 880, H = 150, d = Math.min(devicePixelRatio || 1, 2); dv.width = W * d; dv.height = H * d; const x = dv.getContext('2d'); x.scale(d, d);
    // (fine enough dots for sentence case: lowercase needs the rows)
    const off = document.createElement('canvas'), COLS = 352, ROWS = 56; off.width = COLS; off.height = ROWS; const o = off.getContext('2d');
    o.fillStyle = '#000'; o.fillRect(0, 0, COLS, ROWS); o.fillStyle = '#fff'; o.textAlign = 'center'; o.textBaseline = 'middle';
    const F = n => `500 ${n}px ${UI_FONT}`;
    let fs = 40; o.font = F(fs); while (o.measureText(text).width > COLS - 16 && fs > 10){ fs--; o.font = F(fs); }
    o.fillText(text, COLS / 2, ROWS / 2 + 1);
    const px = o.getImageData(0, 0, COLS, ROWS).data, cw = W / COLS, ch = H / ROWS;
    dv.classList.add('on');
    const t0 = performance.now();
    (function f(now){
      const u = reduce ? 1 : Math.min(1, (now - t0) / 1400);
      x.clearRect(0, 0, W, H);
      for (let r = 0; r < ROWS; r++) for (let k = 0; k < COLS; k++){
        const on = px[(r * COLS + k) * 4] > 110, lit = on && r / ROWS < u * 1.15, cx = k * cw + cw / 2, cy = r * ch + ch / 2;
        x.fillStyle = lit ? (Math.random() < .015 ? '#ffffff' : '#9CFFC0') : 'rgba(62,138,87,.16)';
        x.beginPath(); x.arc(cx, cy, lit ? cw * .38 : cw * .22, 0, 7); x.fill();
      }
      if (dv.isConnected) requestAnimationFrame(f);
    })(t0);
  }
  function letIn(){
    const b = $('.ff-let'); b.classList.add('on'); b.disabled = false;
    setTimeout(() => b.focus({preventScroll:true}), 300);
    return new Promise(r => b.addEventListener('click', e => { e.stopPropagation(); b.disabled = true; b.classList.remove('on'); r(); }, {once:true}));
  }
  return {say, help, crack, cracks, beat, beatMark, blocked, wave, prompt, fade, flash:(k = 1, ms = 380) => pulse(flashEl, k, ms), red:(k = .8, ms = 500) => pulse(redEl, k, ms), dram, letIn,
    count(n, of){ countEl.textContent = n ? `${n} / ${of}` : ''; }, hide(){ hud.style.opacity = '0'; }, dispose(){ removeEventListener('resize', fit); }};
}
