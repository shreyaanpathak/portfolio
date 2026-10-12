// 2. A small part of the page glitches: into code for a second, or a tear.
import { rand, pick, wait } from "./state.js";
import { glyphSheet, rainField, hiDPI } from "./code.js";
import { over, onScreen } from "./dom.js";

export const SMALL =
  "h3, .rec .title, .reg-lane, .tier, .kvstat > div, .ice-chip, .chips button, .nav ul a, .card .meta span, .bank-f > div, .hits li, .kb, .sec-b, .slot, .asm .l, .qa button.q, .btn, .ice-res .know, .gauge";

// el: what glitches (a small part on screen by default); mode: 'tear' or 'code' (random by default)
export async function glitch({
  el = pick(onScreen(SMALL, 24, 340 * 140)),
  mode = Math.random() < 0.45 ? "tear" : "code",
} = {}) {
  if (!el) return;
  if (mode === "tear") {
    el.classList.add("mx-tear");
    await wait(470);
    el.classList.remove("mx-tear");
    return;
  }
  const r = el.getBoundingClientRect(),
    cv = document.createElement("canvas");
  cv.className = "mx-code";
  const c = hiDPI(cv, r.width, r.height, 2),
    sh = glyphSheet(11),
    draw = rainField(Math.ceil(r.width / 11), Math.ceil(r.height / 11), sh);
  over(cv, r);
  const t0 = performance.now(),
    D = rand(800, 1200);
  let last = t0;
  await new Promise((res) =>
    (function frame(now) {
      const t = now - t0,
        dt = Math.min(0.05, (now - last) / 1000),
        a = Math.min(1, t / 70, (D - t) / 180);
      last = now;
      c.clearRect(0, 0, r.width, r.height);
      c.globalAlpha = Math.max(0, a);
      c.fillStyle = "#020503";
      c.fillRect(0, 0, r.width, r.height);
      draw(c, dt, () => Math.max(0, a));
      if (t < D) requestAnimationFrame(frame);
      else res();
    })(t0),
  );
  cv.remove();
}
