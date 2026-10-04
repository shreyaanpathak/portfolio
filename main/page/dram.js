/* DRAM BANK: the name stored as memory cells, with row addresses in the gutter. Charge leaks, a refresh sweeps
   down the rows when a burst from the bus arrives, and the cursor is a write head. By default it's one of the
   operator's green CRTs; a theme can swap the cells (SKIN.dram.cells), the glass, the inks and the words.
   init() receives the page's shared context from page/main.js. */
export default function init({$, reduce, once, hx, C, SKIN, SITE}){
  // Phosphor dots, pre-drawn: L brightness levels of a lit cell (two cells wide, for the bloom), then a dead cell
  // (charge gone, a faint afterglow) and an empty socket. Painting is then one drawImage per cell.
  function phosphor(cell, dpr, L){
    const S = cell * 2, s = Math.round(S * dpr), sh = document.createElement('canvas'), b = sh.getContext('2d'), r = cell * .38;
    sh.width = s * (L + 2); sh.height = s; b.scale(s / S, s / S);
    for (let l = 0; l < L + 2; l++){
      const x = l * S + S / 2, y = S / 2;
      if (l < L){
        const q = (l + 1) / L;
        let g = b.createRadialGradient(x, y, 0, x, y, S / 2);
        g.addColorStop(0, `rgba(110,255,165,${(.45 * q).toFixed(3)})`); g.addColorStop(.4, `rgba(60,230,120,${(.15 * q).toFixed(3)})`); g.addColorStop(1, 'rgba(40,200,100,0)');
        b.fillStyle = g; b.fillRect(l * S, 0, S, S);
        g = b.createRadialGradient(x - r * .3, y - r * .35, 0, x, y, r);
        g.addColorStop(0, `rgba(235,255,242,${(.3 + .7 * q).toFixed(3)})`); g.addColorStop(.45, `rgba(130,250,175,${(.28 + .72 * q).toFixed(3)})`); g.addColorStop(1, `rgba(30,170,85,${(.3 + .6 * q).toFixed(3)})`);
        b.fillStyle = g; b.beginPath(); b.arc(x, y, r, 0, Math.PI * 2); b.fill();
      } else if (l === L){
        b.fillStyle = 'rgba(40,110,66,.42)'; b.beginPath(); b.arc(x, y, r, 0, Math.PI * 2); b.fill();
      } else {
        b.fillStyle = 'rgba(80,190,120,.07)'; b.beginPath(); b.arc(x, y, r * .7, 0, Math.PI * 2); b.fill();
      }
    }
    return {cv:sh, S, s};
  }
  // the CRT's glass: scanlines, and the tube's dark corners
  function crtGlass(gc, W, H){
    gc.fillStyle = 'rgba(0,0,0,.28)'; for (let y = 0; y < H; y += 3) gc.fillRect(0, y, W, 1);
    const vg = gc.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .35, W / 2, H / 2, Math.hypot(W, H) * .58);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.7)'); gc.fillStyle = vg; gc.fillRect(0, 0, W, H);
  }
  const DRAM = Object.assign({
    words:C.dramWords || C.name.toUpperCase().split(' '), cells:phosphor, glass:crtGlass, blend:'lighter', levels:12, fps:30,
    font:'700 {px}px "IBM Plex Sans", system-ui, sans-serif',
    ink:{addr:'rgba(114,242,166,.5)', hi:'#E2FFEC', rule:'rgba(114,242,166,.14)', cross:'rgba(114,242,166,.06)', sweep:'114,242,166', line:'#B8FFD2'},
    labels:{refreshing:'refreshing', leaking:'leaking', idle:'waiting for the bus', ref:'REF row', wr:'WR row'},
    over:null,   // over(c, state): a theme's own paint each frame, between the cells and the glass
  }, SKIN.dram || {});
  if (SKIN.dram && SKIN.dram.ink) DRAM.ink = Object.assign({}, {addr:'rgba(114,242,166,.5)', hi:'#E2FFEC', rule:'rgba(114,242,166,.14)', cross:'rgba(114,242,166,.06)', sweep:'114,242,166', line:'#B8FFD2'}, SKIN.dram.ink);
  SITE.dram = (function dram(){
    const cv = $('#dram'), c = cv.getContext('2d');
    let W, H, cell, gut, cols, rows, bits, charge, leak, sweep = 0, last = 0, ptr = null, tick = 0, refreshing = false, sheet = null, base = null, glass = null;
    const liveTag = $('.bank-h .live');
    const TOP = 10, L = DRAM.levels, ink = DRAM.ink;   // L: brightness levels of a lit cell
    const addr = y => '0x' + hx(y * cols >> 3, 4);   // byte address of the first cell in row y
    const bulb = (ctx, l, x, y) => ctx.drawImage(sheet.cv, l * sheet.s, 0, sheet.s, sheet.s, gut + x * cell + cell / 2 - cell, TOP + y * cell + cell / 2 - cell, sheet.S, sheet.S);
    // the words, rasterised to one bit per cell: as many lines as there are words, as big as fits
    function spell(words){
      const off = document.createElement('canvas'); off.width = cols; off.height = rows;
      const o = off.getContext('2d', {willReadFrequently:true}); o.fillStyle = '#000'; o.fillRect(0, 0, cols, rows);
      const n = words.length, longest = Math.max(...words.map(w => w.length)), gap = Math.min(.37, .9 / n);
      o.fillStyle = '#fff'; o.textAlign = 'center'; o.textBaseline = 'middle';
      o.font = DRAM.font.replace('{px}', Math.floor(Math.min(rows * .68 / n, cols / (longest * .68))));
      words.forEach((w, k) => o.fillText(w, cols / 2, rows * (.5 + (k - (n - 1) / 2) * gap)));
      const d = o.getImageData(0, 0, cols, rows).data;
      for (let i = 0; i < cols * rows; i++) bits[i] = d[i * 4] > 110 ? 1 : 0;
    }
    function build(){
      const r = cv.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
      if (!r.width) return;
      W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; c.setTransform(dpr, 0, 0, dpr, 0, 0);
      cell = W < 480 ? 7 : 9; gut = W < 480 ? 48 : 62;
      cols = Math.floor((W - gut - 8) / cell); rows = Math.floor((H - TOP * 2) / cell);
      const n = cols * rows;
      bits = new Uint8Array(n); charge = new Float32Array(n); leak = new Float32Array(n);
      spell(DRAM.words);
      for (let i = 0; i < n; i++){ charge[i] = 1; leak[i] = .02 + Math.random() ** 3 * .2; }
      if (sweep >= rows) sweep = 0;
      // the panel itself never changes: the rule beside the gutter and a socket for every cell
      sheet = DRAM.cells(cell, dpr, L);
      base = document.createElement('canvas'); base.width = cv.width; base.height = cv.height;
      const bc = base.getContext('2d'); bc.setTransform(dpr, 0, 0, dpr, 0, 0);
      bc.fillStyle = ink.rule; bc.fillRect(gut - 7, TOP, 1, rows * cell);
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) bulb(bc, L + 1, x, y);
      glass = document.createElement('canvas'); glass.width = cv.width; glass.height = cv.height;
      const gc = glass.getContext('2d'); gc.setTransform(dpr, 0, 0, dpr, 0, 0);
      DRAM.glass(gc, W, H);
      paint();
    }
    function paint(){
      c.clearRect(0, 0, W, H); c.drawImage(base, 0, 0, W, H);
      let live = 0, lost = 0; const row = Math.floor(sweep);
      const pr = ptr ? Math.floor((ptr.y - TOP) / cell) : -1, pc = ptr ? Math.floor((ptr.x - gut) / cell) : -1;
      const inGrid = pr >= 0 && pr < rows && pc >= 0 && pc < cols;
      // the address gutter: every sixth row
      c.font = `${W < 480 ? 9 : 10}px "IBM Plex Mono", ui-monospace, monospace`; c.textBaseline = 'middle';
      for (let y = 0; y < rows; y += 6){
        if (Math.abs(y - row) < 3 || (inGrid && Math.abs(y - pr) < 3)) continue;
        c.fillStyle = ink.addr; c.fillText(addr(y), 8, TOP + y * cell + cell / 2);
      }
      if (inGrid){
        c.fillStyle = ink.cross;
        c.fillRect(gut, TOP + pr * cell, cols * cell, cell); c.fillRect(gut + pc * cell, TOP, cell, rows * cell);
      }
      // dead cells first, then the lit ones added on top so neighbouring glows build on each other
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++){ const i = y * cols + x; if (bits[i] && charge[i] <= .3){ lost++; bulb(c, L, x, y); } }
      c.globalCompositeOperation = DRAM.blend;
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++){ const i = y * cols + x, q = charge[i]; if (bits[i] && q > .3){ live++; bulb(c, Math.min(L - 1, (q - .3) / .7 * L | 0), x, y); } }
      c.globalCompositeOperation = 'source-over';
      if (!reduce && refreshing){   // the refresh, a bright line sweeping down the rows
        const sy = TOP + row * cell, g = c.createLinearGradient(0, sy - 44, 0, sy);
        g.addColorStop(0, `rgba(${ink.sweep},0)`); g.addColorStop(1, `rgba(${ink.sweep},.16)`);
        c.fillStyle = g; c.fillRect(gut, sy - 44, W - gut, 44);
        c.fillStyle = ink.line; c.fillRect(gut - 7, sy, W - gut + 7, 1.5);
        c.fillStyle = ink.hi; c.fillText(addr(row), 8, sy);
      }
      if (inGrid){ c.fillStyle = ink.hi; c.fillText(addr(pr), 8, TOP + pr * cell + cell / 2); }
      if (DRAM.over) DRAM.over(c, {W, H, gut, cell, cols, rows, TOP, row, refreshing, ptr, bits, charge, t:performance.now()});
      c.drawImage(glass, 0, 0, W, H);
      if (tick++ % 3 === 0){
        const lb = DRAM.labels;
        $('#dRow').textContent = addr(row); $('#dLive').textContent = live; $('#dLost').textContent = lost;
        $('#dAddr').textContent = inGrid ? `${lb.wr} ${addr(pr)} col 0x${hx(pc, 2)}` : refreshing ? `${lb.ref} ${addr(row)}` : lb.idle;
        liveTag.textContent = refreshing ? lb.refreshing : lb.leaking;
      }
    }
    function frame(t){
      requestAnimationFrame(frame);
      if (!bits || t - last < 1000 / DRAM.fps - 2) return;   // 30 frames a second is plenty for a phosphor screen
      const dt = Math.min(.05, (t - (last || t)) / 1000); last = t;
      if (!reduce){
        if (refreshing){   // one pass, top to bottom, in 1.6 s
          const prev = Math.floor(sweep); sweep += dt * rows / 1.6;
          const now = Math.min(rows - 1, Math.floor(sweep));
          for (let y = prev; y <= now; y++) charge.fill(1, y * cols, (y + 1) * cols);
          if (sweep >= rows){ refreshing = false; sweep = rows - 1; }
        }
        for (let i = 0; i < charge.length; i++) charge[i] = Math.max(0, charge[i] - leak[i] * dt);
      }
      if (ptr){
        const cx = (ptr.x - gut) / cell, cy = (ptr.y - TOP) / cell, R = 4;
        for (let y = Math.max(0, cy - R | 0); y < Math.min(rows, cy + R + 1); y++) for (let x = Math.max(0, cx - R | 0); x < Math.min(cols, cx + R + 1); x++)
          if ((x - cx) ** 2 + (y - cy) ** 2 < R * R){ const i = y * cols + x; bits[i] = 1; charge[i] = 1; }
      }
      paint();
    }
    cv.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); ptr = {x:e.clientX - r.left, y:e.clientY - r.top}; });
    cv.addEventListener('pointerleave', () => ptr = null);
    const refresh = () => { refreshing = true; sweep = 0; };
    // a refresh pass starts when a burst from the bus reaches the bank
    $('#hero').addEventListener('bus:arrive', refresh);
    new ResizeObserver(build).observe(cv);
    document.fonts.ready.then(build);   // redraw the name once the fonts have loaded
    build(); requestAnimationFrame(frame);
    // write(words): the bank spells something else from now on (fully charged, as if just written); rebuild(): redraw it all
    return {write(words){ DRAM.words = words; if (bits){ spell(words); charge.fill(1); } }, refresh, rebuild:build, skin:DRAM};
  })();
}
