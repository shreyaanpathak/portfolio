/* THE THEMES: the worlds the main page can be. One is active at a time (index.html's head picks its stylesheet and
   script before anything paints); the rest are reached by finding things on the site. This file is the registry,
   the switcher in the nav, the coordinates that come in when a world unlocks, and travelling between worlds.
   A theme is two files, themes/<id>.css and themes/<id>.js. The script runs before page.js and leaves its hooks in
   window.SKIN (see docs/superpowers/specs/theme-contract.md); SKIN.mount() runs once the page and the Matrix layer
   are built. Travelling saves the choice and reloads into the new world, which resolves out of the code.
   State lives in this browser (shared/state.js, themes.v1). */
(() => {
  const ST = window.STATE.themes;
  const LIST = [
    {id:'depth', name:'Broadcast Depth', color:'#4F6F86', word:'dirty blue', place:'the tunnels, below the ship', sentinels:true,
      hint:'Where every ship hides.', coords:[]},
    {id:'fields', name:'The Fields', color:'#E0322A', word:'red', place:'the machines’ power plant', sentinels:true,
      hint:'Watch the whole dream before you swallow the red. Then wake up the hard way.',
      coords:['pod 7·341·092: seal broken', 'occupant awake. the fields are on your map.', 'harvest grid, tower 07, ring 03']},
    {id:'lastcity', name:'Last City', color:'#E6A23C', word:'amber', place:'the last human city', sentinels:true,
      hint:'Bring one of them down, and a gate opens somewhere warm.',
      coords:['new coordinates received: the last city', 'signal traced. the last city is on the map.', 'dock clearance granted: gate 3']},
    {id:'room303', name:'Room 303', color:'#45E07F', word:'green', place:'the corridor, seen as code',
      hint:'Everything breaks somewhere. Look through the break.',
      coords:['heart of the city hotel · floor 3', 'signal traced to room 303', 'the walls are made of something. now you can read it.']},
    {id:'white', name:'The White Room', color:'#F2F2EE', word:'white', place:'where the system is designed',
      hint:'Something small and white runs past. Follow it.',
      coords:['a door opens in the white wall', 'version 6 · room coordinates received', 'you have been expected.']},
    {id:'mobil', name:'Mobil Ave', color:'#9FE3C1', word:'mint', place:'the station between worlds',
      hint:'Go somewhere that doesn’t exist. A train waits there.',
      coords:['platform 1 · mobil ave', 'next train: nowhere. it is always on time.', 'MOBIL reads LIMBO backwards. mostly.']},
    {id:'city', name:'01', color:'#8A6CFF', word:'violet', place:'the machines’ city', sentinels:true,
      hint:'Three keys: the rabbit, the root, the gate. Then the last city’s sky fills with eyes.',
      coords:['heading locked: 01', 'storm wall breached. the machine city is on your map.', 'there is a mainframe here. its door is gold.']},
    {id:'smith', name:'Agent Smith', color:'#3E8A57', word:'black and green', place:'everywhere, eventually',
      hint:'There is one command no one should ever type.',
      coords:['he has your coordinates.', 'this was always his.']},
    {id:'source', name:'The Source', color:'#FFC24A', word:'gold', place:'the machines’ mainframe',
      hint:'Only gold can’t be copied. Go through it.',
      coords:['connection to the mainframe: open', 'the source is on your map.', 'it is done.']},
  ];
  const byId = id => LIST.find(t => t.id === id);
  const current = window.THEME_ID || ST.current();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = ms => new Promise(r => setTimeout(r, reduce ? 0 : ms));
  const esc = s => String(s).replace(/[<>&"]/g, c => ({'<':'&lt;', '>':'&gt;', '&':'&amp;', '"':'&quot;'}[c]));

  /* ---------- the switcher in the nav ---------- */
  function switcher(){
    const host = document.getElementById('themeSwitch'); if (!host) return;
    const me = byId(current);
    host.innerHTML = `<button type="button" class="th-btn" aria-haspopup="true" aria-expanded="false" aria-controls="thMenu" title="Worlds">
        <i class="th-sw" style="--c:${me.color}"></i><span class="th-cur">${esc(me.name)}</span><i class="ph ph-caret-down"></i></button>
      <div class="th-menu" id="thMenu" role="menu" hidden><div class="th-h">worlds <span>${ST.load().unlocked.length} of ${LIST.length} found</span></div><ul></ul></div>`;
    const btn = host.querySelector('.th-btn'), menu = host.querySelector('.th-menu');
    const fill = () => {
      const v = ST.load();
      menu.querySelector('.th-h span').textContent = `${v.unlocked.length} of ${LIST.length} found`;
      menu.querySelector('ul').innerHTML = LIST.map(t => {
        const open = v.unlocked.includes(t.id), here = t.id === current;
        return open
          ? `<li><button type="button" role="menuitemradio" aria-checked="${here}" data-id="${t.id}"${here ? ' class="here"' : ''}><i class="th-sw" style="--c:${t.color}"></i><span><b>${esc(t.name)}</b><small>${esc(t.word)} · ${esc(t.place)}</small></span>${here ? '<em>here</em>' : ''}</button></li>`
          : `<li class="locked"><div role="menuitem" aria-disabled="true"><i class="th-sw" style="--c:${t.color}"></i><span><b>${esc(t.word)} · signal unknown</b><small>${esc(t.hint)}</small></span><i class="ph ph-lock-simple"></i></div></li>`;
      }).join('');
    };
    const open = on => {
      if (on) fill();
      menu.hidden = !on; btn.setAttribute('aria-expanded', String(on)); host.classList.toggle('open', on);
      if (on){ const f = menu.querySelector('button'); if (f) f.focus({preventScroll:true}); }
    };
    btn.addEventListener('click', e => { e.stopPropagation(); open(menu.hidden); });
    menu.addEventListener('click', e => { const b = e.target.closest('button[data-id]'); if (!b) return; open(false); if (b.dataset.id !== current) go(b.dataset.id); });
    menu.addEventListener('keydown', e => {
      const items = [...menu.querySelectorAll('button[data-id]')], i = items.indexOf(document.activeElement);
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp'){ e.preventDefault(); const n = items[(i + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length]; if (n) n.focus(); }
      if (e.key === 'Escape'){ open(false); btn.focus(); }
    });
    document.addEventListener('click', e => { if (!host.contains(e.target)) open(false); });
    THEMES.refresh = fill;
  }

  /* ---------- travelling: the choice is saved, the page goes to code, and the new world resolves out of it ---------- */
  async function go(id){
    if (!ST.set(id)) return;
    try { sessionStorage.setItem('travel', id); } catch (e) {}
    const leave = window.SKIN && window.SKIN.leave;
    try { if (leave) await leave(id); else await flood(); } catch (e) {}
    scrollTo({top:0, behavior:'instant'});
    location.replace(location.pathname + location.hash);
  }
  // the default way out: the page tints green and fills with falling code
  function flood(){
    const M = window.MATRIX;
    if (reduce || !M || !M.code) return Promise.resolve();
    document.documentElement.classList.add('mx-seeing');
    return M.code.cover(900);
  }

  /* ---------- new coordinates: a world unlocks ---------- */
  const queue = []; let showing = false;
  // unlock(id): remember it and say so here; announce on the next visit if we're mid-event
  function unlock(id, {quiet = false, auto = false} = {}){
    const fresh = ST.unlock(id);
    if (!fresh) return false;
    if (THEMES.refresh) THEMES.refresh();
    if (!quiet) coords(id, auto);
    return true;
  }
  function coords(id, auto = false){ queue.push({id, auto}); if (!showing) next(); }
  async function next(){
    const job = queue.shift(); if (!job){ showing = false; return; }
    showing = true;
    const t = byId(job.id), el = document.createElement('div');
    el.className = 'th-pop'; el.setAttribute('role', 'alertdialog'); el.setAttribute('aria-label', `New coordinates: ${t.name}`);
    el.style.setProperty('--c', t.color); el.dataset.to = t.id;
    el.innerHTML = `<div class="th-pop-h"><i class="th-sw" style="--c:${t.color}"></i><span>incoming transmission</span><b>${esc(t.word)}</b></div>
      <div class="th-pop-l"></div><div class="th-pop-n">${esc(t.name)} <small>${esc(t.place)}</small></div>
      <div class="th-pop-a">${job.auto ? '' : `<button type="button" class="go">Go there</button><button type="button" class="stay">Stay here</button>`}</div>`;
    document.body.appendChild(el);
    requestAnimationFrame(() => el.classList.add('on'));
    const lines = el.querySelector('.th-pop-l');
    for (const line of t.coords){
      const d = document.createElement('div'); lines.appendChild(d);
      for (let i = 1; i <= line.length; i++){ d.textContent = '> ' + line.slice(0, i); await wait(16); }
      await wait(240);
    }
    el.classList.add('done');
    const close = () => new Promise(r => { el.classList.remove('on'); setTimeout(() => { el.remove(); r(); }, 400); });
    if (job.auto){ await wait(3800); await close(); return next(); }
    const goBtn = el.querySelector('.go'); goBtn.focus({preventScroll:true});
    el.querySelector('.stay').addEventListener('click', async () => { await close(); next(); });
    goBtn.addEventListener('click', async () => { queue.length = 0; await close(); go(t.id); });
  }

  /* ---------- mounting the active world ---------- */
  function mount(){
    switcher();
    const S = window.SKIN || {};
    if (typeof S.mount === 'function'){ try { S.mount(); } catch (e) { console.error('theme mount failed', e); } }
    // worlds unlocked on another page (the 404, the terminal, the résumé) are announced here
    const v = ST.load();
    if (v.pending.length){ const p = v.pending.slice(); v.pending = []; ST.save(v); setTimeout(() => p.forEach(id => coords(id)), 2600); }
  }

  window.THEMES = {list:LIST, byId, current, unlock, coords, go, mount, has:id => ST.has(id),
    allows:what => !!(byId(current) || {})[what], refresh:null};
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else setTimeout(mount);
})();
