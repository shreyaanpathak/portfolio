/* MOBIL AVE, the entrance: the dark of the tunnel, a roar, and a Green Line train taller than the screen comes
   through at full speed, right to left, headlights first; where it has passed, the station is there. */
import { lrv, CAR } from "./lrv.js";
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export async function enter(api) {
  const W = innerWidth,
    H = innerHeight,
    h = H * 1.12,
    cw = (h * CAR.W) / CAR.H;
  const el = document.createElement("div");
  el.className = "mb-enter";
  el.setAttribute("aria-hidden", "true");
  el.innerHTML = `<i class="dark"></i><div class="train" style="height:${h.toFixed(0)}px;width:${cw.toFixed(0)}px;top:${((H - h) / 2).toFixed(0)}px">${lrv({ lead: "l", tail: "r", n: 7 })}</div>`;
  document.body.appendChild(el);
  api.uncover();
  const dark = el.querySelector(".dark"),
    train = el.querySelector(".train");
  await wait(220);
  const D = 1150,
    t0 = performance.now(),
    from = W + 40,
    to = -cw - 40;
  await new Promise((res) =>
    (function frame(now) {
      const u = Math.min(1, (now - t0) / D),
        e = u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2,
        x = from + (to - from) * (0.15 * u + 0.85 * e);
      train.style.transform = `translate3d(${x.toFixed(1)}px,0,0)`;
      // behind the train (right of its tail) the station is showing
      const tail = Math.max(0, Math.min(W, x + cw));
      dark.style.clipPath = `inset(0 ${(W - tail).toFixed(1)}px 0 0)`;
      if (u < 1) requestAnimationFrame(frame);
      else res();
    })(t0),
  );
  el.remove();
}
