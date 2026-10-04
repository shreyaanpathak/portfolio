/* 01 · THE SKY BEHIND THE PAGE: one fixed canvas behind everything, drawn at the screen's pixel ratio.
   From back to front: the storm-lit sky, the cloud bank churning at the top, lightning, the far city on the horizon
   and its lit mass below it, haze, the mid spires, arcs crawling up the tallest, a Sentinel swarm, the near spires,
   and the dark machine shapes framing the screen's edges. At the top of the page you look out over the horizon from
   the ship's nose; scrolling down sinks you between the towers, each layer at its own speed (parallax), until only
   their lit bodies and the deep city are left. Static layers are cached sprites (towers.js); only what moves is drawn
   each frame: every frame while you scroll, at most 30 fps otherwise, nothing while the tab is hidden or the
   Architect's room is open. Reduced motion: drawn once, nothing moves. */
import {rng, canvas, LOOK, spec, tower, farStrip, farTile, frameTile, goldify} from './towers.js';

const TAU = Math.PI * 2;
const K = {far:.07, cloud:.16, mid:.17, near:.36, frame:.62};   // parallax: screen px moved per px scrolled
const FLASH = [[0, 1], [.05, .32], [.09, .95], [.14, .28], [.21, .72], [.33, .14], [.62, 0]];   // a strike's light over time (s)
const flashAt = (u, F = FLASH) => { if (u <= 0 || u >= F[F.length - 1][0]) return 0; for (let i = 1; i < F.length; i++) if (u < F[i][0]){ const [a, va] = F[i - 1], [b, vb] = F[i]; return va + (vb - va) * (u - a) / (b - a); } return 0; };

export function createSky({reduce}){
  const cv = document.createElement('canvas'); cv.className = 'city-sky'; cv.setAttribute('aria-hidden', 'true');
  document.body.prepend(cv);
  const ctx = cv.getContext('2d');
  const img = n => { const i = new Image(); i.decoding = 'async'; i.src = new URL('./' + n, import.meta.url).href; return i; };
  const CLOUD = img('clouds.webp'), CLOUD_LIT = img('clouds-lit.webp');
  CLOUD.onload = CLOUD_LIT.onload = () => { need = true; };

  let W = 0, H = 0, dpr = 1, sc = 1, scene = null, need = true;
  const st = {dim:0, dimTo:0, out:0, held:false, quiet:false, bolts:[], arcs:[], flock:null, event:null, sight:0, sightTo:0, target:null, shadows:null, shadowDir:1, nextFlicker:0, nextArc:0};

  /* ---------- the city, laid out for this screen width (the same city every visit) ---------- */
  function build(){
    W = document.documentElement.clientWidth; H = Math.max(cv.clientHeight, innerHeight); dpr = Math.min(devicePixelRatio || 1, 2);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    sc = Math.min(1.35, Math.max(.5, W / 1440));
    const r = rng(1999), narrow = W < 700, hz = H * (narrow ? .6 : .64);
    // the sky: deep indigo overhead down to violet haze at the horizon
    const [sky, sx] = canvas(1, 512, 1), g = sx.createLinearGradient(0, 0, 0, 512);
    [[0, '#08071E'], [.3, '#100D33'], [.58, '#1E1852'], [.8, '#33287A'], [.93, '#46389A'], [1, '#5A47AE']].forEach(([o, c]) => g.addColorStop(o, c));
    sx.fillStyle = g; sx.fillRect(0, 0, 1, 512);
    const FH = Math.round(H * (narrow ? .3 : .36)), far = farStrip(W, FH, dpr, 77), farT = farTile(W, 300, dpr, 78);
    far.y = hz - far.base;   // the strip's foot sits on the horizon
    const mids = [], nears = [];
    const nm = Math.max(5, Math.round(W / 118));
    for (let i = 0; i < nm; i++){
      const B = (8 + r() * 15) * sc, Ht = hz * (.45 + r() * .6), sp = spec(r, {B, H:Ht, tipH:Ht * (.18 + r() * .3), layer:'mid'});
      const x = (i + .15 + r() * .7) / nm * W, top = hz - (.08 + r() ** 1.2 * .62) * hz;
      mids.push(Object.assign(tower(sp, LOOK.mid, dpr), {x, top}));
    }
    const ns = narrow ? [[.03, 1], [.97, -1]] : [[.035, 1], [.135, 1], [.865, -1], [.965, -1]];
    ns.forEach(([fx, side], i) => {
      const B = (narrow ? 20 : 26 + r() * 22) * sc, Ht = hz * (.75 + r() * .5), sp = spec(r, {B, H:Ht, tipH:Ht * (.2 + r() * .25), layer:'near', seg:30 + r() * 30});
      sp.rimDir = side;   // lit on the side facing the middle of the screen
      const top = hz - (.42 + (i % 2 ? .1 : .38) + r() * .1) * hz;
      nears.push(Object.assign(tower(sp, LOOK.near, dpr), {x:fx * W, top}));
    });
    const fw = Math.round(narrow ? 24 : Math.min(130, Math.max(46, W * .06))), FP = 1100;
    const frames = [frameTile(-1, fw, FP, dpr, 91), frameTile(1, fw, FP, dpr, 92)];
    // the tallest spires carry the arcs
    const tall = [...mids, ...nears].sort((a, b) => (a.top - a.T) - (b.top - b.T)).slice(0, 3);
    // the mainframe: a point in the far city that only shows in gold
    const door = {x:W * (narrow ? .78 : .7), y:far.y + far.base - FH * .34};
    const blinkSprite = glowDot();
    scene = {hz, sky, far, farT, FH, mids, nears, frames, fw, FP, tall, door, blinkSprite, gold:null, narrow};
    st.flock = flock(narrow ? 90 : 190, 5, 'sky');
    need = true;
    queueGold();
  }
  function glowDot(){
    const [c, x] = canvas(10, 10, dpr), g = x.createRadialGradient(5, 5, 0, 5, 5, 5);
    g.addColorStop(0, 'rgba(240,244,255,1)'); g.addColorStop(.18, 'rgba(210,222,255,.85)'); g.addColorStop(.45, 'rgba(150,170,255,.22)'); g.addColorStop(1, 'rgba(150,170,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 10, 10); return c;
  }
  // gold twins for Neo's sight, made a few at a time while the page is idle
  let goldJobs = [];
  function queueGold(){
    const s = scene, gold = {mids:[], nears:[], frames:[]};
    goldJobs = [
      () => { gold.far = goldify(s.far.c, .9); }, () => { gold.farT = goldify(s.farT, .7); },
      ...s.mids.flatMap((m, i) => [() => { gold.mids[i] = {top:goldify(m.top)}; }, () => { gold.mids[i].body = goldify(m.body); }]),
      ...s.nears.flatMap((m, i) => [() => { gold.nears[i] = {top:goldify(m.top)}; }, () => { gold.nears[i].body = goldify(m.body); }]),
      () => { gold.frames = s.frames.map(f => goldify(f, .6)); },
      () => { if (scene === s) s.gold = gold; },
    ];
    const ric = window.requestIdleCallback || (f => setTimeout(() => f({timeRemaining:() => 8}), 60));
    const step = d => { if (scene !== s) return; while (goldJobs.length && d.timeRemaining() > 4) { try { goldJobs.shift()(); } catch (e) { goldJobs = []; } } if (goldJobs.length) ric(step, {timeout:1500}); };
    setTimeout(() => ric(step, {timeout:1500}), 2500);
  }
  function goldNow(){ while (goldJobs.length) { try { goldJobs.shift()(); } catch (e) { goldJobs = []; } } }

  /* ---------- a swarm: specks that move like starlings (a morphing cloud, with waves folding through it) ---------- */
  function flock(n, seed, kind){
    const r = rng(seed + Date.now() % 997), P = new Float32Array(n * 6);
    for (let i = 0; i < n; i++){
      const a = r() * TAU, d = Math.sqrt(-2 * Math.log(r() + 1e-6)) * .5;
      P[i * 6] = Math.cos(a) * d; P[i * 6 + 1] = Math.sin(a) * d * .6;
      P[i * 6 + 2] = (Math.abs(P[i * 6]) * 1.6 + r() * .5); P[i * 6 + 3] = r() * TAU;
      P[i * 6 + 4] = .9 + r() * 1.1; P[i * 6 + 5] = r() < .022 ? 2 : r() < .07 ? 1 : 0;   // 2: an eye that glints, 1: a faint light
    }
    const f = {n, P, kind, t0:performance.now() / 1000, r};
    restartFlock(f, true);
    return f;
  }
  function restartFlock(f, first){
    const r = f.r;
    if (f.kind === 'sky'){
      f.dir = r() < .5 ? 1 : -1; f.dur = 70 + r() * 40; f.t0 = performance.now() / 1000 - (first ? r() * f.dur * .6 : -8 - r() * 20);
      f.y = (.14 + r() * .16) * H; f.size = (scene && scene.narrow ? 26 : 46) * sc; f.speck = 1;
    }
  }
  const flockPath = (f, t) => {
    if (f.kind === 'event'){ const u = (t - f.t0) / f.dur; return [f.dir > 0 ? -W * .3 + u * W * 1.6 : W * 1.3 - u * W * 1.6, f.y + Math.sin(u * 5.3) * H * .06]; }
    const u = (t - f.t0) / f.dur; return [f.dir > 0 ? -W * .25 + u * W * 1.5 : W * 1.25 - u * W * 1.5, f.y + Math.sin(t * .09) * H * .04];
  };
  function drawFlock(f, t, oy, dimmed){
    const {n, P} = f, sz = f.size, eyes = [];
    ctx.fillStyle = f.kind === 'event' ? '#04030F' : '#060518'; ctx.globalAlpha = f.kind === 'event' ? .92 : .8;
    ctx.beginPath();
    for (let i = 0; i < n; i++){
      const o = i * 6, tt = t - P[o + 2] * .9, [cx, cy] = flockPath(f, tt);
      const th = Math.sin(tt * .13) * .7, sx = sz * (1 + .45 * Math.sin(tt * .21)), sy = sz * (.55 + .32 * Math.sin(tt * .17 + 1)), sh = .5 * Math.sin(tt * .11 + 2);
      const ox = P[o], oyy = P[o + 1], c = Math.cos(th), s = Math.sin(th);
      const x = cx + (ox * c - oyy * s) * sx + sh * oyy * sy + Math.sin(t * 1.7 + P[o + 3]) * 2.2, y = cy + (ox * s + oyy * c) * sy + Math.cos(t * 1.3 + P[o + 3]) * 1.6 - oy;
      if (x < -6 || x > W + 6 || y < -6 || y > H + 6) continue;
      const k = P[o + 4] * f.speck;
      ctx.rect(x, y, k, k);
      if (P[o + 5] && !dimmed) eyes.push([x, y, P[o + 5], P[o + 3]]);
    }
    ctx.fill(); ctx.globalAlpha = 1;
    // the odd red eye glinting, and the swarm's own lights flickering
    eyes.forEach(([x, y, kind, ph]) => {
      if (kind === 2){
        const g = Math.sin(t * 2.3 + ph * 9); if (g < .93) return;
        ctx.globalAlpha = (g - .93) / .07; ctx.fillStyle = 'rgba(255,40,30,.35)'; ctx.beginPath(); ctx.arc(x + .7, y + .7, 2.6, 0, TAU); ctx.fill();
        ctx.fillStyle = '#FF3A2C'; ctx.fillRect(x, y, 1.5, 1.5);
      } else if (Math.sin(t * 6 + ph * 13) > .6){ ctx.globalAlpha = .55; ctx.fillStyle = '#B9C6FF'; ctx.fillRect(x, y, 1, 1); }
    });
    ctx.globalAlpha = 1;
  }

  /* ---------- lightning ---------- */
  function boltPts(x0, y0, x1, y1, r, rough = .22){
    let pts = [[x0, y0], [x1, y1]];
    const len = Math.hypot(x1 - x0, y1 - y0);
    for (let d = 0, off = len * rough; d < 6; d++, off *= .52){
      const nx = [];
      for (let i = 0; i < pts.length - 1; i++){
        const [ax, ay] = pts[i], [bx, by] = pts[i + 1], mx = (ax + bx) / 2, my = (ay + by) / 2, dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy) || 1, o = (r() * 2 - 1) * off;
        nx.push([ax, ay], [mx - dy / l * o, my + dx / l * o]);
      }
      nx.push(pts[pts.length - 1]); pts = nx;
    }
    return pts;
  }
  function makeBolt(x0, y0, x1, y1, {amp = 1, life = .62, k = K.mid, branches = 3, seed = Math.random() * 1e9, F = FLASH} = {}){
    const r = rng(seed | 0), main = boltPts(x0, y0, x1, y1, r), arms = [];
    for (let b = 0; b < branches; b++){
      const i = 4 + (r() * (main.length * .6) | 0), [bx, by] = main[i], ang = Math.atan2(y1 - y0, x1 - x0) + (r() < .5 ? -1 : 1) * (.4 + r() * .7), L = Math.hypot(x1 - x0, y1 - y0) * (.15 + r() * .3);
      arms.push(boltPts(bx, by, bx + Math.cos(ang) * L, by + Math.sin(ang) * L, r, .3));
    }
    return {main, arms, t0:performance.now() / 1000, amp, life, k, s0:scrollY, F};
  }
  function strokeBolt(b, a, s){
    const dy = -(s - b.s0) * b.k, path = pts => { ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y + dy) : ctx.moveTo(x, y + dy)); };
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    [[9, 'rgba(120,132,255,', .14], [3.2, 'rgba(176,190,255,', .5], [1.3, 'rgba(250,252,255,', 1]].forEach(([w, c, al]) => {
      ctx.strokeStyle = c + (al * a).toFixed(3) + ')'; ctx.lineWidth = w; path(b.main); ctx.stroke();
      ctx.lineWidth = w * .55; b.arms.forEach(p => { path(p); ctx.stroke(); });
    });
  }
  const flashLevel = t => st.bolts.reduce((m, b) => Math.max(m, flashAt(t - b.t0, b.F) * b.amp), 0);

  /* ---------- drawing ---------- */
  function drawTower(tw, k, s, spriteSet, blinks, t, dimmed){
    const y = tw.top - tw.T - s * k, x = tw.x - tw.cx;
    if (y > H) return;
    const top = spriteSet ? spriteSet.top : tw.top, body = spriteSet ? spriteSet.body : tw.body;
    if (!top || !body) return;
    const th = tw.T + tw.H;
    if (y + th > 0) ctx.drawImage(top, x, y, tw.W, th);
    let by = y + th;
    if (by < -tw.P) by += Math.floor((-tw.P - by) / tw.P + 1) * tw.P;   // skip tiles above the screen
    const firstTile = by;
    for (; by < H; by += tw.P) ctx.drawImage(body, x, by, tw.W, tw.P);
    if (!blinks) return;
    if (y + th > 0) tw.blinkTop.forEach(b => blinks.push([x + b.x, y + b.y, b]));
    for (let yy = firstTile; yy < H; yy += tw.P) tw.blinkBody.forEach(b => blinks.push([x + b.x, yy + b.y, b]));
    tw.tips.forEach((p, i) => { if (y + p.y > -4 && i < 2) blinks.push([x + p.x, y + p.y - 1, {ph:tw.sp.seed % 7, f:.9, a:1, tip:true}]); });
  }
  function drawBlinks(list, t, dimmed){
    const sw = st.event;
    list.forEach(([x, y, b]) => {
      if (y < -4 || y > H + 4) return;
      let v = b.tip ? (Math.sin(t * 2.2 + b.ph) > .85 ? 1 : .18) : Math.max(0, Math.sin(t * b.f + b.ph)) ** 2;
      if (sw){ const [cx, cy] = flockPath(sw, t); if (Math.abs(x - cx) < sw.size * 4 && Math.abs(y - cy) < H * .5 && Math.random() < .6) v = 0; }
      v *= dimmed; if (v < .05) return;
      ctx.globalAlpha = v * (b.a || 1);
      ctx.drawImage(scene.blinkSprite, x - (b.tip ? 4 : 3), y - (b.tip ? 4 : 3), b.tip ? 9 : 7, b.tip ? 9 : 7);
    });
    ctx.globalAlpha = 1;
  }
  function drawArcs(t, s){
    if (!st.held && !st.quiet && t > st.nextArc){
      st.nextArc = t + 2.5 + Math.random() * 5;
      const tw = scene.tall[Math.random() * scene.tall.length | 0];
      if (tw) st.arcs.push({tw, t0:t, dur:.7 + Math.random() * .5});
    }
    st.arcs = st.arcs.filter(a => t - a.t0 < a.dur + .25);
    st.arcs.forEach(a => {
      const tw = a.tw, k = scene.nears.includes(tw) ? K.near : K.mid, ox = tw.x - tw.cx, oy = tw.top - tw.T - s * k;
      const u = Math.min(1, (t - a.t0) / a.dur), n = tw.flank.length, head = Math.floor(u * (n - 1)), tail = Math.max(0, head - 9);
      if (oy + tw.flank[head][1] > H) return;
      const pts = []; for (let i = tail; i <= head; i++){ const [px, py] = tw.flank[i]; pts.push([ox + px + (Math.random() - .5) * 5, oy + py + (Math.random() - .5) * 2]); }
      if (pts.length < 2) return;
      const fade = u >= 1 ? 1 - (t - a.t0 - a.dur) / .25 : 1;
      [[5, 'rgba(130,140,255,', .2], [1.8, 'rgba(200,210,255,', .7], [.9, 'rgba(255,255,255,', 1]].forEach(([w, c, al]) => {
        ctx.strokeStyle = c + (al * fade) + ')'; ctx.lineWidth = w; ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
      });
      if (u >= 1){ const [x, y] = pts[pts.length - 1]; ctx.globalAlpha = fade; ctx.drawImage(scene.blinkSprite, x - 7, y - 7, 14, 14); ctx.globalAlpha = 1; }
    });
  }
  function drawClouds(t, s, lit){
    if (!CLOUD.complete || !CLOUD.naturalWidth) return;
    const passes = [[H * .66 / 640, -H * .07, 3.2, .95, 0], [H * .82 / 640, -H * .16, -5.5, .8, 700]];
    passes.forEach(([k, y0, vx, al, off]) => {
      const w = 2048 * k, h = 640 * k, y = y0 - s * K.cloud * (1 + (vx < 0 ? .15 : 0)) + Math.sin(t * .05 + off) * 6;
      if (y + h < 0) return;
      let x = -((t * vx * (reduce ? 0 : 1) + off) % w + w) % w;
      for (; x < W; x += w){
        ctx.globalAlpha = al; ctx.drawImage(CLOUD, x, y, w, h);
        if (lit > .02 && CLOUD_LIT.complete){ ctx.globalAlpha = Math.min(1, lit * 1.1) * al; ctx.drawImage(CLOUD_LIT, x, y, w, h); }
      }
    });
    ctx.globalAlpha = 1;
  }
  function draw(t){
    if (!scene) return;
    const s = reduce ? 0 : Math.max(0, scrollY), S = scene;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    st.dim += (st.dimTo - st.dim) * .12;
    const lights = Math.max(0, 1 - st.dim * .7 - st.out);   // a Sentinel dims the city; an EMP puts it out
    st.sight += (st.sightTo - st.sight) * .25; if (Math.abs(st.sightTo - st.sight) < .01) st.sight = st.sightTo;
    if (st.sight > .99 && S.gold){ drawSight(t, s); return; }
    const fl = flashLevel(t), farY = S.far.y - s * K.far;
    // sky, and the strike lighting it
    const horizon = farY + S.far.base;
    if (horizon > 0) ctx.drawImage(S.sky, 0, 0, 1, 512, 0, horizon - S.hz, W, S.hz + 24);
    st.bolts = st.bolts.filter(b => t - b.t0 < b.life + .05);
    if (fl > .01){
      const b = st.bolts[st.bolts.length - 1], bx = b.main[0][0], g = ctx.createRadialGradient(bx, 0, 0, bx, 0, W * .7);
      g.addColorStop(0, `rgba(190,200,255,${(.5 * fl).toFixed(3)})`); g.addColorStop(.5, `rgba(120,120,240,${(.2 * fl).toFixed(3)})`); g.addColorStop(1, 'rgba(90,80,200,0)');
      ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over';
    }
    drawClouds(t, s, fl);
    if (st.flock) drawFlock(st.flock, t, s * K.cloud, lights < .5);
    if (st.flock && t - st.flock.t0 > st.flock.dur + 6 && !st.quiet) restartFlock(st.flock);
    st.bolts.forEach(b => { if (b.k === K.far) strokeBolt(b, flashAt(t - b.t0, b.F) > .05 ? Math.min(1, flashAt(t - b.t0, b.F) * 1.6) : 0, s); });
    // the far city and the deep mass below its horizon
    const blinks = [];
    if (farY < H){
      ctx.drawImage(S.far.c, 0, farY, W, S.FH);
      for (let y = farY + S.FH; y < H; y += 300) if (y > -300) ctx.drawImage(S.farT, 0, y, W, 300);
      S.far.blink.forEach(b => blinks.push([b.x, farY + b.y, b]));
    } else for (let y = farY + S.FH - Math.ceil((farY + S.FH) / 300) * 300; y < H; y += 300) ctx.drawImage(S.farT, 0, y, W, 300);
    // haze rising off the far city
    const hz = ctx.createLinearGradient(0, farY + S.far.base - 160, 0, farY + S.far.base + 140);
    hz.addColorStop(0, 'rgba(80,62,170,0)'); hz.addColorStop(.55, 'rgba(92,72,190,.22)'); hz.addColorStop(1, 'rgba(60,48,140,0)');
    ctx.fillStyle = hz; ctx.fillRect(0, farY + S.far.base - 160, W, 300);
    st.bolts.forEach(b => { if (b.k !== K.far) strokeBolt(b, Math.min(1, flashAt(t - b.t0, b.F) * 1.5), s); });
    S.mids.forEach(m => drawTower(m, K.mid, s, null, blinks, t));
    // haze between the mid spires and the near ones
    ctx.fillStyle = 'rgba(46,36,112,.16)'; ctx.fillRect(0, 0, W, H);
    drawArcs(t, s);
    if (st.event){ if (t - st.event.t0 > st.event.dur){ st.event.done(); st.event = null; } else drawFlock(st.event, t, 0, false); }
    S.nears.forEach(m => drawTower(m, K.near, s, null, blinks, t));
    drawBlinks(blinks, t, lights);
    // the machine shapes framing the edges
    const fy = -((s * K.frame) % S.FP);
    for (let y = fy; y < H; y += S.FP){ ctx.drawImage(S.frames[0], 0, y, S.fw, S.FP); ctx.drawImage(S.frames[1], W - S.fw, y, S.fw, S.FP); }
    if (fl > .05 && st.shadows) drawShadows(fl);
    // lights dropping (a Sentinel), lights out (an EMP)
    const dark = Math.max(st.dim * .5, st.out * .9);
    if (dark > .01){ ctx.fillStyle = `rgba(2,2,9,${dark.toFixed(3)})`; ctx.fillRect(0, 0, W, H); }
    if (st.sight > .01){ ctx.globalAlpha = st.sight; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
  }
  // the panels block the strike's light: their shadows fall across the city behind them, away from the bolt
  function drawShadows(fl){
    const s = scrollY, d = st.shadowDir;
    st.shadows.forEach(([x, y, w, h]) => {
      const yy = y - s; if (yy > H || yy + h < 0) return;
      for (let k = 0; k < 4; k++){
        const g = 4 + k * 9, ox = d * (10 + k * 9) * fl, oy = (14 + k * 10) * fl;
        ctx.fillStyle = `rgba(1,1,8,${(.2 * fl).toFixed(3)})`;
        ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x + ox - g / 2, yy + oy - g / 2, w + g, h + g, 10 + g) : ctx.rect(x + ox - g / 2, yy + oy - g / 2, w + g, h + g); ctx.fill();
      }
    });
  }
  // Neo's sight: black, and every edge and light of the city burning gold; the mainframe's door glimmers far off,
  // and a path of light runs from it to the nearest gold door on the page
  function drawSight(t, s){
    const S = scene, G = S.gold;
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    const farY = S.far.y - s * K.far;
    ctx.globalCompositeOperation = 'lighter';
    if (farY < H){ ctx.drawImage(G.far, 0, farY, W, S.FH); for (let y = farY + S.FH; y < H; y += 300) if (y > -300) ctx.drawImage(G.farT, 0, y, W, 300); }
    else for (let y = farY + S.FH - Math.ceil((farY + S.FH) / 300) * 300; y < H; y += 300) ctx.drawImage(G.farT, 0, y, W, 300);
    S.mids.forEach((m, i) => drawTower(m, K.mid, s, G.mids[i], null, t));
    S.nears.forEach((m, i) => drawTower(m, K.near, s, G.nears[i], null, t));
    const fy = -((s * K.frame) % S.FP);
    ctx.globalAlpha = .55; for (let y = fy; y < H; y += S.FP){ ctx.drawImage(G.frames[0], 0, y, S.fw, S.FP); ctx.drawImage(G.frames[1], W - S.fw, y, S.fw, S.FP); } ctx.globalAlpha = 1;
    // embers of light drifting up
    for (let i = 0; i < 60; i++){
      const x = (i * 97.3 + Math.sin(i) * 300) % W, y = H - ((t * (12 + i % 9 * 4) + i * 53) % (H + 40)), a = .25 + .5 * Math.max(0, Math.sin(t * 2 + i));
      ctx.fillStyle = `rgba(255,200,110,${a.toFixed(2)})`; ctx.fillRect(x, y, 1.4, 1.4);
    }
    // the door: a glimmer in the far city, and the way to it
    const dx = S.door.x, dy = S.door.y - s * K.far, pulse = .6 + .4 * Math.sin(t * 5);
    const target = st.target && st.target();
    if (target){
      const [tx, ty] = target, mx = (dx + tx) / 2, my = Math.min(dy, ty) - Math.abs(tx - dx) * .25 - 60;
      ctx.setLineDash([2, 9]); ctx.lineDashOffset = -t * 40; ctx.lineCap = 'round';
      [[6, 'rgba(255,170,60,.16)'], [2.2, 'rgba(255,205,110,.85)']].forEach(([w, c]) => { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.beginPath(); ctx.moveTo(dx, dy); ctx.quadraticCurveTo(mx, my, tx, ty); ctx.stroke(); });
      ctx.setLineDash([]);
    }
    if (dy > -40 && dy < H + 40){
      const g = ctx.createRadialGradient(dx, dy, 0, dx, dy, 60 * pulse + 20);
      g.addColorStop(0, 'rgba(255,240,200,1)'); g.addColorStop(.12, 'rgba(255,196,80,.85)'); g.addColorStop(.5, 'rgba(255,160,40,.18)'); g.addColorStop(1, 'rgba(255,150,30,0)');
      ctx.fillStyle = g; ctx.fillRect(dx - 90, dy - 90, 180, 180);
      ctx.strokeStyle = 'rgba(255,220,150,.7)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(dx - 46 * pulse, dy); ctx.lineTo(dx + 46 * pulse, dy); ctx.moveTo(dx, dy - 70 * pulse); ctx.lineTo(dx, dy + 30 * pulse); ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  /* ---------- the loop: every frame while scrolling, 30 fps otherwise, never while hidden ---------- */
  let lastS = -1, lastT = 0;
  const room = document.getElementById('architect');
  function loop(now){
    requestAnimationFrame(loop);
    if (document.hidden || (room && !room.hidden)) return;
    const t = now / 1000, sy = scrollY, moving = sy !== lastS;
    const busy = st.bolts.length || st.arcs.length || st.event || Math.abs(st.dim - st.dimTo) > .01 || st.out > 0 || Math.abs(st.sight - st.sightTo) > .001 || st.sight > 0;
    if (!moving && !need && (reduce || (st.held && !busy) || now - lastT < 32)) return;
    lastS = sy; lastT = now; need = false;
    // the distant storm: small forks behind the far towers and flickers in the cloud bank
    if (!reduce && !st.held && !st.quiet && t > st.nextFlicker){
      st.nextFlicker = t + 3 + Math.random() * 7;
      const farY = scene ? scene.far.y - sy * K.far : 0;
      if (scene && farY > H * .2){
        const x = W * (.1 + Math.random() * .8), small = Math.random() < .55;
        st.bolts.push(makeBolt(x, H * .1 - sy * K.cloud, x + (Math.random() - .5) * 120, farY + scene.far.base - 30, {amp:small ? .18 : .32, life:.4, k:K.far, branches:small ? 1 : 2, F:[[0, 1], [.04, .2], [.08, .8], [.16, .1], [.38, 0]]}));
      }
    }
    try { draw(t); } catch (e) { console.error('city sky', e); }
  }

  let rebuildT = 0, lastW = 0;
  function onResize(){
    clearTimeout(rebuildT);
    rebuildT = setTimeout(() => {
      const w = document.documentElement.clientWidth;
      if (w !== lastW || Math.abs(cv.clientHeight - H) > 120){ lastW = w; build(); }
    }, 150);
  }
  lastW = document.documentElement.clientWidth; build();
  addEventListener('resize', onResize);
  requestAnimationFrame(loop);

  return {
    canvas:cv,
    get width(){ return W; }, get height(){ return H; },
    // a big strike: from the cloud base down into the city; returns where it lands (screen px) for the page's flash
    strike({x = W * (.15 + Math.random() * .7), shadows = []} = {}){
      const s = scrollY, S = scene, farY = S.far.y - s * K.far;
      const candidates = S.mids.filter(m => Math.abs(m.x - x) < W * .25 && m.top - m.T - s * K.mid > -40);
      const tw = candidates.sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
      let x1, y1;
      if (tw && tw.tips[0]){ x1 = tw.x - tw.cx + tw.tips[0].x; y1 = tw.top - tw.T - s * K.mid + tw.tips[0].y; }
      else { x1 = x + (Math.random() - .5) * 160; y1 = Math.min(H * .85, Math.max(H * .45, farY + S.far.base - 20)); }
      const y0 = Math.max(-20, H * .06 - s * K.cloud);
      st.bolts.push(makeBolt(x, y0, x1, y1, {amp:1, life:.66, k:K.mid, branches:4}));
      st.shadows = shadows; st.shadowDir = x < W / 2 ? 1 : -1;   // [x, y (document), w, h] of each panel
      need = true;
      return {x, y:Math.max(0, y0), x1, y1};
    },
    flicker(){ st.nextFlicker = 0; },
    level:() => flashLevel(performance.now() / 1000),
    // a dense swarm sweeps across behind the section on screen; resolves when it has passed
    swarm({y = H * (.35 + Math.random() * .25), dir = Math.random() < .5 ? 1 : -1, n = scene && scene.narrow ? 220 : 420} = {}){
      return new Promise(res => {
        const f = flock(n, 31, 'event');
        Object.assign(f, {t0:performance.now() / 1000, dur:6.5, dir, y, size:(scene.narrow ? 60 : 110) * sc, speck:1.35, done:res});
        if (st.event) st.event.done(); st.event = f; need = true;
      });
    },
    flockAt:t => st.event ? flockPath(st.event, t) : null,
    sight(on, target){ if (on){ goldNow(); st.target = target || null; } st.sightTo = on ? 1 : 0; need = true; },
    ready:() => !!(scene && scene.gold),
    dim(on){ st.dimTo = on ? 1 : 0; need = true; },
    cut(ms = 700){
      st.out = 1; need = true;
      // out, then stuttering back on
      const back = [[0, 1], [ms, .25], [ms + 90, .85], [ms + 200, .1], [ms + 330, .6], [ms + 420, .05], [ms + 700, .3], [ms + 820, 0]];
      back.forEach(([at, v]) => setTimeout(() => { st.out = v; need = true; }, at));
    },
    hold(on){ st.held = !!on; need = true; },
    quiet(on){ st.quiet = !!on; if (on){ st.arcs = []; st.bolts = []; } need = true; },
    redraw(){ need = true; },
  };
}
