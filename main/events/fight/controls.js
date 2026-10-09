/* THE FIGHT, your hands on it: the mouse, the keys and the touchscreen turned into what you do, and the one-line hints
   that teach each thing once, the first time it's needed.
     makeControls(root, {touch}) -> {on(fn), held, look:{dx, dy} (since last read), lock(), locked, paused, pause(why),
                                      resume(), hint(name, force), hide(), dispose()}
   on(fn) hears: fn(action, detail). Actions: punch, punch_hold, punch_release, kick, kick_W/S/A/D/C, kick_hold, kick_release,
   both_hold, both_release, guard_on, guard_off, dodge_l, dodge_r, grab, jump, focus, beckon, skip, pause, resume, abort.
   held: the movement keys down now (w a s d space c shift). hold(on): a cinematic shot is running: input is dropped.
   Mouse: the pointer's locked (the view stays on him, you.js: moving the mouse turns nothing), left button punches (held, a heavy
   blow; let go, it lands), right button kicks (with W, S, A or D held: that kick). Keys: WASD move, Shift guard, Q / E
   dodge, F grab, Space jump (held in the air: fly), C down, R bullet time, G beckon.
   Losing the pointer lock pauses ("Click to keep fighting"); a click carries on; Escape while paused gives up.
   Touch: tap punches, a two-finger tap kicks, holding guards, a swipe sideways dodges, and two buttons: jump / fly and
   bullet time. Every word on the screen is plain, sentence case. */
const HINTS = {
  punch:'Left click to punch. Keep clicking in rhythm for a combination.',
  heavy:'Hold the left button, then let go: a heavy blow that breaks a guard.',
  guard:'Hold Shift to guard. Raise it just as he strikes and you parry him.',
  kick:'Right click to follow up. With W: drive him back. A or D: turn him. C: lift him. S: take him down.',
  st_open:'His guard is broken. Drive him: right click with W.',
  st_off:'He is off balance. Turn him: right click with A or D.',
  st_spun:'He is turned round. Lift him: right click with C.',
  st_air:'He is in the air. Finish it: right click.',
  st_ground:'He is down. Right click before he rises, or G to let him up.',
  st_you:'He has you. Q or E to get out of it.',
  crowd:'Your eyes go to whoever comes at you.',
  skip:'You have been here before. K skips it.',
  pole:'The pole: the same buttons, and further.',
  dodge:'Q or E to dodge. Just as he strikes, and he misses wide open.',
  jump:'Space to jump. Hold it in the air to fly.',
  fly:'In the air: W flies where you look, Space up, C down, Shift for a burst.',
  focus:'R for bullet time, when the bar under you is full enough.',
  grab:'F to grab him when he is close, and throw him.',
  beckon:'G to beckon him on.',
  barrage:'In bullet time, hold the right button: a barrage of kicks.',
  cannon:'In bullet time, hold the left button and let go: everything into one punch.',
  ball:'Hold both buttons to gather it, then let go.',
  getup:'Hold Space to get up.',
  mash:'Click as fast as you can to fight him off.',
  meet:'Click as you meet him.',
};
const TOUCH_CSS = `.fx-touch{position:absolute;inset:auto 0 0 0;display:flex;justify-content:space-between;padding:0 18px 22px;pointer-events:none}
  .fx-touch button{pointer-events:auto;width:76px;height:76px;border-radius:50%;border:1px solid rgba(207,251,224,.45);background:rgba(0,18,8,.45);color:#cfe;font:500 14px "IBM Plex Mono",monospace}`;

export function makeControls(root, {touch = false} = {}){
  const fns = [], held = {w:false, a:false, s:false, d:false, space:false, c:false, shift:false}, look = {dx:0, dy:0};
  const emit = (a, d) => fns.forEach(f => f(a, d));
  const seen = new Set();
  let paused = false, holding = false, lastLock = false, lmb = null, rmb = null, both = false;
  const hintEl = document.createElement('div'); hintEl.className = 'fx-hint'; hintEl.setAttribute('role', 'status'); root.appendChild(hintEl);
  const pauseEl = document.createElement('div'); pauseEl.className = 'fx-pause'; pauseEl.innerHTML = '<span>Click to keep fighting.</span><small>Escape gives up for now.</small>'; root.appendChild(pauseEl);
  let hintT = 0;
  function hint(name, force = false){
    if (!HINTS[name] || (seen.has(name) && !force)) return; seen.add(name);
    hintEl.textContent = HINTS[name]; hintEl.classList.add('on'); clearTimeout(hintT); hintT = setTimeout(() => hintEl.classList.remove('on'), 5200);
  }
  const KEY = {KeyW:'w', KeyA:'a', KeyS:'s', KeyD:'d', Space:'space', KeyC:'c', ShiftLeft:'shift', ShiftRight:'shift'};
  function key(e, down){
    if (e.repeat && down) { if (KEY[e.code]) e.preventDefault(); return; }
    if (e.code === 'Escape'){ if (down){ if (paused) emit('abort'); else pause('escape'); } return; }
    if (e.code === 'KeyK' && down && !paused){ e.preventDefault(); emit('skip'); return; }   // (skipping works through a shot, too)
    if (paused || holding) return;
    const k = KEY[e.code];
    if (k){ e.preventDefault(); held[k] = down; if (k === 'shift') emit(down ? 'guard_on' : 'guard_off'); if (k === 'space' && down) emit('jump'); return; }
    if (!down) return;
    const a = {KeyQ:'dodge_l', KeyE:'dodge_r', KeyF:'grab', KeyR:'focus', KeyG:'beckon'}[e.code];
    if (a){ e.preventDefault(); emit(a); }
  }
  const onKeyDown = e => key(e, true), onKeyUp = e => key(e, false);
  const onMove = e => { if (paused || holding) return; look.dx += e.movementX || 0; look.dy += e.movementY || 0; };
  const dirKick = () => held.w ? 'kick_W' : held.s ? 'kick_S' : held.a ? 'kick_A' : held.d ? 'kick_D' : held.c ? 'kick_C' : 'kick';
  function down(e){
    if (paused){ resume(); return; }
    if (e.target.closest && e.target.closest('button')) return;
    e.preventDefault();
    if (holding) return;
    if (!document.pointerLockElement) lock();
    if (e.button === 0){ lmb = {t:performance.now(), heavy:false}; emit('punch');
      setTimeout(() => { if (lmb && !lmb.heavy && !rmb){ lmb.heavy = true; emit('punch_hold'); } }, 250); }
    if (e.button === 2){ rmb = {t:performance.now(), heavy:false}; emit(dirKick());
      setTimeout(() => { if (rmb && !rmb.heavy && !lmb){ rmb.heavy = true; emit('kick_hold'); } }, 300); }
    if (lmb && rmb && !both){ both = true; emit('both_hold'); }
  }
  function up(e){
    if (holding) return;
    if (e.button === 0 && lmb){ if (both){ both = false; emit('both_release'); } else if (lmb.heavy) emit('punch_release'); lmb = null; }
    if (e.button === 2 && rmb){ if (both){ both = false; emit('both_release'); } else if (rmb.heavy) emit('kick_release'); rmb = null; }
  }
  const menu = e => e.preventDefault();
  function lock(){ try { const p = root.requestPointerLock?.(); if (p && p.catch) p.catch(() => {}); } catch (x) {} }
  const onLock = () => { const now = !!document.pointerLockElement; if (lastLock && !now && !paused && !holding) pause('lock'); lastLock = now; };   // (not while a shot or a screen holds it)
  // a cinematic shot: everything pressed is dropped (not kept for after), and a guard being held is let go
  function hold(on){
    if (on === holding) return; holding = on;
    if (on && held.shift) emit('guard_off');
    Object.keys(held).forEach(k => { held[k] = false; }); lmb = rmb = null; both = false;   // and nothing pressed then is still down after
    look.dx = look.dy = 0;
  }
  function pause(why){ if (paused) return; paused = true; root.classList.add('fx-paused'); Object.keys(held).forEach(k => { held[k] = false; }); lmb = rmb = null; emit('pause', why); }
  function resume(){ if (!paused) return; paused = false; root.classList.remove('fx-paused'); lock(); emit('resume'); }
  addEventListener('keydown', onKeyDown, true); addEventListener('keyup', onKeyUp, true);
  root.addEventListener('mousemove', onMove); root.addEventListener('mousedown', down); addEventListener('mouseup', up); root.addEventListener('contextmenu', menu);
  document.addEventListener('pointerlockchange', onLock);
  // touch
  let tEl = null, touches = null;
  if (touch){
    const st = document.createElement('style'); st.textContent = TOUCH_CSS; root.appendChild(st);
    tEl = document.createElement('div'); tEl.className = 'fx-touch'; tEl.innerHTML = '<button type="button" data-a="jump">Jump</button><button type="button" data-a="focus">Slow</button>'; root.appendChild(tEl);
    tEl.addEventListener('touchstart', e => { const b = e.target.closest('button'); if (b){ e.preventDefault(); if (holding) return; emit(b.dataset.a); if (b.dataset.a === 'jump') held.space = true; } }, {passive:false});
    tEl.addEventListener('touchend', e => { const b = e.target.closest('button'); if (b && b.dataset.a === 'jump') held.space = false; });
    root.addEventListener('touchstart', e => { if (e.target.closest('button')) return; e.preventDefault(); if (holding) return; touches = {t:performance.now(), x:e.touches[0].clientX, y:e.touches[0].clientY, n:e.touches.length, guard:false};
      setTimeout(() => { if (touches && !touches.moved && performance.now() - touches.t >= 330){ touches.guard = true; emit('guard_on'); } }, 340); }, {passive:false});
    root.addEventListener('touchmove', e => { if (!touches) return; const dx = e.touches[0].clientX - touches.x; look.dx += (e.touches[0].clientX - (touches.lx ?? touches.x)) * 1.6; touches.lx = e.touches[0].clientX; if (Math.abs(dx) > 30) touches.moved = true; }, {passive:true});
    root.addEventListener('touchend', () => { if (!touches) return; const T = touches; touches = null; if (holding) return;
      if (T.guard){ emit('guard_off'); return; }
      const dx = (T.lx ?? T.x) - T.x; if (T.moved && Math.abs(dx) > 60 && performance.now() - T.t < 400){ emit(dx < 0 ? 'dodge_l' : 'dodge_r'); return; }
      if (!T.moved) emit(T.n >= 2 ? 'kick' : 'punch'); });
  }
  return {
    on(fn){ fns.push(fn); }, held, hint, lock, pause, resume, hold, get holding(){ return holding; },
    get look(){ const l = {dx:look.dx, dy:look.dy}; look.dx = look.dy = 0; return l; },
    get locked(){ return !!document.pointerLockElement; }, get paused(){ return paused; },
    hide(){ hintEl.classList.remove('on'); },
    dispose(){ removeEventListener('keydown', onKeyDown, true); removeEventListener('keyup', onKeyUp, true); root.removeEventListener('mousemove', onMove); root.removeEventListener('mousedown', down); removeEventListener('mouseup', up);
      root.removeEventListener('contextmenu', menu); document.removeEventListener('pointerlockchange', onLock); hintEl.remove(); pauseEl.remove(); tEl?.remove(); if (document.pointerLockElement) document.exitPointerLock?.(); },
  };
}
