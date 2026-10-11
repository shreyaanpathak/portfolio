// 1. Arriving: every load of the page plays the entrance of the world it is (SKIN.fx.arrival: the White Room's
// blinding light, Mobil Ave's train, the tunnels' searchlight, ...), or, for a world without one, the first screen
// resolving out of code, square by square. The pod (events/pod.js) takes its place the first time after the red pill.
// With reduced motion the page simply fades in. html.dataset.enter is 'running', then 'done'; .enterBy says whose.
import { reduce, mx, fx } from "./state.js";
import { glyphSheet, rainField, hiDPI } from "./code.js";

// 'pod' (the first red pill, cinematic watched: events/pod.js) or 'enter' (the world's entrance)
export function howToArrive() {
  let came = "";
  try {
    came = sessionStorage.getItem("redpill") || "";
    sessionStorage.removeItem("redpill");
    sessionStorage.removeItem("travel");
  } catch {
    /* storage is blocked (a private window): go on without it */
  }
  return came === "pod" && window.POD ? "pod" : "enter";
}
export const uncover = () =>
  document.documentElement.classList.remove("redpill");
const busy = (on) => {
  mx.busy = on;
};

export function codeGrid() {
  busy(true);
  const cv = document.createElement("canvas");
  cv.className = "mx-grid";
  document.body.appendChild(cv);
  const W = innerWidth,
    H = innerHeight,
    c = hiDPI(cv, W, H),
    T = 120,
    tc = Math.ceil(W / T),
    tr = Math.ceil(H / T),
    N = tc * tr;
  const sh = glyphSheet(14),
    cols = Math.ceil(W / 14),
    rows = Math.ceil(H / 14),
    draw = rainField(cols, rows, sh);
  const HOLD = 500,
    SPREAD = 1500,
    FADE = 240;
  const at = Array.from({ length: N }, () => HOLD + Math.random() * SPREAD); // each square's own moment, random order
  const alpha = new Float32Array(N);
  const t0 = performance.now();
  let last = t0,
    first = true;
  return new Promise((res) => {
    (function frame(now) {
      const t = now - t0,
        dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      let alive = 0;
      for (let i = 0; i < N; i++) {
        alpha[i] = 1 - Math.min(1, Math.max(0, (t - at[i]) / FADE));
        if (alpha[i] > 0) alive++;
      }
      c.clearRect(0, 0, W, H);
      for (let i = 0; i < N; i++)
        if (alpha[i] > 0) {
          c.globalAlpha = alpha[i];
          c.fillStyle = "#000";
          c.fillRect((i % tc) * T, ((i / tc) | 0) * T, T, T);
        }
      draw(
        c,
        dt,
        (px, py) =>
          alpha[
            Math.min(tc - 1, (px / T) | 0) + Math.min(tr - 1, (py / T) | 0) * tc
          ],
      );
      c.strokeStyle = (fx().code && fx().code.glow) || "#45E07F";
      c.lineWidth = 1; // a square's edge flares as it resolves
      for (let i = 0; i < N; i++)
        if (alpha[i] > 0 && alpha[i] < 1) {
          c.globalAlpha = alpha[i];
          c.strokeRect(
            (i % tc) * T + 0.5,
            ((i / tc) | 0) * T + 0.5,
            T - 1,
            T - 1,
          );
        }
      c.globalAlpha = 1;
      if (first) {
        first = false;
        uncover();
      }
      if (alive) requestAnimationFrame(frame);
      else {
        cv.remove();
        busy(false);
        res();
      }
    })(t0);
  });
}

// the page fades in from black (reduced motion)
function fadeIn() {
  const el = document.createElement("div");
  el.className = "mx-fadein";
  document.body.appendChild(el);
  uncover();
  return new Promise((res) => {
    requestAnimationFrame(() => el.classList.add("go"));
    setTimeout(() => {
      el.remove();
      res();
    }, 260);
  });
}
// resolves once the page is showing (after the entrance)
export async function arrive(api) {
  const html = document.documentElement,
    how = howToArrive(),
    own = fx().arrival;
  html.dataset.enter = "running";
  html.dataset.enterBy =
    how === "pod"
      ? "pod"
      : reduce
        ? "fade"
        : typeof own === "function"
          ? window.THEME_ID || ""
          : "code";
  try {
    if (how === "pod") {
      busy(true);
      try {
        await window.POD.play();
      } catch (e) {
        console.error(e);
      }
    } else if (reduce) await fadeIn();
    else if (typeof own === "function") {
      busy(true);
      // a world's entrance gets 6 s at most: the page shows either way
      try {
        await Promise.race([
          own(Object.assign({}, api, { uncover, codeGrid })),
          new Promise((r) => setTimeout(r, 6000)),
        ]);
      } catch (e) {
        console.error(e);
      }
    } else await codeGrid();
  } finally {
    uncover();
    busy(false);
    html.dataset.enter = "done";
  }
}
