/* THE NAVIGATION CHART: where the visitor chooses where to go. A panel in the middle of the screen, like the
   operator's display on the ship, with a map of everywhere the worlds are:
     the Matrix (top: a green grid, code falling faintly)   Room 303, the White Room, the Source, and Agent Smith
     limbo (the line between)                               Mobil Ave
     the real world (bottom: rock and haze)                 the Fields' pod towers on the surface, the tunnels' arches
                                                            below, the Last City's dome deepest, 01's spires past the storm
   Every place is a badge with its own mark, in its world's colour; a locked one is dark, a "?" whose hint shows when
   you look at it. Choosing a place lights the route from where you are (and says how far it is), and Set course
   travels there. Above the map, the operator speaks: "Where to?", new coordinates when a world unlocks, or a warning.
   CHART.open({to, lines, auto}) opens it (to: a place to pre-select; lines: what the operator says; auto: closes by
   itself, with no choice to make); it resolves when the chart closes. THEMES (themes.js) owns the registry and
   the travelling. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = ms => new Promise(r => setTimeout(r, reduce ? 0 : ms));
  const esc = s => String(s).replace(/[<>&"]/g, c => ({'<':'&lt;', '>':'&gt;', '&':'&amp;', '"':'&quot;'}[c]));

  // where each place sits on the 1000 x 620 map
  // the real world is in layers: the Fields and 01 out on the surface, the tunnels under both, the Last City deepest
  const AT = {room303:[200, 122], white:[480, 78], source:[800, 136], smith:[380, 214], mobil:[640, 300],
    fields:[200, 378], city:[810, 378], depth:[455, 458], lastcity:[640, 548]};
  const ROUTES = [['fields', 'depth'], ['city', 'depth'], ['depth', 'lastcity'], ['lastcity', 'city'], ['depth', 'mobil'], ['mobil', 'room303'], ['mobil', 'white'],
    ['mobil', 'source'], ['room303', 'white'], ['white', 'source'], ['smith', 'room303'], ['smith', 'mobil'], ['city', 'source']];
  // each place's mark, drawn on a 24 px grid
  const MARK = {
    fields:'<path d="M12 3c3.2 0 5 3.6 5 9s-1.8 9-5 9-5-3.6-5-9 1.8-9 5-9z"/><circle cx="12" cy="9" r="1.6"/><path d="M12 11v5M10 13.5h4"/>',
    depth:'<path d="M4 21V11a8 8 0 0 1 16 0v10"/><path d="M8.5 21v-6.5M12 21v-8M15.5 21v-6.5M6 15h12"/>',
    lastcity:'<path d="M3 20h18M5 20a7 7 0 0 1 14 0"/><path d="M12 4v9M8.5 8.5h7M9 16v4M15 16v4"/>',
    room303:'<path d="M6 21V3h12v18"/><path d="M14.5 12.5h1"/><text x="12" y="9.4" font-size="4.6" text-anchor="middle" stroke="none" fill="currentColor" font-family="IBM Plex Mono">303</text>',
    white:'<rect x="3" y="4" width="8" height="6.5" rx="1"/><rect x="13" y="4" width="8" height="6.5" rx="1"/><rect x="3" y="13.5" width="8" height="6.5" rx="1"/><rect x="13" y="13.5" width="8" height="6.5" rx="1"/>',
    mobil:'<path d="M7 3h10a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3z"/><path d="M4 10h16M8 21l2-3M16 21l-2-3"/><circle cx="8" cy="14" r=".8"/><circle cx="16" cy="14" r=".8"/>',
    city:'<path d="M4 21l2-10 2 10M10 21l2-17 2 17M16 21l2-12 2 12"/><path d="M12 4V2"/>',
    smith:'<path d="M2.5 9h8l-.8 4.5a3 3 0 0 1-6 0zM13.5 9h8l-.8 4.5a3 3 0 0 1-6 0zM10.5 10h3"/>',
    source:'<circle cx="12" cy="12" r="3"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5M5 5l3.5 3.5M15.5 15.5L19 19M19 5l-3.5 3.5M8.5 15.5L5 19"/>',
  };
  // a route's bend: its control point is fixed by the route as stored, so it's the same curve whichever way you travel it
  const ctrl = (a, b) => { const [x1, y1] = AT[a], [x2, y2] = AT[b]; return [(x1 + x2) / 2 + (y2 - y1) * .12, (y1 + y2) / 2 - (x2 - x1) * .12]; };
  const bend = (a, b) => ROUTES.some(r => r[0] === a && r[1] === b) ? ctrl(a, b) : ctrl(b, a);
  const curve = (a, b) => { const [x1, y1] = AT[a], [x2, y2] = AT[b], [cx, cy] = bend(a, b); return `M${x1} ${y1}Q${cx} ${cy} ${x2} ${y2}`; };
  // the shortest way from one place to another along the routes, as [from, to] legs
  function path(from, to){
    const prev = {[from]:null}, q = [from];
    while (q.length){ const n = q.shift(); if (n === to) break; ROUTES.forEach(([a, b]) => { const m = a === n ? b : b === n ? a : null; if (m && !(m in prev)){ prev[m] = n; q.push(m); } }); }
    if (!(to in prev)) return [];
    const out = []; for (let n = to; prev[n] !== null && n !== undefined; n = prev[n]) out.unshift([prev[n], n]);
    return out;
  }

  /* ---------- the map ---------- */
  function mapSVG(){
    let strata = ''; for (let k = 0; k < 7; k++){ const y = 432 + k * 28; strata += `<path d="M0 ${y}Q250 ${y + (k % 2 ? 10 : -8)} 500 ${y}T1000 ${y + 4}" class="nc-strata"/>`; }
    let code = ''; for (let k = 0; k < 34; k++){ const x = 14 + k * 29.4, h = 3 + (k * 7) % 6; for (let j = 0; j < h; j++) code += `<text x="${x.toFixed(0)}" y="${(24 + ((k * 61) % 150) + j * 15).toFixed(0)}" class="nc-glyph" style="opacity:${(1 - j / h).toFixed(2)}">${'ｱｶｻﾀﾅﾊﾏﾔﾗ0123'[(k * 3 + j) % 13]}</text>`; }
    let pods = ''; for (let k = 0; k < 8; k++){ const x = 80 + k * 32, top = 338 - (k % 3) * 14; pods += `<path d="M${x} 410V${top}" class="nc-tower"/>`; for (let y = top + 8; y < 405; y += 12) pods += `<circle cx="${x + (y % 24 ? 4 : -4)}" cy="${y}" r="2.2" class="nc-pod"/>`; }
    let arches = ''; for (let k = 0; k < 5; k++){ const x = 327 + k * 52; arches += `<path d="M${x} 505v-26a22 22 0 0 1 44 0v26" class="nc-arch"/>`; }
    let spires = ''; [[722, 350], [752, 330], [782, 318], [846, 322], [876, 336], [908, 352], [936, 362]].forEach(([x, top]) => { spires += `<path d="M${x - 8} 410L${x - 2} ${top + 30}L${x} ${top}L${x + 2} ${top + 30}L${x + 8} 410Z" class="nc-spire"/>`; });
    return `<svg class="nc-map" viewBox="0 0 1000 620" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><defs>
      <pattern id="ncGrid" width="26" height="26" patternUnits="userSpaceOnUse"><path d="M26 0H0V26" fill="none" stroke="rgba(69,224,127,.07)" stroke-width="1"/></pattern>
      <linearGradient id="ncSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#020604"/><stop offset="1" stop-color="#06120B"/></linearGradient>
      <linearGradient id="ncRock" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#17110F"/><stop offset=".5" stop-color="#0C0908"/><stop offset="1" stop-color="#040303"/></linearGradient>
      <radialGradient id="ncStorm"><stop offset="0" stop-color="rgba(138,108,255,.32)"/><stop offset="1" stop-color="rgba(138,108,255,0)"/></radialGradient>
      <radialGradient id="ncWarm"><stop offset="0" stop-color="rgba(230,162,60,.3)"/><stop offset="1" stop-color="rgba(230,162,60,0)"/></radialGradient>
      <radialGradient id="ncRed"><stop offset="0" stop-color="rgba(224,50,42,.3)"/><stop offset="1" stop-color="rgba(224,50,42,0)"/></radialGradient>
      <radialGradient id="ncCold"><stop offset="0" stop-color="rgba(120,160,190,.16)"/><stop offset="1" stop-color="rgba(120,160,190,0)"/></radialGradient>
      <radialGradient id="ncStain"><stop offset="0" stop-color="rgba(0,0,0,.9)"/><stop offset=".55" stop-color="rgba(8,26,14,.65)"/><stop offset="1" stop-color="rgba(62,138,87,0)"/></radialGradient>
      <linearGradient id="ncLimbo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="rgba(159,227,193,0)"/><stop offset=".5" stop-color="rgba(159,227,193,.12)"/><stop offset="1" stop-color="rgba(159,227,193,0)"/></linearGradient></defs>
      <rect width="1000" height="300" fill="url(#ncSky)"/><rect width="1000" height="300" fill="url(#ncGrid)"/><g class="nc-code">${code}</g>
      <ellipse cx="380" cy="214" rx="130" ry="74" fill="url(#ncStain)" class="nc-stain"/>
      <rect y="300" width="1000" height="320" fill="url(#ncRock)"/>${strata}
      <ellipse cx="200" cy="380" rx="200" ry="56" fill="url(#ncRed)"/><ellipse cx="810" cy="360" rx="210" ry="80" fill="url(#ncStorm)"/>
      <ellipse cx="455" cy="470" rx="190" ry="44" fill="url(#ncCold)"/><ellipse cx="640" cy="572" rx="220" ry="56" fill="url(#ncWarm)"/>
      <path d="M0 410H1000" class="nc-ground"/><text x="500" y="402" class="nc-realm surface" text-anchor="middle">SURFACE</text>
      <g class="nc-art">${pods}${spires}${arches}<path d="M570 616a70 40 0 0 1 140 0" class="nc-dome"/></g>
      <rect y="284" width="1000" height="32" fill="url(#ncLimbo)"/><path d="M0 300H1000" class="nc-limbo"/>
      <text x="24" y="40" class="nc-realm">THE MATRIX</text><text x="24" y="291" class="nc-realm limbo">LIMBO</text><text x="24" y="604" class="nc-realm">THE REAL WORLD</text>
      <g class="nc-routes">${ROUTES.map(([a, b]) => `<path d="${curve(a, b)}" data-r="${a}-${b}"/>`).join('')}</g>
      <g class="nc-lit"></g></svg>`;
  }
  const badge = (id, open) => `<span class="nc-badge"><svg viewBox="0 0 24 24" aria-hidden="true">${open ? MARK[id] || '' : '<text x="12" y="17" text-anchor="middle" font-size="14" font-family="IBM Plex Mono" stroke="none" fill="currentColor">?</text>'}</svg></span>`;

  let dlg = null, sel = null, busy = false;
  function build(){
    dlg = document.createElement('dialog'); dlg.className = 'nav-chart'; dlg.setAttribute('aria-labelledby', 'ncTitle');
    dlg.innerHTML = `<div class="nc-frame">
      <header class="nc-head"><span class="nc-sig" aria-hidden="true"><i></i><i></i><i></i><i></i></span><div class="nc-title"><b id="ncTitle">Navigation</b><small>operator channel · open</small></div>
        <span class="nc-here"><i class="nc-dot"></i><span></span></span><button type="button" class="nc-x" aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></header>
      <div class="nc-say" role="status" aria-live="polite"></div>
      <div class="nc-board">${mapSVG()}<div class="nc-places"></div><div class="nc-count"></div></div>
      <div class="nc-foot"><div class="nc-dest"><span class="nc-tile"></span><div class="nc-txt"><small class="nc-kind">destination</small><b class="nc-name">Choose a place</b><span class="nc-desc">Every world you have found is on the map.</span></div></div>
        <div class="nc-act"><button type="button" class="nc-stay">Stay here</button><button type="button" class="nc-go" disabled><span>Set course</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6"/></svg></button></div></div></div>`;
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
    const T = window.THEMES, v = window.STATE.themes.load(), here = T.current, me = T.byId(here);
    dlg.querySelector('.nc-places').innerHTML = T.list.map(t => {
      const [x, y] = AT[t.id] || [500, 300], open = v.unlocked.includes(t.id);
      return `<button type="button" class="nc-place${open ? ' open' : ''}${t.id === here ? ' here' : ''}" data-id="${t.id}" style="left:${x / 10}%;top:${y / 6.2}%;--c:${t.color}"
        aria-label="${esc(open ? t.name + ', ' + t.place : t.word + ', signal unknown')}${t.id === here ? ', you are here' : ''}">${badge(t.id, open)}<span class="nc-label">${open ? `<b>${esc(t.name)}</b><small>${t.id === here ? 'you are here' : esc(t.word)}</small>` : `<b>signal unknown</b><small>${esc(t.word)}</small>`}</span></button>`;
    }).join('');
    dlg.querySelectorAll('.nc-place').forEach(b => {
      b.addEventListener('click', () => choose(b.dataset.id));
      b.addEventListener('focus', () => choose(b.dataset.id, true));
    });
    const here_ = dlg.querySelector('.nc-here'); here_.style.setProperty('--c', me.color); here_.querySelector('span').textContent = me.name;
    dlg.querySelector('.nc-count').textContent = `${v.unlocked.length} of ${T.list.length} worlds found`;
  }
  // look at a place: the destination card, the route there lit, and Set course in its colour
  function choose(id){
    const T = window.THEMES, t = T.byId(id), open = window.STATE.themes.has(id), here = id === T.current;
    sel = open && !here ? id : null;
    dlg.querySelectorAll('.nc-place').forEach(b => b.classList.toggle('sel', b.dataset.id === id));
    const foot = dlg.querySelector('.nc-foot'); foot.style.setProperty('--c', t.color); foot.classList.toggle('locked', !open);
    dlg.querySelector('.nc-tile').innerHTML = badge(id, open);
    const legs = sel ? path(T.current, id) : [];
    dlg.querySelector('.nc-kind').textContent = here ? 'you are here' : !open ? 'no signal' : `destination · ${legs.length} ${legs.length === 1 ? 'jump' : 'jumps'}${legs.length > 1 ? ' · via ' + legs.slice(0, -1).map(([, b]) => T.byId(b).name).join(', ') : ''}`;
    dlg.querySelector('.nc-name').textContent = open ? t.name : `${t.word[0].toUpperCase() + t.word.slice(1)} · signal unknown`;
    dlg.querySelector('.nc-desc').textContent = here ? `${t.place[0].toUpperCase() + t.place.slice(1)}.` : open ? `${t.place[0].toUpperCase() + t.place.slice(1)}.` : t.hint;
    dlg.querySelector('.nc-go').disabled = !sel;
    light(sel, t.color);
  }
  // the route from where you are to the place, traced as one line from start to end, a bright head leading it; then a
  // pulse keeps flowing along it toward the destination
  function light(id, color){
    const g = dlg.querySelector('.nc-lit'); g.innerHTML = '';
    if (!id) return;
    const legs = path(window.THEMES.current, id); if (!legs.length) return;
    const [sx, sy] = AT[legs[0][0]];
    const d = `M${sx} ${sy}` + legs.map(([a, b]) => { const [cx, cy] = bend(a, b), [x, y] = AT[b]; return `Q${cx} ${cy} ${x} ${y}`; }).join('');
    const ms = 420 + legs.length * 380;
    ['glow', 'line', 'head', 'flow'].forEach(cls => {
      const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      p.setAttribute('d', d); p.setAttribute('pathLength', '1'); p.setAttribute('class', cls);
      p.style.stroke = color; p.style.setProperty('--trace', ms + 'ms'); g.appendChild(p);
    });
  }
  async function say(lines){
    const box = dlg.querySelector('.nc-say'); box.innerHTML = '';
    for (const line of lines){
      const d = document.createElement('div'); box.appendChild(d);
      if (reduce){ d.textContent = line; continue; }
      for (let i = 1; i <= line.length; i++){ d.textContent = line.slice(0, i); await wait(14); }
      await wait(160);
    }
  }
  async function setCourse(){
    if (!sel || busy) return;
    busy = true;
    const id = sel; dlg.classList.add('going');
    await say([`course set: ${window.THEMES.byId(id).name.toLowerCase()}. hold on.`]);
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
    choose(to || window.THEMES.current);
    const focusOn = dlg.querySelector(`.nc-place[data-id="${to || window.THEMES.current}"]`);
    if (focusOn) focusOn.focus({preventScroll:true});
    await say(lines);
    if (to) dlg.querySelector(auto ? '.nc-stay' : '.nc-go').focus({preventScroll:true});
    if (auto){ await wait(3800); close(); }
  }
  window.CHART = {open, close, path};
})();
