/* THE MATRIX LAYER for main/. Everything here intrudes on the page without changing what it says. One module each:
     1. arriving out of code (grid.js)   5. sections swapping slots (swap.js)       9. the way into the terminal (door.js)
     2. small glitches (glitch.js)       6. cracks showing the source (crack.js)   10. Sentinels (hunt.js)
     3. a bus that loops impossibly      7. the white rabbit (rabbit.js)
        (impossible.js)                  8. the Architect's room (room.js)
     4. a square in the wrong place (wrong-panel.js)
   Rates live in FX (state.js). Only one event runs at a time. Reduced motion keeps the room and the console only.
   The active world can replace any effect (SKIN.fx.<name>(api)), recolour the code (SKIN.fx.code) and add its own
   events (SKIN.events = [{name, every:[min, max] seconds, run(api)}]); see docs/superpowers/specs/theme-contract.md.
   What the rest of the site can use is window.MATRIX. */
import { reduce, rand, wait, pick, FX, mx, fx, skin, scene } from "./state.js";
import * as code from "./code.js";
import { over, onScreen, inertClone, holdStill } from "./dom.js";
import { me, save, tag, trackDeepest } from "./visitor.js";
import { arrive, codeGrid } from "./grid.js";
import { glitch } from "./glitch.js";
import { impossible, tribar } from "./impossible.js";
import { wrongPanel } from "./wrong-panel.js";
import { swapSlot, settle, watchScroll } from "./swap.js";
import { crack, crackSVG, awaken, showSource } from "./crack.js";
import { rabbit, followRabbit, caught } from "./rabbit.js";
import {
  openRoom,
  closeRoom,
  initRoom,
  hooks as roomHooks,
  buildRoom,
} from "./room.js";
import { initDoor, deny } from "./door.js";
import { sentinel, hunt, emp, shoot, aim, hunting } from "./hunt.js";
import { sfx } from "../shared/sfx.js";

// what each effect sounds like as it starts (whichever world draws it): a glitch's tick, the bus looping (deja vu), a
// square out of place, a crack in the glass, the rabbit's soft steps (shared/sfx.js; silent while sound is off)
const SOUND_OF = {
  glitch: { name: "glitch", vol: 0.5 },
  impossible: { name: "deja", vol: 0.45 },
  wrongPanel: { name: "tick", vol: 0.5 },
  crack: { name: "crack", vol: 0.7 },
  rabbit: { name: "rabbit", vol: 0.6 },
};

if (window.top === window) {
  // the intro reads this page in a hidden frame: no Matrix there
  // the defaults, which a world may wrap: SKIN.fx.glitch = api => api.base.glitch({mode:'tear'})
  const base = { glitch, impossible, wrongPanel, crack, rabbit, emp, codeGrid };
  const api = {
    rand,
    wait,
    pick,
    over,
    onScreen,
    inertClone,
    holdStill,
    code,
    me,
    save,
    tag,
    tribar,
    crackSVG,
    showSource,
    deny,
    state: mx,
    base,
    reduce,
    lamps: () => {
      const s = scene();
      return s && s.lamps;
    },
  };
  const run = (name, ...args) => {
    const own = name !== "rabbit" && fx()[name],
      s = SOUND_OF[name];
    if (s) sfx.play(s.name, { vol: s.vol });
    return typeof own === "function" ? own(api, ...args) : base[name](...args);
  };

  /* ---------- the scheduler: each effect on its own clock (they can overlap; one never overlaps itself), paused
     while something holds the screen (mx.busy: a Sentinel hunting, an event), in a hidden tab, or in the Architect's
     room ---------- */
  function every(name, range, fn) {
    const [a, b] = range;
    setTimeout(
      async function go() {
        if (mx.busy || mx.roomOpen || document.hidden) {
          setTimeout(go, 3000);
          return;
        }
        try {
          await fn();
        } catch {
          /* an effect failing must never break the page */
        }
        every(name, range, fn);
      },
      rand(a, b) * 1000,
    );
  }

  window.MATRIX = {
    FX,
    api,
    state: mx,
    every,
    code,
    follow: followRabbit,
    deny,
    awaken,
    me,
    tag,
    room: {
      open: openRoom,
      close: closeRoom,
      hooks: roomHooks,
      build: buildRoom,
    },
    get hunter() {
      return hunting();
    },
    // fire.* runs one effect now (for testing)
    fire: {
      glitch: () => run("glitch"),
      impossible: () => run("impossible"),
      wrongPanel: () => run("wrongPanel"),
      crack: (first) => run("crack", first),
      rabbit: () => run("rabbit"),
      awaken,
      sentinel,
      emp: () => run("emp"),
      caught,
      shoot: () => {
        const h = hunting();
        if (h) shoot(...h.head());
      },
      swap: (down = true) => swapSlot(down, true),
      settle,
    },
  };

  me();
  initRoom();
  initDoor();
  trackDeepest();
  aim();
  arrive(api).then(() => {
    document.dispatchEvent(new CustomEvent("matrix:ready"));
    if (reduce) return;
    every("glitch", FX.glitch, () => run("glitch"));
    every("wrongPanel", FX.wrongPanel, () => run("wrongPanel"));
    every("impossible", FX.impossible, () => run("impossible"));
    every("crack", FX.crack, () => run("crack"));
    every("rabbit", FX.rabbit, () => run("rabbit"));
    hunt();
    every("emp", FX.emp, () => run("emp"));
    (skin().events || []).forEach((ev) =>
      every(ev.name, ev.every, () => ev.run(api)),
    );
    // the Sentinel is a 3D model (1.9 MB): fetch it once the page has settled, so the first one isn't late
    setTimeout(
      () =>
        window.SENTINEL &&
        (!window.THEMES || window.THEMES.allows("sentinels")) &&
        window.SENTINEL.preload().catch(() => {}),
      4000,
    );
    // while the terminal is locked, the first crack comes early (10 to 20 s in) so there's a fair chance to find it
    if (!me().found.fault)
      setTimeout(
        function first() {
          if (mx.busy || mx.roomOpen || document.hidden)
            return setTimeout(first, 3000);
          run("crack", true);
        },
        rand(10, 20) * 1000,
      );
    watchScroll();
  });
}
