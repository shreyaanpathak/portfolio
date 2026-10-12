/* THE FIGHT, your hands on it: the mouse, the keys and the touchscreen turned into what you do, and the one-line hints
   that teach each thing once, the first time it's needed.
     makeControls(root, {touch}) -> {on(fn), held, look:{dx, dy} (since last read), lock(), locked, paused, pause(why),
                                      resume(), hint(name, force), hide(), glow(cat), suggest(cat), dispose()}
   on(fn) hears: fn(action, detail). Actions: punch (Snap), drive, turn, lift, floor, punch_hold, punch_release, jump, view,
   skip, pause, resume, abort; on a touchscreen also kick, guard_on, guard_off, dodge_l, dodge_r.
   held: space (held down now). hold(on): a cinematic shot is running: input is dropped.
   One key for each category: the left button Snap (held, then let go, for the set pieces that ask for it), W Drive,
   A Turn, S Floor, D Lift; Space only a chapter's prompt to leap (or to get up); V your eyes or behind and above you
   ('view'). The taunt comes by itself, when he's down. The
   right button does nothing, nothing walks you (the game moves you), the keys and the mouse have no dodge, guard, grab
   or bullet time of your own (a touchscreen guards and dodges: below); skipping is the button in the corner. The mouse is locked (the view stays on him, you.js).
   On the screen, a square for each category, always there: its key in the middle, three words for what it does; the
   one used glows (glow(cat)); the one that lands strong on him now pulses (suggest(cat), null for none). The Open
   has no square: it comes by itself.
   Losing the pointer lock pauses ("Click to keep fighting"); a click carries on; Escape while paused gives up.
   Touch: tap punches, a two-finger tap kicks, holding guards, a swipe sideways dodges; no buttons on the screen. Every word on the screen is plain, sentence case. */
const HINTS = {
  punch:
    "Left click to strike between his attacks. The gold key takes the opening.",
  kick: "W drives him back. A turns him. S takes him down. D lifts him.",
  st_open: "His guard is broken. Drive him: W.",
  st_off: "He is off balance. Turn him: A.",
  st_spun: "He is turned round. Lift him: D.",
  st_air: "He is in the air. Bring him down: S.",
  crowd: "The view follows whoever comes at you. V switches to your own eyes.",
  view: "V switches between your own eyes and behind you.",
  skip: "You have been here before. The skip button is in the corner.",
  pole: "The pole: the same buttons, and further.",
  jump: "Space to leap up to him.",
  cannon:
    "In bullet time, hold the left button and let go: everything into one punch.",
  ball: "Hold both buttons to gather it, then let go.",
  getup: "Press Space to get up.",
  mash: "Click as fast as you can to fight him off.",
  meet: "Click as you meet him.",
};
// the category keys on the screen: [category, its key, what it does]
const KEYS = [
  ["snap", "Click", "quick chained strikes"],
  ["drive", "W", "knocks him back"],
  ["turn", "A", "spins him away"],
  ["floor", "S", "puts him down"],
  ["lift", "D", "launches him up"],
];

export function makeControls(root, { touch = false } = {}) {
  const fns = [],
    held = { space: false },
    look = { dx: 0, dy: 0 };
  const emit = (a, d) => fns.forEach((f) => f(a, d));
  const seen = new Set();
  let paused = false,
    holding = false,
    lastLock = false,
    lmb = null;
  const hintEl = document.createElement("div");
  hintEl.className = "fx-hint";
  hintEl.setAttribute("role", "status");
  root.appendChild(hintEl);
  const pauseEl = document.createElement("div");
  pauseEl.className = "fx-pause";
  pauseEl.innerHTML =
    "<span>Click to keep fighting.</span><small>Escape gives up for now.</small>";
  root.appendChild(pauseEl);
  let hintT = 0;
  // the category keys
  const keysEl = document.createElement("div");
  keysEl.className = "fx-keys";
  keysEl.dataset.look = "lens";
  keysEl.innerHTML = KEYS.map(
    ([c, k, w]) =>
      `<div class="fx-key" data-cat="${c}"><b>${k}</b><span>${w}</span></div>`,
  ).join("");
  root.appendChild(keysEl);
  const glowT = {};
  function glow(cat) {
    const k = keysEl.querySelector(`.fx-key[data-cat="${cat}"]`);
    if (!k) return;
    k.classList.add("on");
    clearTimeout(glowT[cat]);
    glowT[cat] = setTimeout(() => k.classList.remove("on"), 450);
  }
  let pulsing = null;
  function suggest(cat) {
    if (cat === pulsing) return;
    keysEl
      .querySelectorAll(".fx-key.pulse")
      .forEach((k) => k.classList.remove("pulse"));
    pulsing = cat;
    const k = cat && keysEl.querySelector(`.fx-key[data-cat="${cat}"]`);
    if (k) k.classList.add("pulse");
  }
  function hint(name, force = false) {
    if (!HINTS[name] || (seen.has(name) && !force)) return;
    seen.add(name);
    hintEl.textContent = HINTS[name];
    hintEl.classList.add("on");
    clearTimeout(hintT);
    hintT = setTimeout(() => hintEl.classList.remove("on"), 5200);
  }
  const CAT = { KeyW: "drive", KeyA: "turn", KeyS: "floor", KeyD: "lift" };
  function key(e, pressed) {
    if (e.repeat && pressed) {
      if (CAT[e.code]) e.preventDefault();
      return;
    }
    if (e.code === "Escape") {
      if (pressed) {
        if (paused) emit("abort");
        else pause("escape");
      }
      return;
    }
    if (paused || holding) return;
    if (e.code === "Space") held.space = pressed;
    if (!pressed) return;
    if (CAT[e.code]) {
      e.preventDefault();
      emit(CAT[e.code]);
      glow(CAT[e.code]);
      return;
    }
    if (e.code === "Space") {
      e.preventDefault();
      emit("jump");
      return;
    } // (Space: a chapter's leap, nothing in the fight)
    if (e.code === "KeyV") {
      e.preventDefault();
      emit("view");
    } // (your eyes, or behind and above you)
  }
  const onKeyDown = (e) => key(e, true),
    onKeyUp = (e) => key(e, false);
  const onMove = (e) => {
    if (paused || holding) return;
    look.dx += e.movementX || 0;
    look.dy += e.movementY || 0;
  };
  function down(e) {
    if (paused) {
      resume();
      return;
    }
    if (e.target.closest && e.target.closest("button")) return;
    e.preventDefault();
    if (holding) return;
    if (!document.pointerLockElement) lock();
    if (e.button === 0) {
      lmb = { t: performance.now(), heavy: false };
      emit("punch");
      glow("snap");
      setTimeout(() => {
        if (lmb && !lmb.heavy) {
          lmb.heavy = true;
          emit("punch_hold");
        }
      }, 250);
    }
  }
  function up(e) {
    if (holding) return;
    if (e.button === 0 && lmb) {
      if (lmb.heavy) emit("punch_release");
      lmb = null;
    }
  }
  const menu = (e) => e.preventDefault();
  function lock() {
    try {
      const p = root.requestPointerLock?.();
      if (p && p.catch) p.catch(() => {});
    } catch {
      /* no pointer lock here: the mouse still works unlocked */
    }
  }
  const onLock = () => {
    const now = !!document.pointerLockElement;
    if (lastLock && !now && !paused && !holding) pause("lock");
    lastLock = now;
  }; // (not while a shot or a screen holds it)
  // a cinematic shot: everything pressed is dropped (not kept for after), and a guard being held is let go
  function hold(on) {
    if (on === holding) return;
    holding = on;
    keysEl.classList.toggle("held", on); // (the keys hidden while a shot runs: nothing pressed counts then)
    Object.keys(held).forEach((k) => {
      held[k] = false;
    });
    lmb = null; // (nothing pressed then is still down after)
    look.dx = look.dy = 0;
  }
  function pause(why) {
    if (paused) return;
    paused = true;
    root.classList.add("fx-paused");
    Object.keys(held).forEach((k) => {
      held[k] = false;
    });
    lmb = null;
    emit("pause", why);
  }
  function resume() {
    if (!paused) return;
    paused = false;
    root.classList.remove("fx-paused");
    lock();
    emit("resume");
  }
  addEventListener("keydown", onKeyDown, true);
  addEventListener("keyup", onKeyUp, true);
  root.addEventListener("mousemove", onMove);
  root.addEventListener("mousedown", down);
  addEventListener("mouseup", up);
  root.addEventListener("contextmenu", menu);
  document.addEventListener("pointerlockchange", onLock);
  // touch
  let touches = null; // (no on-screen buttons: tap, two-finger tap and hold only)
  if (touch) {
    root.addEventListener(
      "touchstart",
      (e) => {
        if (e.target.closest("button")) return;
        e.preventDefault();
        if (holding) return;
        touches = {
          t: performance.now(),
          x: e.touches[0].clientX,
          y: e.touches[0].clientY,
          n: e.touches.length,
          guard: false,
        };
        setTimeout(() => {
          if (
            touches &&
            !touches.moved &&
            performance.now() - touches.t >= 330
          ) {
            touches.guard = true;
            emit("guard_on");
          }
        }, 340);
      },
      { passive: false },
    );
    root.addEventListener(
      "touchmove",
      (e) => {
        if (!touches) return;
        const dx = e.touches[0].clientX - touches.x;
        look.dx += (e.touches[0].clientX - (touches.lx ?? touches.x)) * 1.6;
        touches.lx = e.touches[0].clientX;
        if (Math.abs(dx) > 30) touches.moved = true;
      },
      { passive: true },
    );
    root.addEventListener("touchend", () => {
      if (!touches) return;
      const T = touches;
      touches = null;
      if (holding) return;
      if (T.guard) {
        emit("guard_off");
        return;
      }
      const dx = (T.lx ?? T.x) - T.x;
      if (T.moved && Math.abs(dx) > 60 && performance.now() - T.t < 400) {
        emit(dx < 0 ? "dodge_l" : "dodge_r");
        return;
      }
      if (!T.moved) emit(T.n >= 2 ? "kick" : "punch");
    });
  }
  return {
    on(fn) {
      fns.push(fn);
    },
    held,
    hint,
    lock,
    pause,
    resume,
    hold,
    get holding() {
      return holding;
    },
    get look() {
      const l = { dx: look.dx, dy: look.dy };
      look.dx = look.dy = 0;
      return l;
    },
    get locked() {
      return !!document.pointerLockElement;
    },
    get paused() {
      return paused;
    },
    hide() {
      hintEl.classList.remove("on");
    },
    glow,
    suggest,
    dispose() {
      removeEventListener("keydown", onKeyDown, true);
      removeEventListener("keyup", onKeyUp, true);
      root.removeEventListener("mousemove", onMove);
      root.removeEventListener("mousedown", down);
      removeEventListener("mouseup", up);
      root.removeEventListener("contextmenu", menu);
      document.removeEventListener("pointerlockchange", onLock);
      hintEl.remove();
      pauseEl.remove();
      keysEl.remove();
      if (document.pointerLockElement) document.exitPointerLock?.();
    },
  };
}
