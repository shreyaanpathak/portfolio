/* THE THEMES: the worlds the main page can be. One is active at a time (index.html's head picks its stylesheet and
   script before anything paints); the rest are reached by finding things on the site. This file is the registry,
   the Navigate button in the nav, the coordinates that come in when a world unlocks (both shown on the navigation
   chart, chart.js), and travelling between worlds.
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
    {id:'city', name:'01', color:'#8A6CFF', word:'violet', place:'the machines’ city',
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

  /* ---------- the button in the nav: it opens the navigation chart (chart.js) ---------- */
  function navButton(){
    const host = document.getElementById('themeSwitch'); if (!host) return;
    const me = byId(current);
    // the mark of where you are (the chart's own icon for this world), in this world's colour
    const mark = window.CHART ? CHART.mark(current) : '';
    host.innerHTML = `<button type="button" class="nav-go" aria-haspopup="dialog" title="Navigate"><svg class="nc-mark" viewBox="0 0 24 24" aria-hidden="true" style="--c:${me.color}">${mark}</svg><span>Navigate</span><i class="ph ph-compass"></i></button>`;
    host.querySelector('.nav-go').addEventListener('click', () => window.CHART && CHART.open());
  }

  /* ---------- travelling: the choice is saved, the page goes to code, and the new world resolves out of it ---------- */
  async function go(id){
    if (!ST.set(id)) return;
    try { sessionStorage.setItem('travel', id); } catch (e) {}
    document.documentElement.classList.add('no-hunt');   // nothing comes for you while you're leaving
    // a world's way out gets 4 s at most: the page goes either way
    try { const leave = window.SKIN && window.SKIN.leave; await Promise.race([leave ? leave(id) : flood(), new Promise(r => setTimeout(r, 4000))]); } catch (e) {}
    scrollTo({top:0, behavior:'instant'});
    // a real reload into the new world (going to the same address with a #section in it would only scroll, and the
    // old world would carry on under a frozen screen of code)
    history.replaceState(null, '', location.pathname);
    location.reload();
  }
  // the default way out: the page tints green and fills with falling code
  function flood(){
    const M = window.MATRIX;
    if (reduce || !M || !M.code) return Promise.resolve();
    document.documentElement.classList.add('mx-seeing');
    return M.code.cover(1300);
  }

  /* ---------- new coordinates: a world unlocks ---------- */
  const queue = []; let showing = false;
  // unlock(id): remember it and say so here; announce on the next visit if we're mid-event
  function unlock(id, {quiet = false, auto = false} = {}){
    const fresh = ST.unlock(id);
    if (!fresh) return false;
    if (!quiet) coords(id, auto);
    return true;
  }
  function coords(id, auto = false){ queue.push({id, auto}); if (!showing) next(); }
  // each new world comes in on the chart: its coordinates, its place lit, and the choice to go there (one at a time)
  async function next(){
    const job = queue.shift(); if (!job){ showing = false; return; }
    showing = true;
    const t = byId(job.id);
    if (window.CHART) await CHART.open({to:job.id, lines:[...t.coords, ...(job.auto ? [] : ['set a course?'])], auto:job.auto});
    next();
  }
  // the operator points somewhere: navigate({to, lines}) opens the chart with that place chosen
  const navigate = opts => window.CHART && CHART.open(opts);

  /* ---------- mounting the active world ---------- */
  // during Smith's takeover the résumé (the gold he can't copy) glows in the nav
  function resumeLink(){
    const a = document.querySelector('.nav a[href*="resume"]'); if (!a) return;
    const s = window.STATE.story.load().smith;
    a.classList.toggle('gold', s.act >= 1 && !s.done);
  }
  function mount(){
    navButton(); resumeLink();
    const S = window.SKIN || {};
    if (typeof S.mount === 'function'){ try { S.mount(); } catch (e) { console.error('theme mount failed', e); } }
    // worlds unlocked on another page (the 404, the terminal, the résumé) are announced here
    const v = ST.load();
    if (v.pending.length){ const p = v.pending.slice(); v.pending = []; ST.save(v); setTimeout(() => p.forEach(id => coords(id)), 2600); }
  }

  window.THEMES = {list:LIST, byId, current, unlock, coords, navigate, go, mount, has:id => ST.has(id),
    allows:what => !!(byId(current) || {})[what]};
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else setTimeout(mount);
})();
