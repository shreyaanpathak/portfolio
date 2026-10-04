// 1. Arriving: the first screen resolves out of code, square by square. It plays when you come in through the red
// pill, when you travel to another world, and on every load once you've broken out of the pod. (The pod itself,
// events/pod.js, takes the place of this the first time.) A world can arrive its own way (SKIN.fx.arrival).
import {reduce, mx, fx} from './state.js';
import {glyphSheet, rainField, hiDPI} from './code.js';

// 'grid' (the code grid), 'pod' (the first red pill, cinematic watched: events/pod.js) or '' (just show the page)
export function howToArrive(){
  let came = '', travel = false;
  try { came = sessionStorage.getItem('redpill') || ''; sessionStorage.removeItem('redpill'); travel = !!sessionStorage.getItem('travel'); sessionStorage.removeItem('travel'); } catch (e) {}
  if (came === 'pod' && window.POD) return 'pod';
  return came || travel || (window.STATE && STATE.story.load().pod) ? 'grid' : '';
}
export const uncover = () => document.documentElement.classList.remove('redpill');

export function codeGrid(){
  busy(true);
  const cv = document.createElement('canvas'); cv.className = 'mx-grid'; document.body.appendChild(cv);
  const W = innerWidth, H = innerHeight, c = hiDPI(cv, W, H), T = 120, tc = Math.ceil(W / T), tr = Math.ceil(H / T), N = tc * tr;
  const sh = glyphSheet(14), cols = Math.ceil(W / 14), rows = Math.ceil(H / 14), draw = rainField(cols, rows, sh);
  const HOLD = 500, SPREAD = 1500, FADE = 240;
  const at = Array.from({length:N}, () => HOLD + Math.random() * SPREAD);   // each square's own moment, random order
  const alpha = new Float32Array(N);
  const t0 = performance.now(); let last = t0, first = true;
  return new Promise(res => {
    (function frame(now){
      const t = now - t0, dt = Math.min(.05, (now - last) / 1000); last = now;
      let alive = 0;
      for (let i = 0; i < N; i++){ alpha[i] = 1 - Math.min(1, Math.max(0, (t - at[i]) / FADE)); if (alpha[i] > 0) alive++; }
      c.clearRect(0, 0, W, H);
      for (let i = 0; i < N; i++) if (alpha[i] > 0){ c.globalAlpha = alpha[i]; c.fillStyle = '#000'; c.fillRect(i % tc * T, (i / tc | 0) * T, T, T); }
      draw(c, dt, (px, py) => alpha[Math.min(tc - 1, px / T | 0) + Math.min(tr - 1, py / T | 0) * tc]);
      c.strokeStyle = (fx().code && fx().code.glow) || '#45E07F'; c.lineWidth = 1;   // a square's edge flares as it resolves
      for (let i = 0; i < N; i++) if (alpha[i] > 0 && alpha[i] < 1){ c.globalAlpha = alpha[i]; c.strokeRect(i % tc * T + .5, (i / tc | 0) * T + .5, T - 1, T - 1); }
      c.globalAlpha = 1;
      if (first){ first = false; uncover(); }
      if (alive) requestAnimationFrame(frame); else { cv.remove(); busy(false); res(); }
    })(t0);
  });
}
const busy = on => { mx.busy = on; };

// resolves once the page is showing (after the arrival, if there is one)
export async function arrive(api){
  const how = howToArrive();
  if (how === 'pod'){ busy(true); try { await window.POD.play(); } catch (e) { console.error(e); } uncover(); busy(false); return; }
  if (!how || reduce){ uncover(); return; }
  const own = fx().arrival;
  if (typeof own === 'function'){
    busy(true);
    try { await own(Object.assign({}, api, {uncover, codeGrid})); } catch (e) { console.error(e); }
    uncover(); busy(false); return;
  }
  return codeGrid();
}
