/* THE NAVIGATION CHART: where the visitor chooses where to go. A panel in the middle of the screen, like the
   operator's display on the ship, with a map of everywhere the worlds are:
     the Matrix (top: a green grid)   Room 303, the White Room, the Source, and Agent Smith spreading through it
     limbo (the line between)         Mobil Ave
     the real world (bottom: rock)    the Fields on the surface, the tunnels below, the Last City deepest, 01 over the storm
   Every place is a button on the map. Unlocked places glow in their colour; locked ones are a dim "?" whose hint shows
   when you look at it. Choosing a place lights the route from where you are, and Set course travels there. Above the
   map, the operator speaks: "Where to?", new coordinates when a world unlocks, or a warning that points somewhere.
   CHART.open({to, lines, auto}) opens it (to: a place to pre-select; lines: what the operator says; auto: closes by
   itself, with no choice to make). THEMES (themes.js) owns the registry and the travelling. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = ms => new Promise(r => setTimeout(r, reduce ? 0 : ms));
  const esc = s => String(s).replace(/[<>&"]/g, c => ({'<':'&lt;', '>':'&gt;', '&':'&amp;', '"':'&quot;'}[c]));

  // where each place sits on the 1000 x 620 map, and which realm it's in
  const AT = {room303:[190, 118], white:[470, 70], source:[810, 132], smith:[400, 212], mobil:[560, 300],
    fields:[170, 372], depth:[330, 466], lastcity:[540, 560], city:[835, 420]};
  const ROUTES = [['fields', 'depth'], ['depth', 'lastcity'], ['lastcity', 'city'], ['depth', 'mobil'], ['mobil', 'room303'], ['mobil', 'white'],
    ['mobil', 'source'], ['room303', 'white'], ['white', 'source'], ['smith', 'room303'], ['smith', 'mobil'], ['city', 'source']];
  const curve = (a, b) => { const [x1, y1] = AT[a], [x2, y2] = AT[b], mx = (x1 + x2) / 2, my = (y1 + y2) / 2; return `M${x1} ${y1}Q${mx + (y2 - y1) * .12} ${my - (x2 - x1) * .12} ${x2} ${y2}`; };
  // the shortest way from one place to another along the routes
  function path(from, to){
    const prev = {[from]:null}, q = [from];
    while (q.length){ const n = q.shift(); if (n === to) break; ROUTES.forEach(([a, b]) => { const m = a === n ? b : b === n ? a : null; if (m && !(m in prev)){ prev[m] = n; q.push(m); } }); }
    if (!(to in prev)) return [];
    const out = []; for (let n = to; prev[n] !== null && n !== undefined; n = prev[n]) out.unshift([prev[n], n]);
    return out;
  }

  /* ---------- the map ---------- */
  function mapSVG(){
    let strata = ''; for (let k = 0; k < 9; k++){ const y = 330 + k * 34; strata += `<path d="M0 ${y}Q250 ${y + (k % 2 ? 10 : -8)} 500 ${y}T1000 ${y + 4}" class="nc-strata"/>`; }
    let rain = ''; for (let k = 0; k < 26; k++){ const x = 30 + k * 37 + (k * 13) % 17; rain += `<text x="${x}" y="${30 + (k * 53) % 240}" class="nc-glyph">${'ｱｶｻﾀﾅﾊﾏﾔﾗ01'[k % 11]}</text>`; }
    return `<svg class="nc-map" viewBox="0 0 1000 620" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><defs>
      <pattern id="ncGrid" width="26" height="26" patternUnits="userSpaceOnUse"><path d="M26 0H0V26" fill="none" stroke="rgba(69,224,127,.09)" stroke-width="1"/></pattern>
      <linearGradient id="ncRock" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#14100E"/><stop offset="1" stop-color="#050404"/></linearGradient>
      <radialGradient id="ncStorm"><stop offset="0" stop-color="rgba(138,108,255,.35)"/><stop offset="1" stop-color="rgba(138,108,255,0)"/></radialGradient>
      <radialGradient id="ncWarm"><stop offset="0" stop-color="rgba(230,162,60,.32)"/><stop offset="1" stop-color="rgba(230,162,60,0)"/></radialGradient>
      <radialGradient id="ncRed"><stop offset="0" stop-color="rgba(224,50,42,.34)"/><stop offset="1" stop-color="rgba(224,50,42,0)"/></radialGradient>
      <radialGradient id="ncStain"><stop offset="0" stop-color="rgba(0,0,0,.85)"/><stop offset=".6" stop-color="rgba(10,30,16,.6)"/><stop offset="1" stop-color="rgba(62,138,87,0)"/></radialGradient></defs>
      <rect width="1000" height="300" fill="#030805"/><rect width="1000" height="300" fill="url(#ncGrid)"/>${rain}
      <rect y="300" width="1000" height="320" fill="url(#ncRock)"/>${strata}
      <ellipse cx="170" cy="372" rx="170" ry="60" fill="url(#ncRed)"/><ellipse cx="540" cy="560" rx="200" ry="70" fill="url(#ncWarm)"/>
      <ellipse cx="835" cy="420" rx="190" ry="120" fill="url(#ncStorm)"/><ellipse cx="400" cy="212" rx="120" ry="70" fill="url(#ncStain)" class="nc-stain"/>
      <path d="M0 300H1000" class="nc-limbo"/>
      <text x="22" y="34" class="nc-realm">THE MATRIX</text><text x="22" y="292" class="nc-realm dim">LIMBO</text><text x="22" y="604" class="nc-realm">THE REAL WORLD</text>
      <g class="nc-routes">${ROUTES.map(([a, b]) => `<path d="${curve(a, b)}" data-r="${a}-${b}"/>`).join('')}</g>
      <g class="nc-lit"></g></svg>`;
  }

  let dlg = null, sel = null, busy = false;
  function build(){
    dlg = document.createElement('dialog'); dlg.className = 'nav-chart'; dlg.setAttribute('aria-labelledby', 'ncTitle');
    dlg.innerHTML = `<div class="nc-frame">
      <header class="nc-head"><span class="nc-sig"><i></i><i></i><i></i></span><b id="ncTitle">NAVIGATION</b><span class="nc-here"></span><button type="button" class="nc-x" aria-label="Close">×</button></header>
      <div class="nc-say" role="status" aria-live="polite"></div>
      <div class="nc-board">${mapSVG()}<div class="nc-places"></div></div>
      <div class="nc-foot"><div class="nc-info"><i class="nc-sw"></i><div><b class="nc-name">Choose a place</b><small class="nc-desc">Every world you have found is on the map.</small></div></div>
        <div class="nc-act"><button type="button" class="nc-stay">Stay</button><button type="button" class="nc-go" disabled>Set course</button></div></div></div>`;
    document.body.appendChild(dlg);
    dlg.querySelector('.nc-x').addEventListener('click', close);
    dlg.querySelector('.nc-stay').addEventListener('click', close);
    dlg.querySelector('.nc-go').addEventListener('click', setCourse);
    dlg.addEventListener('click', e => { if (e.target === dlg) close(); });   // the backdrop
    dlg.addEventListener('cancel', e => { e.preventDefault(); close(); });
    dlg.querySelector('.nc-places').addEventListener('keydown', e => {
      const keys = {ArrowRight:1, ArrowDown:1, ArrowLeft:-1, ArrowUp:-1};
      if (!(e.key in keys)) return;
      e.preventDefault();
      const all = [...dlg.querySelectorAll('.nc-place')], i = all.indexOf(document.activeElement);
      all[(i + keys[e.key] + all.length) % all.length].focus();
    });
  }
  function places(){
    const T = window.THEMES, v = window.STATE.themes.load(), here = T.current;
    dlg.querySelector('.nc-places').innerHTML = T.list.map(t => {
      const [x, y] = AT[t.id] || [500, 300], open = v.unlocked.includes(t.id);
      return `<button type="button" class="nc-place${open ? ' open' : ''}${t.id === here ? ' here' : ''}" data-id="${t.id}" style="left:${x / 10}%;top:${y / 6.2}%;--c:${t.color}"
        aria-label="${esc(open ? t.name + ', ' + t.place : t.word + ', signal unknown')}${t.id === here ? ', you are here' : ''}"><i></i><span>${open ? esc(t.name) : '?'}</span></button>`;
    }).join('');
    dlg.querySelectorAll('.nc-place').forEach(b => {
      b.addEventListener('click', () => choose(b.dataset.id));
      b.addEventListener('focus', () => choose(b.dataset.id, true));
    });
    dlg.querySelector('.nc-here').textContent = `you are in: ${T.byId(here).name}`;
  }
  // look at a place: its card in the footer, and the route there lit (soft: only looking, from focus)
  function choose(id, soft = false){
    const T = window.THEMES, t = T.byId(id), open = window.STATE.themes.has(id), here = id === T.current;
    sel = open && !here ? id : null;
    dlg.querySelectorAll('.nc-place').forEach(b => b.classList.toggle('sel', b.dataset.id === id));
    dlg.querySelector('.nc-sw').style.setProperty('--c', t.color);
    dlg.querySelector('.nc-name').textContent = open ? t.name : `${t.word} · signal unknown`;
    dlg.querySelector('.nc-desc').textContent = here ? `${t.place}. You are here.` : open ? `${t.word} · ${t.place}` : t.hint;
    dlg.querySelector('.nc-go').disabled = !sel;
    dlg.querySelector('.nc-board').classList.toggle('locked', !open);
    light(open && !here ? id : null, t.color);
  }
  function light(id, color){
    const g = dlg.querySelector('.nc-lit'); g.innerHTML = '';
    if (!id) return;
    path(window.THEMES.current, id).forEach(([a, b], k) => {
      const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      p.setAttribute('d', ROUTES.some(r => r[0] === a && r[1] === b) ? curve(a, b) : curve(b, a)); p.setAttribute('pathLength', '1');
      p.style.stroke = color; p.style.color = color; p.style.animationDelay = (k * .22) + 's'; g.appendChild(p);
    });
  }
  async function say(lines){
    const box = dlg.querySelector('.nc-say'); box.innerHTML = '';
    for (const line of lines){
      const d = document.createElement('div'); box.appendChild(d);
      if (reduce){ d.textContent = '> ' + line; continue; }
      for (let i = 1; i <= line.length; i++){ d.textContent = '> ' + line.slice(0, i); await wait(14); }
      await wait(160);
    }
  }
  async function setCourse(){
    if (!sel || busy) return;
    busy = true;
    const id = sel; dlg.classList.add('going');
    await say([`course set: ${window.THEMES.byId(id).name.toLowerCase()}.`]);
    await wait(500);
    dlg.close(); dlg.classList.remove('going'); busy = false;
    window.THEMES.go(id);
  }
  function close(){ if (!dlg || busy) return; dlg.classList.add('closing'); setTimeout(() => { dlg.classList.remove('closing'); if (dlg.open) dlg.close(); }, reduce ? 0 : 220); }

  // open({to, lines, auto}): show the chart; pre-select a place; the operator says the lines. Resolves when it closes.
  function open(opts = {}){
    if (!dlg) build();
    const closed = new Promise(res => dlg.addEventListener('close', res, {once:true}));
    show(opts);
    return closed;
  }
  async function show({to = null, lines = ['Where to?'], auto = false}){
    places();
    if (!dlg.open) dlg.showModal();
    dlg.classList.toggle('auto', auto);
    choose(to || window.THEMES.current, true);
    const focusOn = dlg.querySelector(`.nc-place[data-id="${to || window.THEMES.current}"]`);
    if (focusOn) focusOn.focus({preventScroll:true});
    await say(lines);
    if (to) dlg.querySelector(auto ? '.nc-stay' : '.nc-go').focus({preventScroll:true});
    if (auto){ await wait(3800); close(); }
  }
  window.CHART = {open, close, path};
})();
