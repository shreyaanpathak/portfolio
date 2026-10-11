/* MOBIL AVE, the trolley: a Green Line train (lrv.js draws its cars) running along the track in the scene, behind
   the page, as tall as the screen. Two ways it comes:
     through   at speed, about three seconds end to end, the platform shuddering as the middle of it goes by
     stop      it brakes in until a door of the first car rests in the middle of the screen, the doors open on the
               lit car, it waits, the doors close and it pulls out
   run({dir, stop, board, dwell}) runs one (dir -1 runs it right to left, 1 left to right; both chosen at random when
   left out). board: where stepping on takes you (a link over the open middle door while it waits: the 404's way
   back); dwell: how long it waits with its doors open (ms); at: where its door stops, across the screen (0..1, the
   middle by default). schedule({first, every, ...run's}) keeps them coming.
   canRun() says whether one may come now. html.mb-trolley is set while one is on screen (mobil.css strengthens the
   text's halo then). Heard (shared/sfx.js): rushing through; or braking in, its doors, the bell before they close, and
   pulling out. */
import { trainLayer, frontY } from "./scene.js";
import { lrv, CAR } from "./lrv.js";
import { hold } from "./station.js";
import { sfx } from "../../shared/sfx.js";

export const CARS = 2;
const BELL = 1600; // (ms: the bell rings this long before the doors close)
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const root = document.documentElement;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const at = (x) => `translate3d(${x.toFixed(1)}px,0,0)`;
let running = false;

// the section under the middle of the screen, when the page isn't walked sideways
function midSection() {
  const y = innerHeight / 2;
  const s = [...document.querySelectorAll("main > section")].find((el) => {
    const r = el.getBoundingClientRect();
    return r.top <= y && r.bottom > y && r.left < innerWidth && r.right > 0;
  });
  return s ? s.id : "";
}
export function canRun() {
  if (
    running ||
    reduce ||
    document.hidden ||
    !trainLayer() ||
    document.querySelector(".nav-chart[open]")
  )
    return false;
  const here = window.MOBIL_RAIL ? window.MOBIL_RAIL.current() : midSection();
  return here !== "contact";
}

// the platform shudders: what's on screen and the trolley, never <main> or the nav (a transform on either makes the
// whole page one layer, and the trolley would paint over it)
function shake(ms, el) {
  const on = [...document.querySelectorAll("main > section > .wrap")].filter(
    (w) => {
      const r = w.getBoundingClientRect();
      return (
        r.bottom > 0 &&
        r.top < innerHeight &&
        r.right > 0 &&
        r.left < innerWidth
      );
    },
  );
  const k = [];
  for (let i = 0; i <= 12; i++) {
    const a = (1 - i / 12) * 2.6;
    k.push({
      transform:
        i === 12
          ? "none"
          : `translate(${((i % 2 ? 1 : -1) * a).toFixed(2)}px,${((Math.random() - 0.5) * a * 0.6).toFixed(2)}px)`,
    });
  }
  [...on, el].forEach((e) => e.animate(k, { duration: ms, easing: "linear" }));
}

function build(dir) {
  // sized so the body's lowest edge sits on the platform's edge: the wheels run below it, out of sight in the track
  const top = 24,
    h = ((frontY() - top) * CAR.H) / CAR.bottom,
    cw = (h * CAR.W) / CAR.H;
  const el = document.createElement("div");
  el.className = "mb-lrv";
  el.style.top = top + "px";
  el.style.height = h + "px";
  // the cab at the front carries the headlights and the destination sign, the one at the back the red lamps
  const cars = Array.from({ length: CARS }, (_, i) =>
    lrv({
      n: i + 1,
      lead: dir < 0 && i === 0 ? "l" : dir > 0 && i === CARS - 1 ? "r" : null,
      tail: dir < 0 && i === CARS - 1 ? "r" : dir > 0 && i === 0 ? "l" : null,
    }),
  );
  el.innerHTML = `<div class="mb-lrv-cars" style="width:${(cw * CARS).toFixed(0)}px">${cars.join("")}</div>`;
  trainLayer().appendChild(el);
  return { el, cars: el.firstChild, cw, len: cw * CARS };
}

export async function run(opts = {}) {
  if (!canRun()) return;
  running = true;
  const dir = opts.dir || (Math.random() < 0.5 ? -1 : 1),
    stops = opts.stop ?? Math.random() < 0.34,
    dwell = opts.dwell ?? 4000;
  const W = innerWidth,
    T = build(dir),
    { el, cars, cw, len } = T;
  const from = dir < 0 ? W + 40 : -len - 40,
    to = dir < 0 ? -len - 40 : W + 40;
  cars.style.transform = at(from);
  root.classList.add("mb-trolley");
  hold(true);
  try {
    if (!stops) {
      const a = cars.animate([{ transform: at(from) }, { transform: at(to) }], {
        duration: 3200,
        easing: "linear",
        fill: "forwards",
      });
      sfx.play("tram_pass", { vol: 0.8 });
      setTimeout(() => shake(1200, el), 900);
      await a.finished;
    } else {
      // the first car to arrive stops with its middle door in the middle of the screen
      const k = dir < 0 ? 0 : CARS - 1,
        s = dir < 0 ? 0 : 1,
        door = k * cw + (CAR.doors[s][1] / CAR.W) * cw;
      const car = el.querySelectorAll(".mb-lrv-car")[k];
      const mid = car.querySelector(`.door[data-door="${s}-1"]`);
      if (mid) mid.classList.add("door-mid");
      const stop = W * (opts.at ?? 0.5) - door;
      sfx.play("tram_in", { vol: 0.75 });
      await cars.animate([{ transform: at(from) }, { transform: at(stop) }], {
        duration: 3600,
        easing: "cubic-bezier(.12,.62,.28,1)",
        fill: "forwards",
      }).finished;
      shake(260, el);
      await wait(300);
      el.classList.add("open");
      sfx.play("doors_open", { vol: 0.6 }); // the doors take 1 s, then it waits (dwell)
      await wait(1000);
      const board = opts.board && mid ? boardAt(mid, opts.board) : null;
      await wait(Math.max(0, dwell - BELL));
      sfx.play("tram_bell", { vol: 0.5 });
      await wait(Math.min(dwell, BELL));
      board?.remove();
      el.classList.remove("open");
      sfx.play("doors_close", { vol: 0.6 });
      await wait(1000);
      sfx.play("tram_out", { vol: 0.75 });
      await cars.animate([{ transform: at(stop) }, { transform: at(to) }], {
        duration: 3400,
        easing: "cubic-bezier(.6,0,.9,.6)",
        fill: "forwards",
      }).finished;
    }
  } catch (e) {
    console.error("mobil: trolley failed", e);
  } finally {
    el.remove();
    hold(false);
    root.classList.remove("mb-trolley");
    running = false;
  }
}

// the open middle door, to step through: a link laid over it (the train's behind the page, which takes no clicks)
function boardAt(door, href) {
  const r = door.getBoundingClientRect(),
    a = document.createElement("a");
  a.className = "mb-board";
  a.href = href;
  a.setAttribute("aria-label", "Step on: the train back to the site");
  Object.assign(a.style, {
    left: r.left + "px",
    top: r.top + "px",
    width: r.width + "px",
    height: r.height + "px",
  });
  a.innerHTML = "<span>Step on</span>";
  document.body.appendChild(a);
  return a;
}

// the timetable: a trolley 10 s after the last one left, on its own timer (not the Matrix's one-at-a-time queue, which
// it would crowd out); it waits while the Matrix is busy with something else, or whenever canRun() says no
export const EVERY = 10000;
export function schedule({ first = EVERY, every = EVERY, ...opts } = {}) {
  if (reduce || schedule.on) return;
  schedule.on = true;
  (function next(ms) {
    setTimeout(async () => {
      if (!canRun() || (window.MATRIX && window.MATRIX.state.busy))
        return next(2000);
      await run(opts);
      next(every);
    }, ms);
  })(first);
}

// MOBIL.fire.trolley({stop}) from the console runs one now
window.MOBIL = Object.assign(window.MOBIL || {}, {
  fire: Object.assign((window.MOBIL || {}).fire || {}, {
    trolley: (o = {}) => run(o),
  }),
});
