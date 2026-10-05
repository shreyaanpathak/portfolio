/* THE MAINFRAME (Act 6): the résumé during Smith's takeover. It's the one program he can't copy: gold, glowing,
   his black ooze pressing at its edges and never getting in. It's also the way through to the machines.
     Click the gold name: the card parts like a pair of doors and there's a gold port behind it.
       before the siege is won   the port is dark: the machines are out of reach.
       after                     press and hold it (about 4 s) while black drops fall; letting go drains it.
                                 Then type your anomaly tag, spelled out in the port by the gold flicker.
     The Deus Ex Machina (deus.js) pours together out of the dark and asks what you want. There's one answer:
     hire me. It leans in and reads you, every line of the résumé breaking into glyphs that stream into its eyes, then
     collapses into a beam of gold: "…accepted. we cannot reach him. you can. go back. let him take you."
     "go back" takes you to the Agent Smith world, for the fight (Act 7).
   The story: STATE.story.mainframe = 'done' once connected (Smith's act goes to 6: he stops spreading).
   Before the takeover, and after he's beaten, the résumé is only the résumé. */
const S = window.STATE, html = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = ms => new Promise(r => setTimeout(r, ms));
const $ = s => document.querySelector(s);
const story = () => S.story.load();
const takeover = () => { const a = story().smith.act; return typeof a === 'number' && a >= 2; };
const el = (tag, cls, inner = '') => { const e = document.createElement(tag); if (cls) e.className = cls; e.innerHTML = inner; return e; };
let busy = false;

/* ---------- his ooze: a band of black liquid round the card, its inner edge pressing in and falling back ---------- */
function ooze(){
  const sheet = $('.sheet'), host = $('.seraph'), NS = 'http://www.w3.org/2000/svg', M = 60;
  const svg = document.createElementNS(NS, 'svg'); svg.classList.add('mf-ooze'); svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = `<defs><linearGradient id="mfSheen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fe8b8" stop-opacity=".5"/><stop offset="1" stop-color="#3E8A57" stop-opacity=".25"/></linearGradient></defs>
    <path class="body" fill="#020403" fill-rule="evenodd"/><path class="sheen" fill="none" stroke="url(#mfSheen)" stroke-width="1.4"/>`;
  host.prepend(svg);
  const body = svg.querySelector('.body'), sheen = svg.querySelector('.sheen');
  let W = 0, H = 0, pts = [];
  function layout(){
    W = sheet.offsetWidth; H = sheet.offsetHeight;
    svg.style.left = (sheet.offsetLeft - M) + 'px'; svg.style.top = (sheet.offsetTop - M) + 'px';
    svg.setAttribute('width', W + 2 * M); svg.setAttribute('height', H + 2 * M); svg.setAttribute('viewBox', `0 0 ${W + 2 * M} ${H + 2 * M}`);
    // points round the card's edge, each with the way out
    pts = []; const step = 14, r = 14, per = 2 * (W + H);
    for (let s = 0; s < per; s += step){
      let x, y, nx, ny;
      if (s < W){ x = s; y = 0; nx = 0; ny = -1; } else if (s < W + H){ x = W; y = s - W; nx = 1; ny = 0; } else if (s < 2 * W + H){ x = W - (s - W - H); y = H; nx = 0; ny = 1; } else { x = 0; y = H - (s - 2 * W - H); nx = -1; ny = 0; }
      // round the corners off
      const cx = Math.min(Math.max(x, r), W - r), cy = Math.min(Math.max(y, r), H - r);
      if (cx !== x && cy !== y){ const a = Math.atan2(y - cy, x - cx); x = cx + Math.cos(a) * r; y = cy + Math.sin(a) * r; nx = Math.cos(a); ny = Math.sin(a); }
      pts.push({x:x + M, y:y + M, nx, ny, s});
    }
  }
  const smooth = P => { let d = `M${((P[0].x + P[P.length - 1].x) / 2).toFixed(1)},${((P[0].y + P[P.length - 1].y) / 2).toFixed(1)}`; for (let i = 0; i < P.length; i++){ const a = P[i], b = P[(i + 1) % P.length]; d += `Q${a.x.toFixed(1)},${a.y.toFixed(1)} ${((a.x + b.x) / 2).toFixed(1)},${((a.y + b.y) / 2).toFixed(1)}`; } return d + 'Z'; };
  function draw(t){
    const inner = [], outer = [];
    for (const p of pts){
      const n1 = Math.sin(p.s * .019 + t * .8) * Math.sin(p.s * .0061 - t * .35) + .55 * Math.sin(p.s * .047 + t * 1.6);
      const n2 = Math.sin(p.s * .013 - t * .5) + .5 * Math.sin(p.s * .031 + t * 1.1);
      const press = 3 + 13 * Math.max(0, n1);   // where it pushes, it gets a little way in, and the gold holds it there
      const out = 20 + 14 * (n2 * .5 + .5);
      inner.push({x:p.x - p.nx * press, y:p.y - p.ny * press}); outer.push({x:p.x + p.nx * out, y:p.y + p.ny * out});
    }
    const di = smooth(inner);
    body.setAttribute('d', smooth(outer) + di); sheen.setAttribute('d', di);
  }
  layout(); draw(0);
  new ResizeObserver(() => { layout(); draw(performance.now() / 1000); }).observe(sheet);
  if (reduce) return;
  let last = 0;
  (function loop(now){ if (now - last > 33 && !document.hidden){ last = now; draw(now / 1000); } requestAnimationFrame(loop); })(0);
}

/* ---------- the card parts like a pair of doors ---------- */
let twin = null;
function part(open){
  const sheet = $('.sheet');
  if (open){
    twin = sheet.cloneNode(true); twin.setAttribute('aria-hidden', 'true'); twin.removeAttribute('aria-label'); twin.querySelectorAll('[id]').forEach(e => e.removeAttribute('id'));
    const c0 = sheet.querySelector('canvas'), c1 = twin.querySelector('canvas'); c1.width = c0.width; c1.height = c0.height; c1.getContext('2d').drawImage(c0, 0, 0);   // a still of its code
    Object.assign(twin.style, {left:sheet.offsetLeft + 'px', top:sheet.offsetTop + 'px', width:sheet.offsetWidth + 'px'});
    sheet.after(twin); sheet.classList.add('mf-half', 'mf-l', 'mf-split'); twin.classList.add('mf-half', 'mf-r'); html.classList.add('mf-parted');
    const d = Math.min(200, innerWidth * .42) / 2 + Math.min(130, innerWidth * .2);
    requestAnimationFrame(() => requestAnimationFrame(() => { sheet.style.transform = `translateX(${-d}px)`; twin.style.transform = `translateX(${d}px)`; }));
  } else {
    sheet.style.transform = ''; if (twin) twin.style.transform = ''; html.classList.remove('mf-parted');
    const t = twin; twin = null;
    setTimeout(() => { t && t.remove(); sheet.classList.remove('mf-half', 'mf-l', 'mf-split'); }, reduce ? 0 : 950);
  }
}

/* ---------- the port ---------- */
function port(){
  const p = el('div', 'mf-port', `<div class="sock" role="button" tabindex="0" aria-label="the port: press and hold to connect">
      <svg class="ring" viewBox="0 0 100 100" aria-hidden="true"><circle class="bg" cx="50" cy="50" r="46"/><circle class="fg" cx="50" cy="50" r="46" stroke-dasharray="289" stroke-dashoffset="289"/></svg>
      ${Array.from({length:12}, (_, i) => `<i class="pin" style="transform:rotate(${i * 30}deg) translateY(-66px)"></i>`).join('')}
      <div class="well" aria-hidden="true"></div></div><b>MAINFRAME</b><p class="msg" role="status" aria-live="polite"></p>`);
  p.dataset.p = '0';
  document.body.appendChild(p); requestAnimationFrame(() => requestAnimationFrame(() => p.classList.add('on')));
  return p;
}
function closePort(p){ p.classList.remove('on'); part(false); setTimeout(() => { p.remove(); busy = false; }, reduce ? 0 : 700); }

async function open(){
  if (busy) return; busy = true;
  const st = story(), p = (part(true), port()), msg = p.querySelector('.msg'), well = p.querySelector('.well');
  if (st.mainframe === 'done'){   // connected already
    p.classList.add('lit'); well.textContent = '01';
    msg.innerHTML = 'connected.<small>go back. let him take you.</small>';
    const go = el('button', 'go', 'go back'); go.type = 'button'; go.addEventListener('click', back); p.appendChild(go);
    return;
  }
  if (st.siege !== 'won'){   // the machines can't hear you from here
    p.classList.add('out'); well.textContent = '··';
    msg.innerHTML = 'the machines are out of reach.<small>not from here. not yet.</small>';
    await wait(3600); closePort(p); return;
  }
  msg.textContent = 'press and hold';
  await hold(p, msg);
  await tag(p, msg, well);
  p.classList.add('lit'); msg.textContent = 'connecting…';
  await wait(reduce ? 200 : 1100);
  deus(p);
}

// press and hold: about 4 s while his drops fall; letting go drains it
function hold(p, msg){
  const sock = p.querySelector('.sock'), fg = p.querySelector('.ring .fg'), drops = reduce ? null : rainDrops();
  const NEED = reduce ? 2.5 : 4;
  let v = 0, on = false, last = performance.now();
  const down = e => { on = true; e.preventDefault(); try { sock.setPointerCapture(e.pointerId); } catch (x) {} };
  const up = () => { on = false; };
  sock.addEventListener('pointerdown', down); sock.addEventListener('pointerup', up); sock.addEventListener('pointercancel', up); sock.addEventListener('lostpointercapture', up);
  const kd = e => { if (e.key === ' ' || e.key === 'Enter'){ e.preventDefault(); on = true; } }, ku = e => { if (e.key === ' ' || e.key === 'Enter') on = false; };
  sock.addEventListener('keydown', kd); sock.addEventListener('keyup', ku);
  sock.focus({preventScroll:true});
  return new Promise(res => (function f(now){
    const dt = Math.min(.1, (now - last) / 1000); last = now;
    v = Math.max(0, Math.min(1, v + (on ? dt / NEED : -dt / 1.6)));
    fg.setAttribute('stroke-dashoffset', (289 * (1 - v)).toFixed(1)); p.dataset.p = v.toFixed(3);
    msg.textContent = v >= 1 ? 'held.' : on ? 'hold on… the machines are listening' : v > 0 ? 'don’t let go' : 'press and hold';
    if (drops) drops.rate = on ? 1 : 0;
    if (v >= 1){
      sock.removeEventListener('pointerdown', down); sock.removeEventListener('keydown', kd);
      if (drops) drops.stop();
      res(); return;
    }
    requestAnimationFrame(f);
  })(last));
}
// his black drops, falling past while you hold
function rainDrops(){
  const cv = el('canvas', 'mf-drops'); cv.setAttribute('aria-hidden', 'true'); document.body.appendChild(cv);
  const dpr = Math.min(devicePixelRatio || 1, 2), c = cv.getContext('2d'); cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; c.scale(dpr, dpr);
  const D = [], api = {rate:0, stop(){ alive = false; setTimeout(() => cv.remove(), 1400); }};
  let alive = true, last = performance.now(), acc = 0;
  (function f(now){
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    acc += dt * api.rate * 9;
    while (acc > 1 && alive){ acc--; D.push({x:Math.random() * innerWidth, y:-30, v:120 + Math.random() * 200, r:3 + Math.random() * 5}); }
    c.clearRect(0, 0, innerWidth, innerHeight);
    for (let i = D.length - 1; i >= 0; i--){
      const d = D[i]; d.v += 900 * dt; d.y += d.v * dt;
      if (d.y > innerHeight + 40){ D.splice(i, 1); continue; }
      const len = d.r * (2.2 + Math.min(4, d.v / 300));
      c.beginPath(); c.moveTo(d.x, d.y - len); c.quadraticCurveTo(d.x + d.r, d.y - d.r * .6, d.x + d.r, d.y); c.arc(d.x, d.y, d.r, 0, Math.PI); c.quadraticCurveTo(d.x - d.r, d.y - d.r * .6, d.x, d.y - len);
      c.fillStyle = '#020403'; c.fill();
      c.strokeStyle = 'rgba(120,220,160,.35)'; c.lineWidth = 1; c.stroke();
      c.fillStyle = 'rgba(200,255,220,.5)'; c.fillRect(d.x - d.r * .45, d.y - d.r * .3, 1.4, 1.4);
    }
    if (alive || D.length) requestAnimationFrame(f);
  })(last);
  return api;
}

// the anomaly tag: the gold flicker in the port spells it, one character at a time; type it to go through
function tag(p, msg, well){
  const v = S.visitor(), t = S.tag(v), want = t.replace(/^0x/i, '').toUpperCase();
  msg.textContent = 'identify yourself';
  const box = el('label', 'mf-tag', `anomaly tag<input type="text" inputmode="text" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="6" placeholder="0x····" aria-label="your anomaly tag">`);
  p.appendChild(box);
  const input = box.querySelector('input');
  setTimeout(() => input.focus({preventScroll:true}), 60);
  // the flicker: noise, then each character of the tag shows through in bright gold
  const GL = 'ｱｲｳｴｵｶｷｸｹｺ0123456789ABCDEF';
  let alive = true, i = 0;
  (async () => {
    while (alive){
      const ch = t[i % t.length];
      if (!reduce) for (let k = 0; k < 5 && alive; k++){ well.textContent = GL[Math.random() * GL.length | 0]; well.style.opacity = .45; await wait(55); }
      well.textContent = ch; well.style.opacity = 1; await wait(reduce ? 900 : 620);
      i++; if (i % t.length === 0){ well.textContent = ''; await wait(700); }
    }
  })();
  return new Promise(res => {
    const norm = s => s.trim().toUpperCase().replace(/^0X/, '');
    const go = () => {
      if (norm(input.value) === want){ alive = false; well.textContent = t.slice(-2); well.style.opacity = 1; box.remove(); res(); return true; }
      return false;
    };
    input.addEventListener('input', go);
    input.addEventListener('keydown', e => {
      if (e.key !== 'Enter') return;
      if (!go()){ box.classList.remove('no'); void box.offsetWidth; box.classList.add('no'); msg.textContent = 'no. look again.'; input.select(); }
    });
  });
}

/* ---------- the Deus Ex Machina ---------- */
async function deus(p){
  const ov = el('div', 'mf-deus', `<canvas class="gl" aria-hidden="true"></canvas><canvas class="st" aria-hidden="true"></canvas>
    <div class="mf-cap"><div class="mf-say" role="status" aria-live="polite"></div></div>`);
  ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Deus Ex Machina');
  document.body.appendChild(ov); requestAnimationFrame(() => ov.classList.add('on'));
  const cap = ov.querySelector('.mf-cap'), line = ov.querySelector('.mf-say');
  let D = null;
  try { const m = await import('./deus.js'); D = await m.createDeus(ov.querySelector('.gl'), {reduce}); }
  catch (e){ console.warn('mainframe: no face (', e && e.message, '): it speaks without one'); ov.appendChild(el('div', 'mf-nogl')); }
  const eyes = () => D ? D.eyes() : [{x:innerWidth * .46, y:innerHeight * .36}, {x:innerWidth * .54, y:innerHeight * .36}];
  // it speaks: the words type out under it while its jaw moves
  const say = async (text, you = false) => {
    line.classList.toggle('you', you); line.textContent = '';
    if (D && !you) D.say(text.length * 42 + 200);
    if (reduce) line.textContent = text;
    else for (let i = 1; i <= text.length; i++){ line.textContent = text.slice(0, i); await wait(42); }
    await wait(reduce ? 500 : 1100);
  };
  await wait(reduce ? 150 : 900);
  if (D) await D.form(reduce ? 0 : 3400);
  await say('what do you want?');
  // the one answer
  const ask = el('div', 'mf-ask', '<button type="button">hire me</button>'); cap.appendChild(ask);
  const btn = ask.querySelector('button'); btn.focus({preventScroll:true});
  await new Promise(r => btn.addEventListener('click', r, {once:true}));
  ask.remove();
  await say('hire me', true);
  if (D) D.lean(true, reduce ? 0 : 1800);
  line.classList.remove('you'); line.textContent = '…';
  await read(ov.querySelector('.st'), eyes, cap);
  if (D){ D.lean(false, reduce ? 0 : 900); D.beam(reduce ? 0 : 2400); }
  p.querySelector('.msg').textContent = 'connected.';
  S.story.patch(v => { v.mainframe = 'done'; if (typeof v.smith.act === 'number' && v.smith.act < 6) v.smith.act = 6; });
  await say('…accepted.');
  await say('we cannot reach him. you can.');
  await say('go back. let him take you.');
  const go = el('button', 'mf-back', 'go back'); go.type = 'button'; go.addEventListener('click', back); cap.appendChild(go); go.focus({preventScroll:true});
}

// it reads you: each line of the résumé comes up under it and breaks into glyphs that pour into its eyes
async function read(cv, eyes, cap){
  const lines = [...document.querySelectorAll('#doc .ln')];
  const count = el('div', 'mf-count', `read 0 / ${lines.length}`); cap.appendChild(count);
  if (reduce){
    for (let i = 0; i < lines.length; i++){ lines[i].classList.add('mf-read'); count.textContent = `read ${i + 1} / ${lines.length}`; await wait(40); }
    await wait(400); count.remove(); return;
  }
  const dpr = Math.min(devicePixelRatio || 1, 2), c = cv.getContext('2d');
  const fit = () => { cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; c.setTransform(dpr, 0, 0, dpr, 0, 0); };
  fit(); addEventListener('resize', fit);
  const GL = 'ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄ0123456789';
  const small = innerWidth < 700, fs = small ? 12 : 15, gap = small ? 210 : 260;
  const P = [], shown = [];   // glyphs in flight; lines on show before they break
  let t0 = performance.now(), last = t0, n = 0;
  return new Promise(res => (function f(now){
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    const e = eyes(), sy = innerHeight - (small ? 170 : 210);
    // the next line comes up
    if (n < lines.length && now - t0 > n * gap){
      const ln = lines[n], text = ln.dataset.t || ln.textContent, cw = fs * .6, w = Math.min(text.length * cw, innerWidth - 40), k = w / (text.length * cw);
      shown.push({text, x:innerWidth / 2 - w / 2, y:sy, cw:cw * k, a:0, born:now, broke:false});
      ln.classList.add('mf-read'); n++; count.textContent = `read ${n} / ${lines.length}`;
    }
    c.globalCompositeOperation = 'destination-out'; c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(0, 0, innerWidth, innerHeight);   // trails
    c.globalCompositeOperation = 'lighter'; c.textBaseline = 'middle';
    for (let i = shown.length - 1; i >= 0; i--){
      const s = shown[i], age = (now - s.born) / 1000;
      s.a = Math.min(1, age / .18);
      if (age > .38 && !s.broke){
        s.broke = true;
        [...s.text].forEach((ch, j) => { if (ch === ' ') return; const x = s.x + j * s.cw, eye = e[x < innerWidth / 2 ? 0 : 1]; P.push({ch, x0:x, y0:s.y, cx:(x + eye.x) / 2 + (Math.random() - .5) * 160, cy:Math.min(s.y, eye.y) - 60 - Math.random() * 160, eye:x < innerWidth / 2 ? 0 : 1, t:-Math.random() * .25, dur:.9 + Math.random() * .5}); });
        shown.splice(i, 1); continue;
      }
      c.font = `600 ${fs}px "IBM Plex Mono", ui-monospace, monospace`; c.fillStyle = `rgba(255,214,120,${s.a})`; c.shadowColor = '#FFC94A'; c.shadowBlur = 10;
      c.fillText(s.text, s.x, s.y); c.shadowBlur = 0;
    }
    for (let i = P.length - 1; i >= 0; i--){
      const g = P[i]; g.t += dt / g.dur;
      if (g.t >= 1){ P.splice(i, 1); continue; }
      const u = Math.max(0, g.t), q = u * u * (3 - 2 * u), ex = e[g.eye].x, ey = e[g.eye].y;
      const x = (1 - q) * (1 - q) * g.x0 + 2 * (1 - q) * q * g.cx + q * q * ex, y = (1 - q) * (1 - q) * g.y0 + 2 * (1 - q) * q * g.cy + q * q * ey;
      const size = fs * (1 - .75 * q), glyph = u > .15 && Math.random() < .3 ? GL[Math.random() * GL.length | 0] : (u > .15 ? g.g || (g.g = GL[Math.random() * GL.length | 0]) : g.ch);
      c.font = `600 ${size.toFixed(1)}px "IBM Plex Mono", ui-monospace, monospace`;
      c.fillStyle = q > .7 ? `rgba(255,240,200,${(1 - q) * 3})` : `rgba(255,${190 + 40 * q | 0},${90 + 60 * q | 0},.95)`;
      c.fillText(glyph, x, y);
    }
    if (n >= lines.length && !shown.length && !P.length){ removeEventListener('resize', fit); setTimeout(() => { c.clearRect(0, 0, innerWidth, innerHeight); count.remove(); res(); }, 300); return; }
    requestAnimationFrame(f);
  })(t0));
}

/* ---------- go back: to the Agent Smith world, where he's waiting ---------- */
function back(){
  S.story.patch(v => { v.mainframe = 'done'; if (typeof v.smith.act === 'number' && v.smith.act < 6) v.smith.act = 6; });
  S.themes.unlock('smith'); S.themes.set('smith');
  try { sessionStorage.setItem('travel', 'smith'); } catch (e) {}
  location.href = '../main/';
}

/* ---------- start ---------- */
function init(){
  if (!S || !takeover()) return;
  html.classList.add('mf-on');
  ooze();
  const h1 = $('#doc h1'); if (!h1) return;
  h1.setAttribute('role', 'button'); h1.tabIndex = 0; h1.title = 'the mainframe';
  h1.addEventListener('click', open);
  h1.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); open(); } });
}
init();
